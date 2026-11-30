import { SimulatorMembershipRecovery } from "../components/find/SimulatorMembershipRecovery";
import { useSimulatorApi, useSimulatorDiscoveryVisible } from "../lib/simulatorApiContext";
import { useEffect, useState, type ReactNode } from "react";
import { Capacitor } from "@capacitor/core";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Bell, ChevronRight, CircleHelp, Eye, EyeOff, Globe, Info, Lock, LogOut, MapPin, Moon, RotateCcw, ShieldCheck, ShieldOff, Smartphone, Wrench, Sun, User, Users } from "lucide-react";
import { setAppearance, useAppearanceSetting } from "../lib/useAppearance";
import type { AppearanceSetting } from "../lib/appearance";
import { APPEARANCE_TUTORIAL_ID } from "../lib/tutorialSteps";
import { useTutorial } from "../context/TutorialContext";
import { useData } from "../context/DataContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useLocale, LOCALES } from "../i18n/LocaleContext";
import { supabase } from "../lib/supabase";
import { checkPushPermission, getPushDiagnostics, registerPushNotifications } from "../lib/push";
import { getAppleCodeForAccountDeletion, isAppleSignInCanceled } from "../lib/socialSignIn";
import type { TranslationKey } from "../i18n/locales/en";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Toggle } from "../components/ui/Toggle";
import { FollowApprovalSetting } from "../components/profile/FollowApprovalSetting";
import { ProfileSwitcher } from "../components/layout/ProfileSwitcher";
import { AddToHomeScreenPrompt } from "../components/layout/AddToHomeScreenPrompt";
import { clearOnboardingDraft } from "../lib/onboardingDraft";
import { clearChatDrafts } from "../lib/chatDraft";
import { noteIntentionalSignOut } from "../lib/authInput";
import { goBack } from "../lib/goBack";
import { runUnblock } from "../lib/blockedContacts";
import { discoverableSetting } from "../lib/discoverability";

// Plain-language push status for THIS phone, from what it knows locally:
// iOS permission, whether Apple issued a device token, and whether GolfMe
// saved it for the signed-in account (lib/push.ts getPushDiagnostics). No
// tokens are shown. "Try again" re-runs registration (it only prompts if iOS
// permission is still undecided).
type PushStatus = "web" | "off" | "checking" | "denied" | "prompt" | "unavailable" | "apnsError" | "backendError" | "notLinked" | "ready";

