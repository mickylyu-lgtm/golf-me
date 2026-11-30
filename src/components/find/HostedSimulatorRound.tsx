import { useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { simulatorVenues } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import type { SimulatorSession } from "../../lib/simulatorSessions";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SimulatorSessionRecovery } from "./SimulatorSessionCard";
import { SimulatorRoundBanner } from "./SimulatorRoundBanner";
import { RoundTypeLabel, ViewRoundText, roundPreviewActionClass, roundPreviewBodyClass, roundPreviewClass, roundPreviewDateClass, roundPreviewTitleClass } from "../golfcall/RoundPreviewStyle";

export function HostedSimulatorRound({ api, row, onCancelled }: {
  api: SimulatorApi;
  row: SimulatorSession;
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
  return (
    <>
      <article className={roundPreviewClass + " w-full"} data-session-id={row.id}>
        <SimulatorRoundBanner flush />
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
            <p className="font-bold text-fairway-800">{t("simulator.occupancy",{occupied:row.occupied,capacity:row.capacity})}</p>
            <p className="font-semibold text-slate-700">{t("simulator.minutes",{count:row.duration_minutes})}</p>
          </div>
          <p className="text-xs text-slate-500">{t("golfCallCard.hostedByYou")}</p>
          <button type="button" className={roundPreviewActionClass} aria-expanded={expanded} aria-controls={detailsId} onClick={() => setExpanded((open) => !open)}>
            <ViewRoundText />
          </button>
          <div id={detailsId} hidden={!expanded}>
            <p className="my-2 text-xs leading-relaxed text-slate-500">{t("simulator.disclaimer")}</p>
            {failed && <p role="alert" className="mb-2 text-sm text-red-700">{t("simulator.retry")}</p>}
            <Button size="sm" variant="outline" onClick={() => { setFailed(false); setConfirming(true); }}>
              {t("simulator.cancel")}
            </Button>
            <SimulatorSessionRecovery api={api} row={row} />
          </div>
        </div>
      </article>
      {confirming && (
        <ConfirmDialog title={t("simulator.recoveryReviewCancel")} message={t("simulator.confirmCancel")}
          confirmLabel={t("simulator.cancel")} danger onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            if (busy.current) return;
            busy.current = true;
            try {
              await api.cancel(row.id);
              onCancelled(row.id);
            } catch {
              setFailed(true);
            } finally {
              busy.current = false;
              setConfirming(false);
            }
          }} />
      )}
    </>
  );
}
