import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { DataProvider, useData } from "./context/DataContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RealRoundsProvider } from "./context/RealRoundsContext";
import { RealSocialProvider } from "./context/RealSocialContext";
import { RealCommunityProvider } from "./context/RealCommunityContext";
import { RealCaddieProvider } from "./context/RealCaddieContext";
import { ToastProvider } from "./context/ToastContext";
import { ModerationProvider } from "./context/ModerationContext";
import { LocaleProvider, ForceLocale, useLocale, LOCALES } from "./i18n/LocaleContext";
import type { Locale } from "./i18n/LocaleContext";
import { AppShell } from "./components/layout/AppShell";
import { TutorialProvider } from "./context/TutorialContext";
import { FirstRoundPromptProvider } from "./context/FirstRoundPromptContext";
import { clearReturnTo, peekReturnTo, routeForAppUrl, saveReturnTo } from "./lib/returnTo";
import { setAnalyticsServerCounting } from "./lib/analytics";
import { App as CapacitorApp } from "@capacitor/app";
import { isStandalone } from "./lib/pwa";
import { checkPushPermission, registerPushNotifications } from "./lib/push";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { TutorialOverlay } from "./components/tutorial/TutorialOverlay";
import { PushPrePermissionPrompt } from "./components/notifications/PushPrePermissionPrompt";
import { ScrollToTop } from "./components/layout/ScrollToTop";
import { GolfMeLoader } from "./components/loading/GolfMeLoader";
import { AutoMatchLoader } from "./components/find/AutoMatchScene";
import { AutoMatchEntry } from "./components/find/AutoMatchEntry";
import { Button } from "./components/ui/Button";
import { Welcome } from "./pages/Welcome";
import { Splash } from "./pages/Splash";
import { EntryOverlay } from "./components/loading/EntryOverlay";
import { NativeSplashHide } from "./components/loading/NativeSplashHide";
import { isEntryEnabled } from "./components/loading/entryFlag";
import { Auth } from "./pages/Auth";
import { ProfileSetup } from "./pages/ProfileSetup";
import { Home } from "./pages/Home";
import { findTabPath } from "./lib/findTab";
import { profileTabPath } from "./lib/profileTab";
import { Find } from "./pages/Find";
import { Caddie } from "./pages/Caddie";
import { CaddieLocaleScope } from "./components/caddie/CaddieLocaleScope";
import { GolfCalls } from "./pages/GolfCalls";
import { GolfCallDetail } from "./pages/GolfCallDetail";
import { SimulatorRoundDetail } from "./pages/SimulatorRoundDetail";
import { Profile } from "./pages/Profile";
import { GolferProfilePage } from "./pages/GolferProfilePage";
import { Inbox } from "./pages/Inbox";
import { DirectMessageThread } from "./pages/DirectMessageThread";
import { RoundChatThread } from "./pages/RoundChatThread";
import { SwipeBackToInbox } from "./components/chat/SwipeBackToInbox";
import { Community } from "./pages/Community";
import { PostDetail } from "./pages/PostDetail";
import { usePendingReviewerInviteRedemption } from "./lib/usePendingReviewerInviteRedemption";
import { useDisableKeyboardAccessoryBar } from "./lib/useDisableKeyboardAccessoryBar";
import { useDismissKeyboardOnDrag } from "./lib/useDismissKeyboardOnDrag";
import { useRevealFocusedFieldAboveKeyboard } from "./lib/useRevealFocusedFieldAboveKeyboard";
import { lazyPage } from "./lib/lazyPage";
import { isOnboardingFinishing } from "./lib/onboardingHandoff";

