import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from 'lucide-react';
import {
  AZ_MONTHS_CAP,
  AZ_WEEKDAYS_SHORT,
  buildCalendarGrid,
  formatDateAz,
  formatMonthYearAz,
  getTodayBakuDateStr,
  parseDateParts,
} from '../../utils/dateAz';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'sm:max-w-lg',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B172A]/40 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 36, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={`relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_24px_60px_rgba(11,34,73,0.18)] sm:rounded-3xl ${maxWidthClass}`}
          >
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
              <div className="h-1 w-10 rounded-full bg-[#D7E0EE]" />
            </div>

            <div className="flex items-start justify-between gap-4 border-b border-[#0D1B36]/[0.06] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold tracking-tight text-[#0D1B36]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-sm text-[#526480]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Bağla"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#526480] transition-colors hover:bg-[#EFF4FC] hover:text-[#0D1B36] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>

            {footer && (
              <div className="border-t border-[#0D1B36]/[0.06] bg-white px-5 py-3.5 pb-safe sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  const groupId = useId();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex w-full rounded-2xl bg-[#EFF4FC] p-1 sm:w-auto"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF] sm:flex-initial ${
              active ? 'text-[#0D1B36]' : 'text-[#526480] hover:text-[#0D1B36]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${groupId}`}
                transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_8px_rgba(13,27,54,0.08)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`relative z-10 tabular-nums text-xs ${
                  active ? 'text-[#1E5EFF]' : 'text-[#73849E]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface CustomSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export const CustomSwitch: React.FC<CustomSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-[48px] w-full items-center justify-between gap-4 rounded-2xl border border-[#0D1B36]/[0.08] bg-white px-4 py-3 text-left transition-colors hover:bg-[#F9FBFF] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF]"
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#0D1B36]">{label}</p>
        {description && <p className="mt-0.5 text-xs text-[#526480]">{description}</p>}
      </div>
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors duration-200 ${
          checked ? 'bg-[#1E5EFF]' : 'bg-[#D5DFEE]'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        >
          {checked && <Check className="h-3 w-3 text-[#1E5EFF]" strokeWidth={3} />}
        </motion.span>
      </span>
    </button>
  );
};

interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#0D1B36]/[0.09] bg-white px-3.5 py-2 text-sm font-semibold text-[#0D1B36] transition-colors hover:bg-[#F7F9FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF]"
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#526480] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[#0D1B36]/[0.08] bg-white p-1.5 shadow-[0_14px_34px_rgba(11,34,73,0.14)]"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? 'bg-[#EBF2FF] font-semibold text-[#1E5EFF]'
                        : 'text-[#0D1B36] hover:bg-[#F7F9FC]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-[#1E5EFF]" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  bookedDates: Set<string>;
  label?: string;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  bookedDates,
  label = 'Toy tarixi',
}) => {
  const todayStr = getTodayBakuDateStr();
  const initialParts = parseDateParts(value || todayStr);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth0, setViewMonth0] = useState(initialParts.month - 1);

  useEffect(() => {
    if (value) {
      const p = parseDateParts(value);
      setViewYear(p.year);
      setViewMonth0(p.month - 1);
    }
  }, [value]);

  const cells = buildCalendarGrid(viewYear, viewMonth0);
  const baseYear = parseDateParts(todayStr).year;
  const yearOptions = Array.from({ length: 6 }, (_, i) => {
    const y = baseYear - 1 + i;
    return { value: String(y), label: String(y) };
  });
  const monthOptions = AZ_MONTHS_CAP.map((m, idx) => ({
    value: String(idx),
    label: m,
  }));

  const stepMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth0 + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth0(dt.getUTCMonth());
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-[#0D1B36]">
        {label} <span className="text-[#D93848]">*</span>
      </span>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`${label}: ${value ? formatDateAz(value) : 'Tarix seçin'}`}
        className={`flex min-h-[50px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF] ${
          open
            ? 'border-[#1E5EFF] bg-[#F5F8FF] ring-2 ring-[#1E5EFF]/15'
            : 'border-[#0D1B36]/[0.1] bg-white hover:border-[#1E5EFF]/40'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#1E5EFF]">
            <CalendarIcon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#0D1B36]">
              {value ? formatDateAz(value) : 'Tarix seçin'}
            </p>
            <p className="text-xs text-[#526480]">
              {value && bookedDates.has(value)
                ? 'Bu tarixdə aktiv sifariş var'
                : 'Tarixi dəyişmək üçün toxunun'}
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#526480] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 rounded-2xl border border-[#0D1B36]/[0.08] bg-[#F9FBFF] p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => stepMonth(-1)}
                  aria-label="Əvvəlki ay"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white text-[#0D1B36] shadow-xs transition-colors hover:bg-[#EFF4FC]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex flex-1 items-center gap-2">
                  <CustomDropdown
                    ariaLabel="Ay seçimi"
                    options={monthOptions}
                    value={String(viewMonth0)}
                    onChange={(v) => setViewMonth0(Number(v))}
                    className="flex-1"
                  />
                  <CustomDropdown
                    ariaLabel="İl seçimi"
                    options={yearOptions}
                    value={String(viewYear)}
                    onChange={(v) => setViewYear(Number(v))}
                    className="w-24"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => stepMonth(1)}
                  aria-label="Növbəti ay"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white text-[#0D1B36] shadow-xs transition-colors hover:bg-[#EFF4FC]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
                {AZ_WEEKDAYS_SHORT.map((dayName) => (
                  <div key={dayName} className="py-1 text-[11px] font-semibold text-[#64748B]">
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {cells.map((cell) => {
                  const isSelected = cell.dateStr === value;
                  const isToday = cell.dateStr === todayStr;
                  const isBooked = bookedDates.has(cell.dateStr);

                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => {
                        onChange(cell.dateStr);
                        setOpen(false);
                      }}
                      aria-label={`${formatDateAz(cell.dateStr)}${isBooked ? ' (məşğul)' : ' (boş)'}`}
                      className={`relative flex min-h-[40px] flex-col items-center justify-center rounded-xl text-sm tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-[#1E5EFF] ${
                        isSelected
                          ? 'bg-[#1E5EFF] font-bold text-white shadow-sm'
                          : !cell.isCurrentMonth
                            ? 'text-[#94A3B8] hover:bg-white'
                            : isToday
                              ? 'bg-[#EBF2FF] font-bold text-[#1E5EFF]'
                              : 'bg-white/70 font-medium text-[#0D1B36] hover:bg-white'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {cell.isCurrentMonth && (
                        <span
                          className={`mt-0.5 h-1 w-1 rounded-full ${
                            isSelected
                              ? 'bg-white'
                              : isBooked
                                ? 'bg-[#D93848]'
                                : 'bg-[#129A63]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-[#526480]">
                <span>{formatMonthYearAz(viewYear, viewMonth0)}</span>
                <button
                  type="button"
                  onClick={() => {
                    const p = parseDateParts(todayStr);
                    setViewYear(p.year);
                    setViewMonth0(p.month - 1);
                    onChange(todayStr);
                    setOpen(false);
                  }}
                  className="font-semibold text-[#1E5EFF] hover:underline"
                >
                  Bu gün
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface CustomTimePickerProps {
  value: string; // '' or HH:MM
  onChange: (timeStr: string) => void;
  label?: string;
}

const HOURS_24 = Array.from({ length: 16 }, (_, i) => String(i + 8).padStart(2, '0')); // 08..23
const MINUTES_STEP = ['00', '15', '30', '45'];
const POPULAR_TIMES = ['14:00', '18:00', '18:30', '19:00', '20:00', '21:00'];

export const CustomTimePicker: React.FC<CustomTimePickerProps> = ({
  value,
  onChange,
  label = 'Başlama saatı',
}) => {
  const [open, setOpen] = useState(false);
  const [selectedHour, selectedMinute] = value ? value.split(':') : ['18', '30'];

  const setHour = (h: string) => onChange(`${h}:${selectedMinute || '00'}`);
  const setMinute = (m: string) => onChange(`${selectedHour || '18'}:${m}`);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-semibold text-[#0D1B36]">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs font-medium text-[#526480] hover:text-[#D93848]"
          >
            Saatı sil
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`${label}: ${value || 'Seçilməyib'}`}
        className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5EFF] ${
          open
            ? 'border-[#1E5EFF] bg-[#F5F8FF] ring-2 ring-[#1E5EFF]/15'
            : 'border-[#0D1B36]/[0.1] bg-white hover:border-[#1E5EFF]/40'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFF4FC] text-[#1E5EFF]">
            <Clock className="h-4 w-4" />
          </span>
          <span
            className={`text-sm tabular-nums ${
              value ? 'font-semibold text-[#0D1B36]' : 'text-[#73849E]'
            }`}
          >
            {value || 'İstəyə bağlı (məs. 18:30)'}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#526480] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2 rounded-2xl border border-[#0D1B36]/[0.08] bg-[#F9FBFF] p-3.5">
              <div className="mb-3 flex flex-wrap gap-1.5">
                {POPULAR_TIMES.map((preset) => {
                  const active = value === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onChange(preset);
                        setOpen(false);
                      }}
                      className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#1E5EFF] text-white'
                          : 'bg-white text-[#0D1B36] hover:bg-[#EBF2FF]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#526480]">Saat</p>
                  <div className="no-scrollbar grid max-h-36 grid-cols-4 gap-1 overflow-y-auto rounded-xl bg-white p-1.5">
                    {HOURS_24.map((h) => {
                      const active = value ? selectedHour === h : false;
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setHour(h)}
                          className={`min-h-[36px] rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'bg-[#1E5EFF] text-white'
                              : 'text-[#0D1B36] hover:bg-[#EFF4FC]'
                          }`}
                        >
                          {h}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-[#526480]">Dəqiqə</p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1.5">
                    {MINUTES_STEP.map((m) => {
                      const active = value ? selectedMinute === m : false;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setMinute(m);
                            setOpen(false);
                          }}
                          className={`min-h-[36px] rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'bg-[#1E5EFF] text-white'
                              : 'text-[#0D1B36] hover:bg-[#EFF4FC]'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
