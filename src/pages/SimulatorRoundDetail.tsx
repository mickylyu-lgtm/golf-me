import { roundDetailBackClass } from "../components/golfcall/RoundDetailStyle";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HostedSimulatorRound } from "../components/find/HostedSimulatorRound";
import { useAuth } from "../context/AuthContext";
import { simulatorVenues, type SimulatorCity } from "../data/simulatorVenues";
import { useLocale } from "../i18n/LocaleContext";
import { findTabPath } from "../lib/findTab";
import { goBack } from "../lib/goBack";
import { useSimulatorApi, type SimulatorApi } from "../lib/simulatorApiContext";
import type { SimulatorSession } from "../lib/simulatorSessions";

export function SimulatorRoundDetail() {
  const { city, id } = useParams();
  const { t } = useLocale();
  const { authUser } = useAuth();
  const api = useSimulatorApi();
  const navigate = useNavigate();
  const back = () => goBack(navigate, findTabPath("rounds"));
  const validCity = simulatorVenues.some((venue) => venue.city === city) ? city as SimulatorCity : null;
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState<{ api: SimulatorApi; id: string; city: SimulatorCity; row?: SimulatorSession; failed?: boolean }>();
  const current = result && result.api === api && result.id === id && result.city === validCity ? result : undefined;

  useEffect(() => {
    if (!api || !id || !validCity) return;
    let active = true;
    let loading = false;
    let timer: number | undefined;
    const refresh = async (initial = false) => {
      if (!active || loading || (!initial && document.hidden)) return;
      loading = true;
      try {
        const rows = await api.list(validCity);
        if (active) setResult({ api, id, city: validCity, row: rows.find((row) => row.id === id) });
      } catch (error) {
        if (!active) return;
        const unavailable = error instanceof Error && ["simulator_unavailable", "authentication_required"].includes(error.message);
        // Don't bounce the whole page for a transient refresh failure.
        if (initial || unavailable) setResult({ api, id, city: validCity, failed: !unavailable });
      } finally {
        loading = false;
      }
    };
    const startPolling = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
      if (!document.hidden) {
        void refresh();
        timer = window.setInterval(() => void refresh(), 2500);
      }
    };
    void refresh(true);
    startPolling();
    document.addEventListener("visibilitychange", startPolling);
    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", startPolling);
    };
  }, [api, id, request, validCity]);

  return (
    <section className="space-y-6">
      <button type="button" onClick={back} className={roundDetailBackClass}>
        <ArrowLeft size={16} aria-hidden />{t("common.back")}
      </button>
      {current?.row && api ? <HostedSimulatorRound detail key={current.row.id}
        api={api} row={current.row} actorId={authUser?.id}
        onCancelled={() => navigate(findTabPath("rounds"), { replace: true })}
        onChanged={() => setRequest((n) => n + 1)} />
      : current?.failed ? <div role="alert" className="space-y-2">
        <p>{t("simulator.retry")}</p>
        <button type="button" className="font-semibold underline" onClick={() => { setResult(undefined); setRequest((n) => n + 1); }}>{t("simulator.refresh")}</button>
      </div>
      : <p role="status">{t(api && validCity && id && !current ? "common.loading" : "simulator.unavailable")}</p>}
    </section>
  );
}
