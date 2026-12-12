import React from 'react';
import { motion } from 'motion/react';
import { Bell, CalendarDays, Home, ListChecks } from 'lucide-react';
import type { TabId } from '../types/app';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  unreadCount: number;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Ana səhifə', icon: Home },
  { id: 'calendar', label: 'Təqvim', icon: CalendarDays },
  { id: 'bookings', label: 'Sifarişlər', icon: ListChecks },
  { id: 'notifications', label: 'Bildirişlər', icon: Bell },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadCount,
}) => {
  return (
    <nav
      aria-label="Əsas naviqasiya"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#0D1B36]/[0.08] bg-white/92 backdrop-blur-md pb-safe lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-2">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activeTab;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#1E5EFF] ${
                active ? 'text-[#1E5EFF]' : 'text-[#64748B] hover:text-[#0D1B36]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-x-3 top-1 h-8 rounded-xl bg-[#EBF2FF]"
                />
              )}

              <span className="relative z-10 flex items-center justify-center">
                <Icon className="h-[21px] w-[21px]" strokeWidth={active ? 2.4 : 1.9} />
                {item.id === 'notifications' && unreadCount > 0 && (
                  <motion.span
                    key={unreadCount}
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E5EFF] px-1 text-[10px] font-bold tabular-nums text-white"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                )}
              </span>

              <span
                className={`relative z-10 text-[11px] leading-tight whitespace-nowrap ${
                  active ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export { NAV_ITEMS };
