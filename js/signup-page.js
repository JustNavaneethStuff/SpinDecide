const form = document.getElementById("signup-form");
const errorEl = document.getElementById("auth-error");
const googleBtn = document.getElementById("google-signup");
const guestBtn = document.getElementById("guest-signup");

function getHomeHref() {
  return document.querySelector('script[src*="signup-page.js"]')?.getAttribute("src")?.startsWith("../")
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

  const firstName = document.getElementById("first-name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!firstName) {
    showError("First name is required.");
    return;
  }

  const result = signUp({ firstName, email, password });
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
