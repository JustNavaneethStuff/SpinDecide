function getHelpHref() {
  const helpScript = [...document.scripts].find((script) => script.src.includes("help.js"));
  const src = helpScript?.getAttribute("src") || "";
  return src.startsWith("../") ? "help.html" : "pages/help.html";
}

function isHelpPage() {
  return /help\.html$/i.test(window.location.pathname) || /help\.html/i.test(window.location.href);
}

function initHelpButton() {
  if (isHelpPage()) return;

  const link = document.createElement("a");
  link.href = getHelpHref();
  link.className = "help-fab fab-hover";
  link.setAttribute("aria-label", "Help and documentation");
  link.innerHTML =
    '<span class="fab-hover-icon" aria-hidden="true">?</span>' +
    '<span class="fab-hover-label">Help</span>';

  document.body.appendChild(link);
}

initHelpButton();
