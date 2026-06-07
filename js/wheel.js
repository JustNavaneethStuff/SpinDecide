const params = new URLSearchParams(window.location.search);
const listId = params.get("id");
const spinMode = params.get("mode") === "diminished" ? "diminished" : "regular";

if (!listId || !getList(listId)) {
  window.location.href = "spin-lists.html";
}

ensureSpinMode(listId, spinMode);

const WHEEL_SIZE = 320;

const listNameEl = document.getElementById("list-name");
const spinModeLabel = document.getElementById("spin-mode-label");
const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");
const spinBtn = document.getElementById("spin-btn");
const resultEl = document.getElementById("result");
const sublistBtn = document.getElementById("sublist-btn");
const emptyHint = document.getElementById("empty-hint");
const allHiddenHint = document.getElementById("all-hidden-hint");
const activeOptionsEl = document.getElementById("active-options");
const hiddenOptionsEl = document.getElementById("hidden-options");
const hiddenSection = document.getElementById("hidden-section");
const noActiveEl = document.getElementById("no-active");
const noActiveResultsEl = document.getElementById("no-active-results");
const noHiddenResultsEl = document.getElementById("no-hidden-results");
const optionsSearchInput = document.getElementById("options-search");
const resetBtn = document.getElementById("reset-btn");

let rotation = 0;
let spinning = false;
let pendingHideOption = null;
let lastWinner = null;

const SEGMENT_COLORS = ["#1e2a3a", "#243447", "#1a2332", "#2a3544", "#1c2836", "#2d3b4d"];

function setupCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.style.width = `${WHEEL_SIZE}px`;
  canvas.style.height = `${WHEEL_SIZE}px`;
  canvas.width = Math.round(WHEEL_SIZE * dpr);
  canvas.height = Math.round(WHEEL_SIZE * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getAllOptions() {
  return getList(listId)?.options ?? [];
}

function getOptions() {
  return getVisibleOptions(listId);
}

function truncateLabel(label, maxLen) {
  return label.length > maxLen ? label.slice(0, maxLen - 1) + "…" : label;
}

function hasSublist(optionText) {
  return getSublistForOption(listId, optionText) !== null;
}

function drawWheel() {
  const options = getOptions();
  const center = WHEEL_SIZE / 2;
  const radius = center - 6;

  ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);

  if (options.length === 0) {
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#141414";
    ctx.fill();
    ctx.strokeStyle = "#2a2a2a";
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }

  const slice = (Math.PI * 2) / options.length;
  const fontSize = Math.max(11, Math.min(14, Math.floor(180 / options.length)));

  options.forEach((label, i) => {
    const start = rotation + i * slice;
    const end = start + slice;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = SEGMENT_COLORS[i % SEGMENT_COLORS.length];
    ctx.fill();
    ctx.strokeStyle = "#3a3a3a";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f5f5f7";
    ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

    const labelRadius = radius * 0.62;
    const maxLen = options.length > 8 ? 8 : options.length > 5 ? 12 : 16;
    let text = truncateLabel(label, maxLen);
    if (hasSublist(label)) {
      text = maxLen > 3 ? truncateLabel(label, maxLen - 2) + " ›" : label + " ›";
    }
    ctx.fillText(text, labelRadius, 0);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(center, center, 20, 0, Math.PI * 2);
  ctx.fillStyle = "#0a0a0a";
  ctx.fill();
  ctx.strokeStyle = "#3a3a3a";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function hideSublistBtn() {
  sublistBtn.classList.add("hidden");
  sublistBtn.hidden = true;
}

function showSublistBtn(optionText) {
  const sublist = getSublistForOption(listId, optionText);
  if (!sublist || sublist.options.length === 0) {
    hideSublistBtn();
    return;
  }

  sublistBtn.href = `wheel?id=${sublist.id}&mode=${spinMode}`;
  sublistBtn.textContent = `Spin ${sublist.name} →`;
  sublistBtn.classList.remove("hidden", "btn-muted");
  sublistBtn.hidden = false;
}

function createOptionRow(option, actionLabel, onAction) {
  const li = document.createElement("li");
  li.className = "spin-option-item";

  const name = document.createElement("span");
  name.className = "spin-option-name";
  name.textContent = option;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-text-sm";
  btn.textContent = actionLabel;
  btn.addEventListener("click", onAction);

  li.append(name, btn);
  return li;
}

function renderControls() {
  const session = syncSpinSession(listId);
  const allOptions = getAllOptions();
  const visible = getOptions();
  const hidden = session.hidden.filter((option) => allOptions.includes(option));

  const query = optionsSearchInput.value;
  const filteredActive = visible.filter((option) => matchesQuery(option, query));

  activeOptionsEl.innerHTML = "";
  filteredActive.forEach((option) => {
    activeOptionsEl.appendChild(
      createOptionRow(option, "Hide", () => {
        hideOptionForSpin(listId, option);
        if (pendingHideOption === option) pendingHideOption = null;
        updateUI();
      })
    );
  });

  const hasQuery = query.trim().length > 0;
  noActiveEl.classList.toggle("hidden", visible.length > 0 || hasQuery);
  noActiveResultsEl.classList.toggle(
    "hidden",
    !hasQuery || filteredActive.length > 0 || visible.length === 0
  );

  const filteredHidden = hidden.filter((option) => matchesQuery(option, query));

  hiddenOptionsEl.innerHTML = "";
  filteredHidden.forEach((option) => {
    hiddenOptionsEl.appendChild(
      createOptionRow(option, "Restore", () => {
        restoreOptionForSpin(listId, option);
        updateUI();
      })
    );
  });

  noHiddenResultsEl.classList.toggle(
    "hidden",
    !hasQuery || filteredHidden.length > 0 || hidden.length === 0
  );

  hiddenSection.classList.toggle("hidden", hidden.length === 0);
  resetBtn.classList.toggle("hidden", hidden.length === 0);
}

function updateUI() {
  const list = getList(listId);
  if (!list) return;

  const allOptions = list.options;
  const visibleOptions = getOptions();

  listNameEl.textContent = list.name;
  spinModeLabel.textContent =
    spinMode === "diminished"
      ? "Diminished spin — result stays on the wheel until you spin again"
      : "Regular spin — hide options manually if you like";

  const hasAnyOptions = allOptions.length > 0;
  const hasVisibleOptions = visibleOptions.length > 0;

  spinBtn.disabled = !hasVisibleOptions || spinning;
  emptyHint.classList.toggle("hidden", hasAnyOptions);
  allHiddenHint.classList.toggle("hidden", !hasAnyOptions || hasVisibleOptions);

  setupCanvas();
  drawWheel();
  renderControls();

  if (lastWinner) {
    showSublistBtn(lastWinner);
  } else {
    hideSublistBtn();
  }
}

function spin() {
  if (spinning) return;

  if (spinMode === "diminished" && pendingHideOption) {
    const toHide = pendingHideOption;
    pendingHideOption = null;
    if (getOptions().includes(toHide)) {
      hideOptionForSpin(listId, toHide);
    }
  }

  const options = getOptions();
  if (options.length === 0) {
    updateUI();
    return;
  }

  spinning = true;
  spinBtn.disabled = true;
  lastWinner = null;
  resultEl.textContent = "";
  hideSublistBtn();

  const slice = (Math.PI * 2) / options.length;
  const winnerIndex = Math.floor(Math.random() * options.length);
  const extraSpins = Math.PI * 2 * (4 + Math.floor(Math.random() * 3));
  const targetRotation =
    extraSpins + (Math.PI * 1.5 - winnerIndex * slice - slice / 2);

  const startRotation = rotation;
  const delta = targetRotation - startRotation;
  const duration = 3000;
  const startTime = performance.now();

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function animate(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    rotation = startRotation + delta * easeOut(t);
    drawWheel();

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      rotation = rotation % (Math.PI * 2);
      const winner = options[winnerIndex];
      lastWinner = winner;
      resultEl.textContent = winner;

      if (isDiminishingSpin(listId)) {
        pendingHideOption = winner;
      }

      spinning = false;
      updateUI();
    }
  }

  requestAnimationFrame(animate);
}

resetBtn.addEventListener("click", () => {
  resetSpinSession(listId);
  pendingHideOption = null;
  lastWinner = null;
  rotation = 0;
  resultEl.textContent = "";
  hideSublistBtn();
  updateUI();
});

optionsSearchInput.addEventListener("input", renderControls);

spinBtn.addEventListener("click", spin);
window.addEventListener("resize", () => {
  if (!spinning) {
    setupCanvas();
    drawWheel();
  }
});

updateUI();
