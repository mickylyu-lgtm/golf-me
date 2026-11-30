import { useState } from "react";
import { Monitor } from "lucide-react";
import { useLocale } from "../../i18n/LocaleContext";

const examplePhoto = "/simulators/indoor-golf-example-1080.jpg";
const photoCredit = "https://www.pexels.com/photo/indoor-golf-simulator-room-in-mississauga-31212256/";

/** Match the outdoor round banner's size and credit treatment. The example
 * intentionally does not identify the booked venue or imply an endorsement. */
export function SimulatorRoundBanner({ flush = false }: { flush?: boolean }) {
  const { t } = useLocale();
  const [failed, setFailed] = useState(false);
  return (
    <figure className={`overflow-hidden bg-fairway-50 ${flush ? "" : "rounded-2xl border border-slate-100"}`} data-testid="simulator-round-banner">
      <div className={`relative w-full ${flush ? "aspect-[2/1]" : "h-32 sm:h-40"}`}>
        {failed ? (
          <div aria-hidden="true" className="grid h-full place-items-center bg-gradient-to-br from-violet-50 via-fairway-50 to-fairway-100 text-fairway-700">
            <Monitor size={38} strokeWidth={1.5} />
          </div>
        ) : (
          <>
            <img src={examplePhoto} alt="" width={1080} height={720} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover object-[50%_56%]" />
            <span className="absolute left-3 top-3 rounded-md bg-brand-forest px-2 py-1 text-[11px] font-semibold text-white">
              {t("simulator.examplePhoto")}
            </span>
          </>
        )}
      </div>
      {!failed && (
        <figcaption className="bg-white px-3 py-1 text-right text-[10px] text-slate-500">
          <a href={photoCredit} target="_blank" rel="noopener noreferrer" className="underline decoration-slate-300 underline-offset-2">SwingZone / Pexels</a>
        </figcaption>
      )}
    </figure>
  );
}
