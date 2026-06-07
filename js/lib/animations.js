const STAGGER_MS = 55;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function staggerElements(elements, baseDelay = 0) {
  if (prefersReducedMotion()) return;

  elements.forEach((el, index) => {
    if (el.tagName === "SCRIPT") return;
    el.classList.add("fade-in-item");
    el.style.animationDelay = `${baseDelay + index * STAGGER_MS}ms`;
  });
}

function staggerDirectChildren(container, baseDelay = 0) {
  if (!container) return;
  staggerElements([...container.children], baseDelay);
}

function staggerListItems(listEl, baseDelay = 0) {
  if (!listEl) return;
  staggerElements([...listEl.children], baseDelay);
}

function initPageAnimations() {
  if (prefersReducedMotion()) return;

  const main = document.querySelector(".app, .landing");
  staggerDirectChildren(main);

  const wheelLayout = document.querySelector(".wheel-layout");
  if (wheelLayout) {
    staggerDirectChildren(wheelLayout, STAGGER_MS * 2);
  }

  const wheelMain = document.querySelector(".wheel-main");
  if (wheelMain) {
    staggerDirectChildren(wheelMain, STAGGER_MS * 3);
  }

  const spinControls = document.querySelector(".spin-controls");
  if (spinControls) {
    staggerDirectChildren(spinControls, STAGGER_MS * 3);
  }

  document.querySelectorAll(".landing-actions").forEach((el) => {
    staggerDirectChildren(el, STAGGER_MS);
  });

  document.querySelectorAll(".picker-list, .options-list.editable, .spin-option-list").forEach((list) => {
    staggerListItems(list, STAGGER_MS * 2);
  });
}

document.addEventListener("DOMContentLoaded", initPageAnimations);
