import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSimulatorBayPrice, simulatorBayPriceParts, simulatorCurrency } from "../src/lib/simulatorPrice.ts";
import { createSimulatorSessions, simulatorRpcAllowed } from "../src/lib/simulatorSessions.ts";

test("optional bay quotes use integer minor units; zero is distinct from missing", () => {
  assert.equal(parseSimulatorBayPrice("  "), null);
  assert.equal(parseSimulatorBayPrice("0"), 0);
  assert.equal(parseSimulatorBayPrice(" 120,5 "), 12050);
  assert.equal(parseSimulatorBayPrice("120.59"), 12059);
  assert.equal(parseSimulatorBayPrice("10000.00"), 1000000);
  for (const input of ["-1", "3.141", "10000.01", "1e2", "1,000", "$22", "1,234.50"]) assert.throws(() => parseSimulatorBayPrice(input), /invalid_bay_price/);
});

test("estimate the split from current players in the venue currency", () => {
  assert.deepEqual(simulatorBayPriceParts(12000, 4, "nyc", "en-US"), {total:"USD 120.00",each:"USD 30.00"});
  assert.match(simulatorBayPriceParts(10000, 3, "hk", "en-US")!.each, /HKD\s*33\.33/);
  assert.equal(simulatorCurrency("edinburgh"), "GBP");
  assert.equal(simulatorCurrency("los-angeles"), "USD");
  assert.equal(simulatorCurrency("toronto"), "CAD");
  assert.equal(simulatorCurrency("sydney"), "AUD");
  assert.equal(simulatorCurrency("dubai"), "AED");
  assert.equal(simulatorCurrency("singapore"), "SGD");
  assert.equal(simulatorBayPriceParts(12000, 1, "nyc", "en-US")!.each, "USD 120.00");
  assert.equal(simulatorBayPriceParts(12000, 2, "nyc", "en-US")!.each, "USD 60.00");
  assert.equal(simulatorBayPriceParts(12000, 3, "nyc", "en-US")!.each, "USD 40.00");
  assert.equal(simulatorBayPriceParts(1, 2, "nyc", "en-US")!.each, "USD 0.01");
  assert.equal(simulatorBayPriceParts(12000, 0, "nyc", "en-US"), null);
  assert.equal(simulatorBayPriceParts(null, 4, "nyc", "en-US"), null);
  assert.equal(simulatorBayPriceParts(0, 4, "unknown" as never, "en-US"), null);
});

test("priced client posts null or an integer, and keeps the established eligibility probe", async () => {
  const calls: Array<[string, Record<string,unknown>]> = [];
  const api = createSimulatorSessions(async (name,args) => { calls.push([name,args]); return {data:[],error:null}; },true);
  const d = {requestId:"request", venueId:"flatiron", startsAt:"2026-12-10T17:00:00Z", durationMinutes:60, capacity:4, recoveryLabel:"blue-1"} as const;
  await api.canDiscover();
  await api.list("nyc");
  await api.listHosted();
  await api.create(d);
  await api.create({...d,bayTotalMinor:0});
  assert.deepEqual(calls.map(([name])=>name), ["list_simulator_sessions", "list_simulator_sessions_with_price", "list_simulator_sessions_with_price", "create_simulator_session_with_price", "create_simulator_session_with_price"]);
  assert.deepEqual(calls[2][1], {city:null});
  assert.equal(calls[3][1].bay_total_minor,null);
  assert.equal(calls[4][1].bay_total_minor,0);
  assert.equal(simulatorRpcAllowed("recovery","create_simulator_session_with_price"),false);
  assert.equal(simulatorRpcAllowed("discovery","create_simulator_session_with_price"),true);
});
