import React from 'react';
import { motion } from 'motion/react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const LiderSMark: React.FC<BrandMarkProps> = ({ size = 40, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 512 512"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="ls-mark-bg" x1="48" y1="32" x2="464" y2="480" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1E5EFF" />
        <stop offset="55%" stopColor="#1342B8" />
        <stop offset="100%" stopColor="#0B2249" />
      </linearGradient>
      <linearGradient id="ls-mark-sheen" x1="256" y1="0" x2="256" y2="280" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="124" fill="url(#ls-mark-bg)" />
    <rect width="512" height="512" rx="124" fill="url(#ls-mark-sheen)" />
    <path
      d="M112 374C168 394 268 396 392 356"
      stroke="#9EC2FF"
      strokeOpacity="0.38"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M148 138V336C148 349.255 158.745 360 172 360H250"
      stroke="#FFFFFF"
      strokeWidth="36"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M342 162C342 135 314 120 282 126C250 132 232 156 238 184C244 212 276 226 306 242C338 258 362 280 356 314C350 346 318 364 278 360"
      stroke="#FFFFFF"
      strokeWidth="36"
      strokeLinecap="round"
    />
    <circle cx="352" cy="148" r="19" fill="#8CC0FF" />
  </svg>
);

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  React.useEffect(() => {
    const timer = window.setTimeout(onFinish, 950);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F7F9FC] px-6 select-none"
      aria-label="Lider S Ansamblı yüklənir"
    >
      <motion.div
        initial={{ scale: 0.86, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="relative flex items-center justify-center"
      >
        <svg width="92" height="92" viewBox="0 0 512 512" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ls-splash-bg" x1="48" y1="32" x2="464" y2="480" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E5EFF" />
              <stop offset="55%" stopColor="#1342B8" />
              <stop offset="100%" stopColor="#0B2249" />
            </linearGradient>
          </defs>
          <rect width="512" height="512" rx="124" fill="url(#ls-splash-bg)" />
          <motion.path
            d="M112 374C168 394 268 396 392 356"
            stroke="#9EC2FF"
            strokeOpacity="0.4"
            strokeWidth="12"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.path
            d="M148 138V336C148 349.255 158.745 360 172 360H250"
            stroke="#FFFFFF"
            strokeWidth="36"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.path
            d="M342 162C342 135 314 120 282 126C250 132 232 156 238 184C244 212 276 226 306 242C338 258 362 280 356 314C350 346 318 364 278 360"
            stroke="#FFFFFF"
            strokeWidth="36"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.circle
            cx="352"
            cy="148"
            r="19"
            fill="#8CC0FF"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.48 }}
          />
        </svg>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="mt-5 text-center"
      >
        <p className="font-display text-xl font-bold tracking-tight text-[#0D1B36]">
          Lider S Ansamblı
        </p>
        <p className="mt-1 text-sm text-[#526480]">Toy təqvimi və sifarişlər</p>
      </motion.div>
    </motion.div>
  );
};
