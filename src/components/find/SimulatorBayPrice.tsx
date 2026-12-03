import { useLayoutEffect, useRef } from "react";
import { simulatorBayPriceParts } from "../../lib/simulatorPrice";
import type { SimulatorCity } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";

export function SimulatorBayPrice({ totalMinor, occupied, city, prominent = false }: {
  totalMinor?: number | null;
  occupied: number;
  city?: SimulatorCity;
  prominent?: boolean;
}) {
  const { t, locale } = useLocale();
  const price = simulatorBayPriceParts(totalMinor, occupied, city, locale);
  const label = price ? t("simulator.priceEach", { price: price.each }) : "";
  const value = useRef<HTMLSpanElement>(null);
  const outgoing = useRef<HTMLSpanElement>(null);
  const previous = useRef({label, occupied, totalMinor, city, locale});
  useLayoutEffect(() => {
    const prior = previous.current;
    previous.current = {label, occupied, totalMinor, city, locale};
    const ghost = outgoing.current;
    if (!value.current || !ghost || typeof value.current.animate !== "function" || !label || !prior.label || prior.label===label ||
        occupied===prior.occupied || totalMinor!==prior.totalMinor ||
        city!==prior.city || locale!==prior.locale ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const direction = occupied>prior.occupied ? 1 : -1;
    const options = {duration:280,easing:"cubic-bezier(.2,.75,.25,1)"};
    ghost.textContent = prior.label;
    const old = ghost.animate([
      {transform:"translateY(0)", opacity:1},
      {transform:"translateY("+(direction * 100)+"%)", opacity:0},
    ],options);
    const roll = value.current.animate([
      {transform:"translateY("+(-direction * 100)+"%)", opacity:0},
      {transform:"translateY(0)", opacity:1},
    ],options);
    const clear = () => { ghost.textContent = ""; };
    old.onfinish = clear;
    return () => { old.cancel(); roll.cancel(); clear(); };
  }, [label, occupied, totalMinor, city, locale]);
  if (!price) return null;
  return <div role="status" aria-live="polite" aria-atomic="true" data-simulator-price
    className={prominent ? "w-full text-center text-[clamp(1rem,5.4vw,1.5rem)] leading-tight" : "text-sm"}>
    {!prominent && <span className="sr-only">{t("golfCallDetail.estimatedPrice")}: </span>}
    <p className="relative overflow-hidden font-bold text-fairway-800 tabular-nums">
      <span ref={value} className="inline-block">{label}</span>
      <span ref={outgoing} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 opacity-0" />
    </p>
  </div>;
}
