import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, X } from 'lucide-react';
import type { AppNotification } from '../types/app';

interface NotificationBannerProps {
  banner: AppNotification | null;
  onDismiss: () => void;
  onOpen: (notif: AppNotification) => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  banner,
  onDismiss,
  onOpen,
}) => {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-4 pt-safe">
      <AnimatePresence>
        {banner && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            role="status"
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-3xl border border-[#0D1B36]/[0.08] bg-white/95 p-3.5 shadow-[0_18px_42px_rgba(11,34,73,0.16)] backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => onOpen(banner)}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EBF2FF] text-[#1E5EFF]">
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-[#0D1B36]">
                  {banner.titleAz}
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-[#1E5EFF]">
                  {banner.bodyAz}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Bildirişi bağla"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#EFF4FC] hover:text-[#0D1B36]"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
