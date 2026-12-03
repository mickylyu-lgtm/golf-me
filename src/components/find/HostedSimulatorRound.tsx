import { SimulatorMatchPanel, SimulatorRoundHost, SimulatorVibeBadge } from "./SimulatorRoundMeta";
import { roundDetailBadgesClass, roundDetailCaptionClass, roundDetailGroupHeadingClass, roundDetailInfoGridClass, roundDetailLayoutClass, roundDetailPanelClass } from "../golfcall/RoundDetailStyle";
import { Badge } from "../ui/Badge";
import { SimulatorBayPrice } from "./SimulatorBayPrice";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ClipboardList, ExternalLink, MapPin, Users, Wallet } from "lucide-react";
import { simulatorVenues } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import { joinSimulatorRound, type SimulatorRecoveryLabel, type SimulatorSession } from "../../lib/simulatorSessions";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { RoundTypeLabel, ViewRoundText, roundPreviewActionClass, roundPreviewBodyClass, roundPreviewClass, roundPreviewDateClass, roundPreviewTitleClass } from "../golfcall/RoundPreviewStyle";

export function HostedSimulatorRound({ api, row, actorId, onCancelled, onChanged, detail = false }: {
  api: SimulatorApi;
  row: SimulatorSession;
  actorId?: string;
  detail?: boolean;
  onChanged?: () => void;
  onCancelled: (id: string) => void;
}) {
  const { t, locale } = useLocale();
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
  const title = venue ? `${venue.name} · ${venue.area}` : t("simulator.session");
  const address = venue && <p className="flex items-start gap-1.5 text-sm leading-relaxed text-slate-500">
    <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden /><span className="break-words">{venue.address}</span>
  </p>;
  const openSpots = row.capacity - occupied;
  return (
    <>
      {detail ? <article data-session-id={row.id} className={roundDetailLayoutClass}>
        <figure className="overflow-hidden rounded-2xl border border-slate-200">
          <img src={venue?.interiorPhoto?.src ?? "/simulators/indoor-golf-example-1080.jpg"}
            alt={venue?.interiorPhoto ? title : t("simulator.examplePhoto")}
            width={1080} height={720} decoding="async" className="aspect-[2/1] w-full object-cover" />
          {venue?.interiorPhoto?.credit && <figcaption className="px-3 py-1.5 text-right text-xs text-slate-500">
            {venue.interiorPhoto.credit}
          </figcaption>}
        </figure>
        <header>
          <div className={roundDetailBadgesClass}>
            <Badge tone={full ? "slate" : openSpots === 1 ? "sun" : "fairway"}>
              {full ? t("golfCallDetail.full") : openSpots === 1 ? t("golfCallDetail.oneSpotLeft")
                : t("golfCallCard.spotsRemainingPlural", { count: openSpots })}
            </Badge>
            <RoundTypeLabel simulator />
          </div>
          <h1 className="mb-1 break-words text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {address}
        </header>
        {venue && <SimulatorMatchPanel row={row} venue={venue} detail />}
        <div className={roundDetailInfoGridClass}>
          <section className={roundDetailPanelClass}>
            <p className={roundDetailCaptionClass}><CalendarDays size={12} className="shrink-0" aria-hidden />{t("golfCallDetail.when")}</p>
            <p className="mt-1 font-bold text-slate-800">{day}</p>
            <p className="text-sm text-slate-500">{time}</p>
            <p className="mt-1 text-xs text-slate-500">{t("simulator.minutes",{count:row.duration_minutes})}</p>
          </section>
          <section className={roundDetailPanelClass + " flex min-w-0 flex-col"}>
            <p className={roundDetailCaptionClass}><Wallet size={12} className="shrink-0" aria-hidden />{t("golfCallDetail.estimatedPrice")}</p>
            {row.bay_total_minor != null && venue
              ? <div className="flex flex-1 items-center py-1">
                  <SimulatorBayPrice totalMinor={row.bay_total_minor} occupied={row.occupied} city={venue.city} prominent />
                </div>
              : <p className="mt-1 font-bold text-slate-800">{t("golfCallDetail.priceNotProvided")}</p>}
          </section>
        </div>
        <section className={roundDetailPanelClass} aria-label={t("booking.label")}>
          <p className={roundDetailCaptionClass}><ClipboardList size={12} aria-hidden />{t("booking.label")}</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">{t("booking.notProvided")}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{t("simulator.disclaimer")}</p>
          {venue && <a href={venue.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-fairway-800 underline">
            {t("simulator.venue")}<ExternalLink size={13} aria-hidden />
          </a>}
        </section>
        {row.vibe && <div className={roundDetailBadgesClass}><SimulatorVibeBadge row={row} /></div>}
        <section>
          <h2 className={roundDetailGroupHeadingClass}><Users size={15} className="text-slate-400" aria-hidden />{t("golfCallDetail.foursome", {joined:occupied,total:row.capacity})}</h2>
          <SimulatorRoundHost row={row} detail />
          {!row.is_host && joined && <p className="rounded-xl border border-slate-100 bg-white p-3 text-sm font-semibold text-slate-800">
            {t("golfCallCard.youreIn")}
          </p>}
        </section>
        {failed && <p role="alert" className="text-sm text-red-700">{t("simulator.retry")}</p>}
        {notice && <p className="text-sm text-fairway-700" role="status">{notice}</p>}
        {row.is_host ? (
          <Button size="lg" fullWidth variant="danger" onClick={() => { setFailed(false); setConfirming(true); }}>
            {t("simulator.cancel")}
          </Button>
        ) : (
          <Button size="lg" fullWidth variant={joined ? "outline" : "primary"} disabled={joining || (!joined && full)} onClick={() => void changeMembership()}>
            {t(joined ? "simulator.leave" : full ? "simulator.full" : "golfCallDetail.joinRound")}
          </Button>
        )}
      </article> : <article className={roundPreviewClass + " w-full"} data-session-id={row.id}>
        <div className={roundPreviewBodyClass}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={roundPreviewDateClass}>{day} · {time}</span>
            <RoundTypeLabel simulator />
            <SimulatorVibeBadge row={row} />
          </div>
          <h3 className={roundPreviewTitleClass}>{title}</h3>
          {address}
          <div className="mt-1 flex flex-wrap justify-between gap-2 border-t border-fairway-900/10 pt-2.5 text-xs">
            <p className="font-bold text-fairway-800">{t("simulator.occupancy",{occupied,capacity:row.capacity})}</p>
            <p className="font-semibold text-slate-700">{t("simulator.minutes",{count:row.duration_minutes})}</p>
          </div>
          <SimulatorBayPrice totalMinor={row.bay_total_minor} occupied={row.occupied} city={venue?.city} />
          <SimulatorRoundHost row={row} />
          {venue && <SimulatorMatchPanel row={row} venue={venue} />}
          {venue && <Link className={roundPreviewActionClass} to={`/golf-calls/simulator/${venue.city}/${encodeURIComponent(row.id)}`}>
            <ViewRoundText />
          </Link>}
        </div>
      </article>}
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
