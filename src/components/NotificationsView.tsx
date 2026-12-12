import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Bell, BellOff, CheckCheck, Download, Share, Smartphone } from 'lucide-react';
import type { AppNotification, Booking } from '../types/app';
import { formatRelativeTimestampAz } from '../utils/dateAz';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { savePushSubscriptionApi, urlBase64ToUint8Array } from '../lib/api';
import { BottomSheet, CustomSwitch } from './ui/CustomControls';

interface NotificationsViewProps {
  notifications: AppNotification[];
  bookings: Booking[];
  pushPublicKey: string;
  
  loading: boolean;
  onMarkRead: (id: number) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onOpenBookingDetails: (booking: Booking) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  bookings,
  pushPublicKey,
  
  loading,
  onMarkRead,
  onMarkAllRead,
  onOpenBookingDetails,
}) => {
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const pushSupported =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window;

  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!pushSupported) return;
    setPushEnabled(Notification.permission === 'granted');
  }, [pushSupported]);

  const handleTogglePush = async (nextVal: boolean) => {
    if (!pushSupported) {
      setPushFeedback('Bu brauzer cihaz bildirişlərini dəstəkləmir.');
      return;
    }

    if (!nextVal) {
      setPushEnabled(false);
      setPushFeedback('Bildirişləri tam söndürmək üçün brauzer ayarlarından icazəni ləğv edə bilərsiniz.');
      return;
    }

    setPushBusy(true);
    setPushFeedback(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushEnabled(false);
        setPushFeedback('Bildiriş icazəsi verilmədi. Telefonun brauzer ayarlarını yoxlayın.');
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub && pushPublicKey) {
        const appServerKey = urlBase64ToUint8Array(pushPublicKey);
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: appServerKey.buffer as ArrayBuffer,
        });
      }

      if (sub) {
        await savePushSubscriptionApi(sub.toJSON());
      }
      setPushEnabled(true);
      setPushFeedback('Bu cihazda bildirişlər aktivləşdirildi.');
    } catch {
      setPushEnabled(Notification.permission === 'granted');
      setPushFeedback('Cihaz bildirişinə abunə zamanı xəta yarandı.');
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0D1B36]">
            Bildirişlər
          </h1>
          <p className="mt-0.5 text-sm text-[#526480]">
            {unreadCount > 0
              ? `${unreadCount} oxunmamış bildiriş`
              : 'Bütün bildirişlər oxunub'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void onMarkAllRead()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#EFF4FC] px-3.5 py-2 text-xs font-semibold text-[#1E5EFF] transition-colors hover:bg-[#E2ECFC] whitespace-nowrap"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Hamısını oxunmuş et</span>
          </button>
        )}
      </div>

      {/* Web Push & PWA Install Cards */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          !isInstalled && (isInstallable || isIOS) ? 'lg:grid-cols-2' : ''
        }`}
      >
        <div className="space-y-2">
          <CustomSwitch
            checked={pushEnabled}
            disabled={pushBusy}
            onChange={(val) => void handleTogglePush(val)}
            label="Telefon bildirişləri (Web Push)"
            description={
              pushSupported
                ? 'Tətbiq bağlı olduqda belə yeni toy sifarişlərini dərhal alın'
                : 'Bu cihazda və ya brauzerdə Push bildirişləri dəstəklənmir'
            }
          />
          {pushFeedback && (
            <p className="px-2 text-xs text-[#526480]">{pushFeedback}</p>
          )}
        </div>

        {!isInstalled && (isInstallable || isIOS) && (
          <div className="flex items-center justify-between gap-4 rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-4 shadow-[0_4px_16px_rgba(11,34,73,0.03)]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EBF2FF] text-[#1E5EFF]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0D1B36]">
                  Ana ekrana quraşdır
                </p>
                <p className="text-xs text-[#526480]">
                  Tətbiqi telefonunuzda yerli proqram kimi açın
                </p>
              </div>
            </div>

            {isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-2xl bg-[#1E5EFF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#174EDB]"
              >
                <Download className="h-4 w-4" />
                <span>Quraşdır</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-2xl bg-[#EFF4FC] px-3.5 py-2 text-xs font-semibold text-[#1E5EFF] transition-colors hover:bg-[#E2ECFC]"
              >
                <Share className="h-4 w-4" />
                <span>iPhone təlimatı</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Notifications Feed */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-20 rounded-3xl border border-[#0D1B36]/[0.06] bg-white p-4 animate-pulse"
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white px-6 py-12 text-center shadow-[0_4px_18px_rgba(11,34,73,0.03)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF4FC] text-[#1E5EFF]">
            {pushEnabled ? <Bell className="h-6 w-6" /> : <BellOff className="h-6 w-6" />}
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0D1B36]">
            Hələ bildiriş yoxdur
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#526480]">
            Digər ansambl üzvləri toy sifarişi əlavə etdikdə, yenilədikdə və ya ləğv etdikdə burada bildiriş alacaqsınız.
          </p>
        </motion.div>
      ) : (
        <div className="divide-y divide-[#0D1B36]/[0.06] overflow-hidden rounded-3xl border border-[#0D1B36]/[0.07] bg-white shadow-[0_6px_24px_rgba(11,34,73,0.04)]">
          {notifications.map((notif, idx) => {
            const relatedBooking = bookings.find((b) => b.id === notif.bookingId);
            return (
              <motion.button
                key={notif.id}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
                onClick={() => {
                  if (!notif.isRead) {
                    void onMarkRead(notif.id);
                  }
                  if (relatedBooking) {
                    onOpenBookingDetails(relatedBooking);
                  }
                }}
                className={`flex min-h-[76px] w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-[#F4F7FC] ${
                  !notif.isRead ? 'bg-[#EBF2FF]/55' : 'bg-white'
                }`}
              >
                <span
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: notif.actorColor }}
                >
                  {notif.actorInitials}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-sm leading-snug ${
                        !notif.isRead
                          ? 'font-semibold text-[#0D1B36]'
                          : 'font-medium text-[#344966]'
                      }`}
                    >
                      {notif.titleAz}
                    </p>
                    {!notif.isRead && (
                      <span
                        className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#1E5EFF]"
                        aria-label="Oxunmamış"
                      />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1E5EFF]">{notif.bodyAz}</p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {formatRelativeTimestampAz(notif.createdAt)}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      <BottomSheet
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="iPhone / iPad üçün quraşdırma"
        subtitle="Lider S Ansamblını ana ekrana əlavə edin"
      >
        <ol className="space-y-3 text-sm text-[#0D1B36]">
          <li className="rounded-2xl bg-[#F7F9FC] p-3.5">
            1. Safari brauzerinin alt panelindəki <strong>Paylaş</strong> düyməsinə toxunun.
          </li>
          <li className="rounded-2xl bg-[#F7F9FC] p-3.5">
            2. Aşağı sürüşdürüb <strong>Ana ekrana əlavə et (Add to Home Screen)</strong> seçimini seçin.
          </li>
          <li className="rounded-2xl bg-[#F7F9FC] p-3.5">
            3. Yuxarı sağdakı <strong>Əlavə et</strong> düyməsini təsdiqləyin.
          </li>
        </ol>
      </BottomSheet>
    </div>
  );
};
