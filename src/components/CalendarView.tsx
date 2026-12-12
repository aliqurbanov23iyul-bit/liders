import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
} from 'lucide-react';
import type { Booking } from '../types/app';
import {
  AZ_MONTHS_CAP,
  AZ_WEEKDAYS_SHORT,
  buildCalendarGrid,
  formatDateAz,
  formatDateWithWeekdayAz,
  formatMonthYearAz,
  getDaysUntilAz,
  getTodayBakuDateStr,
  parseDateParts,
} from '../utils/dateAz';
import { BottomSheet } from './ui/CustomControls';

interface CalendarViewProps {
  bookings: Booking[];
  onOpenNewBooking: (dateStr: string) => void;
  onOpenBookingDetails: (booking: Booking) => void;
  onEditBooking: (booking: Booking) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  bookings,
  onOpenNewBooking,
  onOpenBookingDetails,
  onEditBooking,
}) => {
  const todayStr = getTodayBakuDateStr();
  const todayParts = parseDateParts(todayStr);

  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth0, setViewMonth0] = useState(todayParts.month - 1);
  const [direction, setDirection] = useState(1);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [pickerOpen, setPickerOpen] = useState(false);

  const activeBookingsByDate = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const b of bookings) {
      if (b.status === 'confirmed') {
        map.set(b.weddingDate, b);
      }
    }
    return map;
  }, [bookings]);

  const cells = useMemo(
    () => buildCalendarGrid(viewYear, viewMonth0),
    [viewYear, viewMonth0],
  );

  const stepMonth = (delta: number) => {
    setDirection(delta >= 0 ? 1 : -1);
    const dt = new Date(Date.UTC(viewYear, viewMonth0 + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth0(dt.getUTCMonth());
  };

  const jumpToToday = () => {
    const currentIdx = viewYear * 12 + viewMonth0;
    const targetIdx = todayParts.year * 12 + (todayParts.month - 1);
    setDirection(targetIdx >= currentIdx ? 1 : -1);
    setViewYear(todayParts.year);
    setViewMonth0(todayParts.month - 1);
    setSelectedDate(todayStr);
  };

  const selectedBooking = activeBookingsByDate.get(selectedDate) ?? null;
  const selectedCountdown = getDaysUntilAz(selectedDate, todayStr);

  const monthKey = `${viewYear}-${String(viewMonth0 + 1).padStart(2, '0')}`;
  const monthBookedCount = useMemo(
    () =>
      bookings.filter(
        (b) => b.status === 'confirmed' && b.weddingDate.startsWith(monthKey),
      ).length,
    [bookings, monthKey],
  );

  const yearList = Array.from({ length: 6 }, (_, i) => todayParts.year - 1 + i);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Calendar Card */}
        <section className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-4 shadow-[0_6px_24px_rgba(11,34,73,0.05)] sm:p-6 lg:col-span-7">
          {/* Calendar Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-label="Ay və ili seç"
              className="flex min-h-[44px] items-center gap-2 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-[#EFF4FC]"
            >
              <span className="font-display text-lg font-bold tracking-tight text-[#0D1B36] sm:text-xl">
                {formatMonthYearAz(viewYear, viewMonth0)}
              </span>
              <ChevronDown className="h-4 w-4 text-[#526480]" />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={jumpToToday}
                className="min-h-[40px] rounded-xl bg-[#EFF4FC] px-3 py-1.5 text-xs font-semibold text-[#1E5EFF] transition-colors hover:bg-[#E2ECFC] whitespace-nowrap"
              >
                Bu gün
              </button>
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="Əvvəlki ay"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#0D1B36]/[0.08] bg-white text-[#0D1B36] transition-colors hover:bg-[#F7F9FC]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="Növbəti ay"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#0D1B36]/[0.08] bg-white text-[#0D1B36] transition-colors hover:bg-[#F7F9FC]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Subtle legend + month summary */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#0D1B36]/[0.06] pb-3 text-xs text-[#526480]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#129A63]" />
                Boş tarix
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D93848]" />
                Sifariş var
              </span>
            </div>
            <span className="tabular-nums text-[#344966]">
              Bu ay: {monthBookedCount} toy
            </span>
          </div>

          {/* Weekday Headers */}
          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {AZ_WEEKDAYS_SHORT.map((wd) => (
              <div
                key={wd}
                className="py-1.5 text-xs font-semibold text-[#64748B]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Swipeable Animated Month Grid */}
          <div className="mt-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={monthKey}
                custom={direction}
                initial={{ opacity: 0, x: direction > 0 ? 32 : -32 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -32 : 32 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_e, info) => {
                  if (info.offset.x < -55 || info.velocity.x < -300) {
                    stepMonth(1);
                  } else if (info.offset.x > 55 || info.velocity.x > 300) {
                    stepMonth(-1);
                  }
                }}
                className="grid grid-cols-7 gap-1.5 touch-pan-y"
              >
                {cells.map((cell) => {
                  const isBooked = activeBookingsByDate.has(cell.dateStr);
                  const isSelected = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === todayStr;

                  return (
                    <motion.button
                      key={cell.dateStr}
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => {
                        setSelectedDate(cell.dateStr);
                        if (!cell.isCurrentMonth) {
                          const p = parseDateParts(cell.dateStr);
                          setViewYear(p.year);
                          setViewMonth0(p.month - 1);
                        }
                      }}
                      aria-label={`${formatDateAz(cell.dateStr)}, ${
                        isBooked ? 'sifariş var' : 'boş tarix'
                      }`}
                      aria-pressed={isSelected}
                      className={`relative flex min-h-[50px] flex-col items-center justify-center rounded-2xl text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5EFF] sm:min-h-[56px] ${
                        !cell.isCurrentMonth
                          ? 'text-[#9AA8BE] hover:bg-[#F7F9FC]'
                          : isSelected
                            ? 'text-white'
                            : isBooked
                              ? 'bg-[#FDEEEF]/75 font-semibold text-[#8E1F2D] hover:bg-[#FDEEEF]'
                              : isToday
                                ? 'bg-[#EBF2FF] font-bold text-[#1E5EFF]'
                                : 'font-medium text-[#0D1B36] hover:bg-[#F4F7FC]'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="calendar-selected-day"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="absolute inset-0 rounded-2xl bg-[#1E5EFF] shadow-[0_6px_16px_rgba(30,94,255,0.28)]"
                        />
                      )}

                      <span className="relative z-10 font-display text-[15px] leading-none">
                        {cell.day}
                      </span>

                      {cell.isCurrentMonth && (
                        <span
                          className={`relative z-10 mt-1.5 h-1.5 w-1.5 rounded-full ${
                            isSelected
                              ? isBooked
                                ? 'bg-[#FFD1D6]'
                                : 'bg-[#A7F3D0]'
                              : isBooked
                                ? 'bg-[#D93848]'
                                : 'bg-[#129A63]'
                          }`}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* Selected Date Inspection / Action Panel */}
        <section className="lg:col-span-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedDate}-${selectedBooking?.id ?? 'free'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white p-5 shadow-[0_6px_24px_rgba(11,34,73,0.05)] sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    selectedBooking ? 'text-[#C42B3B]' : 'text-[#0F7B4E]'
                  }`}
                >
                  {selectedBooking ? 'Rezerv edilmiş tarix' : 'Boş tarix'}
                </span>
                {selectedCountdown.label && (
                  <span className="tabular-nums text-[#526480]">
                    {selectedCountdown.label}
                  </span>
                )}
              </div>

              <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#0D1B36]">
                {formatDateWithWeekdayAz(selectedDate)}
              </h2>

              {selectedBooking ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl bg-[#FDEEEF]/65 p-4">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C42B3B]" />
                      <div>
                        <p className="font-display text-lg font-bold text-[#0D1B36]">
                          {selectedBooking.venue}
                        </p>
                        {selectedBooking.startTime && (
                          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-[#526480]">
                            <Clock className="h-3.5 w-3.5" />
                            Saat {selectedBooking.startTime}
                          </p>
                        )}
                      </div>
                    </div>

                    {selectedBooking.clientName && (
                      <p className="mt-2.5 text-xs text-[#344966]">
                        Sifarişçi: {selectedBooking.clientName}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2 text-xs text-[#526480]">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: selectedBooking.createdByColor }}
                      >
                        {selectedBooking.createdByInitials}
                      </span>
                      <span>Əlavə edən: {selectedBooking.createdByName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenBookingDetails(selectedBooking)}
                      className="min-h-[46px] flex-1 rounded-2xl bg-[#EFF4FC] px-4 py-2.5 text-sm font-semibold text-[#0D1B36] transition-colors hover:bg-[#E2ECFC]"
                    >
                      Ətraflı bax
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBooking(selectedBooking)}
                      className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl bg-[#1E5EFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#174EDB]"
                    >
                      <Pencil className="h-4 w-4" />
                      <span>Düzəliş et</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl bg-[#EAF8F1]/80 p-4">
                    <p className="text-sm font-semibold text-[#0D1B36]">
                      Bu tarix ansambl üçün uyğundur
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#344966]">
                      Yeni toy sifarişi əlavə etdikdə tarix avtomatik seçiləcək və bütün üzvlərə dərhal bildiriş göndəriləcək.
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onOpenNewBooking(selectedDate)}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1E5EFF] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,94,255,0.24)] transition-colors hover:bg-[#174EDB]"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Bu tarixə sifariş əlavə et</span>
                  </motion.button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>

      {/* Quick Month & Year Selector Sheet */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Ay və il seçimi"
        subtitle="İstənilən aya sürətli keçid edin"
      >
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-semibold text-[#526480]">İl</p>
            <div className="grid grid-cols-3 gap-2">
              {yearList.map((y) => {
                const active = y === viewYear;
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setViewYear(y)}
                    className={`min-h-[44px] rounded-2xl text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'bg-[#1E5EFF] text-white'
                        : 'bg-[#F4F7FC] text-[#0D1B36] hover:bg-[#E8EFFB]'
                    }`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#526480]">Ay</p>
            <div className="grid grid-cols-3 gap-2">
              {AZ_MONTHS_CAP.map((mName, idx) => {
                const active = idx === viewMonth0;
                return (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setViewMonth0(idx);
                      setPickerOpen(false);
                    }}
                    className={`min-h-[44px] rounded-2xl px-2 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#1E5EFF] text-white'
                        : 'bg-[#F4F7FC] text-[#0D1B36] hover:bg-[#E8EFFB]'
                    }`}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
