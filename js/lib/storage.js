const LEGACY_STORAGE_KEY = "spindecide-lists";
const STORAGE_KEY_PREFIX = "spindecide-lists:";
const MIGRATION_STATUS_PREFIX = "spindecide-migration:";
const EDIT_NAV_OWNER_KEY = "spindecide-edit-owner";
const EDIT_NAV_LIST_KEY = "spindecide-edit-list";
const EDIT_NAV_SNAPSHOT_KEY = "spindecide-edit-snapshot";
const ABANDON_LIST_KEY = "spindecide-abandon-list";
const SAVE_DEBOUNCE_MS = 300;

let cache = null;
let activeOwnerId = null;
let listsById = new Map();
let sublistIds = new Set();
let saveTimer = null;
let dirty = false;
let legacyMigrated = false;

function getListsStorageKey(ownerId) {
  return `${STORAGE_KEY_PREFIX}${ownerId}`;
}

function getActiveOwnerId() {
  return typeof getStorageOwnerId === "function" ? getStorageOwnerId() : "device";
}

function normalizeList(list) {
  if (!list.optionLinks || typeof list.optionLinks !== "object") {
    list.optionLinks = {};
  }
  return list;
}

function parseListsData(raw) {
  if (!raw) return { lists: [] };
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data.lists)) return { lists: [] };
    data.lists = data.lists.map(normalizeList);
    return data;
  } catch {
    return { lists: [] };
  }
}

function migrateLegacyGlobalStorage() {
  if (legacyMigrated) return;
  legacyMigrated = true;

  const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!legacyRaw) return;

  const legacyData = parseListsData(legacyRaw);
  const deviceKey = getListsStorageKey("device");
  const deviceData = parseListsData(localStorage.getItem(deviceKey));

  if (legacyData.lists.length > 0 && deviceData.lists.length === 0) {
    localStorage.setItem(deviceKey, JSON.stringify(legacyData));
  }

  localStorage.removeItem(LEGACY_STORAGE_KEY);
}

function readDataForOwner(ownerId) {
  migrateLegacyGlobalStorage();
  const raw = localStorage.getItem(getListsStorageKey(ownerId));
  return parseListsData(raw);
}

function writeDataForOwner(ownerId, data) {
  localStorage.setItem(getListsStorageKey(ownerId), JSON.stringify(data));
}

function readFromDisk() {
  return readDataForOwner(getActiveOwnerId());
}

function rebuildIndexes() {
  listsById.clear();
  sublistIds.clear();

  for (const list of cache.lists) {
    normalizeList(list);
    listsById.set(list.id, list);
    for (const id of Object.values(list.optionLinks)) {
      sublistIds.add(id);
    }
  }
}

function ensureLoaded() {
  const ownerId = getActiveOwnerId();

  if (!cache || activeOwnerId !== ownerId) {
    if (cache && dirty) {
      flushStorage();
    }
    cache = readFromDisk();
    activeOwnerId = ownerId;
    rebuildIndexes();
    dirty = false;
  }

  return cache;
}

function resetStorageCache() {
  if (cache && dirty) {
    flushStorage();
  }

  cache = null;
  activeOwnerId = null;
  listsById.clear();
  sublistIds.clear();
  dirty = false;
  clearTimeout(saveTimer);
  saveTimer = null;
}

function scheduleSave() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushStorage, SAVE_DEBOUNCE_MS);
}

function flushStorage() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!cache || !dirty || !activeOwnerId) return;

  try {
    writeDataForOwner(activeOwnerId, cache);
    dirty = false;
  } catch (error) {
    console.error("Failed to save lists:", error);
  }
}

function flushStorageNow() {
  ensureLoaded();
  dirty = true;
  flushStorage();
}

function ensureListOnDisk(listId) {
  ensureLoaded();
  const owner = getActiveOwnerId();
  const list = getList(listId);
  if (!list) return false;

  const diskData = readDataForOwner(owner);
  if (!diskData.lists.some((entry) => entry.id === listId)) {
    diskData.lists.push(cloneListRecord(list));
    writeDataForOwner(owner, diskData);
  }

  loadOwnerCache(owner);
  markDirtyAndSave(true);
  return true;
}

function cloneListRecord(list) {
  return {
    id: list.id,
    name: list.name ?? "",
    options: [...(list.options ?? [])],
    optionLinks: { ...(list.optionLinks ?? {}) },
  };
}