// Code-split routes (Health Audit P3-4): pages not needed on first open load
// on demand. Main tabs, detail pages reached from push/deep links that are
// already hot, and the frozen DM thread stay in the main bundle.
const Ready = lazyPage(() => import("./pages/Ready"), "Ready");
const NearbyCourses = lazyPage(() => import("./pages/NearbyCourses"), "NearbyCourses");
const CourseMap = lazyPage(() => import("./pages/CourseMap"), "CourseMap");
const CourseDetail = lazyPage(() => import("./pages/CourseDetail"), "CourseDetail");
const AnalyzeSwing = lazyPage(() => import("./pages/AnalyzeSwing"), "AnalyzeSwing");
const CaddieAnalysisDetail = lazyPage(() => import("./pages/CaddieAnalysisDetail"), "CaddieAnalysisDetail");
const AutoMatch = lazyPage(() => import("./pages/AutoMatch"), "AutoMatch");
const CreateGolfCall = lazyPage(() => import("./pages/CreateGolfCall"), "CreateGolfCall");
const ReputationDetail = lazyPage(() => import("./pages/ReputationDetail"), "ReputationDetail");
const FollowingDetail = lazyPage(() => import("./pages/FollowingDetail"), "FollowingDetail");
const MatchPreferencesDetail = lazyPage(() => import("./pages/MatchPreferencesDetail"), "MatchPreferencesDetail");
const Settings = lazyPage(() => import("./pages/Settings"), "Settings");
const LanguageSettings = lazyPage(() => import("./pages/LanguageSettings"), "LanguageSettings");
const HelpCenter = lazyPage(() => import("./pages/HelpCenter"), "HelpCenter");
const About = lazyPage(() => import("./pages/About"), "About");
const CreatePost = lazyPage(() => import("./pages/CreatePost"), "CreatePost");
const CommunityGuidelines = lazyPage(() => import("./pages/CommunityGuidelines"), "CommunityGuidelines");
const SavedPosts = lazyPage(() => import("./pages/SavedPosts"), "SavedPosts");
const CoachReviewQueue = lazyPage(() => import("./pages/CoachReviewQueue"), "CoachReviewQueue");
const PrivacyPolicy = lazyPage(() => import("./pages/PrivacyPolicy"), "PrivacyPolicy");
const TermsOfService = lazyPage(() => import("./pages/TermsOfService"), "TermsOfService");
const Support = lazyPage(() => import("./pages/Support"), "Support");
const AdminReviewers = lazyPage(() => import("./pages/AdminReviewers"), "AdminReviewers");
const AdminDashboard = lazyPage(() => import("./pages/AdminDashboard"), "AdminDashboard");
const CoachInvite = lazyPage(() => import("./pages/CoachInvite"), "CoachInvite");
const NotFound = lazyPage(() => import("./pages/NotFound"), "NotFound");
// DEV-ONLY visual harness (First Round Hosting Onboarding screenshots). The
// constant folds to null in production builds, so neither the route nor the
// module ships.
const DevFirstRoundHarness = import.meta.env.DEV
  ? lazyPage(() => import("./pages/DevFirstRoundHarness"), "DevFirstRoundHarness")
  : null;

// Logged-in area: sidebar/bottom nav shell. Three real states, not two —
// no session -> Welcome (or straight to Login if this is the installed
// app — someone who already added GolfMe to their home screen has already
// seen the marketing pitch; they just want to log in, not sit through it
// again); session but onboarding incomplete (real accounts only reach this
// mid-signup) -> back to /profile-setup rather than Home; session +
// onboarded -> the app.
function AuthedLayout() {
  const { session } = useData();
  const { isDemo } = useAuth();
  const location = useLocation();
  if (!session.isLoggedIn) {
    // A shared round link opened while signed out: remember it so sign-in /
    // sign-up (and onboarding, for a new account) ends on that round
    // (lib/returnTo). Idempotent localStorage write; only round paths kept.
    saveReturnTo(location.pathname);
    // With the entry test switch on, EntryOverlay covers the launch, so skip
    // the old fixed 2.75s /splash hold; otherwise today's launch is unchanged.
    return <Navigate to={isStandalone() ? (isEntryEnabled() ? "/login" : "/splash") : "/welcome"} replace />;
  }
  if (!session.hasOnboarded) {
    return <Navigate to="/profile-setup" replace />;
  }
  // Every sign-in path lands on "/" -- redirect here, during render, so Home
  // never mounts first (it would auto-start the tutorial on top of the round).
  // Demo accounts never use it: a real round id means nothing in demo data.
  const returnTo = isDemo ? null : peekReturnTo();
  if (returnTo && location.pathname === "/") {
    return <Navigate to={returnTo} replace />;
  }
  const shell = (
    <TutorialProvider>
      <FirstRoundPromptProvider>
        <AppShell>
          {location.pathname === "/auto-match" ? (
            <AutoMatchEntry key={location.key}>
              <Suspense fallback={<AutoMatchLoader />}><Outlet /></Suspense>
            </AutoMatchEntry>
          ) : (
            <Suspense fallback={<GolfMeLoader className="py-12" />}><Outlet /></Suspense>
          )}
        </AppShell>
        <TutorialOverlay />
        <PushPrePermissionPrompt />
        <CaddieHistoryReset />
        <ReturnToArrival />
      </FirstRoundPromptProvider>
    </TutorialProvider>
  );
  // Admin tools (dashboard, coach-reviewer management) stay pinned to
  // English — see ForceLocale's own comment — which also forces the
  // surrounding nav chrome (TopBar/SideNav/BottomNav) to English since
  // they read useLocale() too and AppShell is inside this override.
  return location.pathname.startsWith("/admin") ? <ForceLocale locale="en">{shell}</ForceLocale> : shell;
}

