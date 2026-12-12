export const BAKU_TIMEZONE = 'Asia/Baku';

export const AZ_MONTHS = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avqust',
  'sentyabr',
  'oktyabr',
  'noyabr',
  'dekabr',
] as const;

export const AZ_MONTHS_CAP = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
] as const;

export const AZ_WEEKDAYS_SHORT = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'] as const;

export const AZ_WEEKDAYS_FULL = [
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
  'Bazar',
] as const;

export interface BakuDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number;
  minute: number;
  dateStr: string; // YYYY-MM-DD
}

export function getBakuNowParts(now: Date = new Date()): BakuDateParts {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: BAKU_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const get = (type: string) => Number.parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10);

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour') % 24;
  const minute = get('minute');

  const dateStr = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, hour, minute, dateStr };
}

export function getTodayBakuDateStr(now: Date = new Date()): string {
  return getBakuNowParts(now).dateStr;
}

export function isValidDateStr(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isValidTime24(timeStr: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return false;
  const [h, m] = timeStr.split(':').map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}

export function toDateStr(year: number, month1To12: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month1To12).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function formatDateAz(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { year, month, day } = parseDateParts(dateStr);
  return `${day} ${AZ_MONTHS[month - 1]} ${year}`;
}

export function formatDateShortAz(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const { month, day } = parseDateParts(dateStr);
  return `${day} ${AZ_MONTHS[month - 1]}`;
}

export function getWeekdayIndexMondayFirst(dateStr: string): number {
  const { year, month, day } = parseDateParts(dateStr);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7; // 0=Mon..6=Sun
}

export function formatDateWithWeekdayAz(dateStr: string): string {
  if (!isValidDateStr(dateStr)) return dateStr;
  const weekday = AZ_WEEKDAYS_FULL[getWeekdayIndexMondayFirst(dateStr)];
  return `${formatDateAz(dateStr)}, ${weekday}`;
}

export function formatMonthYearAz(year: number, monthIndex0: number): string {
  return `${AZ_MONTHS_CAP[monthIndex0] ?? ''} ${year}`;
}

export function getDaysUntilAz(
  targetDateStr: string,
  todayDateStr: string = getTodayBakuDateStr(),
): { days: number; label: string } {
  if (!isValidDateStr(targetDateStr) || !isValidDateStr(todayDateStr)) {
    return { days: 0, label: '' };
  }
  const t1 = parseDateParts(todayDateStr);
  const t2 = parseDateParts(targetDateStr);
  const ms1 = Date.UTC(t1.year, t1.month - 1, t1.day);
  const ms2 = Date.UTC(t2.year, t2.month - 1, t2.day);
  const days = Math.round((ms2 - ms1) / 86_400_000);

  if (days < 0) return { days, label: 'Baş tutub' };
  if (days === 0) return { days, label: 'Bu gün' };
  if (days === 1) return { days, label: 'Sabah' };
  return { days, label: `${days} gün qalıb` };
}

export function formatBakuDateTimeAz(isoString: string): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  const parts = getBakuNowParts(dt);
  const time = `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
  return `${formatDateShortAz(parts.dateStr)} ${parts.year}, ${time}`;
}

export function formatRelativeTimestampAz(isoString: string, now: Date = new Date()): string {
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  const diffMs = now.getTime() - dt.getTime();
  const diffMin = Math.floor(diffMs / 60_000);

  if (diffMin < 1) return 'İndi';
  if (diffMin < 60) return `${diffMin} dəq əvvəl`;

  const diffHours = Math.floor(diffMin / 60);
  const dtParts = getBakuNowParts(dt);
  const nowParts = getBakuNowParts(now);
  const timeStr = `${String(dtParts.hour).padStart(2, '0')}:${String(dtParts.minute).padStart(2, '0')}`;

  if (dtParts.dateStr === nowParts.dateStr) {
    return diffHours < 6 ? `${diffHours} saat əvvəl` : `Bu gün, ${timeStr}`;
  }

  const yesterdayMs = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day) - 86_400_000;
  const dtDayMs = Date.UTC(dtParts.year, dtParts.month - 1, dtParts.day);
  if (dtDayMs === yesterdayMs) {
    return `Dünən, ${timeStr}`;
  }

  return `${formatDateShortAz(dtParts.dateStr)}, ${timeStr}`;
}

export interface CalendarCell {
  dateStr: string;
  day: number;
  isCurrentMonth: boolean;
}

export function buildCalendarGrid(year: number, monthIndex0: number): CalendarCell[] {
  const firstDayStr = toDateStr(year, monthIndex0 + 1, 1);
  const startOffset = getWeekdayIndexMondayFirst(firstDayStr); // 0=Mon..6=Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const prevMonthDate = new Date(Date.UTC(year, monthIndex0, 0));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;
  const prevDaysCount = prevMonthDate.getUTCDate();

  const nextMonthDate = new Date(Date.UTC(year, monthIndex0 + 1, 1));
  const nextYear = nextMonthDate.getUTCFullYear();
  const nextMonth = nextMonthDate.getUTCMonth() + 1;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    if (i < startOffset) {
      const day = prevDaysCount - (startOffset - 1 - i);
      cells.push({
        dateStr: toDateStr(prevYear, prevMonth, day),
        day,
        isCurrentMonth: false,
      });
    } else if (i < startOffset + daysInMonth) {
      const day = i - startOffset + 1;
      cells.push({
        dateStr: toDateStr(year, monthIndex0 + 1, day),
        day,
        isCurrentMonth: true,
      });
    } else {
      const day = i - (startOffset + daysInMonth) + 1;
      cells.push({
        dateStr: toDateStr(nextYear, nextMonth, day),
        day,
        isCurrentMonth: false,
      });
    }
  }
  return cells;
}

export function getGreetingAz(hour: number, name: string): string {
  if (hour >= 5 && hour < 12) return `Sabahın xeyir, ${name}`;
  if (hour >= 12 && hour < 18) return `Günaydın, ${name}`;
  return `Axşamın xeyir, ${name}`;
}
