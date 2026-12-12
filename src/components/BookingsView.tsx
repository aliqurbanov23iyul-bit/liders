import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarDays, ChevronRight, Clock, Plus, Search, X } from 'lucide-react';
import type { Booking } from '../types/app';
import {
  formatDateWithWeekdayAz,
  getDaysUntilAz,
  getTodayBakuDateStr,
} from '../utils/dateAz';
import { filterBookingsForView } from '../utils/bookingRules';
import { SegmentedControl } from './ui/CustomControls';

interface BookingsViewProps {
  bookings: Booking[];
  loading: boolean;
  onOpenNewBooking: () => void;
  onOpenBookingDetails: (booking: Booking) => void;
}

type FilterMode = 'active' | 'cancelled' | 'all';

export const BookingsView: React.FC<BookingsViewProps> = ({
  bookings,
  loading,
  onOpenNewBooking,
  onOpenBookingDetails,
}) => {
  const [filter, setFilter] = useState<FilterMode>('active');
  const [query, setQuery] = useState('');
  const todayStr = getTodayBakuDateStr();

  const activeCount = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed').length,
    [bookings],
  );
  const cancelledCount = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled').length,
    [bookings],
  );

  const visibleBookings = useMemo(() => {
    const base = filterBookingsForView(bookings, filter, todayStr);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (b) =>
        b.venue.toLowerCase().includes(q) ||
        (b.clientName && b.clientName.toLowerCase().includes(q)) ||
        b.createdByName.toLowerCase().includes(q),
    );
  }, [bookings, filter, todayStr, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0D1B36]">
            Sifarişlər
          </h1>
          <p className="mt-0.5 text-sm text-[#526480]">
            Ansamblın bütün təsdiqlənmiş və ləğv edilmiş toy sifarişləri
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenNewBooking}
          className="flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#1E5EFF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,94,255,0.24)] transition-colors hover:bg-[#174EDB] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span>Yeni sifariş</span>
        </motion.button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl
          ariaLabel="Sifariş statusu filtri"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'active', label: 'Aktiv', count: activeCount },
            { value: 'cancelled', label: 'Ləğv edilib', count: cancelledCount },
            { value: 'all', label: 'Hamısı', count: bookings.length },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Məkan və ya sifarişçi axtar..."
            aria-label="Məkan və ya sifarişçi axtar"
            className="min-h-[44px] w-full rounded-2xl border border-[#0D1B36]/[0.09] bg-white pr-9 pl-10 text-sm text-[#0D1B36] placeholder:text-[#8A99B0] focus:border-[#1E5EFF] focus:ring-2 focus:ring-[#1E5EFF]/15 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Axtarışı təmizlə"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#64748B] hover:bg-[#EFF4FC]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 rounded-3xl border border-[#0D1B36]/[0.06] bg-white p-5 animate-pulse"
            />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-[#0D1B36]/[0.07] bg-white px-6 py-12 text-center shadow-[0_4px_18px_rgba(11,34,73,0.03)]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EFF4FC] text-[#1E5EFF]">
            <CalendarDays className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0D1B36]">
            {query
              ? 'Axtarışa uyğun sifariş tapılmadı'
              : filter === 'cancelled'
                ? 'Ləğv edilmiş sifariş yoxdur'
                : 'Hələ aktiv toy sifarişi yoxdur'}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#526480]">
            {query
              ? 'Başqa açar sözlə yoxlayın və ya axtarışı təmizləyin.'
              : 'Yeni sifariş düyməsinə toxunaraq ilk toyu dərhal qeydiyyata ala bilərsiniz.'}
          </p>
          {!query && filter !== 'cancelled' && (
            <button
              type="button"
              onClick={onOpenNewBooking}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#1E5EFF] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#174EDB]"
            >
              <Plus className="h-4 w-4" />
              <span>Yeni sifariş əlavə et</span>
            </button>
          )}
        </motion.div>
      ) : (
        <div className="divide-y divide-[#0D1B36]/[0.06] overflow-hidden rounded-3xl border border-[#0D1B36]/[0.07] bg-white shadow-[0_6px_24px_rgba(11,34,73,0.04)]">
          {visibleBookings.map((booking, index) => {
            const isCancelled = booking.status === 'cancelled';
            const countdown = getDaysUntilAz(booking.weddingDate, todayStr);

            return (
              <motion.button
                key={booking.id}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
                onClick={() => onOpenBookingDetails(booking)}
                className="flex min-h-[76px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F7F9FC] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1E5EFF]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span
                      className={`font-semibold ${
                        isCancelled ? 'text-[#C42B3B]' : 'text-[#1E5EFF]'
                      }`}
                    >
                      {formatDateWithWeekdayAz(booking.weddingDate)}
                    </span>
                    <span aria-hidden="true" className="text-[#94A3B8]">
                      ·
                    </span>
                    <span className="tabular-nums text-[#526480]">
                      {isCancelled ? 'Ləğv edilib' : countdown.label}
                    </span>
                  </div>

                  <p
                    className={`mt-1 truncate font-display text-base font-bold ${
                      isCancelled ? 'text-[#64748B] line-through' : 'text-[#0D1B36]'
                    }`}
                  >
                    {booking.venue}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#64748B]">
                    {booking.startTime && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {booking.startTime}
                      </span>
                    )}
                    <span>Əlavə edən: {booking.createdByName}</span>
                    {booking.clientName && <span>· {booking.clientName}</span>}
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
};