// Clears the stored return path once its round is on screen, so it's used
// exactly once (it also expires after 24 h, see lib/returnTo).
function ReturnToArrival() {
  const { pathname } = useLocation();
  useEffect(() => {
    const stored = peekReturnTo();
    if (stored && pathname === stored) clearReturnTo();
  }, [pathname]);
  return null;
}

// Caddie's history list remembers how far "View more" was expanded while the
// user moves between /caddie and an analysis (see Caddie.tsx). Leaving the
// Caddie section entirely resets it, so the next visit starts collapsed.
function clearCaddieHistoryCount() {
  try {
    window.sessionStorage.removeItem("golfme:caddieHistoryCount");
  } catch {
    // Storage unavailable: nothing was saved either.
  }
}

function CaddieHistoryReset() {
  const { pathname } = useLocation();
  // Deliberately no clear-on-unmount: React Strict Mode's dev double-run would
  // wipe the count while the user is still inside Caddie. Signing out from a
  // Caddie screen therefore keeps the count until the next non-Caddie route
  // (harmless: at most the list starts expanded once).
  useEffect(() => {
    if (!pathname.startsWith("/caddie")) clearCaddieHistoryCount();
  }, [pathname]);
  return null;
}

// Welcome/onboarding/auth screens: no point revisiting these once signed in
// AND onboarded. A real account that's authenticated but hasn't finished
// onboarding is neither "guest" nor "authed" — it's forced to
// /profile-setup specifically (not bounced to "/", which AuthedLayout would
// just bounce right back out of) rather than allowed to sit on Welcome/Login.
function GuestOnly() {
  const { session } = useData();
  const location = useLocation();
  if (session.isLoggedIn && session.hasOnboarded) {
    return <Navigate to={location.pathname === "/profile-setup" && isOnboardingFinishing() ? "/ready" : "/"} replace />;
  }
  if (session.isLoggedIn && !session.hasOnboarded && location.pathname !== "/profile-setup") {
    return <Navigate to="/profile-setup" replace />;
  }
  return <Outlet />;
}

const KNOWN_LOCALES = new Set(LOCALES.map((l) => l.value));

