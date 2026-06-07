const MODAL_FADE_MS = 500;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function openFadeModal(modalEl, bodyLockClass = "modal-open") {
  if (!modalEl) return;

  modalEl.classList.remove("hidden");
  document.body.classList.add(bodyLockClass);

  if (prefersReducedMotion()) {
    modalEl.classList.add("is-visible");
    return;
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      modalEl.classList.add("is-visible");
    });
  });
}

function closeFadeModal(modalEl, bodyLockClass = "modal-open") {
  if (!modalEl) return Promise.resolve();

  const finishClose = () => {
    modalEl.classList.add("hidden");
    modalEl.classList.remove("is-visible");
    document.body.classList.remove(bodyLockClass);
  };

  if (prefersReducedMotion() || !modalEl.classList.contains("is-visible")) {
    finishClose();
    return Promise.resolve();
  }

  modalEl.classList.remove("is-visible");

  return new Promise((resolve) => {
    let closed = false;

    const onTransitionEnd = (event) => {
      if (event.target !== modalEl || event.propertyName !== "opacity") return;
      if (closed) return;
      closed = true;
      modalEl.removeEventListener("transitionend", onTransitionEnd);
      finishClose();
      resolve();
    };

    modalEl.addEventListener("transitionend", onTransitionEnd);
    setTimeout(() => {
      if (closed) return;
      closed = true;
      modalEl.removeEventListener("transitionend", onTransitionEnd);
      finishClose();
      resolve();
    }, MODAL_FADE_MS + 50);
  });
}
