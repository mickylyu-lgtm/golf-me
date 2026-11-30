import { useCallback, useEffect, useState } from "react";
import type { SimulatorCity } from "../data/simulatorVenues";
import type { SimulatorApi } from "./simulatorApiContext";
import type { SimulatorSession } from "./simulatorSessions";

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
    // One request for hosted rows regardless of market, plus the selected
    // market's discovery listings. Expanding the catalog adds no fan-out.
    void Promise.allSettled([api.listHosted(), city ? api.list(city) : Promise.resolve([])]).then((results) => {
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
          if (index !== 0 || row.is_host) rows.set(row.id, row);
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
