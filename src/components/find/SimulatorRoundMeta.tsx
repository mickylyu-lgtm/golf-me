import { Link } from "react-router-dom";
import { useData } from "../../context/DataContext";
import type { SimulatorVenue } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import { vibeLabel } from "../../lib/enumLabels";
import { formatDate } from "../../lib/format";
import { roundedMiles } from "../../lib/geo";
import { matchTier, TIER_FOR_YOU_KEYS, type MatchFactor } from "../../lib/matchReasons";
import { simulatorMatch } from "../../lib/simulatorMatch";
import type { SimulatorSession } from "../../lib/simulatorSessions";
import { VIBE_TONE } from "../../lib/theme";
import { MatchReasons } from "../golfer/MatchReasons";
import { Avatar } from "../ui/Avatar";
import { Badge } from "../ui/Badge";

export function SimulatorVibeBadge({row}:{row:SimulatorSession}) {
  const {t}=useLocale();
  if (!row.vibe || !Object.hasOwn(VIBE_TONE,row.vibe)) return null;
  return <Badge tone={VIBE_TONE[row.vibe]}>{vibeLabel(row.vibe,t)}</Badge>;
}

export function SimulatorRoundHost({row, detail=false}:{row:SimulatorSession;detail?:boolean}) {
  const {t}=useLocale();
  const host=row.host;
  if (!host) return row.is_host ? <p className="text-xs text-slate-500">{t("golfCallCard.hostedByYou")}</p> : null;
  const label=detail ? host.name : row.is_host ? t("golfCallCard.hostedByYou") : t("golfCallCard.hostedBy",{name:host.name});
  return <Link to={row.is_host?"/profile":"/golfer/"+encodeURIComponent(host.id)}
    className={detail?"flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 hover:border-fairway-200":"flex min-w-0 items-center gap-1.5 hover:underline"}>
    <span className="shrink-0"><Avatar size={detail?"sm":"xs"} showVerified={false} golfer={{
      avatarColor:host.avatar_color??"from-fairway-500 to-fairway-700",
      avatarInitials:host.avatar_initials||host.name.slice(0,2).toUpperCase(),
      photoUrl:host.photo_url??undefined,
      verification:{phoneVerified:false,emailVerified:false,verifiedGolfer:false},
    }} /></span>
    <span className="min-w-0">
      <span className={detail?"block break-words text-sm font-semibold text-slate-800":"block truncate text-xs text-slate-600"}>
        {label}{detail && <span className="ml-1.5 text-xs font-medium text-sun-600">{t("golfCallDetail.hostTag")}</span>}
      </span>
      <span className="block text-xs text-slate-500">
        {host.handicap==null?t("golfCallDetail.noHandicapYet"):t("golfCallDetail.handicapValue",{handicap:host.handicap})}
      </span>
    </span>
  </Link>;
}

export function SimulatorMatchPanel({row,venue,detail=false}:{row:SimulatorSession;venue:SimulatorVenue;detail?:boolean}) {
  const {currentUser}=useData();
  const {t,locale}=useLocale();
  const match=simulatorMatch(currentUser,row,venue);
  if (!match) return null;
  const tier=matchTier(match.overall);
  const reasons:MatchFactor[]=match.signals.map(({key,score})=>{
    const positive=score>=70;
    const text=key==="distance" && match.distance!==undefined ? t("matchReason.milesAway",{miles:roundedMiles(match.distance)})
      : key==="skill" ? t(positive?"matchReason.golferSimilarHandicap":"matchReason.differentSkill")
      : key==="vibe" ? t(positive?"matchReason.golferSameVibe":"matchReason.differentVibe")
      : positive && match.venueDay ? t("matchReason.availableOn",{day:formatDate(match.venueDay,locale,t)})
      : t("matchReason.outsideFreeTime");
    return {key,score,positive,text};
  });
  return <div className={detail?"rounded-2xl bg-fairway-50/70 p-4":"hidden rounded-xl bg-fairway-50/70 p-2.5 sm:block"}>
    <p className="flex items-center gap-1.5 text-sm font-bold text-fairway-800"><span aria-hidden>{tier.emoji}</span> {t(TIER_FOR_YOU_KEYS[tier.tier])}</p>
    <MatchReasons reasons={reasons} className="mt-1.5" />
  </div>;
}
