import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  User,
} from 'lucide-react';
import type { Booking } from '../types/app';
import {
  formatBakuDateTimeAz,
  formatDateWithWeekdayAz,
  getDaysUntilAz,
  getTodayBakuDateStr,
} from '../utils/dateAz';
import { BottomSheet } from './ui/CustomControls';

interface BookingDetailsSheetProps { canManage:boolean;
  booking: Booking | null;
  open: boolean;
  onClose: () => void;
  onEdit: (booking: Booking) => void;
  onCancelBooking: (bookingId: number) => Promise<void>;
}

export const BookingDetailsSheet: React.FC<BookingDetailsSheetProps> = ({
  booking,
  open,
  onClose,
  canManage,onEdit,
  onCancelBooking,
}) => {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmingCancel(false);
      setCancelling(false);
      setErrorMsg(null);
    }
  }, [open, booking?.id]);

  if (!booking) return null;

  const isCancelled = booking.status === 'cancelled';
  const countdown = getDaysUntilAz(booking.weddingDate, getTodayBakuDateStr());

  const handleConfirmCancel = async () => {
    setCancelling(true);
    setErrorMsg(null);
    try {
      await onCancelBooking(booking.id);
      setConfirmingCancel(false);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Sifariş ləğv edilə bilmədi.',
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Toy sifarişi təfərrüatları"
      subtitle={formatDateWithWeekdayAz(booking.weddingDate)}
      footer={!canManage?null:
        isCancelled ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] w-full rounded-2xl bg-[#EFF4FC] px-4 py-3 text-sm font-semibold text-[#0D1B36] transition-colors hover:bg-[#E2EBF8]"
          >
            Bağla
          </button>
        ) : confirmingCancel ? (
          <div className="space-y-2.5">
            <p className="text-center text-xs font-medium text-[#526480]">
              Bu toy sifarişini ləğv etmək istədiyinizə əminsiniz? Tarix yenidən boş görünəcək.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirmingCancel(false)}
                className="min-h-[48px] flex-1 rounded-2xl bg-[#EFF4FC] px-4 py-3 text-sm font-semibold text-[#344966] transition-colors hover:bg-[#E2EBF8]"
              >
                Geri qayıt
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#D93848] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#BE2938] disabled:opacity-60"
              >
                {cancelling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Ləğv edilir...</span>
                  </>
                ) : (
                  <span>Bəli, ləğv et</span>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#D93848]/25 bg-[#FDEEEF]/60 px-4 py-3 text-sm font-semibold text-[#C42B3B] transition-colors hover:bg-[#FDEEEF]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Ləğv et</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(booking);
              }}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1E5EFF] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(30,94,255,0.22)] transition-colors hover:bg-[#174EDB]"
            >
              <Pencil className="h-4 w-4" />
              <span>Düzəliş et</span>
            </button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-[#D93848]/20 bg-[#FDEEEF] px-4 py-3 text-sm text-[#B42332]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={`rounded-2xl p-4 ${
            isCancelled
              ? 'border border-[#D93848]/20 bg-[#FDEEEF]/50'
              : 'bg-[#EFF4FC]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className={isCancelled ? 'text-[#B42332]' : 'text-[#1E5EFF]'}>
              {isCancelled ? 'Ləğv edilmiş sifariş' : 'Təsdiqlənmiş sifariş'}
            </span>
            {!isCancelled && countdown.label && (
              <span className="tabular-nums text-[#344966]">{countdown.label}</span>
            )}
          </div>
          <h3
            className={`mt-1.5 font-display text-xl font-bold tracking-tight ${
              isCancelled ? 'text-[#526480] line-through' : 'text-[#0D1B36]'
            }`}
          >
            {booking.venue}
          </h3>
          {isCancelled && booking.cancelledByName && (
            <p className="mt-1.5 text-xs text-[#B42332]">
              {booking.cancelledByName} tərəfindən ləğv edildi
              {booking.cancelledAt ? ` · ${formatBakuDateTimeAz(booking.cancelledAt)}` : ''}
            </p>
          )}
        </div>

        <div className="divide-y divide-[#0D1B36]/[0.06] rounded-2xl border border-[#0D1B36]/[0.07] bg-white">
          <div className="flex items-center gap-3.5 px-4 py-3.5">
            <Calendar className="h-4 w-4 shrink-0 text-[#1E5EFF]" />
            <div className="min-w-0">
              <p className="text-xs text-[#64748B]">Toy tarixi</p>
              <p className="text-sm font-semibold text-[#0D1B36]">
                {formatDateWithWeekdayAz(booking.weddingDate)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 px-4 py-3.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#1E5EFF]" />
            <div className="min-w-0">
              <p className="text-xs text-[#64748B]">Məkan</p>
              <p className="text-sm font-semibold text-[#0D1B36]">{booking.venue}</p>
            </div>
          </div>

          {booking.startTime && (
            <div className="flex items-center gap-3.5 px-4 py-3.5">
              <Clock className="h-4 w-4 shrink-0 text-[#1E5EFF]" />
              <div className="min-w-0">
                <p className="text-xs text-[#64748B]">Başlama saatı</p>
                <p className="text-sm font-semibold tabular-nums text-[#0D1B36]">
                  {booking.startTime}
                </p>
              </div>
            </div>
          )}

          {booking.clientName && (
            <div className="flex items-center gap-3.5 px-4 py-3.5">
              <User className="h-4 w-4 shrink-0 text-[#1E5EFF]" />
              <div className="min-w-0">
                <p className="text-xs text-[#64748B]">Sifarişçi</p>
                <p className="text-sm font-semibold text-[#0D1B36]">{booking.clientName}</p>
              </div>
            </div>
          )}

          {booking.contactPhone && (
            <div className="flex items-center gap-3.5 px-4 py-3.5">
              <Phone className="h-4 w-4 shrink-0 text-[#1E5EFF]" />
              <div className="min-w-0">
                <p className="text-xs text-[#64748B]">Əlaqə nömrəsi</p>
                <a
                  href={`tel:${booking.contactPhone.replace(/\s+/g, '')}`}
                  className="text-sm font-semibold tabular-nums text-[#1E5EFF] hover:underline"
                >
                  {booking.contactPhone}
                </a>
              </div>
            </div>
          )}

          {booking.notes && (
            <div className="flex items-start gap-3.5 px-4 py-3.5">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1E5EFF]" />
              <div className="min-w-0">
                <p className="text-xs text-[#64748B]">Əlavə qeydlər</p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#0D1B36]">{booking.notes}</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F7F9FC] px-4 py-3 text-xs text-[#526480]">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: booking.createdByColor }}
            >
              {booking.createdByInitials}
            </span>
            <div>
              <p className="font-semibold text-[#0D1B36]">
                Əlavə edən: {booking.createdByName}
              </p>
              <p className="text-[#64748B]">{formatBakuDateTimeAz(booking.createdAt)}</p>
            </div>
          </div>
          {booking.updatedByName && (
            <span className="text-right text-[#64748B]">
              Son düzəliş: {booking.updatedByName}
            </span>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
