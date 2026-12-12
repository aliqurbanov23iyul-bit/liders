import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, ChevronDown, Loader2 } from 'lucide-react';
import type { Booking } from '../types/app';
import { formatDateAz, getTodayBakuDateStr } from '../utils/dateAz';
import { validateBookingPayload, type BookingInput } from '../utils/bookingRules';
import {
  BottomSheet,
  CustomDatePicker,
  CustomTimePicker,
} from './ui/CustomControls';

interface BookingFormSheetProps {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  initialDate?: string;
  editingBooking?: Booking | null;
  bookings: Booking[];
  onSubmit: (payload: BookingInput, editingId?: number) => Promise<void>;
}

export const BookingFormSheet: React.FC<BookingFormSheetProps> = ({
  open,
  onClose,
  mode,
  initialDate,
  editingBooking,
  bookings,
  onSubmit,
}) => {
  const todayStr = getTodayBakuDateStr();
  const [weddingDate, setWeddingDate] = useState(initialDate || todayStr);
  const [venue, setVenue] = useState('');
  const [showExtra, setShowExtra] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setSavedSuccess(false);
    setSubmitting(false);

    if (mode === 'edit' && editingBooking) {
      setWeddingDate(editingBooking.weddingDate);
      setVenue(editingBooking.venue);
      setStartTime(editingBooking.startTime ?? '');
      setClientName(editingBooking.clientName ?? '');
      setContactPhone(editingBooking.contactPhone ?? '');
      setNotes(editingBooking.notes ?? '');
      const hasOptional = Boolean(
        editingBooking.startTime ||
          editingBooking.clientName ||
          editingBooking.contactPhone ||
          editingBooking.notes,
      );
      setShowExtra(hasOptional);
    } else {
      setWeddingDate(initialDate || todayStr);
      setVenue('');
      setStartTime('');
      setClientName('');
      setContactPhone('');
      setNotes('');
      setShowExtra(false);
    }
  }, [open, mode, initialDate, editingBooking, todayStr]);

  const bookedDates = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) {
      if (b.status === 'confirmed') {
        if (mode === 'edit' && editingBooking && b.id === editingBooking.id) continue;
        set.add(b.weddingDate);
      }
    }
    return set;
  }, [bookings, mode, editingBooking]);

  const dateHasConflict = bookedDates.has(weddingDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || savedSuccess) return;

    const validation = validateBookingPayload({
      weddingDate,
      venue,
      startTime: startTime || null,
      clientName: clientName || null,
      contactPhone: contactPhone || null,
      notes: notes || null,
    });

    if (!validation.ok) {
      setErrorMsg(validation.errorAz);
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onSubmit(validation.data, mode === 'edit' ? editingBooking?.id : undefined);
      setSavedSuccess(true);
      window.setTimeout(() => {
        onClose();
      }, 750);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Sifariş yadda saxlanıla bilmədi. Bağlantını yoxlayın.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={mode === 'edit' ? 'Sifarişə düzəliş et' : 'Yeni toy sifarişi'}
      subtitle={
        mode === 'edit'
          ? 'Məlumatları yeniləyin və yadda saxlayın'
          : 'Yalnız tarix və məkan kifayətdir'
      }
      footer={
        savedSuccess ? undefined : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[48px] flex-1 rounded-2xl bg-[#EFF4FC] px-4 py-3 text-sm font-semibold text-[#344966] transition-colors hover:bg-[#E2EBF8] disabled:opacity-50"
            >
              Ləğv et
            </button>
            <motion.button
              type="submit"
              form="booking-form"
              whileTap={{ scale: 0.98 }}
              disabled={submitting}
              className="flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-2xl bg-[#1E5EFF] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,94,255,0.28)] transition-colors hover:bg-[#174EDB] disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saxlanılır...</span>
                </>
              ) : (
                <span>{mode === 'edit' ? 'Yenilə' : 'Sifarişi təsdiqlə'}</span>
              )}
            </motion.button>
          </div>
        )
      }
    >
      <AnimatePresence mode="wait">
        {savedSuccess ? (
          <motion.div
            key="saved-state"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF8F1] text-[#129A63]">
              <Check className="h-8 w-8" strokeWidth={2.75} />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-[#0D1B36]">
              {mode === 'edit' ? 'Sifariş yeniləndi' : 'Sifariş təsdiqləndi'}
            </h3>
            <p className="mt-1 text-sm text-[#526480]">
              {formatDateAz(weddingDate)} · {venue.trim()}
            </p>
          </motion.div>
        ) : (
          <form id="booking-form" onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[#D93848]/20 bg-[#FDEEEF] px-4 py-3 text-sm text-[#B42332]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            <CustomDatePicker
              value={weddingDate}
              onChange={(d) => {
                setWeddingDate(d);
                if (errorMsg) setErrorMsg(null);
              }}
              bookedDates={bookedDates}
            />

            {dateHasConflict && (
              <div className="rounded-2xl border border-[#D93848]/20 bg-[#FDEEEF] px-3.5 py-2.5 text-xs font-medium text-[#B42332]">
                Diqqət: {formatDateAz(weddingDate)} tarixində artıq təsdiqlənmiş toy sifarişi mövcuddur.
              </div>
            )}

            <div>
              <label
                htmlFor="booking-venue-input"
                className="mb-1.5 block text-sm font-semibold text-[#0D1B36]"
              >
                Toy məkanı / Şadlıq sarayı <span className="text-[#D93848]">*</span>
              </label>
              <input
                id="booking-venue-input"
                type="text"
                required
                value={venue}
                onChange={(e) => {
                  setVenue(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Məsələn: Talaçay Şadlıq Sarayı"
                maxLength={140}
                autoComplete="off"
                className="min-h-[50px] w-full rounded-2xl border border-[#0D1B36]/[0.1] bg-white px-4 py-3 text-sm font-medium text-[#0D1B36] placeholder:text-[#8A99B0] focus:border-[#1E5EFF] focus:ring-2 focus:ring-[#1E5EFF]/15 focus:outline-none"
              />
            </div>

            <div className="pt-1">
              <button
                type="button"
                aria-expanded={showExtra}
                onClick={() => setShowExtra((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-[#344966] transition-colors hover:bg-[#EAF0FA]"
              >
                <span>Əlavə məlumatlar (istəyə bağlı)</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#526480] transition-transform duration-200 ${
                    showExtra ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {showExtra && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3.5 pt-3.5">
                      <CustomTimePicker value={startTime} onChange={setStartTime} />

                      <div>
                        <label
                          htmlFor="booking-client-name"
                          className="mb-1.5 block text-sm font-semibold text-[#0D1B36]"
                        >
                          Sifarişçinin adı
                        </label>
                        <input
                          id="booking-client-name"
                          type="text"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Məsələn: Anar bəy"
                          maxLength={100}
                          className="min-h-[48px] w-full rounded-2xl border border-[#0D1B36]/[0.1] bg-white px-4 py-2.5 text-sm text-[#0D1B36] placeholder:text-[#8A99B0] focus:border-[#1E5EFF] focus:ring-2 focus:ring-[#1E5EFF]/15 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="booking-contact-phone"
                          className="mb-1.5 block text-sm font-semibold text-[#0D1B36]"
                        >
                          Əlaqə nömrəsi
                        </label>
                        <input
                          id="booking-contact-phone"
                          type="tel"
                          inputMode="tel"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="+994 50 000 00 00"
                          maxLength={40}
                          className="min-h-[48px] w-full rounded-2xl border border-[#0D1B36]/[0.1] bg-white px-4 py-2.5 text-sm tabular-nums text-[#0D1B36] placeholder:text-[#8A99B0] focus:border-[#1E5EFF] focus:ring-2 focus:ring-[#1E5EFF]/15 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="booking-notes"
                          className="mb-1.5 block text-sm font-semibold text-[#0D1B36]"
                        >
                          Əlavə qeydlər
                        </label>
                        <textarea
                          id="booking-notes"
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Proqram və ya məkanla bağlı qısa qeyd..."
                          maxLength={500}
                          className="w-full resize-none rounded-2xl border border-[#0D1B36]/[0.1] bg-white px-4 py-3 text-sm text-[#0D1B36] placeholder:text-[#8A99B0] focus:border-[#1E5EFF] focus:ring-2 focus:ring-[#1E5EFF]/15 focus:outline-none"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </form>
        )}
      </AnimatePresence>
    </BottomSheet>
  );
};
