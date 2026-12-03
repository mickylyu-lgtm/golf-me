// Animated scrolling for the landing page's in-page links (the nav's
// Find partners / Community / Caddie / How it works, the footer's #caddie
// and #faq). The browser's own jump — or its built-in smooth scroll, which
// is quick and not tunable — doesn't show the visitor where they're going;
// this glides there over ~0.6-1.2 s (longer for longer trips) with an
// ease-in-out curve, landing just below the sticky nav (the section's own
// scroll-margin-top). The links stay plain <a href="#..."> so they still
// work in the static prerender and without JS.
//
// * Respects prefers-reduced-motion: those visitors get the instant jump.
// * Stops the moment the visitor scrolls themselves (wheel, touch, keys),
//   so it never fights them.
// * Updates the address bar (#section) without a second jump, and moves
//   keyboard focus to the section for screen-reader/keyboard users.

const MIN_MS = 600;
const MAX_MS = 1200;

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

let cancelCurrent: (() => void) | null = null;

/** Glide the page so `el` sits at the top (below the sticky nav). */
export function smoothScrollToElement(el: HTMLElement) {
  cancelCurrent?.();
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const targetY = Math.max(0, Math.min(maxY, el.getBoundingClientRect().top + window.scrollY - margin));
  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 2) return;

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, targetY);
    return;
  }

  // ~0.6 s for a short hop up to ~1.2 s across the whole page
  const duration = Math.min(MAX_MS, MIN_MS + Math.abs(distance) * 0.18);
  const start = performance.now();
  let raf = 0;
  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
    if (cancelCurrent === stop) cancelCurrent = null;
  };
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / duration);
    window.scrollTo(0, startY + distance * easeInOutCubic(k));
    if (k < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  // the visitor taking over cancels the glide
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  cancelCurrent = stop;
  raf = requestAnimationFrame(step);
}

/**
 * Intercepts clicks on same-page "#section" links anywhere in the document
 * and glides to the section instead of jumping. Returns a cleanup function.
 */
export function enableSmoothAnchorScroll(): () => void {
  const onClick = (e: MouseEvent) => {
    // leave modified clicks (new tab etc.) and non-primary buttons alone
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element | null)?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
    if (!link) return;
    const id = decodeURIComponent(link.getAttribute("href")!.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (window.location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
    smoothScrollToElement(target);
    // move focus for keyboard / screen-reader users without a second jump
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };
  document.addEventListener("click", onClick);
  return () => {
    document.removeEventListener("click", onClick);
    cancelCurrent?.();
  };
}
