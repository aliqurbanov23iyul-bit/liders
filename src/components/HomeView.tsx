import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bell,
  CalendarCheck2,
  CalendarPlus,
  Clock,
  MapPin,
  Music2,
  Plus,
} from 'lucide-react';
import type { Activity, Booking, Musician, TabId } from '../types/app';
import {
  formatDateAz,
  formatDateShortAz,
  formatDateWithWeekdayAz,
  formatMonthYearAz,
  formatRelativeTimestampAz,
  getBakuNowParts,
  getDaysUntilAz,
  getGreetingAz,
} from '../utils/dateAz';
import { selectNextUpcomingBooking } from '../utils/bookingRules';

interface HomeViewProps {
  currentMusician: Musician;
  bookings: Booking[];
  activities: Activity[];
  unreadCount: number;
  loading: boolean;
  onOpenNewBooking: (initialDate?: string) => void;
  onOpenBookingDetails: (booking: Booking) => void;
  onNavigateTab: (tab: TabId) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  currentMusician,
  bookings,
  activities,
  unreadCount,
  loading,
  onOpenNewBooking,
  onOpenBookingDetails,
  onNavigateTab,
}) => {
  const nowParts = getBakuNowParts();
  const todayStr = nowParts.dateStr;
  const currentMonthPrefix = todayStr.slice(0, 7); // YYYY-MM

  const nextWedding = selectNextUpcomingBooking(bookings, todayStr);
  const nextCountdown = nextWedding ? getDaysUntilAz(nextWedding.weddingDate, todayStr) : null;

  const todaysWedding = bookings.find(
    (b) => b.status === 'confirmed' && b.weddingDate === todayStr,
  );

  const monthBookings = bookings
    .filter((b) => b.status === 'confirmed' && b.weddingDate.startsWith(currentMonthPrefix))
    .sort((a, b) => a.weddingDate.localeCompare(b.weddingDate));

  return (
    <div className="space-y-5">
      {/* Top Personalized Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-start justify-between gap-4"
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#526480]">
            {formatDateWithWeekdayAz(todayStr)}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0D1B36] sm:text-3xl text-balance">
            {getGreetingAz(nowParts.hour, currentMusician.name)}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => onNavigateTab('notifications')}
            aria-label={
              unreadCount > 0
                ? `Bildirişlər (${unreadCount} oxunmamış)`
                : 'Bildirişlər'
            }
            className="relative flex min-h-[44px] min-w-[44px] items-center justify-center rounded-2xl border border-[#0D1B36]/[0.08] bg-white text-[#0D1B36] shadow-[0_2px_10px_rgba(11,34,73,0.04)] transition-colors hover:bg-[#EFF4FC]"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <motion.span
                key={unreadCount}
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 480, damping: 22 }}
                className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1E5EFF] px-1 text-[11px] font-bold tabular-nums text-white"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </motion.span>
            )}
          </motion.button>
        </div>
      </motion.section>

      {/* Primary Action + Hero Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left / Primary Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Primary CTA + Next Wedding Highlight */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-5 shadow-[0_6px_24px_rgba(11,34,73,0.05)] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1E5EFF]">Növbəti toy</p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {nextWedding
                    ? 'Qarşıdakı təsdiqlənmiş proqram'
                    : 'Təqvimdə qarşıdakı sifarişlər'}
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                whileHover={{ y: -1 }}
                onClick={() => onOpenNewBooking()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#1E5EFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,94,255,0.26)] transition-colors hover:bg-[#174EDB] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
                <span>Yeni sifariş</span>
              </motion.button>
            </div>

            {loading ? (
              <div className="mt-5 space-y-3 animate-pulse">
                <div className="h-7 w-2/3 rounded-xl bg-[#EFF4FC]" />
                <div className="h-4 w-1/2 rounded-lg bg-[#EFF4FC]" />
              </div>
            ) : nextWedding ? (
              <button
                type="button"
                onClick={() => onOpenBookingDetails(nextWedding)}
                className="group mt-5 block w-full rounded-2xl bg-[#EFF4FC]/80 p-4 text-left transition-colors hover:bg-[#E5EEFC] focus-visible:outline-2 focus-visible:outline-[#1E5EFF]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#1E5EFF]">
                      <span>{formatDateWithWeekdayAz(nextWedding.weddingDate)}</span>
                      {nextCountdown && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-[#0B2249]">
                            {nextCountdown.label}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#0D1B36] sm:text-2xl">
                      {nextWedding.venue}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526480]">
                      {nextWedding.startTime && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#1E5EFF]" />
                          {nextWedding.startTime}
                        </span>
                      )}
                      <span>Əlavə edən: {nextWedding.createdByName}</span>
                    </div>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E5EFF] shadow-xs transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ) : (
              <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#F7F9FC] p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EBF2FF] text-[#1E5EFF]">
                    <Music2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0D1B36]">
                      Hələ qarşıdakı toy sifarişi yoxdur
                    </p>
                    <p className="mt-0.5 text-xs text-[#526480]">
                      Boş tarixləri yoxlayıb saniyələr ərzində sifariş əlavə edə bilərsiniz.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('calendar')}
                  className="min-h-[40px] shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1E5EFF] shadow-xs transition-colors hover:bg-[#EFF4FC]"
                >
                  Təqvimə bax
                </button>
              </div>
            )}
          </motion.section>

          {/* Today's Program + This Month Bookings Row */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Bu günün proqramı */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-5 shadow-[0_4px_18px_rgba(11,34,73,0.04)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0D1B36]">
                    Bu günün proqramı
                  </h2>
                  <span className="text-xs font-medium text-[#64748B]">
                    {formatDateShortAz(todayStr)}
                  </span>
                </div>

                {loading ? (
                  <div className="mt-4 h-14 rounded-2xl bg-[#EFF4FC] animate-pulse" />
                ) : todaysWedding ? (
                  <button
                    type="button"
                    onClick={() => onOpenBookingDetails(todaysWedding)}
                    className="mt-4 block w-full rounded-2xl bg-[#EAF8F1] p-3.5 text-left transition-colors hover:bg-[#DCF3E7]"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F7B4E]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>Bu gün toy var</span>
                    </div>
                    <p className="mt-1 font-display text-base font-bold text-[#0D1B36]">
                      {todaysWedding.venue}
                    </p>
                    {todaysWedding.startTime && (
                      <p className="mt-1 text-xs tabular-nums text-[#344966]">
                        Başlama saatı: {todaysWedding.startTime}
                      </p>
                    )}
                  </button>
                ) : (
                  <div className="mt-4 rounded-2xl bg-[#F7F9FC] p-3.5">
                    <p className="text-sm font-medium text-[#344966]">
                      Bu gün üçün toy sifarişi yoxdur
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Gün hazırda boşdur.
                    </p>
                  </div>
                )}
              </div>

              {!todaysWedding && (
                <button
                  type="button"
                  onClick={() => onOpenNewBooking(todayStr)}
                  className="mt-4 flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#EFF4FC] px-3 py-2 text-xs font-semibold text-[#1E5EFF] transition-colors hover:bg-[#E2ECFC]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  <span>Bu günə sifariş yaz</span>
                </button>
              )}
            </motion.section>

            {/* Bu ayın sifarişləri */}
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-5 shadow-[0_4px_18px_rgba(11,34,73,0.04)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0D1B36]">
                    Bu ayın sifarişləri
                  </h2>
                  <span className="text-xs font-medium text-[#64748B]">
                    {formatMonthYearAz(nowParts.year, nowParts.month - 1)}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold tabular-nums text-[#0D1B36]">
                    {loading ? '–' : monthBookings.length}
                  </span>
                  <span className="text-xs text-[#526480]">təsdiqlənmiş toy</span>
                </div>

                {!loading && monthBookings.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {monthBookings.slice(0, 3).map((b) => (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => onOpenBookingDetails(b)}
                          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[#F7F9FC]"
                        >
                          <span className="truncate font-semibold text-[#0D1B36]">{b.venue}</span>
                          <span className="shrink-0 tabular-nums text-[#526480]">
                            {formatDateShortAz(b.weddingDate)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !loading && (
                    <p className="mt-3 text-xs text-[#64748B]">
                      Cari ay üzrə hələ təsdiqlənmiş toy yoxdur.
                    </p>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigateTab('calendar')}
                className="mt-4 flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#EFF4FC] px-3 py-2 text-xs font-semibold text-[#1E5EFF] transition-colors hover:bg-[#E2ECFC]"
              >
                <CalendarCheck2 className="h-3.5 w-3.5" />
                <span>Təqvimdə göstər</span>
              </button>
            </motion.section>
          </div>
        </div>

        {/* Right / Recent Activity Column */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-5 shadow-[0_4px_18px_rgba(11,34,73,0.04)] lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0D1B36]">
              Son fəaliyyətlər
            </h2>
            {activities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('bookings')}
                className="text-xs font-semibold text-[#1E5EFF] hover:underline"
              >
                Bütün sifarişlər
              </button>
            )}
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-center gap-3 animate-pulse">
                  <div className="h-9 w-9 rounded-full bg-[#EFF4FC]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-4/5 rounded bg-[#EFF4FC]" />
                    <div className="h-3 w-1/3 rounded bg-[#EFF4FC]" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="mt-5 rounded-2xl bg-[#F7F9FC] px-4 py-8 text-center">
              <p className="text-sm font-semibold text-[#0D1B36]">
                Fəaliyyət tarixçəsi boşdur
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#526480]">
                Musiqiçilər yeni toy sifarişi əlavə etdikdə və ya dəyişiklik etdikdə burada görünəcək.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#0D1B36]/[0.06]">
              {activities.slice(0, 6).map((act) => {
                const relatedBooking = bookings.find((b) => b.id === act.bookingId);
                return (
                  <li key={act.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      disabled={!relatedBooking}
                      onClick={() => relatedBooking && onOpenBookingDetails(relatedBooking)}
                      className="flex w-full items-start gap-3 rounded-xl p-1 text-left transition-colors hover:bg-[#F7F9FC] disabled:cursor-default disabled:hover:bg-transparent"
                    >
                      <span
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: act.actorColor }}
                      >
                        {act.actorInitials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-snug text-[#0D1B36]">{act.summaryAz}</p>
                        <p className="mt-1 text-xs text-[#64748B]">
                          {formatDateAz(act.weddingDate)} ·{' '}
                          {formatRelativeTimestampAz(act.createdAt)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.section>
      </div>
    </div>
  );
};