function setEditNavigationHandoff(listId) {
  ensureLoaded();
  const owner = getActiveOwnerId();
  const list = getList(listId);

  sessionStorage.setItem(EDIT_NAV_OWNER_KEY, owner);
  sessionStorage.setItem(EDIT_NAV_LIST_KEY, listId);

  if (list) {
    const snapshot = cloneListRecord(list);
    sessionStorage.setItem(
      EDIT_NAV_SNAPSHOT_KEY,
      JSON.stringify({
        owner,
        list: snapshot,
        emptyUnnamed: !snapshot.name.trim() && snapshot.options.length === 0,
      })
    );
  }
}

function peekEditNavigationHandoff(expectedListId) {
  const owner = sessionStorage.getItem(EDIT_NAV_OWNER_KEY);
  const id = sessionStorage.getItem(EDIT_NAV_LIST_KEY);
  if (id !== expectedListId || !owner) return null;
  return owner;
}

function clearEditNavigationHandoff() {
  sessionStorage.removeItem(EDIT_NAV_OWNER_KEY);
  sessionStorage.removeItem(EDIT_NAV_LIST_KEY);
  sessionStorage.removeItem(EDIT_NAV_SNAPSHOT_KEY);
}

function markAbandonedEmptyList(listId) {
  sessionStorage.setItem(ABANDON_LIST_KEY, listId);
}

function importListIntoOwner(ownerId, list) {
  loadOwnerCache(ownerId);

  if (getList(list.id)) {
    return getList(list.id);
  }

  cache.lists.push(normalizeList(cloneListRecord(list)));
  rebuildIndexes();
  markDirtyAndSave(true);
  return getList(list.id);
}

function restoreListFromNavigationSnapshot(listId) {
  const raw = sessionStorage.getItem(EDIT_NAV_SNAPSHOT_KEY);
  if (!raw) return null;

  try {
    const payload = JSON.parse(raw);
    if (!payload?.list || payload.list.id !== listId) return null;
    return importListIntoOwner(payload.owner || "device", payload.list);
  } catch {
    return null;
  }
}

function findListInAnyStorage(listId) {
  migrateLegacyGlobalStorage();

  const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
  if (legacyRaw) {
    const legacyData = parseListsData(legacyRaw);
    const legacyList = legacyData.lists.find((list) => list.id === listId);
    if (legacyList) {
      return importListIntoOwner("device", legacyList);
    }
  }

  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith(STORAGE_KEY_PREFIX)) continue;

    const ownerId = key.slice(STORAGE_KEY_PREFIX.length);
    const data = parseListsData(localStorage.getItem(key));
    const storedList = data.lists.find((list) => list.id === listId);
    if (storedList) {
      loadOwnerCache(ownerId);
      return getList(listId);
    }
  }

  return null;
}

function resolveEditNavigation(listId) {
  if (!listId) return null;

  let list = restoreListFromNavigationSnapshot(listId);
  if (list) return list;

  const handoffOwner = peekEditNavigationHandoff(listId);
  list = findListById(listId, handoffOwner);
  if (list) return list;

  return findListInAnyStorage(listId);
}

function consumeAbandonedEmptyList() {
  const abandonId = sessionStorage.getItem(ABANDON_LIST_KEY);
  if (!abandonId) return;

  sessionStorage.removeItem(ABANDON_LIST_KEY);

  let list = resolveEditNavigation(abandonId);
  if (!list) {
    clearEditNavigationHandoff();
    return;
  }

  if (!list.name.trim() && list.options.length === 0) {
    deleteList(abandonId);
    flushStorageNow();
  }

  clearEditNavigationHandoff();
}

function loadOwnerCache(ownerId) {
  if (cache && dirty && activeOwnerId) {
    flushStorage();
  }

  cache = readDataForOwner(ownerId);
  activeOwnerId = ownerId;
  rebuildIndexes();
  dirty = false;
  clearTimeout(saveTimer);
  saveTimer = null;
}

function findListById(listId, preferredOwnerId = null) {
  if (!listId) return null;

  migrateLegacyGlobalStorage();

  const owners = [];
  if (preferredOwnerId) owners.push(preferredOwnerId);
  const activeOwner = getActiveOwnerId();
  if (!owners.includes(activeOwner)) owners.push(activeOwner);
  if (!owners.includes("device")) owners.push("device");

  for (const ownerId of owners) {
    const data = readDataForOwner(ownerId);
    if (data.lists.some((list) => list.id === listId)) {
      loadOwnerCache(ownerId);
      return getList(listId);
    }
  }

  return null;
}

function markDirtyAndSave(immediate = false) {
  ensureLoaded();
  dirty = true;
  if (immediate) {
    flushStorage();
  } else {
    scheduleSave();
  }
}

function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function getGuestListCount() {
  return readDataForOwner("device").lists.length;
}

function getMigrationStatus(ownerId) {
  return localStorage.getItem(`${MIGRATION_STATUS_PREFIX}${ownerId}`);
}

