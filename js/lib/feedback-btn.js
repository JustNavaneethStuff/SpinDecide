function getFeedbackHref() {
  const script = [...document.scripts].find((entry) => entry.src.includes("feedback-btn.js"));
  const src = script?.getAttribute("src") || "";
  return src.startsWith("../") ? "feedback.html" : "pages/feedback.html";
}

function isFeedbackPage() {
  return /feedback\.html$/i.test(window.location.pathname) || /feedback\.html/i.test(window.location.href);
}

function initFeedbackButton() {
  if (isFeedbackPage()) return;

  const link = document.createElement("a");
  link.href = getFeedbackHref();
  link.className = "feedback-fab fab-hover";
  link.setAttribute("aria-label", "Send feedback");
  link.innerHTML =
    '<span class="fab-hover-icon" aria-hidden="true">✦</span>' +
    '<span class="fab-hover-label">Feedback</span>';

  document.body.appendChild(link);
}

initFeedbackButton();
