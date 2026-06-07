const SESSION_SAVE_DEBOUNCE_MS = 300;

const sessionCache = new Map();
const sessionDirty = new Set();
let sessionSaveTimer = null;

function sessionKey(listId) {
  return `spindecide-session-${listId}`;
}

function normalizeMode(mode) {
  return mode === "diminished" ? "diminished" : "regular";
}

function readSessionFromDisk(listId) {
  try {
    const raw = sessionStorage.getItem(sessionKey(listId));
    if (!raw) {
      return { hidden: new Set(), diminishing: false, mode: null };
    }

    const data = JSON.parse(raw);
    const mode =
      data.mode === "diminished" ? "diminished" : data.mode === "regular" ? "regular" : null;

    return {
      hidden: new Set(Array.isArray(data.hidden) ? data.hidden : []),
      diminishing: !!data.diminishing,
      mode,
    };
  } catch {
    return { hidden: new Set(), diminishing: false, mode: null };
  }
}

function writeSessionToDisk(listId, session) {
  sessionStorage.setItem(
    sessionKey(listId),
    JSON.stringify({
      hidden: [...session.hidden],
      diminishing: session.diminishing,
      mode: session.mode,
    })
  );
}

function getSession(listId) {
  if (!sessionCache.has(listId)) {
    sessionCache.set(listId, readSessionFromDisk(listId));
  }
  return sessionCache.get(listId);
}

function pruneHiddenOptions(session, listId) {
  const allOptions = getList(listId)?.options ?? [];
  const valid = new Set(allOptions);
  let changed = false;

  for (const option of session.hidden) {
    if (!valid.has(option)) {
      session.hidden.delete(option);
      changed = true;
    }
  }

  return changed;
}

function sessionSnapshot(session) {
  return {
    hidden: [...session.hidden],
    diminishing: session.diminishing,
    mode: session.mode,
  };
}

function scheduleSessionSave(listId) {
  sessionDirty.add(listId);
  clearTimeout(sessionSaveTimer);
  sessionSaveTimer = setTimeout(flushAllSpinSessions, SESSION_SAVE_DEBOUNCE_MS);
}

function flushSession(listId) {
  if (!sessionDirty.has(listId)) return;
  const session = sessionCache.get(listId);
  if (!session) return;

  writeSessionToDisk(listId, session);
  sessionDirty.delete(listId);
}

function flushAllSpinSessions() {
  clearTimeout(sessionSaveTimer);
  sessionSaveTimer = null;

  for (const listId of sessionDirty) {
    flushSession(listId);
  }
}

function syncSpinSession(listId) {
  const session = getSession(listId);
  if (pruneHiddenOptions(session, listId)) {
    scheduleSessionSave(listId);
  }
  return sessionSnapshot(session);
}

function ensureSpinMode(listId, mode) {
  const normalized = normalizeMode(mode);
  const session = getSession(listId);

  if (session.mode !== normalized) {
    session.hidden.clear();
    session.diminishing = normalized === "diminished";
    session.mode = normalized;
    sessionDirty.add(listId);
    flushSession(listId);
  }
}

function getSpinMode(listId) {
  return syncSpinSession(listId).mode ?? "regular";
}

function getVisibleOptions(listId) {
  const session = getSession(listId);
  pruneHiddenOptions(session, listId);
  const options = getList(listId)?.options ?? [];
  return options.filter((option) => !session.hidden.has(option));
}

function hideOptionForSpin(listId, option) {
  const session = getSession(listId);
  if (!session.hidden.has(option)) {
    session.hidden.add(option);
    scheduleSessionSave(listId);
  }
}

function restoreOptionForSpin(listId, option) {
  const session = getSession(listId);
  if (session.hidden.delete(option)) {
    scheduleSessionSave(listId);
  }
}

function isDiminishingSpin(listId) {
  return getSession(listId).diminishing;
}

function resetSpinSession(listId) {
  const session = getSession(listId);
  session.hidden.clear();
  sessionDirty.add(listId);
  flushSession(listId);
}

window.addEventListener("pagehide", flushAllSpinSessions);