function setMigrationStatus(ownerId, status) {
  localStorage.setItem(`${MIGRATION_STATUS_PREFIX}${ownerId}`, status);
}

function shouldOfferGuestMigration(ownerId = getActiveOwnerId()) {
  if (!ownerId || ownerId === "device") return false;
  if (getMigrationStatus(ownerId)) return false;
  return getGuestListCount() > 0;
}

function migrateGuestListsToOwner(ownerId) {
  const guestData = readDataForOwner("device");
  if (guestData.lists.length === 0) {
    setMigrationStatus(ownerId, "dismissed");
    return;
  }

  const userData = readDataForOwner(ownerId);
  const idMap = new Map();

  const clonedLists = guestData.lists.map((list) => {
    const newId = generateId();
    idMap.set(list.id, newId);
    return normalizeList({
      id: newId,
      name: list.name,
      options: [...list.options],
      optionLinks: { ...list.optionLinks },
    });
  });

  for (const list of clonedLists) {
    for (const [option, linkedId] of Object.entries(list.optionLinks)) {
      if (idMap.has(linkedId)) {
        list.optionLinks[option] = idMap.get(linkedId);
      }
    }
  }

  userData.lists.push(...clonedLists);
  writeDataForOwner(ownerId, userData);
  setMigrationStatus(ownerId, "migrated");
  resetStorageCache();
}

function dismissGuestMigration(ownerId) {
  setMigrationStatus(ownerId, "dismissed");
  resetStorageCache();
}

function getLists() {
  return ensureLoaded().lists;
}

function getList(id) {
  ensureLoaded();
  return listsById.get(id) ?? null;
}

function createList(name) {
  const data = ensureLoaded();
  const list = normalizeList({ id: generateId(), name: name.trim(), options: [] });
  data.lists.push(list);
  listsById.set(list.id, list);
  markDirtyAndSave(true);
  return list;
}

function updateListName(id, name) {
  const list = getList(id);
  if (!list) return null;
  list.name = name.trim();
  markDirtyAndSave();
  return list;
}

function deleteList(id) {
  ensureLoaded();

  for (const list of cache.lists) {
    if (!list.optionLinks) continue;
    for (const key of Object.keys(list.optionLinks)) {
      if (list.optionLinks[key] === id) {
        delete list.optionLinks[key];
      }
    }
  }

  cache.lists = cache.lists.filter((list) => list.id !== id);
  rebuildIndexes();
  markDirtyAndSave(true);
}

function addOption(listId, value) {
  const list = getList(listId);
  if (!list) return null;
  list.options.push(value.trim());
  markDirtyAndSave();
  return list;
}

function updateOption(listId, index, value) {
  const list = getList(listId);
  if (!list || index < 0 || index >= list.options.length) return null;

  const oldValue = list.options[index];
  const newValue = value.trim();

  if (oldValue !== newValue && list.optionLinks[oldValue]) {
    list.optionLinks[newValue] = list.optionLinks[oldValue];
    delete list.optionLinks[oldValue];
    rebuildIndexes();
  }

  list.options[index] = newValue;
  markDirtyAndSave();
  return list;
}

function deleteOption(listId, index) {
  const list = getList(listId);
  if (!list || index < 0 || index >= list.options.length) return null;

  const removed = list.options[index];
  delete list.optionLinks[removed];
  list.options.splice(index, 1);
  rebuildIndexes();
  markDirtyAndSave();
  return list;
}

function getSublistForOption(listId, optionText) {
  const list = getList(listId);
  if (!list?.optionLinks?.[optionText]) return null;
  return getList(list.optionLinks[optionText]);
}

function createSublistForOption(parentListId, optionText) {
  const parent = getList(parentListId);
  if (!parent) return null;

  const key = optionText.trim();
  if (parent.optionLinks[key]) {
    return getList(parent.optionLinks[key]);
  }

  const name = key.charAt(0).toUpperCase() + key.slice(1);
  const sublist = normalizeList({ id: generateId(), name, options: [] });
  cache.lists.push(sublist);
  parent.optionLinks[key] = sublist.id;
  rebuildIndexes();
  markDirtyAndSave(true);
  return sublist;
}

function getSublistIds() {
  ensureLoaded();
  return sublistIds;
}

function isSublist(listId) {
  ensureLoaded();
  return sublistIds.has(listId);
}

function unlinkSublist(parentListId, optionText) {
  const parent = getList(parentListId);
  if (!parent) return null;
  delete parent.optionLinks[optionText.trim()];
  rebuildIndexes();
  markDirtyAndSave();
  return parent;
}

window.addEventListener("pagehide", flushStorage);
