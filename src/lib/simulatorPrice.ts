import { simulatorMetro, type SimulatorCity } from "../data/simulatorVenues.ts";

export const SIMULATOR_BAY_PRICE_MAX_MINOR = 1_000_000;
export const simulatorCurrency = (city: SimulatorCity) => simulatorMetro[city]?.currency;

export function parseSimulatorBayPrice(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const match = /^([0-9]{1,5})(?:[.,]([0-9]{1,2}))?$/.exec(cleaned);
  if (!match) throw new Error("invalid_bay_price");
  const minor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2,"0"));
  if (minor > SIMULATOR_BAY_PRICE_MAX_MINOR) throw new Error("invalid_bay_price");
  return minor;
}

export function simulatorBayPriceParts(totalMinor: number | null | undefined, occupied: number, city: SimulatorCity | undefined, locale: string) {
  if (totalMinor == null || !Number.isInteger(totalMinor) || totalMinor < 0 || totalMinor > SIMULATOR_BAY_PRICE_MAX_MINOR ||
      !city || !Object.hasOwn(simulatorMetro,city) || !Number.isInteger(occupied) || occupied < 1 || occupied > 6) return null;
  const money = (minor: number) => new Intl.NumberFormat(locale, {
    style:"currency", currency:simulatorCurrency(city), currencyDisplay:"symbol",
    minimumFractionDigits:minor % 100 === 0 ? 0 : 2, maximumFractionDigits:2,
  }).format(minor / 100);
  return { total:money(totalMinor), each:money(Math.round(totalMinor / occupied)) };
}
