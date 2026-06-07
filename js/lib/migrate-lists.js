let migrateModalPromise = null;

function ensureMigrateModal() {
  if (document.getElementById("migrate-modal")) return;

  const modal = document.createElement("div");
  modal.id = "migrate-modal";
  modal.className = "auth-modal hidden";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "migrate-modal-title");
  modal.innerHTML =
    '<div class="auth-modal-panel">' +
    '<header class="header header-compact auth-modal-header">' +
    '<h2 id="migrate-modal-title">Migrate your lists?</h2>' +
    '<p class="subtitle">You have lists saved on this device as a guest. Add them to your account?</p>' +
    "</header>" +
    '<div class="migrate-actions">' +
    '<button type="button" id="migrate-accept" class="btn btn-primary btn-block">Yes, migrate</button>' +
    '<button type="button" id="migrate-decline" class="btn btn-ghost btn-block">No thanks</button>' +
    "</div>" +
    "</div>";

  document.body.appendChild(modal);
}

function promptGuestListMigration(ownerId = getStorageOwnerId()) {
  if (!shouldOfferGuestMigration(ownerId)) {
    return Promise.resolve(false);
  }

  if (migrateModalPromise) {
    return migrateModalPromise;
  }

  ensureMigrateModal();

  const modal = document.getElementById("migrate-modal");
  const acceptBtn = document.getElementById("migrate-accept");
  const declineBtn = document.getElementById("migrate-decline");

  migrateModalPromise = new Promise((resolve) => {
    const cleanup = () => {
      acceptBtn.removeEventListener("click", onAccept);
      declineBtn.removeEventListener("click", onDecline);
      migrateModalPromise = null;
    };

    const onAccept = async () => {
      migrateGuestListsToOwner(ownerId);
      await closeFadeModal(modal);
      cleanup();
      resolve(true);
    };

    const onDecline = async () => {
      dismissGuestMigration(ownerId);
      await closeFadeModal(modal);
      cleanup();
      resolve(false);
    };

    acceptBtn.addEventListener("click", onAccept);
    declineBtn.addEventListener("click", onDecline);
    openFadeModal(modal);
  });

  return migrateModalPromise;
}

async function afterAuthChange() {
  resetStorageCache();

  const user = getAuth();
  if (!user || user.type === "guest") return;

  await promptGuestListMigration(getStorageOwnerId(user));
}

document.addEventListener("DOMContentLoaded", () => {
  if (typeof getAuth !== "function" || typeof shouldOfferGuestMigration !== "function") return;

  const user = getAuth();
  if (!user || user.type === "guest") return;

  void promptGuestListMigration(getStorageOwnerId(user));
});
