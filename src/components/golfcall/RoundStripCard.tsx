import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import type { GolfCall } from "../../types";
import { useData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { useLocale } from "../../i18n/LocaleContext";
import { Avatar } from "../ui/Avatar";
import { courseTileSource } from "../../lib/courseImagery";
import { FittedSatelliteTiles } from "../courses/SatelliteTiles";
import { SatelliteAttribution } from "../courses/CourseThumb";
import { POINT_THUMB_ZOOM } from "../../../supabase/functions/_shared/courseBounds.ts";
import { GenericCourseIllustration } from "../courses/CourseHero";

import { matchHandpickedCourse } from "../../lib/handpickedCourses";
import { bookingStatusView } from "../../lib/bookingStatus";
import { formatDate, formatMoney } from "../../lib/format";
import { roundedMiles } from "../../lib/geo";
import { formatRoundTimeLabel } from "../../lib/roundDisplayTime";
import { RoundTypeLabel, ViewRoundText, roundPreviewActionClass, roundPreviewBodyClass, roundPreviewClass, roundPreviewDateClass, roundPreviewTitleClass } from "./RoundPreviewStyle";
import { RoundShareButton } from "./RoundShareButton";

// View round preserves the existing detail/confirmation
// flow. No joining, booking, location inference or new image API requests.
export function RoundStripCard({ call, layout = "strip" }: { call: GolfCall; layout?: "strip" | "list" }) {
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  const { currentUser, getGolfer } = useData();
  const { isDemo } = useAuth();
  const host = getGolfer(call.hostId);
  const course = matchHandpickedCourse(call.course);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const photo = course?.roundPhoto;
  const imageUrl = [photo?.url, course?.heroImageUrl].find((url) => url && !failedImages.includes(url));
  const showImage = Boolean(imageUrl);
  const showingPhoto = Boolean(photo && imageUrl === photo.url);
  const imageCredit = showingPhoto ? photo!.credit : course?.heroImageCredit;
  // Only stored public course coordinates, never viewer/host location or a
  // guessed geocode. Existing tile component retains lazy loading and budget.
  const lat = call.courseLat;
  const lng = call.courseLng;
  const hasCoords = typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const tileSource = hasCoords ? courseTileSource({ lat, lng }) : null;
  const tileKey = `${tileSource?.id}:${lat}:${lng}`;
  const [failedTiles, setFailedTiles] = useState<string | null>(null);
  const showTiles = !showImage && hasCoords && tileSource !== null && failedTiles !== tileKey;
  const booking = bookingStatusView(call);
  const openSpots = Math.max(0, call.totalSpots - call.joinedGolferIds.length);
  const participants = [...new Set(call.joinedGolferIds)].filter((id) => id !== call.hostId).map(getGolfer).filter((g) => Boolean(g));
  const canShare = !isDemo && call.hostId === currentUser.id && call.status !== "completed" && call.status !== "cancelled";
  const price = call.estimatedPricePerPerson !== null && Number.isFinite(call.estimatedPricePerPerson) && call.estimatedPricePerPerson >= 0 ? formatMoney(call.estimatedPricePerPerson) : null;
  return (
    <article className={`${roundPreviewClass} ${layout === "strip" ? "w-[calc(100vw-3rem)] max-w-sm shrink-0 snap-start sm:w-80" : "w-full"}`}>
      <button
        type="button"
        onClick={() => navigate(`/golf-calls/${call.id}`)}
        className="flex flex-1 flex-col rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fairway-400"
      >
        <span className="relative block aspect-[2/1] w-full overflow-hidden bg-fairway-50">
          <span className="absolute inset-0" aria-hidden="true">
            <GenericCourseIllustration />
            {showImage ? <img src={imageUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailedImages((failed) => [...failed, imageUrl!])} /> : showTiles && tileSource ? <FittedSatelliteTiles key={tileKey} source={tileSource} lat={lat!} lng={lng!} fallbackZoom={POINT_THUMB_ZOOM} onError={() => setFailedTiles(tileKey)} /> : null}
          </span>
          {((showImage && !showingPhoto && course?.heroImageKind === "satellite") || showTiles) && <span className="absolute left-3 top-3 rounded-md bg-brand-forest px-2 py-1 text-[11px] font-semibold text-white">{t("courseImage.satellite")}</span>}
        </span>
        <span className={roundPreviewBodyClass}>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className={roundPreviewDateClass}>{formatDate(call.dateISO, locale, t)} · {formatRoundTimeLabel(call.timeLabel, locale)}</span><RoundTypeLabel /></span>
          <span className={roundPreviewTitleClass}>{call.course}</span>
          <span className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
            <MapPin size={13} className="mt-0.5 shrink-0" aria-hidden />
            <span className="break-words">{[call.areaLabel, call.distanceMiles !== undefined ? t("golfCallCard.miAway", { miles: roundedMiles(call.distanceMiles) }) : null, `${call.holes} ${t("host.holes").toLocaleLowerCase(locale)}`].filter(Boolean).join(" · ")}</span>
          </span>
          {booking.visible && <span className="self-start rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">{t(booking.labelKey)}</span>}
          <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-fairway-900/10 pt-2.5">
            <span className="text-xs font-bold text-fairway-800">{t(openSpots === 1 ? "golfCallCard.spotsRemainingSingular" : "golfCallCard.spotsRemainingPlural", { count: openSpots })}</span>
            {price && <span className="text-xs font-semibold text-slate-700">{t("golfCallDetail.pricePerPerson", { price: `~${price}` })}</span>}
          </span>
          {(host || participants.length > 0) && <span className="flex items-center gap-2">
            <span className="flex shrink-0 -space-x-2">
              {host && <Avatar golfer={host} size="xs" showVerified={false} />}
              {participants.slice(0, 2).map((golfer) => golfer && <Avatar key={golfer.id} golfer={golfer} size="xs" showVerified={false} />)}
            </span>
            <span className="min-w-0 text-xs leading-relaxed">
              {host && <span className="block break-words text-slate-500">{call.hostId === currentUser.id ? t("golfCallCard.hostedByYou") : t("golfCallCard.hostedBy", { name: host.name })}</span>}
            </span>
          </span>}
          <span className={roundPreviewActionClass}>
            <ViewRoundText />
          </span>
        </span>
      </button>
      {canShare && <div className="px-3.5 pb-3.5"><RoundShareButton call={call} /></div>}
      {showTiles && <div className="px-3.5 pb-3"><SatelliteAttribution /></div>}
      {showImage && imageCredit && <p className="px-4 pb-3 text-[10px] leading-tight text-slate-600">
        {imageCredit}
      </p>}
      {showingPhoto && photo && <p className="px-4 pb-3 text-[10px] text-slate-600">
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">Wikimedia Commons</a>
        {" · "}<a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">CC BY-SA 4.0</a>
      </p>}
    </article>
  );
}