// Two-way, best-effort sync between the device-local language setting and a
// real account's profiles.language — demo accounts never touch this. Pull
// once per login (new device picks up a previously-saved language); push on
// every explicit change after that (so it follows the account forward).
// Fire-and-forget by design — a save that fails here just means the device
// keeps its own local choice, never a blocking or user-visible error.
function useLanguageProfileSync() {
  const { locale, setLocale } = useLocale();
  const { isDemo, authUser, profileLanguage, saveProfile } = useAuth();
  const pulledForUser = useRef<string | null>(null);

  useEffect(() => {
    if (isDemo || !authUser) return;
    if (pulledForUser.current === authUser.id) return;
    pulledForUser.current = authUser.id;
    if (profileLanguage && KNOWN_LOCALES.has(profileLanguage as Locale) && profileLanguage !== locale) {
      setLocale(profileLanguage as Locale);
    }
    // Only depends on authUser/profileLanguage becoming available — locale/
    // setLocale intentionally excluded so this never re-fires on later
    // local changes (that's the push effect below's job).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser, profileLanguage]);

  useEffect(() => {
    if (isDemo || !authUser) return;
    if (pulledForUser.current !== authUser.id) return; // wait for the pull above to settle first
    saveProfile({ language: locale }).catch((err) => console.error("GolfMe: failed to save language preference.", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, isDemo, authUser]);
}

// Silently re-confirms/refreshes this device's push token once a real,
// opted-in account is signed in -- but NEVER prompts for permission itself.
// A device whose OS permission is already "granted" (from a previous
// install, or from tapping through PushPrePermissionPrompt before) gets its
// token upserted on every app load with no UI; a device that hasn't decided
// yet is deliberately left alone here -- only PushPrePermissionPrompt's own
// explicit "Enable Notifications" tap is allowed to trigger Apple's actual
// permission dialog, never an automatic login-time effect. Deliberately not
// gated on hasOnboarded (same reasoning as usePendingReviewerInviteRedemption)
// -- there's no harm silently refreshing an already-granted token slightly
// before onboarding finishes. Re-checks pushEnabled so toggling it off in
// Settings stops silently re-registering on future app loads (the
// server-side trigger also independently skips anyone with push_enabled
// false, so this is belt-and-suspenders, not the only gate).
function usePushRegistration() {
  const { isDemo, authUser, pushEnabled } = useAuth();
  const registeredForUser = useRef<string | null>(null);

  useEffect(() => {
    if (isDemo || !authUser || !pushEnabled) {
      // Sign-out deletes this device's token (AuthContext.signOut), so forget
      // who we registered for: signing back into the same account in the same
      // app session must register again, or that phone silently gets no push.
      registeredForUser.current = null;
      return;
    }
    if (registeredForUser.current === authUser.id) return;
    registeredForUser.current = authUser.id;
    checkPushPermission().then((state) => {
      if (state === "granted") registerPushNotifications(authUser.id);
    });
  }, [isDemo, authUser, pushEnabled]);
}

// Anonymous daily counters (lib/analytics) only for a real, signed-in
// account; demo and signed-out visitors never send.
function useAnalyticsGate() {
  const { isDemo, authUser } = useAuth();
  useEffect(() => {
    setAnalyticsServerCounting(!isDemo && Boolean(authUser));
  }, [isDemo, authUser]);
}

// Universal Links (applinks:golfme.app, see public/.well-known): iOS opens
// the app with the https URL instead of Safari, and Capacitor reports it as
// appUrlOpen. Route it in-app. The auth callback scheme
// (com.golfme.ios://) is handled by AuthContext and ignored here.
// A cold launch from a link is also checked via getLaunchUrl, in case the
// event fired before this listener existed -- once per app run only.
// BrowserRouter's navigate changes on every route change, so the effect
// must not depend on it: re-running it re-read the launch URL and pushed the
// round again whenever the golfer pressed Back (Micky, 2026-10-29). A link
// for the page already showing is ignored (launch check + event for the
// same tap), but tapping the same link again later still routes.
let launchUrlChecked = false;

function AppUrlOpenRouting() {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const route = (url: string | undefined) => {
      const path = url ? routeForAppUrl(url) : null;
      // Compared with query + hash: /find?tab=rounds is not /find.
      const here = (window.location.pathname.replace(/\/+$/, "") || "/") + window.location.search + window.location.hash;
      if (!path || path === here) return;
      navigateRef.current(path);
    };
    if (!launchUrlChecked) {
      launchUrlChecked = true;
      CapacitorApp.getLaunchUrl()
        .then((launch) => route(launch?.url))
        .catch(() => {});
    }
    const listener = CapacitorApp.addListener("appUrlOpen", ({ url }) => route(url));
    return () => {
      listener.then((l) => l.remove());
    };
  }, []);
  return null;
}

// Rendered inside BrowserRouter (unlike usePushRegistration, which only
// needs authUser) because tapping a delivered push has to navigate -- the
// route is carried as a custom top-level "link_to" field alongside "aps",
// which Capacitor surfaces under notification.data, not notification.aps.
function PushNotificationRouting() {
  const navigate = useNavigate();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const linkTo = (action.notification.data as { link_to?: string } | undefined)?.link_to;
      if (linkTo) navigate(linkTo);
    });
    return () => {
      listener.then((l) => l.remove());
    };
  }, [navigate]);
  return null;
}

