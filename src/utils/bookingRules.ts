import { formatDateShortAz, isValidDateStr, isValidTime24 } from './dateAz.ts';

export type BookingStatus = 'confirmed' | 'cancelled';
export type BookingAction = 'created' | 'updated' | 'cancelled';

export interface BookingInput {
  weddingDate: string;
  venue: string;
  startTime?: string | null;
  clientName?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
}

export interface ValidatedBookingInput {
  weddingDate: string;
  venue: string;
  startTime: string | null;
  clientName: string | null;
  contactPhone: string | null;
  notes: string | null;
}

export type ValidationResult =
  | { ok: true; data: ValidatedBookingInput }
  | { ok: false; errorAz: string };

function normalizeOptionalText(value: string | null | undefined, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export function validateBookingPayload(input: Partial<BookingInput>): ValidationResult {
  const weddingDate = typeof input.weddingDate === 'string' ? input.weddingDate.trim() : '';
  if (!weddingDate || !isValidDateStr(weddingDate)) {
    return {
      ok: false,
      errorAz: 'Zəhmət olmasa düzgün toy tarixi seçin.',
    };
  }

  const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
  if (venue.length < 2) {
    return {
      ok: false,
      errorAz: 'Toy məkanı və ya şadlıq sarayının adını daxil edin.',
    };
  }
  if (venue.length > 140) {
    return {
      ok: false,
      errorAz: 'Toy məkanının adı 140 simvoldan uzun olmamalıdır.',
    };
  }

  const rawTime = typeof input.startTime === 'string' ? input.startTime.trim() : '';
  if (rawTime && !isValidTime24(rawTime)) {
    return {
      ok: false,
      errorAz: 'Başlama saatı 24 saatlıq formatda (məsələn, 18:30) olmalıdır.',
    };
  }

  const startTime = rawTime ? rawTime : null;
  const clientName = normalizeOptionalText(input.clientName, 100);
  const contactPhone = normalizeOptionalText(input.contactPhone, 40);
  const notes = normalizeOptionalText(input.notes, 500);

  return {
    ok: true,
    data: {
      weddingDate,
      venue,
      startTime,
      clientName,
      contactPhone,
      notes,
    },
  };
}

export function buildNotificationContent(params: {
  actorName: string;
  action: BookingAction;
  weddingDate: string;
  venue: string;
}): { titleAz: string; bodyAz: string } {
  const shortDate = formatDateShortAz(params.weddingDate);
  if (params.action === 'created') {
    return {
      titleAz: `${params.actorName} ${shortDate} tarixi üçün toy sifarişi əlavə etdi — ${params.venue}.`,
      bodyAz: "",
    };
  }
  if (params.action === 'updated') {
    return {
      titleAz: `${params.actorName} ${shortDate} tarixli sifarişə düzəliş etdi.`,
      bodyAz: params.venue,
    };
  }
  return {
    titleAz: `${params.actorName} ${shortDate} tarixli toy sifarişini ləğv etdi.`,
    bodyAz: params.venue,
  };
}

export interface MinimalBooking {
  id: number;
  weddingDate: string;
  status: string;
  startTime?: string | null;
}

export function selectNextUpcomingBooking<T extends MinimalBooking>(
  bookings: T[],
  todayDateStr: string,
): T | null {
  const upcoming = bookings
    .filter((b) => b.status === 'confirmed' && b.weddingDate >= todayDateStr)
    .sort((a, b) => a.weddingDate.localeCompare(b.weddingDate));
  return upcoming[0] ?? null;
}

export function filterBookingsForView<T extends MinimalBooking>(
  bookings: T[],
  filter: 'active' | 'cancelled' | 'all',
  todayDateStr: string,
): T[] {
  const list = bookings.filter((b) => {
    if (filter === 'active') return b.status === 'confirmed';
    if (filter === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  return [...list].sort((a, b) => {
    const aUpcoming = a.status === 'confirmed' && a.weddingDate >= todayDateStr;
    const bUpcoming = b.status === 'confirmed' && b.weddingDate >= todayDateStr;
    if (aUpcoming && !bUpcoming) return -1;
    if (!aUpcoming && bUpcoming) return 1;
    if (aUpcoming && bUpcoming) return a.weddingDate.localeCompare(b.weddingDate);
    return b.weddingDate.localeCompare(a.weddingDate);
  });
}

