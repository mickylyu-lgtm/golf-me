import { useCallback, useEffect, useState } from "react";
import { simulatorVenues, type SimulatorCity } from "../data/simulatorVenues";
import type { SimulatorApi } from "./simulatorApiContext";
import type { SimulatorSession } from "./simulatorSessions";

const cities = [...new Set(simulatorVenues.map((venue) => venue.city))];

export function useHostedSimulators(api: SimulatorApi | null, city: SimulatorCity | undefined) {
  const [snapshot, setSnapshot] = useState<{
    api: SimulatorApi;
    city: SimulatorCity | undefined;
    rows: SimulatorSession[];
    failed: boolean;
  } | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((n) => n + 1), []);
  const [removed, setRemoved] = useState<{ api: SimulatorApi; ids: Set<string> } | null>(null);
  const remove = useCallback((id: string) => {
    if (!api) return;
    setRemoved((prev) => ({ api, ids: new Set([...(prev?.api === api ? prev.ids : []), id]) }));
    refresh();
  }, [api, refresh]);

  useEffect(() => {
    if (!api) return;
    let current = true;
    void Promise.allSettled(cities.map((city) => api.list(city))).then((results) => {
      if (!current) return;
      const rows = new Map<string, SimulatorSession>();
      let failed = false;
      for (const [index, result] of results.entries()) {
        if (result.status === "rejected" || !Array.isArray(result.value)) {
          failed = true;
          continue;
        }
        for (const row of result.value) {
          if (typeof row?.is_host !== "boolean" || !Number.isFinite(Date.parse(row.starts_at))) continue;
          if (row.is_host || cities[index] === city) rows.set(row.id, row);
        }
      }
      setSnapshot({ api, city, rows: [...rows.values()], failed });
    });
    return () => { current = false; };
  }, [api, city, version]);

  const own = api && snapshot?.api === api && snapshot.city === city ? snapshot : null;
  return {
    rows: own?.rows.filter((row) => removed?.api !== api || !removed.ids.has(row.id)) ?? [],
    loading: api !== null && own === null,
    failed: own?.failed ?? false,
    refresh,
    remove,
  };
}
