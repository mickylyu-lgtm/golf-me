import { SimulatorBayPrice } from "./SimulatorBayPrice";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { simulatorVenues } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import { joinSimulatorRound, type SimulatorRecoveryLabel, type SimulatorSession } from "../../lib/simulatorSessions";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SimulatorSessionRecovery } from "./SimulatorSessionCard";
import { RoundTypeLabel, ViewRoundText, roundPreviewActionClass, roundPreviewBodyClass, roundPreviewClass, roundPreviewDateClass, roundPreviewTitleClass } from "../golfcall/RoundPreviewStyle";

export function HostedSimulatorRound({ api, row, actorId, onCancelled, onChanged }: {
  api: SimulatorApi;
  row: SimulatorSession;
  actorId?: string;
  onChanged?: () => void;
  onCancelled: (id: string) => void;
}) {
  const { t, locale } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const venue = simulatorVenues.find((item) => item.id === row.venue_id);
  const timeZone = venue?.timezone ?? "UTC";
  const starts = new Date(row.starts_at);
  const day = new Intl.DateTimeFormat(locale, {timeZone, weekday:"short", month:"short", day:"numeric"}).format(starts);
  const time = new Intl.DateTimeFormat(locale, {timeZone, hour:"numeric", minute:"2-digit"}).format(starts);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const [membership, setMembership] = useState<{ joined: boolean; occupied: number } | null>(null);
  const [joining, setJoining] = useState(false);
  const [notice, setNotice] = useState("");
  const pendingLabels = useRef(new Map<string, SimulatorRecoveryLabel>());
  const requestScope = useRef({ active: false });
  useLayoutEffect(() => {
    const scope = { active: true };
    requestScope.current = scope;
    pendingLabels.current.clear();
    busy.current = false;
    setMembership(null);
    setJoining(false);
    setNotice("");
    setFailed(false);
    setConfirming(false);
    return () => { scope.active = false; };
  }, [api, actorId, row.id]);
  useEffect(() => {
    if (membership?.joined === row.joined) setMembership(null);
  }, [membership, row.joined]);
  // Prefer the server count and labels once the refreshed state reflects the mutation.
  const pendingMembership = membership && row.joined !== membership.joined ? membership : null;
  const joined = pendingMembership?.joined ?? row.joined;
  const occupied = pendingMembership?.occupied ?? row.occupied;
  const full = occupied >= row.capacity;
  async function changeMembership() {
    if (busy.current || (!joined && full)) return;
    const scope = requestScope.current;
    const current = () => scope.active;
    busy.current = true;
    setJoining(true);
    setFailed(false);
    setNotice("");
    try {
      if (joined) await api.leave(row.id);
      else await joinSimulatorRound(api, pendingLabels.current, actorId, row.id, current);
      if (!current()) return;
      setMembership({ joined: !joined, occupied: occupied + (joined ? -1 : 1) });
      setNotice(t(joined ? "simulator.left" : "simulator.joined"));
      onChanged?.();
    } catch (error) {
      if (!current()) return;
      const code = error instanceof Error ? error.message : "";
      setNotice(code === "session_full" ? t("simulator.full") : code === "simulator_open_join_limit" ? t("simulator.joinLimit") : "");
      setFailed(code !== "session_full" && code !== "simulator_open_join_limit");
      onChanged?.();
    } finally {
      if (current()) {
        busy.current = false;
        setJoining(false);
      }
    }
  }
  return (
    <>
      <article className={roundPreviewClass + " w-full"} data-session-id={row.id}>
        <div className={roundPreviewBodyClass}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={roundPreviewDateClass}>{day} · {time}</span>
            <RoundTypeLabel simulator />
          </div>
          <h3 className={roundPreviewTitleClass}>{venue ? `${venue.name} · ${venue.area}` : t("simulator.session")}</h3>
          {venue && <p className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
            <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden />
            <span className="break-words">{venue.address}</span>
          </p>}
          <div className="mt-1 flex flex-wrap justify-between gap-2 border-t border-fairway-900/10 pt-2.5 text-xs">
            <p className="font-bold text-fairway-800">{t("simulator.occupancy",{occupied,capacity:row.capacity})}</p>
            <p className="font-semibold text-slate-700">{t("simulator.minutes",{count:row.duration_minutes})}</p>
          </div>
          <SimulatorBayPrice totalMinor={row.bay_total_minor} capacity={row.capacity} city={venue?.city} />
          {row.is_host && <p className="text-xs text-slate-500">{t("golfCallCard.hostedByYou")}</p>}
          <button type="button" className={roundPreviewActionClass} aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded((open) => !open)}>
            <ViewRoundText />
          </button>
          <div id={detailsId} hidden={!expanded}>
            <p className="my-2 text-xs leading-relaxed text-slate-500">{t("simulator.disclaimer")}</p>
            {failed && <p role="alert" className="mb-2 text-sm text-red-700">{t("simulator.retry")}</p>}
            {notice && <p className="mb-2 text-sm text-fairway-700" role="status">{notice}</p>}
            {row.is_host ? (
              <Button size="sm" variant="outline" onClick={() => { setFailed(false); setConfirming(true); }}>
                {t("simulator.cancel")}
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled={joining || (!joined && full)} onClick={() => void changeMembership()}>
                {t(joined ? "simulator.leave" : full ? "simulator.full" : "simulator.join")}
              </Button>
            )}
            {(row.is_host || (joined && row.joined)) && <SimulatorSessionRecovery api={api} row={row} />}
          </div>
        </div>
      </article>
      {confirming && (
        <ConfirmDialog title={t("simulator.recoveryReviewCancel")} message={t("simulator.confirmCancel")}
          confirmLabel={t("simulator.cancel")} danger onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            if (busy.current) return;
            const scope = requestScope.current;
            busy.current = true;
            try {
              await api.cancel(row.id);
              if (scope.active) onCancelled(row.id);
            } catch {
              if (scope.active) setFailed(true);
            } finally {
              if (scope.active) {
                busy.current = false;
                setConfirming(false);
              }
            }
          }} />
      )}
    </>
  );
}
