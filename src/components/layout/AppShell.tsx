import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { useLocale } from "../../i18n/LocaleContext";
import { useLocation } from "react-router-dom";
import { SideNav } from "./SideNav";
import { BottomNav } from "./BottomNav";
import { TopBar } from "./TopBar";
import { RootTabCarousel } from "./RootTabCarousel";
import { DesktopChatLayout } from "./DesktopChatLayout";
import { NotificationPopupHost } from "../notifications/NotificationPopupHost";
import { NotificationRouteClearer } from "../notifications/NotificationRouteClearer";
import { FoundingRevealHost } from "../golfer/FoundingRevealHost";
import { CaddieDoneHaptic } from "../caddie/CaddieDoneHaptic";
import { SuspensionBanner } from "../moderation/SuspensionBanner";
import { WhatsNewBanner } from "./WhatsNewBanner";
import { MOBILE_NAV_ITEMS } from "../../lib/nav";
import { useChatRouteMotion } from "../../lib/useChatRouteMotion";
import { useIsDesktop } from "../../lib/useIsDesktop";
import { useRealCommunity } from "../../context/RealCommunityContext";
import { useHomePullRefresh } from "../../lib/useHomePullRefresh";

const ROOT_PATHS = new Set<string>(MOBILE_NAV_ITEMS.map((item) => item.path));

// Desktop (lg+) content width. Browsing screens (feeds, lists, dashboards)
// use the room: up to 72rem, with their own two-column grids. Everything
// else (detail pages, forms, settings, a conversation) keeps the 48rem
// reading column. Phones never see the difference: these are lg: classes.
const WIDE_EXACT = new Set<string>(["/", "/find", "/caddie", "/profile", "/community", "/golf-calls", "/saved-posts", "/courses/nearby"]);

// Two-pane chat needs room for a 340px list plus a conversation at least
// as wide as a phone, so it starts at xl (1280px); below that, chat keeps
// the single reading column.
const TWO_PANE_CHAT_MIN_WIDTH = 1280;

function contentWidthClass(pathname: string): string {
  if (isChatRoute(pathname)) return "xl:max-w-6xl xl:px-8";
  if (WIDE_EXACT.has(pathname) || pathname.startsWith("/admin/")) return "lg:max-w-6xl lg:px-8";
  return "";
}

// The chat list and its conversations: /messages, /messages/:id,
// /messages/round/:id.
function isChatRoute(pathname: string): boolean {
  return pathname === "/messages" || pathname.startsWith("/messages/");
}

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { refresh: refreshCommunity } = useRealCommunity();
  const { t } = useLocale();
  const [manualRefresh, setManualRefresh] = useState(false);
  const manualRequest = useRef<Promise<void> | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const refreshHome = useCallback(() => {
    if (manualRequest.current) return;
    const request = refreshCommunity();
    if (!request) return;
    setManualRefresh(true);
    const settled = Promise.allSettled([request, new Promise<void>((resolve) => window.setTimeout(resolve, 400))]);
    const tracking = settled.then(() => {
      manualRequest.current = null;
      if (mounted.current) setManualRefresh(false);
    });
    manualRequest.current = tracking;
  }, [refreshCommunity]);
  const onHomePress = useCallback(() => {
    if (pathname === "/") window.scrollTo({ top: 0, behavior: "instant" });
    refreshHome();
  }, [pathname, refreshHome]);
  const twoPaneChatFits = useIsDesktop(TWO_PANE_CHAT_MIN_WIDTH);
  // Only the 5 root tabs get the swipeable carousel — everything else
  // (Golf Call detail, a golfer's profile, chat, forms, settings...) stays
  // on React Router's normal single-page-per-route rendering, so a
  // horizontal gesture inside those deeper screens can never throw the
  // user into a different main tab.
  const isRootTab = ROOT_PATHS.has(pathname);
  // Desktop chat is two panes (list + conversation), so the phone's
  // list <-> conversation slide doesn't apply there.
  const desktopChat = twoPaneChatFits && isChatRoute(pathname);
  const contentRef = useRef<HTMLDivElement>(null);
  const homeSurface = useRef<HTMLDivElement>(null);
  useHomePullRefresh(homeSurface, pathname === "/", refreshHome);
  useChatRouteMotion(contentRef);

  return (
    <div className="min-h-screen bg-page">
      <NotificationPopupHost />
      <NotificationRouteClearer />
      <FoundingRevealHost />
      <CaddieDoneHaptic />
      <SideNav onHomePress={onHomePress} />
      <div ref={homeSurface} className="flex min-h-screen flex-col sm:pl-20 lg:pl-60">
        <TopBar />
        <main className="flex flex-1 flex-col pb-24 sm:pb-10">
          {pathname === "/" && manualRefresh && (
            <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+4rem)] z-30 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fairway-100 bg-page px-3 py-1.5 text-xs font-semibold text-fairway-700 shadow-sm">
                <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />
                {t("home.refreshingCommunity")}
              </span>
            </div>
          )}
          <SuspensionBanner />
          {/* Main tabs only: never above a chat thread or a form. */}
          {isRootTab && <WhatsNewBanner />}
          {/* flex-1 on both this wrapper and, for root tabs, on
              RootTabCarousel's own root — lets the swipe-detection region
              fill any leftover viewport space below a short tab's actual
              content (e.g. Chat with few conversations) without growing
              the page's scrollable height, since flex-1 only claims space
              already available in this column, never adds to it. */}
          {/* contentRef: the column the chat list <-> conversation
              transition moves (lib/useChatRouteMotion.ts); main clips its
              horizontal overflow while it runs. */}
          <div
            ref={desktopChat ? undefined : contentRef}
            className={`mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8 ${contentWidthClass(pathname)}`}
          >
            {desktopChat ? (
              <DesktopChatLayout>{pathname === "/messages" ? null : children}</DesktopChatLayout>
            ) : isRootTab ? (
              <RootTabCarousel activePath={pathname} />
            ) : (
              children
            )}
          </div>
        </main>
      </div>
      <BottomNav onHomePress={onHomePress} />
    </div>
  );
}
