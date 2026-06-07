const POWER_ICON_SVG =
  '<svg class="fab-hover-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3v6"/>' +
  '<path d="M7.5 7.5a7.5 7.5 0 1 0 9 0"/>' +
  "</svg>";

let authUiReady = false;

function isAuthPage() {
  return /login\.html$/i.test(window.location.pathname) || /signup\.html$/i.test(window.location.href);
}

function isLandingPage() {
  const path = window.location.pathname;
  if (/index\.html$/i.test(path)) return true;
  if (!path.includes("/pages/") && (path === "/" || /\/$/.test(path))) return true;
  return false;
}

function getSignupHref() {
  const inPages = [...document.scripts].some((script) => {
    const src = script.getAttribute("src") || "";
    return src.includes("../js/") || src.includes("pages/");
  });
  return inPages ? "signup.html" : "pages/signup.html";
}

function ensureAuthModal() {
  if (document.getElementById("auth-modal")) return;

  const modal = document.createElement("div");
  modal.id = "auth-modal";
  modal.className = "auth-modal hidden";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "auth-modal-title");
  modal.innerHTML =
    '<div class="auth-modal-panel">' +
    '<button type="button" id="auth-modal-close" class="auth-modal-close" aria-label="Close">×</button>' +
    '<header class="header header-compact auth-modal-header">' +
    '<h2 id="auth-modal-title">Sign in</h2>' +
    "</header>" +
    '<form id="auth-modal-form" class="auth-form">' +
    '<label class="field-label" for="auth-email">Name/email</label>' +
    '<input type="text" id="auth-email" class="field-input" autocomplete="username" required>' +
    '<label class="field-label" for="auth-password">Password</label>' +
    '<input type="password" id="auth-password" class="field-input" autocomplete="current-password">' +
    '<p id="auth-modal-error" class="auth-error hidden"></p>' +
    '<button type="submit" class="btn btn-primary btn-block">Sign in</button>' +
    "</form>" +
    '<div class="auth-divider"><span>or</span></div>' +
    '<button type="button" id="auth-modal-google" class="btn btn-secondary btn-block btn-google">Continue with Google</button>' +
    `<p class="auth-switch">No account? <a href="${getSignupHref()}">Sign up</a></p>` +
    "</div>";

  document.body.appendChild(modal);
}

function ensureAuthButtons() {
  if (!document.getElementById("sign-in-btn")) {
    const signIn = document.createElement("button");
    signIn.type = "button";
    signIn.id = "sign-in-btn";
    signIn.className = "sign-in-btn fab-hover hidden";
    signIn.setAttribute("aria-label", "Sign in");
    signIn.innerHTML = POWER_ICON_SVG + '<span class="fab-hover-label">Sign in</span>';
    document.body.appendChild(signIn);
  }

  if (!document.getElementById("sign-out-btn")) {
    const signOut = document.createElement("button");
    signOut.type = "button";
    signOut.id = "sign-out-btn";
    signOut.className = "sign-out-btn fab-hover hidden";
    signOut.setAttribute("aria-label", "Sign out");
    signOut.innerHTML = POWER_ICON_SVG + '<span class="fab-hover-label">Sign out</span>';
    document.body.appendChild(signOut);
  }
}

function showAuthModalError(message) {
  const errorEl = document.getElementById("auth-modal-error");
  if (!errorEl) return;
  errorEl.textContent = message;
  errorEl.classList.remove("hidden");
}

function clearAuthModalError() {
  const errorEl = document.getElementById("auth-modal-error");
  if (!errorEl) return;
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
}

async function closeAuthModal() {
  const modal = document.getElementById("auth-modal");
  await closeFadeModal(modal);
  clearAuthModalError();
}

function openAuthModal() {
  ensureAuthModal();
  openFadeModal(document.getElementById("auth-modal"));
}

async function continueAsGuest() {
  signInAsGuest();
  if (typeof resetStorageCache === "function") resetStorageCache();
  await closeAuthModal();
  updateAuthButtons();
  if (typeof window.onAuthStateChanged === "function") window.onAuthStateChanged();
}

async function handleSuccessfulSignIn() {
  await closeAuthModal();
  if (typeof resetStorageCache === "function") resetStorageCache();
  if (typeof afterAuthChange === "function") await afterAuthChange();
  updateAuthButtons();
  if (typeof window.onAuthStateChanged === "function") window.onAuthStateChanged();
}

function updateAuthButtons() {
  const user = getAuth();
  const signInBtn = document.getElementById("sign-in-btn");
  const signOutBtn = document.getElementById("sign-out-btn");

  const showSignIn = !user || user.type === "guest";
  const showSignOut = user && user.type !== "guest";

  if (signInBtn) signInBtn.classList.toggle("hidden", !showSignIn);
  if (signOutBtn) signOutBtn.classList.toggle("hidden", !showSignOut);
}

function setupAuthUiHandlers() {
  if (authUiReady) return;
  authUiReady = true;

  document.body.addEventListener("click", (event) => {
    if (event.target.closest("#sign-in-btn")) {
      openAuthModal();
      return;
    }

    if (event.target.closest("#sign-out-btn")) {
      signOut();
      window.location.reload();
    }
  });

  document.body.addEventListener("click", (event) => {
    if (event.target.closest("#auth-modal-close")) {
      void continueAsGuest();
    }
  });

  document.body.addEventListener("submit", (event) => {
    if (event.target.id !== "auth-modal-form") return;
    event.preventDefault();
    clearAuthModalError();

    const email = document.getElementById("auth-email").value;
    const password = document.getElementById("auth-password").value;
    const result = signIn({ identifier: email, password });

    if (!result.ok) {
      showAuthModalError(result.error);
      return;
    }

    void handleSuccessfulSignIn();
  });

  document.body.addEventListener("click", (event) => {
    if (event.target.closest("#auth-modal-google")) {
      clearAuthModalError();
      signInWithGoogle();
      void handleSuccessfulSignIn();
    }
  });
}

function initAuthUi() {
  if (isAuthPage() || typeof getAuth !== "function") return;

  ensureAuthModal();
  ensureAuthButtons();
  setupAuthUiHandlers();
  updateAuthButtons();
}

initAuthUi();
