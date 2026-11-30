import { simulatorBayPriceParts } from "../../lib/simulatorPrice";
import type { SimulatorCity } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";

export function SimulatorBayPrice({ totalMinor, capacity, city }: {
  totalMinor?: number | null;
  capacity: number;
  city?: SimulatorCity;
}) {
  const { t, locale } = useLocale();
  const price = simulatorBayPriceParts(totalMinor, capacity, city, locale);
  if (!price) return null;
  return <div className="space-y-0.5 text-xs text-slate-600">
    <p className="font-bold text-fairway-800">{t("simulator.priceEach", { price:price.each, count:capacity })}</p>
    <p>{t("simulator.priceTotal", { price:price.total })}</p>
  </div>;
}
