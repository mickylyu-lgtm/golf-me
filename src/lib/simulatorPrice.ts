import type { SimulatorCity } from "../data/simulatorVenues";

export const SIMULATOR_BAY_PRICE_MAX_MINOR = 1_000_000;
const currencies = { nyc:"USD", hk:"HKD", london:"GBP", manchester:"GBP", edinburgh:"GBP" } as const satisfies Record<SimulatorCity,string>;
export const simulatorCurrency = (city: SimulatorCity) => currencies[city];

export function parseSimulatorBayPrice(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const match = /^([0-9]{1,5})(?:[.,]([0-9]{1,2}))?$/.exec(cleaned);
  if (!match) throw new Error("invalid_bay_price");
  const minor = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2,"0"));
  if (minor > SIMULATOR_BAY_PRICE_MAX_MINOR) throw new Error("invalid_bay_price");
  return minor;
}

export function simulatorBayPriceParts(totalMinor: number | null | undefined, capacity: number, city: SimulatorCity | undefined, locale: string) {
  if (totalMinor == null || !Number.isInteger(totalMinor) || totalMinor < 0 || totalMinor > SIMULATOR_BAY_PRICE_MAX_MINOR ||
      !city || !Object.hasOwn(currencies,city) || !Number.isInteger(capacity) || capacity < 2 || capacity > 6) return null;
  const formatter = new Intl.NumberFormat(locale, { style:"currency", currency:simulatorCurrency(city), currencyDisplay:"code" });
  return { total:formatter.format(totalMinor / 100), each:formatter.format(totalMinor / 100 / capacity) };
}
