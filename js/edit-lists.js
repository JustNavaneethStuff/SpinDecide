const listsEl = document.getElementById("lists");
const emptyState = document.getElementById("empty-state");
const noResults = document.getElementById("no-results");
const newListInput = document.getElementById("new-list-input");
const addListBtn = document.getElementById("add-list-btn");
const searchInput = document.getElementById("search-input");

let focusedListId = null;

function renderPickerItem(list) {
  const li = document.createElement("li");
  const row = document.createElement("div");
  row.className = "picker-item picker-item-editable";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "picker-name-input";
  nameInput.value = list.name;
  nameInput.placeholder = list.name ? "" : "List name";
  nameInput.setAttribute("aria-label", list.name ? `Rename ${list.name}` : "List name");

  nameInput.addEventListener("focus", () => {
    focusedListId = list.id;
  });

  nameInput.addEventListener("change", () => {
    const value = nameInput.value.trim();
    if (!value) {
      nameInput.value = list.name;
      return;
    }
    if (value !== list.name) {
      updateListName(list.id, value);
    }
    render();
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      nameInput.blur();
    }
  });

  const meta = document.createElement("span");
  meta.className = "picker-item-meta";
  const count = list.options.length;
  meta.textContent = `${count} option${count === 1 ? "" : "s"}`;

  const optionsLink = document.createElement("a");
  optionsLink.href = `edit?id=${list.id}`;
  optionsLink.className = "btn-link";
  optionsLink.textContent = "Options";
  optionsLink.addEventListener("click", (e) => {
    e.preventDefault();
    navigateToEdit(list.id);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-icon";
  deleteBtn.setAttribute("aria-label", `Delete ${list.name}`);
  deleteBtn.textContent = "×";
  deleteBtn.addEventListener("click", () => {
    if (!confirm(`Delete "${list.name}" and all its options?`)) return;
    deleteList(list.id);
    render();
  });

  row.append(nameInput, meta, optionsLink, deleteBtn);
  li.appendChild(row);

  if (focusedListId === list.id) {
    requestAnimationFrame(() => {
      nameInput.focus();
      nameInput.setSelectionRange(nameInput.value.length, nameInput.value.length);
    });
  }

  return li;
}

function render() {
  const query = searchInput.value;
  const allLists = getLists();
  const lists = allLists.filter((list) => matchesQuery(list.name, query));

  if (focusedListId && !lists.some((list) => list.id === focusedListId)) {
    focusedListId = null;
  }

  listsEl.innerHTML = "";
  lists.forEach((list) => listsEl.appendChild(renderPickerItem(list)));

  const hasQuery = query.trim().length > 0;
  const hasLists = allLists.length > 0;
  const hasMatches = lists.length > 0;

  emptyState.classList.toggle("hidden", hasLists);
  noResults.classList.toggle("hidden", !hasQuery || !hasLists || hasMatches);
}

function flashInputError(input) {
  input.classList.add("input-error");
  input.focus();
  setTimeout(() => input.classList.remove("input-error"), 700);
}

function navigateToEdit(listId) {
  ensureListOnDisk(listId);
  setEditNavigationHandoff(listId);
  window.location.assign(`edit?id=${encodeURIComponent(listId)}`);
}

function addList() {
  try {
    const name = newListInput.value.trim();
    const list = createList(name);
    newListInput.value = "";
    navigateToEdit(list.id);
  } catch {
    flashInputError(newListInput);
  }
}

addListBtn.addEventListener("click", addList);
newListInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addList();
});
searchInput.addEventListener("input", render);

consumeAbandonedEmptyList();
render();
