import { SimulatorMatchPanel, SimulatorRoundHost, SimulatorVibeBadge } from "./SimulatorRoundMeta";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { simulatorVenues } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import { joinSimulatorRound, type SimulatorRecoveryLabel, type SimulatorSession } from "../../lib/simulatorSessions";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import { RoundListFooter, roundListBadgeRowClass, roundListCardClass, roundListMetaClass, roundListTitleClass } from "../golfcall/RoundListCardStyle";
import { RoundTypeLabel } from "../golfcall/RoundPreviewStyle";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SimulatorBayPrice } from "./SimulatorBayPrice";

export function SimulatorRoundListCard({ row, api, actorId }: { row: SimulatorSession; api: SimulatorApi; actorId?: string }) {
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  const venue = simulatorVenues.find((item) => item.id === row.venue_id);
  const starts = new Date(row.starts_at);
  const timeZone = venue?.timezone ?? "UTC";
  const day = new Intl.DateTimeFormat(locale, { timeZone, weekday: "short", month: "short", day: "numeric" }).format(starts);
  const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }).format(starts);
  const open = row.capacity - row.occupied;
  const oneLeft = open === 1;
  const title = venue ? `${venue.name} · ${venue.area}` : t("simulator.session");
  const detailPath = venue ? `/golf-calls/simulator/${venue.city}/${encodeURIComponent(row.id)}` : null;
  const canJoin = Boolean(detailPath && !row.joined && !row.is_host && open > 0);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const scope = useRef({ active: false, busy: false, attempts: new Map<string, SimulatorRecoveryLabel>() });
  useLayoutEffect(() => {
    const current = { active: true, busy: false, attempts: new Map<string, SimulatorRecoveryLabel>() };
    scope.current = current;
    setConfirming(false);
    setError("");
    return () => { current.active = false; };
  }, [api, actorId, row.id]);

  async function confirmJoin() {
    const current = scope.current;
    if (!current.active || current.busy || !detailPath || !canJoin) return;
    current.busy = true;
    try {
      await joinSimulatorRound(api, current.attempts, actorId, row.id, () => current.active);
      if (current.active) navigate(detailPath);
    } catch (failure) {
      if (!current.active) return;
      const code = failure instanceof Error ? failure.message : "";
      setError(t(code === "session_full" ? "simulator.full"
        : code === "simulator_open_join_limit" ? "simulator.joinLimit" : "simulator.retry"));
    } finally {
      current.busy = false;
      if (current.active) setConfirming(false);
    }
  }

  return (
    <article className={`${roundListCardClass} ${oneLeft ? "border-sun-300" : ""}`} data-session-id={row.id}>
      <div>
        <h3 className={roundListTitleClass}>{title}</h3>
        <p className={roundListMetaClass}>
          <span>{day} · {time}</span>
          <span>· {t("simulator.minutes", { count: row.duration_minutes })}</span>
        </p>
        {venue && <p className="break-words text-xs text-slate-500">{venue.address}</p>}
      </div>
      <div className={roundListBadgeRowClass}>
        {oneLeft ? <Badge tone="sun" className="font-bold uppercase tracking-wide">{t("golfCallDetail.oneSpotLeft")}</Badge>
          : open > 1 && <Badge tone="fairway">{t("golfCallCard.spotsRemainingPlural", { count: open })}</Badge>}
        <RoundTypeLabel simulator />
        <SimulatorVibeBadge row={row} />
      </div>
      <SimulatorBayPrice totalMinor={row.bay_total_minor} occupied={row.occupied} city={venue?.city} />
      {venue && <SimulatorMatchPanel row={row} venue={venue} />}
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      <RoundListFooter action={detailPath && (
        <Button type="button" size="sm" icon={<ArrowRight size={13} aria-hidden />} className="flex-row-reverse"
          onClick={() => {
            if (canJoin) {
              setError("");
              setConfirming(true);
            } else {
              navigate(detailPath);
            }
          }}>
          {t(canJoin ? "golfCallDetail.joinRound" : "chatInbox.viewRound")}
        </Button>
      )}>
        <SimulatorRoundHost row={row} />
        {row.joined && <Badge tone="fairway">{t("golfCallCard.youreIn")}</Badge>}
      </RoundListFooter>
      {confirming && canJoin && <ConfirmDialog
        title={t("joinConfirm.title")}
        message={`${title} · ${day} · ${time}. ${t("simulator.disclaimer")}`}
        confirmLabel={t("joinConfirm.confirmJoin")}
        onCancel={() => setConfirming(false)}
        onConfirm={confirmJoin}
      />}
    </article>
  );
}
