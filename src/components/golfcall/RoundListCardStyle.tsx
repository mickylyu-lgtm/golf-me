import type { ReactNode } from "react";
import { CLICKABLE_CARD_CLASS } from "../ui/cardStyles";

export const roundListCardClass = `flex w-full min-w-0 flex-col gap-3 p-4 text-left ${CLICKABLE_CARD_CLASS}`;
export const roundListTitleClass = "break-words text-base font-bold text-slate-900";
export const roundListMetaClass = "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-slate-500";
export const roundListBadgeRowClass = "flex flex-wrap items-center gap-1.5";

export function RoundListFooter({ children, action }: { children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
      <div className="min-w-0">{children}</div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}
