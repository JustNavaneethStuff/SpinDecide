const SHOW_SUBLISTS_KEY = "spindecide-show-sublists";

const listsEl = document.getElementById("lists");
const emptyState = document.getElementById("empty-state");
const noResults = document.getElementById("no-results");
const searchInput = document.getElementById("search-input");
const showSublistsToggle = document.getElementById("show-sublists-toggle");

function loadShowSublists() {
  return localStorage.getItem(SHOW_SUBLISTS_KEY) === "true";
}

function saveShowSublists(show) {
  localStorage.setItem(SHOW_SUBLISTS_KEY, show ? "true" : "false");
}

showSublistsToggle.checked = loadShowSublists();

function getDisplayLists() {
  const query = searchInput.value;
  const showSublists = showSublistsToggle.checked;
  const sublistIds = getSublistIds();

  return getLists().filter((list) => {
    if (!showSublists && sublistIds.has(list.id)) return false;
    return matchesQuery(list.name, query);
  });
}

function renderPickerItem(list) {
  const li = document.createElement("li");
  const count = list.options.length;
  const isEmpty = count === 0;
  const isLinkedSublist = isSublist(list.id);

  const item = document.createElement("div");
  item.className = isEmpty ? "picker-item picker-item-split picker-item-disabled" : "picker-item picker-item-split";

  const header = document.createElement("div");
  header.className = "picker-item-header";

  const name = document.createElement("span");
  name.className = "picker-item-name";
  name.textContent = list.name;

  const meta = document.createElement("span");
  meta.className = "picker-item-meta";
  if (isEmpty) {
    meta.textContent = "0 options — add some in Edit";
  } else if (isLinkedSublist) {
    meta.textContent = `${count} option${count === 1 ? "" : "s"} · sublist`;
  } else {
    meta.textContent = `${count} option${count === 1 ? "" : "s"}`;
  }

  header.append(name, meta);
  item.appendChild(header);

  if (!isEmpty) {
    const actions = document.createElement("div");
    actions.className = "spin-mode-actions";

    const regularLink = document.createElement("a");
    regularLink.href = `wheel?id=${list.id}&mode=regular`;
    regularLink.className = "btn btn-secondary btn-sm";
    regularLink.textContent = "Regular spin";

    const diminishedLink = document.createElement("a");
    diminishedLink.href = `wheel?id=${list.id}&mode=diminished`;
    diminishedLink.className = "btn btn-secondary btn-sm btn-diminished";
    diminishedLink.textContent = "Diminished spin";

    actions.append(regularLink, diminishedLink);
    item.appendChild(actions);
  }

  if (isEmpty) {
    item.setAttribute("aria-disabled", "true");
  }

  li.appendChild(item);
  return li;
}

function render() {
  const query = searchInput.value;
  const allLists = getLists();
  const lists = getDisplayLists();

  listsEl.innerHTML = "";
  lists.forEach((list) => listsEl.appendChild(renderPickerItem(list)));

  const hasQuery = query.trim().length > 0;
  const hasLists = allLists.length > 0;
  const hasMatches = lists.length > 0;
  const showSublists = showSublistsToggle.checked;

  emptyState.classList.toggle("hidden", hasLists);
  noResults.classList.toggle("hidden", !hasLists || hasMatches);

  if (hasLists && !hasMatches) {
    noResults.textContent = hasQuery
      ? "No lists match your search."
      : showSublists
        ? "No lists to show."
        : "No top-level lists. Turn on Show sublists to see linked lists.";
  }
}

showSublistsToggle.addEventListener("change", () => {
  saveShowSublists(showSublistsToggle.checked);
  render();
});

searchInput.addEventListener("input", render);
render();
