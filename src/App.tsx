import { Admin, Login, logout } from "./Access";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";
import type {
  Activity,
  AppNotification,
  Booking,
  Musician,
  TabId,
} from "./types/app";
import {
  cancelBookingApi,
  createBookingApi,
  fetchBootstrap,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  updateBookingApi,
} from "./lib/api";
import type { BookingAction, BookingInput } from "./utils/bookingRules";
import { playNotificationChime } from "./utils/sound";
import { useOnlineStatus } from "./hooks/useOnlineStatus";
import { LiderSMark, SplashScreen } from "./components/BrandLogo";
import { BottomNav, NAV_ITEMS } from "./components/BottomNav";
import { HomeView } from "./components/HomeView";
import { CalendarView } from "./components/CalendarView";
import { BookingsView } from "./components/BookingsView";
import { NotificationsView } from "./components/NotificationsView";
import { BookingFormSheet } from "./components/BookingFormSheet";
import { BookingDetailsSheet } from "./components/BookingDetailsSheet";
import { NotificationBanner } from "./components/NotificationBanner";

interface WsBookingChangedEvent {
  type: "booking:changed";
  action: BookingAction;
  booking: Booking;
  activity: Activity;
  actorMusicianId: number;
  notifications: AppNotification[];
}

export default function App() {
  const autostart =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("autostart") === "1";

  const [showSplash, setShowSplash] = useState(!autostart);
  const [activeTab, setActiveTab] = useState<TabId>("home");

  const [currentMusician, setCurrentMusician] = useState<Musician | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pushPublicKey, setPushPublicKey] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formInitialDate, setFormInitialDate] = useState<string | undefined>(
    undefined,
  );
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  const [detailsBooking, setDetailsBooking] = useState<Booking | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [liveBanner, setLiveBanner] = useState<AppNotification | null>(null);

  const isOnline = useOnlineStatus();
  const currentMusicianRef = useRef<Musician | null>(currentMusician);
  currentMusicianRef.current = currentMusician;

  const bannerTimerRef = useRef<number | null>(null);

  const loadData = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchBootstrap();
      setCurrentMusician(data.currentMusician);
      setBookings(data.bookings);
      setActivities(data.activities);
      setNotifications(data.notifications);
      setPushPublicKey(data.pushPublicKey);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Məlumatları yükləmək mümkün olmadı. İnternet bağlantısını yoxlayın.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const out = () => {
      if (currentMusicianRef.current) location.reload();
    };
    window.addEventListener("signedout", out);
    window.addEventListener("focus", loadData);
    return () => {
      window.removeEventListener("signedout", out);
      window.removeEventListener("focus", loadData);
    };
  }, [loadData]);

  // Real-time WebSocket synchronization with auto-reconnect
  useEffect(() => {
    if (!currentMusician) return;
    if (import.meta.env.PROD && location.protocol === "https:") {
      let stopped=false, pending=false;
      let latest=notifications[0]?.id ?? 0;
      const timer=window.setInterval(async()=>{
        if(document.hidden||pending)return;
        pending=true;
        try{
          const data=await fetchBootstrap();
          if(stopped)return;
          const fresh=data.notifications[0];
          if(fresh&&fresh.id>latest&&!fresh.isRead){
            setLiveBanner(fresh);playNotificationChime();
            if(bannerTimerRef.current)window.clearTimeout(bannerTimerRef.current);
            bannerTimerRef.current=window.setTimeout(()=>setLiveBanner(null),5000);
          }
          latest=fresh?.id??latest;
          setBookings(data.bookings);setNotifications(data.notifications);setActivities(data.activities);
          setDetailsBooking(prev=>prev?data.bookings.find(b=>b.id===prev.id)??null:null);
        }catch{}finally{pending=false}
      },15000);
      return ()=>{stopped=true;window.clearInterval(timer)};
    }
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let closed = false;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const url = `${protocol}//${window.location.host}/ws`;
      ws = new WebSocket(url);

      ws.onopen = () => {
        attempt = 0;
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as WsBookingChangedEvent;
          if (msg.type !== "booking:changed") return;

          setBookings((prev) => {
            const exists = prev.some((b) => b.id === msg.booking.id);
            const updated = exists
              ? prev.map((b) => (b.id === msg.booking.id ? msg.booking : b))
              : [...prev, msg.booking];
            return updated.sort((a, b) =>
              a.weddingDate.localeCompare(b.weddingDate),
            );
          });

          setActivities((prev) => {
            if (prev.some((a) => a.id === msg.activity.id)) return prev;
            return [msg.activity, ...prev].slice(0, 30);
          });

          setDetailsBooking((prev) =>
            prev && prev.id === msg.booking.id ? msg.booking : prev,
          );

          const myId = currentMusicianRef.current?.id;
          const myNotif = msg.notifications.find(
            (n) => n.recipientMusicianId === myId,
          );
          if (myNotif) {
            setNotifications((prev) => {
              if (prev.some((n) => n.id === myNotif.id)) return prev;
              return [myNotif, ...prev];
            });
            setLiveBanner(myNotif);
            playNotificationChime();
            if (bannerTimerRef.current) {
              window.clearTimeout(bannerTimerRef.current);
            }
            bannerTimerRef.current = window.setTimeout(() => {
              setLiveBanner(null);
            }, 5000);
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onclose = (e) => {
        if (!closed && e.code === 4001) {
          location.reload();
          return;
        }
        if (closed) return;
        const delay = Math.min(1000 * 2 ** attempt, 12000);
        attempt += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      ws?.close();
    };
  }, [currentMusician?.id]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleOpenNewBooking = (initialDate?: string) => {
    setFormMode("create");
    setEditingBooking(null);
    setFormInitialDate(initialDate);
    setFormOpen(true);
  };

  const handleOpenEditBooking = (booking: Booking) => {
    setFormMode("edit");
    setEditingBooking(booking);
    setFormInitialDate(booking.weddingDate);
    setFormOpen(true);
  };

  const handleOpenDetails = (booking: Booking) => {
    setDetailsBooking(booking);
    setDetailsOpen(true);
  };

  const handleSubmitBooking = async (
    payload: BookingInput,
    editingId?: number,
  ) => {
    if (editingId) {
      const res = await updateBookingApi(editingId, payload);
      setBookings((prev) =>
        prev
          .map((b) => (b.id === res.booking.id ? res.booking : b))
          .sort((a, b) => a.weddingDate.localeCompare(b.weddingDate)),
      );
      setActivities((prev) =>
        prev.some((a) => a.id === res.activity.id)
          ? prev
          : [res.activity, ...prev],
      );
    } else {
      const res = await createBookingApi(payload);
      setBookings((prev) => {
        if (prev.some((b) => b.id === res.booking.id)) return prev;
        return [...prev, res.booking].sort((a, b) =>
          a.weddingDate.localeCompare(b.weddingDate),
        );
      });
      setActivities((prev) =>
        prev.some((a) => a.id === res.activity.id)
          ? prev
          : [res.activity, ...prev],
      );
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    const res = await cancelBookingApi(bookingId);
    setBookings((prev) =>
      prev.map((b) => (b.id === res.booking.id ? res.booking : b)),
    );
    setActivities((prev) =>
      prev.some((a) => a.id === res.activity.id)
        ? prev
        : [res.activity, ...prev],
    );
  };

  const handleMarkNotificationRead = async (id: number) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
    try {
      await markNotificationReadApi(id);
    } catch {
      // Keep UI responsive; next bootstrap syncs state
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await markAllNotificationsReadApi();
    } catch {
      // Next bootstrap syncs state
    }
  };

  if (!currentMusician) return loading ? <LiderSMark /> : <Login />;
  if (currentMusician.accessRole === "admin" && location.hash === "#admin")
    return <Admin back={() => { location.hash = ""; location.reload(); }} />;
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-[#F7F9FC] text-[#0D1B36]">
        <AnimatePresence>
          {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
        </AnimatePresence>

        <NotificationBanner
          banner={liveBanner}
          onDismiss={() => setLiveBanner(null)}
          onOpen={(notif) => {
            setLiveBanner(null);
            void handleMarkNotificationRead(notif.id);
            const target = bookings.find((b) => b.id === notif.bookingId);
            if (target) {
              handleOpenDetails(target);
            } else {
              setActiveTab("notifications");
            }
          }}
        />

        {/* Desktop / Tablet Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 border-b border-[#0D1B36]/[0.07] bg-white/90 backdrop-blur-md pt-safe">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
            {/* Zone 1: Brand Title */}
            <button
              type="button"
              onClick={() => setActiveTab("home")}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E5EFF]"
            >
              <LiderSMark size={32} />
              <span className="hidden min-[380px]:inline font-display text-base font-bold tracking-tight text-[#0D1B36]">
                Lider S Ansamblı
              </span>
            </button>

            {/* Zone 2: Desktop Single-Line Nav Links */}
            <nav
              aria-label="Masaüstü naviqasiyası"
              className="hidden items-center gap-1 lg:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? "font-semibold text-[#1E5EFF]"
                        : "font-medium text-[#526480] hover:text-[#0D1B36]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-bg"
                        transition={{
                          type: "spring",
                          stiffness: 450,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl bg-[#EBF2FF]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                    {item.id === "notifications" && unreadCount > 0 && (
                      <span className="relative z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1E5EFF] px-1.5 text-[11px] font-bold tabular-nums text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="flex gap-3 text-sm font-semibold text-blue-600">
              <button onClick={logout}>Çıxış</button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-6xl px-4 pt-5 pb-24 sm:px-6 sm:pt-7 lg:pb-12">
          {!isOnline && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
            >
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>
                İnternet bağlantısı yoxdur. Yaddaşdakı son məlumatlar
                göstərilir.
              </span>
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D93848]/20 bg-[#FDEEEF] px-4 py-3 text-sm text-[#B42332]"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadData();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#B42332] shadow-xs hover:bg-rose-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Yenidən yoxla</span>
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === "home" && (
                <HomeView
                  currentMusician={currentMusician}
                  bookings={bookings}
                  activities={activities}
                  unreadCount={unreadCount}
                  loading={loading}
                  onOpenNewBooking={handleOpenNewBooking}
                  onOpenBookingDetails={handleOpenDetails}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === "calendar" && (
                <CalendarView
                  bookings={bookings}
                  onOpenNewBooking={handleOpenNewBooking}
                  onOpenBookingDetails={handleOpenDetails}
                  onEditBooking={handleOpenEditBooking}
                />
              )}

              {activeTab === "bookings" && (
                <BookingsView
                  bookings={bookings}
                  loading={loading}
                  onOpenNewBooking={() => handleOpenNewBooking()}
                  onOpenBookingDetails={handleOpenDetails}
                />
              )}

              {activeTab === "notifications" && (
                <NotificationsView
                  notifications={notifications}
                  bookings={bookings}
                  pushPublicKey={pushPublicKey}

                  loading={loading}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllRead}
                  onOpenBookingDetails={handleOpenDetails}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          unreadCount={unreadCount}
        />

        {/* Interactive Modals / Bottom Sheets */}
        <BookingFormSheet
          open={formOpen}
          onClose={() => setFormOpen(false)}
          mode={formMode}
          initialDate={formInitialDate}
          editingBooking={editingBooking}
          bookings={bookings}
          onSubmit={handleSubmitBooking}
        />

        <BookingDetailsSheet
          canManage={
            currentMusician.accessRole === "admin" ||
            detailsBooking?.createdByMusicianId === currentMusician.id
          }
          booking={detailsBooking}
          open={detailsOpen}
          onClose={() => setDetailsOpen(false)}
          onEdit={handleOpenEditBooking}
          onCancelBooking={handleCancelBooking}
        />
      </div>
    </MotionConfig>
  );
}
