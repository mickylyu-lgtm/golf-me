import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLocale } from "../../i18n/LocaleContext";
import { instagramHandle, instagramProfileUrl } from "../../lib/instagramProfile";
import { supabase } from "../../lib/supabase";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

const rowStyle = "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded py-0.5 text-sm font-medium text-slate-600 hover:text-fairway-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400";

function InstagramIcon() {
  return <svg className="shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>;
}

type Settings = { handle: string; shared: boolean };
const empty: Settings = { handle: "", shared: false };

async function instagramRpc(viewer: string, name: string, args: Record<string, unknown> = {}): Promise<unknown> {
  const { data, error } = await supabase.auth.getSession();
  if (error || data.session?.user.id !== viewer) throw new Error("Not signed in");
  const response = await supabase.rpc(name, args).setHeader("Authorization", "Bearer " + data.session.access_token);
  if (response.error) throw new Error("Instagram unavailable");
  return response.data;
}

function settingsFromResponse(data: unknown): Settings {
  if (data === null) return empty;
  if (typeof data !== "object" || data === null || !("handle" in data) || !("shared" in data)
    || typeof data.handle !== "string" || instagramHandle(data.handle) !== data.handle || typeof data.shared !== "boolean") {
    throw new Error("Invalid settings");
  }
  return { handle: data.handle, shared: data.shared };
}

export function OwnInstagramProfile() {
  const { authUser, isDemo } = useAuth();
  if (!authUser?.id || isDemo) return null;
  return <InstagramEditor key={authUser.id} viewer={authUser.id} />;
}

function InstagramEditor({ viewer }: { viewer: string }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [hasHandle, setHasHandle] = useState(false);
  const [saved, setSaved] = useState<Settings | null>(null);
  const [draft, setDraft] = useState<Settings>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const mutation = useRef(false);
  const loadGeneration = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; loadGeneration.current++; };
  }, []);

  async function edit() {
    const generation = ++loadGeneration.current;
    const current = () => mounted.current && generation === loadGeneration.current;
    setOpen(true);
    setLoading(true);
    setSaved(null);
    setError("");
    try {
      const result = settingsFromResponse(await instagramRpc(viewer, "get_my_instagram_profile_link"));
      if (!current()) return;
      setSaved(result);
      setHasHandle(Boolean(result.handle));
      setDraft(result);
    } catch {
      if (current()) setError(t("instagram.loadFailed"));
    } finally {
      if (current()) setLoading(false);
    }
  }

  async function save(remove: boolean) {
    if (!saved || mutation.current) return;
    const handle = remove ? null : instagramHandle(draft.handle);
    if (!remove && !handle) {
      setError(t("instagram.invalid"));
      return;
    }
    mutation.current = true;
    setBusy(true);
    setError("");
    try {
      await instagramRpc(viewer, "set_my_instagram_profile_link", { p_handle: handle, p_shared: handle !== null && draft.shared });
      if (mounted.current) { setHasHandle(handle !== null); setOpen(false); }
    } catch {
      if (mounted.current) setError(t("instagram.saveFailed"));
    } finally {
      mutation.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={rowStyle + " self-start"} onClick={() => void edit()}>
        <InstagramIcon />{t(hasHandle ? "instagram.edit" : "instagram.add")}
      </button>
      {open && <Modal title={t("instagram.title")} onClose={() => { if (!mutation.current) { loadGeneration.current++; setOpen(false); } }}>
        {loading ? <p role="status" className="text-sm text-slate-600">{t("common.loading")}</p> : saved && (
          <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(false); }}>
            <label className="block text-sm font-semibold text-slate-800">
              {t("instagram.handle")}
              <input type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={31}
                placeholder="@username" value={draft.handle} disabled={busy}
                className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 font-normal"
                onChange={(event) => {
                  const value = event.target.value;
                  setDraft((current) => ({ handle: value, shared: instagramHandle(value) === instagramHandle(current.handle) && current.shared }));
                }} />
            </label>
            <label className="flex items-start gap-2 text-sm font-medium text-slate-800">
              <input type="checkbox" className="mt-0.5 shrink-0 accent-fairway-700" checked={draft.shared}
                disabled={busy || !instagramHandle(draft.handle)}
                onChange={(event) => setDraft({ ...draft, shared: event.target.checked })} />
              <span>{t("instagram.share")}<span className="mt-1 block text-xs font-normal text-slate-600">{t("instagram.help")}</span></span>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || !instagramHandle(draft.handle)}>{t("instagram.save")}</Button>
              {saved.handle && <Button type="button" variant="outline" disabled={busy} onClick={() => void save(true)}>{t("instagram.remove")}</Button>}
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      </Modal>}
    </>
  );
}

export function GolferInstagramProfile({ owner }: { owner: string }) {
  const { authUser, isDemo } = useAuth();
  if (!authUser?.id || isDemo || authUser.id === owner) return null;
  return <InstagramLink key={authUser.id + ":" + owner} viewer={authUser.id} owner={owner} />;
}

function InstagramLink({ viewer, owner }: { viewer: string; owner: string }) {
  const [handle, setHandle] = useState<string | null>(null);
  useEffect(() => {
    let generation = 0;
    const refresh = () => {
      const current = ++generation;
      // Clear the old permission before every recheck, including foregrounding the app.
      setHandle(null);
      void instagramRpc(viewer, "get_played_with_instagram_link", { p_profile_id: owner }).then((data) => {
        if (current === generation && typeof data === "string" && instagramHandle(data) === data) setHandle(data);
      }, () => { /* fail closed */ });
    };
    const visibility = () => {
      if (document.visibilityState === "visible") refresh();
      else { generation++; setHandle(null); }
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      generation++;
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [viewer, owner]);

  const href = handle && instagramProfileUrl(handle);
  return href ? (
    <a className={rowStyle} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Instagram: @${handle}`}>
      <InstagramIcon /><span className="truncate">@{handle}</span>
    </a>
  ) : null;
}