// Settings -> Appearance: Light / Dark / Match iPhone. Per device
// (localStorage, lib/appearance.ts), applied at once; "Match iPhone" follows
// the system setting live.
function AppearancePicker() {
  const { t } = useLocale();
  const setting = useAppearanceSetting();
  const ios = Capacitor.getPlatform() === "ios" || (typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent));
  const options: { value: AppearanceSetting; label: string; icon: ReactNode }[] = [
    { value: "light", label: t("settings.appearanceLight"), icon: <Sun size={16} /> },
    { value: "dark", label: t("settings.appearanceDark"), icon: <Moon size={16} /> },
    { value: "system", label: ios ? t("settings.appearanceSystem") : t("settings.appearanceSystemDevice"), icon: <Smartphone size={16} /> },
  ];
  return (
    <div data-tutorial-id={APPEARANCE_TUTORIAL_ID} className="rounded-2xl border border-slate-100 bg-white p-4">
      <p id="appearance-label" className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {t("settings.appearance")}
      </p>
      <div role="radiogroup" aria-labelledby="appearance-label" className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const on = setting === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setAppearance(o.value)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold leading-tight transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2 ${
                on ? "border-fairway-400 bg-fairway-50 text-fairway-800" : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              {o.icon}
              {o.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 text-xs text-slate-500">{t("settings.appearanceNote")}</p>
    </div>
  );
}

function PushStatusLine({ userId, pushEnabled }: { userId: string; pushEnabled: boolean }) {
  const { t } = useLocale();
  const native = Capacitor.isNativePlatform();
  const [permission, setPermission] = useState<Awaited<ReturnType<typeof checkPushPermission>> | null>(null);
  const [diag, setDiag] = useState(getPushDiagnostics);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!native) return;
    let alive = true;
    checkPushPermission().then((p) => alive && setPermission(p));
    const refresh = () => setDiag(getPushDiagnostics());
    window.addEventListener("golfme:push-diagnostics", refresh);
    return () => {
      alive = false;
      window.removeEventListener("golfme:push-diagnostics", refresh);
    };
  }, [native]);

  let status: PushStatus;
  if (!native) status = "web";
  else if (!pushEnabled) status = "off";
  else if (permission === null) status = "checking";
  else if (permission === "denied") status = "denied";
  else if (permission === "prompt") status = "prompt";
  else if (permission === "unavailable") status = "unavailable";
  else if (diag.apns === "error") status = "apnsError";
  else if (diag.backend === "ok" && diag.backendUserId === userId) status = "ready";
  else if (diag.backend === "error" && diag.backendUserId === userId) status = "backendError";
  else status = "notLinked";

  async function retry() {
    setRetrying(true);
    await registerPushNotifications(userId);
    setPermission(await checkPushPermission());
    // The token arrives asynchronously; give the save a moment before re-reading.
    setTimeout(() => {
      setDiag(getPushDiagnostics());
      setRetrying(false);
    }, 2500);
  }

  const canRetry = status === "prompt" || status === "apnsError" || status === "backendError" || status === "notLinked";
  const ok = status === "ready";
  return (
    <div className="ml-7 flex items-center gap-2 text-xs">
      <span className={`h-2 w-2 shrink-0 rounded-full ${ok ? "bg-fairway-500" : status === "web" || status === "checking" || status === "off" ? "bg-slate-300" : "bg-amber-400"}`} />
      <p className="flex-1 text-slate-500">
        <span className="font-semibold text-slate-600">{t("settings.pushStatus")}:</span> {t(`settings.pushStatus.${status}` as TranslationKey)}
      </p>
      {canRetry && (
        <button onClick={retry} disabled={retrying} className="shrink-0 font-semibold text-fairway-700 hover:underline disabled:opacity-50">
          {status === "prompt" ? t("settings.pushStatus.allow") : t("settings.pushStatus.retry")}
        </button>
      )}
    </div>
  );
}

