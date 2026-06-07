const AUTH_KEY = "spindecide-auth";
const USERS_KEY = "spindecide-users";

function getAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setAuth(user) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
}

function getStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const users = JSON.parse(raw);
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function signInAsGuest() {
  setAuth({ type: "guest" });
}

function signInWithGoogle() {
  setAuth({
    type: "google",
    firstName: "Alex",
    email: "alex@gmail.com",
  });
}

function signUp({ firstName, email, password }) {
  const users = getStoredUsers();
  if (users.some((user) => user.email === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }

  users.push({ firstName: firstName.trim(), email: email.trim(), password });
  saveStoredUsers(users);
  setAuth({ type: "email", firstName: firstName.trim(), email: email.trim() });
  return { ok: true };
}

function looksLikeEmail(value) {
  return value.includes("@");
}

function signIn({ identifier, password }) {
  const id = identifier.trim();

  if (!id) {
    return { ok: false, error: "Name or email is required." };
  }

  if (looksLikeEmail(id)) {
    const user = getStoredUsers().find(
      (entry) => entry.email.toLowerCase() === id.toLowerCase() && entry.password === password
    );

    if (!user) {
      return { ok: false, error: "Invalid name/email or password." };
    }

    setAuth({ type: "email", firstName: user.firstName, email: user.email });
    return { ok: true };
  }

  const usersByName = getStoredUsers().filter(
    (entry) => entry.firstName.toLowerCase() === id.toLowerCase()
  );

  if (usersByName.length > 0) {
    const user = usersByName.find((entry) => entry.password === password);

    if (!user) {
      return { ok: false, error: "Invalid name/email or password." };
    }

    setAuth({ type: "email", firstName: user.firstName, email: user.email });
    return { ok: true };
  }

  if (!password) {
    setAuth({ type: "name", firstName: id });
    return { ok: true };
  }

  return { ok: false, error: "Invalid name/email or password." };
}

function signOut() {
  clearAuth();
}

function isGuest() {
  return getAuth()?.type === "guest";
}

function getStorageOwnerId(user = getAuth()) {
  if (!user || user.type === "guest") return "device";
  if (user.email) return `email:${user.email.toLowerCase()}`;
  if (user.firstName) return `name:${user.firstName.toLowerCase()}`;
  return "device";
}

function isGuestUser(user = getAuth()) {
  return !user || user.type === "guest";
}

function isSignedIn() {
  return getAuth() !== null;
}

function getWelcomeMessage() {
  const user = getAuth();
  if (!user || user.type === "guest" || !user.firstName) return null;

  const welcomeKey = `spindecide-welcome-${user.email || user.firstName}`;
  const hasVisited = localStorage.getItem(welcomeKey) === "true";

  if (hasVisited) {
    return `Welcome back, ${user.firstName}`;
  }

  localStorage.setItem(welcomeKey, "true");
  return `Welcome, ${user.firstName}`;
}

function getPagesBase() {
  const script = [...document.scripts].find((entry) => entry.src.includes("auth.js"));
  const src = script?.getAttribute("src") || "";
  return src.startsWith("../") ? "" : "pages/";
}
