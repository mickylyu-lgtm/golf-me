import { useEffect, type RefObject } from "react";
import { isPageScrollLocked } from "./scrollLock";

const DIRECTION_SLOP = 6;
const REFRESH_DISTANCE = 60;

function blockedTarget(target: EventTarget | null, region: HTMLElement): boolean {
  if (!(target instanceof Element)) return true;
  if (target.closest("input, textarea, select, [contenteditable], video[controls], [role=dialog], [role=slider]")) return true;
  for (let el: Element | null = target; el && el !== region; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

export function useHomePullRefresh(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  refresh: () => void,
) {
  useEffect(() => {
    const region = ref.current;
    if (!enabled || !region) return;
    let start: { id: number; x: number; y: number; claimed: boolean } | null = null;
    const atTop = () => (document.scrollingElement?.scrollTop ?? window.scrollY) <= 1;
    const clear = () => { start = null; };

    function onStart(e: TouchEvent) {
      clear();
      if (e.touches.length !== 1 || !atTop() || isPageScrollLocked() || blockedTarget(e.target, region!)) return;
      const t = e.touches[0];
      start = { id: t.identifier, x: t.clientX, y: t.clientY, claimed: false };
    }

    function onMove(e: TouchEvent) {
      if (!start) return;
      const t = e.touches[0];
      if (e.touches.length !== 1 || t.identifier !== start.id || !atTop() || isPageScrollLocked() || e.defaultPrevented) {
        clear();
        return;
      }
      const dx = Math.abs(t.clientX - start.x);
      const dy = t.clientY - start.y;
      if (!start.claimed) {
        if (dx < DIRECTION_SLOP && Math.abs(dy) < DIRECTION_SLOP) return;
        if (dy <= dx * 1.5) { clear(); return; }
        // WebKit can own the overscroll and deliver a non-cancelable move.
        // It is still a valid pull if it ends at the top past the threshold.
        start.claimed = true;
      }
      if (e.cancelable) e.preventDefault();
    }

    function onEnd(e: TouchEvent) {
      const gesture = start;
      clear();
      const t = e.changedTouches[0];
      if (!gesture?.claimed || e.touches.length || !t || t.identifier !== gesture.id || !atTop() || isPageScrollLocked()) return;
      const dy = t.clientY - gesture.y;
      if (dy >= REFRESH_DISTANCE && dy > Math.abs(t.clientX - gesture.x) * 1.5) refresh();
    }

    region.addEventListener("touchstart", onStart, { passive: true });
    region.addEventListener("touchmove", onMove, { passive: false });
    region.addEventListener("touchend", onEnd, { passive: true });
    region.addEventListener("touchcancel", clear, { passive: true });
    return () => {
      region.removeEventListener("touchstart", onStart);
      region.removeEventListener("touchmove", onMove);
      region.removeEventListener("touchend", onEnd);
      region.removeEventListener("touchcancel", clear);
    };
  }, [ref, enabled, refresh]);
}
