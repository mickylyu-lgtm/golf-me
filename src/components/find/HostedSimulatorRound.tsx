import { useRef, useState } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import type { SimulatorApi } from "../../lib/simulatorApiContext";
import type { SimulatorSession } from "../../lib/simulatorSessions";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { SimulatorSessionCard } from "./SimulatorSessionCard";

export function HostedSimulatorRound({ api, row, onCancelled }: {
  api: SimulatorApi;
  row: SimulatorSession;
  onCancelled: (id: string) => void;
}) {
  const { t } = useLocale();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  return (
    <>
      <SimulatorSessionCard api={api} row={row} actions={
        <div className="mt-3 space-y-2">
          {failed && <p role="alert" className="text-sm text-red-700">{t("simulator.retry")}</p>}
          <Button size="sm" variant="outline" onClick={() => { setFailed(false); setConfirming(true); }}>
            {t("simulator.cancel")}
          </Button>
        </div>
      } />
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
