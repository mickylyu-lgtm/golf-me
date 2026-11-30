import { ArrowRight } from "lucide-react";
import { useLocale } from "../../i18n/LocaleContext";
import { CLICKABLE_CARD_CLASS } from "../ui/cardStyles";

export const roundPreviewClass = `flex min-w-0 flex-col overflow-hidden ${CLICKABLE_CARD_CLASS}`;
export const roundPreviewBodyClass = "flex w-full flex-1 flex-col gap-2 bg-[#fffdf7] p-4";
export const roundPreviewTitleClass = "break-words text-xl font-bold leading-tight text-brand-forest sm:text-2xl";
export const roundPreviewDateClass = "break-words text-xs font-bold tracking-wide text-fairway-800";
export const roundPreviewActionClass = "mt-1 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-forest px-3 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400";

export function RoundTypeLabel({ simulator = false }: { simulator?: boolean }) {
  const { t } = useLocale();
  return <span className={`self-start rounded-md px-2 py-1 text-[11px] font-semibold ${simulator ? "bg-violet-50 text-violet-700" : "bg-fairway-50 text-fairway-800"}`}>{t(simulator ? "simulator.category" : "simulator.course")}</span>;
}

export function ViewRoundText() {
  const { t } = useLocale();
  return <>{t("chatInbox.viewRound")} <ArrowRight size={14} aria-hidden /></>;
}
