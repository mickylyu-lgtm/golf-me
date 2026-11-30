import { SimulatorBayPrice } from "./SimulatorBayPrice";
import type { ReactNode } from "react";
import { simulatorVenues } from "../../data/simulatorVenues";
import { useLocale } from "../../i18n/LocaleContext";
import { isSimulatorRecoveryLabel, type SimulatorSession } from "../../lib/simulatorSessions";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import { SimulatorRecoveryCode } from "./SimulatorRecoveryCode";
import { simulatorLabelText } from "./SimulatorLabelSelect";

export function SimulatorSessionCard({ row, api, actions }: {
  row: SimulatorSession;
  api: SimulatorApi;
  actions: ReactNode;
}) {
  const { t, locale } = useLocale();
  const venue = simulatorVenues.find((item) => item.id === row.venue_id);
  const date = new Intl.DateTimeFormat(locale, { timeZone: venue?.timezone ?? "UTC", dateStyle: "medium", timeStyle: "short" });
  return (
    <article className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" data-session-id={row.id}>
      <div>
        <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">{t("simulator.category")}</span>
        <h3 className="mt-2 font-bold">{venue ? `${venue.name} · ${venue.area}` : t("simulator.session")}</h3>
        <p>{date.format(new Date(row.starts_at))} · {t("simulator.minutes", { count: row.duration_minutes })}</p>
        <p>{t("simulator.occupancy", { occupied: row.occupied, capacity: row.capacity })}</p>
          <SimulatorBayPrice totalMinor={row.bay_total_minor} capacity={row.capacity} city={venue?.city} />
        {actions}
        {(row.joined || row.is_host) && <SimulatorSessionRecovery row={row} api={api} />}
      </div>
    </article>
  );
}

export function SimulatorSessionRecovery({row, api}: {row: SimulatorSession; api: SimulatorApi}) {
  const {t} = useLocale();
  return (
    <details className="mt-3 text-sm text-slate-600">
      <summary className="cursor-pointer font-medium">{t("simulator.manageThisSession")}</summary>
      {isSimulatorRecoveryLabel(row.own_recovery_label) && <p className="mt-2">{t("simulator.labelReminder", { label: simulatorLabelText(row.own_recovery_label, t) })}</p>}
      <SimulatorRecoveryCode api={api} sessionId={row.id} />
    </details>
  );
}
