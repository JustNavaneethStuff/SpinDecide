const params = new URLSearchParams(window.location.search);
const listId = params.get("id");

const listNameInput = document.getElementById("list-name-input");
const backLink = document.getElementById("back-link");
const input = document.getElementById("option-input");
const addBtn = document.getElementById("add-btn");
const searchInput = document.getElementById("search-input");
const optionsList = document.getElementById("options-list");
const emptyState = document.getElementById("empty-state");
const noResults = document.getElementById("no-results");
const deleteListBtn = document.getElementById("delete-list-btn");

let focusedEmptyName = false;
let allowLeave = false;

function redirectToLists() {
  window.location.replace("edit-lists.html");
}

function goToEdit(targetListId) {
  flushStorageNow();
  setEditNavigationHandoff(targetListId);
  allowLeave = true;
  window.location.assign(`edit?id=${encodeURIComponent(targetListId)}`);
}

function isEmptyUnnamedList(list) {
  return !list.name.trim() && list.options.length === 0;
}

function wasEmptyUnnamedNavigation() {
  const raw = sessionStorage.getItem("spindecide-edit-snapshot");
  if (!raw) return false;

  try {
    const payload = JSON.parse(raw);
    return payload?.list?.id === listId && payload.emptyUnnamed === true;
  } catch {
    return false;
  }
}

function cleanupEmptyListOnLeave() {
  if (!listId || allowLeave) return;

  const list = resolveEditNavigation(listId);
  if (list && isEmptyUnnamedList(list)) {
    deleteList(listId);
    flushStorageNow();
    clearEditNavigationHandoff();
    return;
  }

  if (wasEmptyUnnamedNavigation()) {
    markAbandonedEmptyList(listId);
  }
}

window.addEventListener("pagehide", cleanupEmptyListOnLeave);

function getCurrentName() {
  const typed = listNameInput.value.trim();
  if (typed) return typed;
  return getList(listId)?.name.trim() ?? "";
}

function shouldAutoDelete() {
  const list = getList(listId);
  if (!list) return false;
  return isEmptyUnnamedList({ ...list, name: getCurrentName() });
}

function needsNameBeforeExit() {
  const list = getList(listId);
  if (!list) return false;
  return !getCurrentName() && list.options.length > 0;
}

function flashNameError() {
  listNameInput.classList.add("input-error");
  listNameInput.focus();
  setTimeout(() => listNameInput.classList.remove("input-error"), 700);
}

function handleExitAttempt(navigate) {
  if (allowLeave) {
    navigate();
    return;
  }

  if (shouldAutoDelete()) {
    deleteList(listId);
    flushStorageNow();
    clearEditNavigationHandoff();
    allowLeave = true;
    navigate();
    return;
  }

  if (needsNameBeforeExit()) {
    flashNameError();
    return;
  }

  allowLeave = true;
  navigate();
}

function renderSublistControl(option, index) {
  const sublist = getSublistForOption(listId, option);

  if (sublist) {
    const link = document.createElement("a");
    link.href = `edit?id=${sublist.id}`;
    link.className = "btn-link";
    const count = sublist.options.length;
    link.textContent = `${sublist.name} (${count})`;
    link.title = `Edit ${sublist.name} options`;
    link.addEventListener("click", (e) => {
      e.preventDefault();
      handleExitAttempt(() => goToEdit(sublist.id));
    });
    return link;
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-link";
  btn.textContent = "Add sublist";
  btn.title = `Create a sublist for "${option}"`;
  btn.addEventListener("click", () => {
    const created = createSublistForOption(listId, option);
    if (created) {
      handleExitAttempt(() => goToEdit(created.id));
    }
  });
  return btn;
}

function render() {
  const list = getList(listId);
  if (!list) return;

  if (document.activeElement !== listNameInput) {
    listNameInput.value = list.name;
  }
  document.title = list.name ? `${list.name} — SpinDecide` : "Edit list — SpinDecide";

  if (!list.name && !focusedEmptyName) {
    focusedEmptyName = true;
    requestAnimationFrame(() => listNameInput.focus());
  }

  const query = searchInput.value;
  const filtered = list.options
    .map((option, index) => ({ option, index }))
    .filter(({ option }) => matchesQuery(option, query));

  optionsList.innerHTML = "";

  filtered.forEach(({ option, index }) => {
    const li = document.createElement("li");
    li.className = "editable-item";

    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.className = "editable-input";
    textInput.value = option;
    textInput.setAttribute("aria-label", `Option ${index + 1}`);

    textInput.addEventListener("change", () => {
      const value = textInput.value.trim();
      if (!value) {
        deleteOption(listId, index);
      } else {
        updateOption(listId, index, value);
      }
      render();
    });

    const actions = document.createElement("div");
    actions.className = "editable-actions";

    actions.appendChild(renderSublistControl(option, index));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-icon";
    deleteBtn.setAttribute("aria-label", `Delete ${option}`);
    deleteBtn.textContent = "×";

    deleteBtn.addEventListener("click", () => {
      deleteOption(listId, index);
      render();
    });

    actions.appendChild(deleteBtn);
    li.append(textInput, actions);
    optionsList.appendChild(li);
  });

  const hasOptions = list.options.length > 0;
  const hasQuery = query.trim().length > 0;
  const hasMatches = filtered.length > 0;

  emptyState.classList.toggle("hidden", hasOptions || hasQuery);
  noResults.classList.toggle("hidden", !hasQuery || hasMatches);
}

function handleRename() {
  const list = getList(listId);
  if (!list) return;

  const value = listNameInput.value.trim();
  if (!value) {
    listNameInput.value = list.name;
    return;
  }

  if (value !== list.name) {
    updateListName(listId, value);
    document.title = `${value} — SpinDecide`;
  }
}

function handleAddOption() {
  const value = input.value.trim();
  if (!value) return;

  addOption(listId, value);
  input.value = "";
  input.focus();
  render();
}

function initEditPage() {
  backLink.addEventListener("click", (e) => {
    e.preventDefault();
    handleExitAttempt(() => {
      flushStorageNow();
      window.location.href = backLink.href;
    });
  });

  window.addEventListener("beforeunload", (e) => {
    if (allowLeave) return;

    if (shouldAutoDelete()) {
      deleteList(listId);
      flushStorageNow();
      clearEditNavigationHandoff();
      return;
    }

    if (needsNameBeforeExit()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  listNameInput.addEventListener("change", handleRename);
  listNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      listNameInput.blur();
    }
  });

  addBtn.addEventListener("click", handleAddOption);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleAddOption();
  });

  searchInput.addEventListener("input", render);

  deleteListBtn.addEventListener("click", () => {
    const list = getList(listId);
    if (!list) return;
    const label = list.name || "this list";
    if (!confirm(`Delete "${label}" and all its options?`)) return;
    deleteList(listId);
    allowLeave = true;
    clearEditNavigationHandoff();
    window.location.href = "edit-lists.html";
  });

  render();
}

function boot() {
  if (!listId) {
    redirectToLists();
    return;
  }

  const list = resolveEditNavigation(listId);
  if (!list) {
    if (wasEmptyUnnamedNavigation()) {
      markAbandonedEmptyList(listId);
    } else {
      clearEditNavigationHandoff();
    }
    redirectToLists();
    return;
  }

  sessionStorage.removeItem("spindecide-edit-snapshot");
  initEditPage();
}

boot();
