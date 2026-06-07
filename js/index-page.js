const welcomeEl = document.getElementById("welcome-message");

function updateLandingAuth() {
  const user = getAuth();
  const welcome = getWelcomeMessage();

  if (welcomeEl) {
    if (welcome) {
      welcomeEl.textContent = welcome;
      welcomeEl.classList.remove("hidden");
    } else {
      welcomeEl.textContent = "";
      welcomeEl.classList.add("hidden");
    }
  }

  updateAuthButtons();

  if (!user && isLandingPage()) {
    openAuthModal();
  }
}

window.onAuthStateChanged = updateLandingAuth;

if (new URLSearchParams(window.location.search).has("reset-auth")) {
  clearAuth();
  if (typeof resetStorageCache === "function") resetStorageCache();
  const url = new URL(window.location.href);
  url.searchParams.delete("reset-auth");
  window.history.replaceState({}, "", url);
}

updateLandingAuth();