export function Settings() {
  const recoveryApi = useSimulatorApi("recovery");
  const simulatorDiscovery = useSimulatorDiscoveryVisible();
  const { replay: startTutorial, canReplay } = useTutorial();
  const { currentUser, golfers, blockedContacts, unblockUser, logOut, resetDemoData } = useData();
  const { isDemo, authUser, profileRow, pushEnabled: realPushEnabled, notifyNewRounds: realNotifyNewRounds, notifyCirclePosts: realNotifyCirclePosts, saveProfile } = useAuth();
  const { showToast } = useToast();
  const { locale, t } = useLocale();
  const navigate = useNavigate();

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  // Demo accounts never had a real profiles.push_enabled row to persist
  // against, so they keep the old local-only toggle; real accounts persist
  // through AuthContext (see push_enabled's own migration comment for why
  // this actually gates anything). The old "Email updates" switch was
  // removed (Micky, 2026-11-04): nothing saved it and no digest exists.
  // "Discoverable" came back as a real, server-enforced setting (below).
  const [demoPushEnabled, setDemoPushEnabled] = useState(true);
  const pushEnabled = isDemo ? demoPushEnabled : realPushEnabled;
  // Which real switch is saving: it stays put (disabled) until the write
  // answers, so a fast second tap can't race the first.
  const [savingSwitch, setSavingSwitch] = useState<string | null>(null);
  async function handlePushToggle(value: boolean) {
    if (isDemo) {
      setDemoPushEnabled(value);
      return;
    }
    if (savingSwitch) return;
    setSavingSwitch("push_enabled");
    try {
      await saveProfile({ push_enabled: value });
      // Turning this back on after having said "Not Now"/never decided is
      // the one deliberate, explicit re-ask GolfMe allows outside the
      // one-time PushPrePermissionPrompt -- registerPushNotifications only
      // actually shows Apple's dialog if the OS permission is still
      // "prompt", so this is a no-op UI-wise for an already-granted or
      // already-denied device, and never re-fires on toggling OFF.
      if (value) registerPushNotifications(currentUser.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t("auth.authError"), "warning");
    } finally {
      setSavingSwitch(null);
    }
  }
  // Category switches, stored server-side (profiles.notify_new_rounds /
  // notify_circle_posts) and enforced by the fan-out itself. Demo accounts
  // never fan out, so theirs stay local-only like demoPushEnabled.
  const [demoNotify, setDemoNotify] = useState({ notify_new_rounds: true, notify_circle_posts: true });
  const notifyNewRounds = isDemo ? demoNotify.notify_new_rounds : realNotifyNewRounds;
  const notifyCirclePosts = isDemo ? demoNotify.notify_circle_posts : realNotifyCirclePosts;
  async function handleCategoryToggle(column: "notify_new_rounds" | "notify_circle_posts", value: boolean) {
    if (isDemo) {
      setDemoNotify((prev) => ({ ...prev, [column]: value }));
      return;
    }
    if (savingSwitch) return;
    setSavingSwitch(column);
    try {
      await saveProfile({ [column]: value });
    } catch (err) {
      showToast(err instanceof Error ? err.message : t("auth.authError"), "warning");
    } finally {
      setSavingSwitch(null);
    }
  }

  // Settings -> Privacy -> Discoverable (profiles.discoverable). Real
  // accounts: saved through saveProfile and enforced server-side
  // (golfer_directory, search + suggestion RPCs, new-round alert trigger;
  // migration 20261106120000). The switch shows the SAVED value: it only
  // moves once the write succeeds, and a failed write leaves it where it was
  // with an inline error. Hidden ("unavailable") when the database has no
  // column yet, so it can never claim to hide anyone. Demo: local only.
  const discoverableSaved = discoverableSetting(profileRow as Record<string, unknown> | null);
  const [demoDiscoverable, setDemoDiscoverable] = useState(true);
  const [discoverableError, setDiscoverableError] = useState(false);
  const discoverableOn = isDemo ? demoDiscoverable : discoverableSaved === "on";
  const showDiscoverable = isDemo || discoverableSaved !== "unavailable";
  async function handleDiscoverableToggle(value: boolean) {
    if (isDemo) {
      setDemoDiscoverable(value);
      return;
    }
    if (savingSwitch) return;
    setSavingSwitch("discoverable");
    setDiscoverableError(false);
    try {
      await saveProfile({ discoverable: value });
    } catch {
      setDiscoverableError(true);
    } finally {
      setSavingSwitch(null);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      // Sign in with Apple accounts: a fresh Apple authorization code so
      // delete-account can revoke GolfMe's Apple tokens (null for everyone
      // else, and on builds without the Apple plugin).
      let appleCode: string | null;
      try {
        appleCode = await getAppleCodeForAccountDeletion(authUser);
      } catch (err) {
        if (!isAppleSignInCanceled(err)) throw err;
        setDeletingAccount(false);
        showToast(t("settings.accountDeleteAppleCanceledToast"), "info");
        return;
      }
      const { data, error } = await supabase.functions.invoke("delete-account", {
        method: "POST",
        ...(appleCode ? { body: { apple_authorization_code: appleCode } } : {}),
      });
      if (error || (data as { error?: string } | null)?.error) {
        throw new Error((data as { error?: string } | null)?.error ?? error?.message ?? "Account deletion failed.");
      }
      // The account (and its session) no longer exists server-side — clear
      // local state and land back on Welcome, same destination as a normal
      // logout, not a special "your account is gone" screen.
      noteIntentionalSignOut();
      await supabase.auth.signOut();
      clearChatDrafts();
      setDeleteConfirmOpen(false);
      navigate("/welcome");
      showToast(t("settings.accountDeletedToast"), "info");
    } catch (err) {
      setDeletingAccount(false);
      showToast(err instanceof Error ? err.message : t("settings.accountDeleteFailedToast"), "warning");
    }
  }

  // Every block this account made, one row each, whether or not a profile
  // can be resolved: a contact the directory no longer returns (blocked
  // either way, deleted, unavailable) reads "Blocked contact" and keeps a
  // working Unblock (lib/blockedContacts). The id is only the row's key and
  // the unblock target; it is never shown.
  const [unblocking, setUnblocking] = useState<Set<string>>(() => new Set());
  async function handleUnblock(id: string, label: string) {
    if (unblocking.has(id)) return;
    const outcome = await runUnblock(id, unblockUser, setUnblocking);
    if (outcome === "unblocked") showToast(t("settings.unblockedToast", { name: label }), "info");
    else showToast(t("settings.unblockFailedToast", { name: label }), "warning");
  }
  const currentLanguageName = LOCALES.find((l) => l.value === locale)?.nativeName ?? "English";

  return (
    <div className="flex flex-col gap-6 pb-6">
      <button
        onClick={() => goBack(navigate)}
        className="-my-2.5 flex items-center gap-1.5 self-start py-2.5 pr-3 text-sm font-semibold text-slate-500 transition-colors duration-200 hover:text-slate-800"
      >
        <ArrowLeft size={16} /> {t("common.back")}
      </button>

      <div>
        <h1 className="text-xl font-bold text-slate-900">{t("settings.title")}</h1>
        <p className="text-sm text-slate-500">{t("settings.subtitle")}</p>
      </div>

      <section className="flex flex-col gap-3">
        <p className="px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t("settings.account")}</p>
        <button
          onClick={() => navigate("/profile")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <Avatar golfer={currentUser} size="md" />
          <div className="flex-1">
            <p className="font-semibold text-slate-800">{currentUser.name}</p>
            <p className="text-xs text-slate-500">{t("settings.editProfile")}</p>
          </div>
          <User size={16} className="text-slate-400" />
        </button>

        <div className="rounded-2xl border border-slate-100 bg-white p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t("settings.notifications")}</p>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Bell size={16} className="text-slate-400" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">{t("settings.pushNotifications")}</p>
                <p className="text-xs text-slate-500">{t("settings.pushNotificationsDesc")}</p>
              </div>
              <Toggle checked={pushEnabled} onChange={handlePushToggle} label={t("settings.pushNotifications")} disabled={savingSwitch !== null} />
            </div>
            {!isDemo && <PushStatusLine userId={currentUser.id} pushEnabled={pushEnabled} />}
            <div className="flex items-center gap-3">
              <MapPin size={16} className="text-slate-400" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">{t("settings.newRoundsNearMe")}</p>
                <p className="text-xs text-slate-500">{t("settings.newRoundsNearMeDesc")}</p>
              </div>
              <Toggle checked={notifyNewRounds} onChange={(v) => handleCategoryToggle("notify_new_rounds", v)} label={t("settings.newRoundsNearMe")} disabled={savingSwitch !== null} />
            </div>
            <div className="flex items-center gap-3">
              <Users size={16} className="text-slate-400" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">{t("settings.circlePosts")}</p>
                <p className="text-xs text-slate-500">{t("settings.circlePostsDesc")}</p>
              </div>
              <Toggle checked={notifyCirclePosts} onChange={(v) => handleCategoryToggle("notify_circle_posts", v)} label={t("settings.circlePosts")} disabled={savingSwitch !== null} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{t("settings.privacy")}</p>
          <div className="flex flex-col gap-3">
            <FollowApprovalSetting />
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <MapPin size={16} className="text-slate-400" />
              <p className="flex-1 text-xs text-slate-600">{t("settings.locationNote")}</p>
            </div>
            {showDiscoverable && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  {discoverableOn ? <Eye size={16} className="text-slate-400" /> : <EyeOff size={16} className="text-slate-400" />}
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-800">{t("settings.discoverable")}</p>
                    <p className="text-xs text-slate-500">{t("settings.discoverableDesc")}</p>
                  </div>
                  <Toggle checked={discoverableOn} onChange={handleDiscoverableToggle} label={t("settings.discoverable")} disabled={savingSwitch !== null} />
                </div>
                {savingSwitch === "discoverable" && (
                  <p className="ml-7 text-xs text-slate-500" aria-live="polite">
                    {t("settings.discoverableSaving")}
                  </p>
                )}
                {discoverableError && savingSwitch !== "discoverable" && (
                  <p className="ml-7 text-xs font-medium text-amber-700" role="alert">
                    {t("settings.discoverableSaveFailed")}
                  </p>
                )}
                {!discoverableOn && <p className="ml-7 text-xs text-slate-600">{t("settings.discoverableOffNote")}</p>}
                {isDemo && <p className="ml-7 text-xs text-slate-500">{t("settings.discoverableDemoNote")}</p>}
              </div>
            )}
            {/* Still true with Discoverable off: the setting keeps a golfer
                out of discovery, it doesn't make the profile private; blocking
                is the control for a specific person. */}
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
              <Users size={16} className="text-slate-400" />
              <p className="flex-1 text-xs text-slate-600">{t("settings.profileVisibilityNote")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <p className="px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t("settings.app")}</p>
        <AppearancePicker />
        <button
          onClick={() => navigate("/settings/language")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <Globe size={16} className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">{t("settings.language")}</span>
          <span className="text-xs text-slate-500">{currentLanguageName}</span>
          <ChevronRight size={16} className="shrink-0 text-slate-300" />
        </button>
        <button
          onClick={() => navigate("/privacy")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <Lock size={16} className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">Privacy Policy</span>
          <ChevronRight size={16} className="shrink-0 text-slate-300" />
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <p className="px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t("settings.safety")}</p>
        {blockedContacts.length > 0 && (
          <div className="rounded-2xl border border-slate-100 bg-white p-4">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <ShieldOff size={12} /> {t("settings.blockedGolfers")}
            </p>
            <div className="flex flex-col gap-2">
              {blockedContacts.map((row) => {
                const label = row.golfer?.name ?? t("settings.blockedContact");
                const pending = unblocking.has(row.id);
                return (
                  <div key={row.id} className="flex items-center gap-3">
                    {row.golfer ? (
                      <Avatar golfer={row.golfer} size="xs" showVerified={false} />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400" aria-hidden="true">
                        <ShieldOff size={14} />
                      </span>
                    )}
                    <p className={`flex-1 text-sm ${row.golfer ? "text-slate-700" : "text-slate-500"}`}>{label}</p>
                    <button
                      onClick={() => void handleUnblock(row.id, label)}
                      disabled={pending}
                      aria-label={`${t("settings.unblock")} ${label}`}
                      className="min-h-11 px-1 text-xs font-semibold text-fairway-700 hover:underline disabled:opacity-50"
                    >
                      {pending ? t("settings.unblocking") : t("settings.unblock")}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <button
          onClick={() => navigate("/community/guidelines")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <ShieldCheck size={16} className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">{t("settings.communityGuidelines")}</span>
          <ChevronRight size={16} className="shrink-0 text-slate-300" />
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <p className="px-1 text-xs font-bold uppercase tracking-wide text-slate-400">{t("settings.support")}</p>
        {/* forceShow: this is a deliberate, user-initiated view of the same
            install instructions Home shows once and lets you dismiss for
            good — dismissing it there shouldn't mean losing the ability to
            ever find it again. */}
        <AddToHomeScreenPrompt forceShow />
        {canReplay && <button type="button" onClick={startTutorial}
          className="flex min-h-11 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2">
          <RotateCcw size={16} aria-hidden="true" className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">{t("settings.replayTutorial")}</span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-slate-300" />
        </button>}
        <button
          onClick={() => navigate("/help")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <CircleHelp size={16} className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">{t("settings.help")}</span>
          <ChevronRight size={16} className="shrink-0 text-slate-300" />
        </button>
        <button
          onClick={() => navigate("/about")}
          className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-fairway-200 hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fairway-400 focus-visible:ring-offset-2"
        >
          <Info size={16} className="shrink-0 text-slate-400" />
          <span className="flex-1 text-sm font-semibold text-slate-800">{t("settings.about")}</span>
          <ChevronRight size={16} className="shrink-0 text-slate-300" />
        </button>
      </section>

      {recoveryApi && <SimulatorMembershipRecovery key={authUser?.id ?? "fixture"} api={recoveryApi} discoveryAvailable={simulatorDiscovery} />}

      <Button variant="outline" icon={<LogOut size={15} />} onClick={() => setLogoutConfirmOpen(true)}>
        {t("settings.logOut")}
      </Button>

      {!isDemo && (
        <div className="rounded-2xl border border-red-100 bg-red-50/40 p-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-red-400">
            <AlertTriangle size={12} /> {t("settings.dangerZone")}
          </p>
          <p className="mb-3 text-xs text-slate-500">{t("settings.deleteAccountWarning")}</p>
          <Button variant="danger" size="sm" onClick={() => setDeleteConfirmOpen(true)}>
            {t("settings.deleteAccount")}
          </Button>
        </div>
      )}

      {isDemo && (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <Wrench size={12} /> Prototype tools
        </p>
        <p className="mb-3 text-xs text-slate-500">
          Currently previewing as <strong>{currentUser.name}</strong> ({golfers.length} demo profiles available).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setSwitcherOpen(true)}>
            Preview as a demo golfer
          </Button>
          <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => setResetConfirmOpen(true)}>
            Reset demo data
          </Button>
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw size={14} />}
            onClick={() => {
              clearOnboardingDraft();
              logOut();
              showToast("Onboarding reset — back to Welcome.", "info");
              navigate("/welcome");
            }}
          >
            Reset Onboarding
          </Button>
        </div>
      </div>
      )}

      {switcherOpen && <ProfileSwitcher onClose={() => setSwitcherOpen(false)} />}

      {resetConfirmOpen && (
        <ConfirmDialog
          title="Reset demo data?"
          message="This restores all golfers, Golf Calls, messages, and reviews to their original state — including your session. Any changes you've made will be lost."
          confirmLabel="Reset"
          danger
          onConfirm={() => {
            resetDemoData();
            setResetConfirmOpen(false);
            showToast("Demo data reset.", "info");
          }}
          onCancel={() => setResetConfirmOpen(false)}
        />
      )}

      {deleteConfirmOpen && (
        <ConfirmDialog
          title={t("settings.deleteAccountConfirmTitle")}
          message={t("settings.deleteAccountConfirmMessage")}
          confirmLabel={deletingAccount ? t("settings.deletingAccount") : t("settings.deleteAccount")}
          danger
          onConfirm={handleDeleteAccount}
          onCancel={() => setDeleteConfirmOpen(false)}
        />
      )}

      {logoutConfirmOpen && (
        <ConfirmDialog
          title={t("settings.logOutConfirmTitle")}
          message={t("settings.logOutConfirmMessage")}
          confirmLabel={t("settings.logOut")}
          danger
          onConfirm={() => {
            logOut();
            setLogoutConfirmOpen(false);
            navigate("/login");
          }}
          onCancel={() => setLogoutConfirmOpen(false)}
        />
      )}
    </div>
  );
}
