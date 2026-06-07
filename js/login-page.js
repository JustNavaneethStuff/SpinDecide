const form = document.getElementById("login-form");
const errorEl = document.getElementById("auth-error");
const googleBtn = document.getElementById("google-signin");
const guestBtn = document.getElementById("guest-signin");

function getHomeHref() {
  return document.querySelector('script[src*="login-page.js"]')?.getAttribute("src")?.startsWith("../")
    ? "../index.html"
    : "index.html";
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

function clearError() {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
}

async function goHome({ asGuest = false } = {}) {
  if (asGuest) {
    resetStorageCache();
  } else {
    await afterAuthChange();
  }
  window.location.href = getHomeHref();
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  clearError();

  const identifier = document.getElementById("identifier").value;
  const password = document.getElementById("password").value;
  const result = signIn({ identifier, password });

  if (!result.ok) {
    showError(result.error);
    return;
  }

  void goHome();
});

googleBtn.addEventListener("click", () => {
  clearError();
  signInWithGoogle();
  void goHome();
});

guestBtn.addEventListener("click", () => {
  clearError();
  signInAsGuest();
  void goHome({ asGuest: true });
});