// Real gate, not a fixed timer — mock data loads synchronously from
// localStorage (near-instant), but real session restore is a network round
// trip (getSession + the initial profiles fetch); both block here so the
// app never flickers Welcome->Home while either resolves.
function AppGate({ children }: { children: ReactNode }) {
  const { isLoading } = useData();
  const { authLoading, isDemo, profileLoadFailed, refreshProfile, signOut } = useAuth();
  const { t } = useLocale();
  const [retrying, setRetrying] = useState(false);
  useLanguageProfileSync();
  // Fires as soon as a real auth session exists, even mid-onboarding (a
  // Coach Reviewer invite isn't gated on has_onboarded) — see the hook's
  // own comment for why this can't wait for AuthedLayout to mount.
  usePendingReviewerInviteRedemption();
  usePushRegistration();
  useAnalyticsGate();
  useDisableKeyboardAccessoryBar();
  useDismissKeyboardOnDrag();
  useRevealFocusedFieldAboveKeyboard();
  if (isLoading || authLoading || retrying) return <GolfMeLoader fullScreen slowLoadRetry message={t("loading.gettingReady")} />;
  // Signed in but the very first profile load failed (nothing cached to fall
  // back on). Rendering the router here would read "no profile" as "not
  // onboarded" and route an existing golfer into /profile-setup — so offer
  // a retry instead. Demo never reaches this (it has no real profile fetch).
  if (!isDemo && profileLoadFailed) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-page px-6 text-center">
        <p className="text-sm text-slate-600">{t("loading.profileLoadFailed")}</p>
        <Button
          onClick={async () => {
            setRetrying(true);
            try {
              await refreshProfile();
            } finally {
              setRetrying(false);
            }
          }}
        >
          {t("loading.retry")}
        </Button>
        <button onClick={() => signOut()} className="text-sm font-semibold text-slate-500 hover:text-slate-800">
          {t("settings.logOut")}
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <RealRoundsProvider>
        <RealSocialProvider>
        <RealCommunityProvider>
        <RealCaddieProvider>
        <DataProvider>
        <ModerationProvider>
          <ToastProvider>
            <EntryOverlay />
            <NativeSplashHide />
            <AppGate>
              <BrowserRouter>
              <ScrollToTop />
              <PushNotificationRouting />
              <AppUrlOpenRouting />
              <Suspense fallback={<GolfMeLoader fullScreen slowLoadRetry />}>
              <Routes>
                {/* Standalone, outside both GuestOnly and AuthedLayout — by the
                    time signUpNewGolfer() lands here the session is already
                    authenticated (GuestOnly would bounce it straight to "/"),
                    but it deliberately skips AppShell's nav chrome, same as
                    the rest of the pre-Home first-run flow. */}
                <Route path="/ready" element={<Ready />} />
                {/* Standalone for the same reason as /ready — must work
                    whether the visitor is logged out, mid-onboarding, or
                    fully set up, so it can't sit inside either GuestOnly
                    (would bounce an already-authed visitor away) or
                    AuthedLayout (would bounce a logged-out one to /welcome
                    before the token is ever captured). */}
                <Route path="/coach-invite/:token" element={<CoachInvite />} />
                {/* Standalone for the same reason as /ready and
                    /coach-invite — must be viewable by someone who doesn't
                    have an account yet, and by Apple/Google app reviewers,
                    neither of whom will ever have a session. */}
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/support" element={<Support />} />
                {DevFirstRoundHarness && <Route path="/__dev/first-round" element={<DevFirstRoundHarness />} />}
                <Route element={<GuestOnly />}>
                  <Route path="/welcome" element={<Welcome />} />
                  <Route path="/splash" element={isEntryEnabled() ? <Navigate to="/login" replace /> : <Splash />} />
                  {/* The old intro carousel was removed (2026-11-16); nothing linked to it. */}
                  <Route path="/onboarding" element={<Navigate to="/welcome" replace />} />
                  <Route path="/login" element={<Auth mode="login" />} />
                  <Route path="/signup" element={<Auth mode="signup" />} />
                  <Route path="/profile-setup" element={<ProfileSetup />} />
                </Route>

                <Route element={<AuthedLayout />}>
                  <Route path="/" element={<Home />} />
                  {/* Golfers live in Play; the old standalone page's URL lands there. */}
                  <Route path="/discover" element={<Navigate to={findTabPath("golfers")} replace />} />
                  <Route path="/find" element={<Find />} />
                  <Route path="/auto-match" element={<AutoMatch />} />
                  <Route path="/golf-calls" element={<GolfCalls />} />
                  <Route path="/golf-calls/new" element={<CreateGolfCall />} />
                  <Route path="/golf-calls/simulator/:city/:id" element={<SimulatorRoundDetail />} />
                  <Route path="/golf-calls/:id" element={<GolfCallDetail />} />
                  {/* My Golf and My Posts are tabs on Me now; old links land on them. */}
                  <Route path="/my-rounds" element={<Navigate to={profileTabPath("rounds")} replace />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/profile/reputation" element={<ReputationDetail />} />
                  {/* Golf Circle became the "Played with" badge; Following is the one friend list. */}
                  <Route path="/profile/circle" element={<Navigate to="/profile/following" replace />} />
                  <Route path="/profile/following" element={<FollowingDetail />} />
                  {/* The golfer search lives in Play > Golfers now. */}
                  <Route path="/profile/following/find" element={<Navigate to={findTabPath("golfers")} replace />} />
                  <Route path="/profile/posts" element={<Navigate to={profileTabPath("posts")} replace />} />
                  <Route path="/profile/preferences" element={<MatchPreferencesDetail />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/settings/language" element={<LanguageSettings />} />
                  <Route path="/help" element={<HelpCenter />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/golfer/:id" element={<GolferProfilePage />} />
                  <Route path="/messages" element={<Inbox />} />
                  {/* Round group chat. Three segments, so it never collides
                      with /messages/:id (a DM, keyed by golfer id); declared
                      first anyway so the intent is obvious. Not wrapped in
                      SwipeBackToInbox (DM-only, frozen). */}
                  <Route path="/messages/round/:id" element={<RoundChatThread />} />
                  <Route path="/messages/:id" element={<SwipeBackToInbox><DirectMessageThread /></SwipeBackToInbox>} />
                  <Route path="/community" element={<Community />} />
                  <Route path="/community/new" element={<CreatePost />} />
                  <Route path="/community/guidelines" element={<CommunityGuidelines />} />
                  <Route path="/community/:id" element={<PostDetail />} />
                  <Route path="/saved-posts" element={<SavedPosts />} />
                  <Route path="/coach-reviews" element={<CoachReviewQueue />} />
                  {/* Not linked from any nav — reachable only by a direct
                      hit, and gated on the caller's own admin role inside
                      the page itself (re-verified server-side by every RPC
                      it calls). */}
                  <Route path="/admin/coach-reviewers" element={<AdminReviewers />} />
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  {/* Tee Times was removed (2026-11-16); old links land on the course list. */}
                  <Route path="/tee-times/*" element={<Navigate to="/courses/nearby" replace />} />
                  <Route path="/courses/nearby" element={<NearbyCourses />} />
                  <Route path="/courses/map" element={<CourseMap />} />
                  <Route path="/courses/:courseId" element={<CourseDetail />} />
                  {/* Caddie renders in the Caddie feedback language (CaddieLocaleScope). */}
                  <Route path="/caddie" element={<CaddieLocaleScope><Caddie /></CaddieLocaleScope>} />
                  <Route path="/caddie/analyze" element={<CaddieLocaleScope><AnalyzeSwing /></CaddieLocaleScope>} />
                  <Route path="/caddie/:analysisId" element={<CaddieLocaleScope><CaddieAnalysisDetail /></CaddieLocaleScope>} />
                </Route>
                {/* Unknown paths used to render a blank page. Standalone like
                    /privacy, so it works with or without a session. */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </BrowserRouter>
          </AppGate>
        </ToastProvider>
        </ModerationProvider>
      </DataProvider>
        </RealCaddieProvider>
        </RealCommunityProvider>
        </RealSocialProvider>
        </RealRoundsProvider>
      </AuthProvider>
      <Analytics />
    </LocaleProvider>
  );
}
