import React, { useState } from 'react';
import etaHelixImg from '../assets/images/eta-helix-logo.png';
import srecLogoImg from '../assets/images/srec-logo.png';
import snrTrustImg from '../assets/images/snr-trust-logo.png';
import srecCampusImg from '../assets/images/srec-campus.png';

export const BRAND_IMAGES = {
  etaHelix: etaHelixImg,
  srecLogo: srecLogoImg,
  snrTrustLogo: snrTrustImg,
  srecCampus: srecCampusImg,
} as const;

interface BrandImgProps {
  src: string;
  alt: string;
  fallbackText: string;
  className?: string;
}

const ResilientImg: React.FC<BrandImgProps> = ({ src, alt, fallbackText, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#0F294A] text-white font-semibold text-xs text-center px-2 ${className}`}
        aria-label={alt}
      >
        {fallbackText}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const EtaHelixLogo: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16 rounded-xl bg-white object-contain p-1',
}) => (
  <ResilientImg
    src={BRAND_IMAGES.etaHelix}
    alt="Eta Helix Company Logo"
    fallbackText="EH"
    className={`transition-transform duration-300 hover:scale-105 ${className}`}
  />
);

export const SrecLogo: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16 rounded-xl bg-white object-contain p-1',
}) => (
  <ResilientImg
    src={BRAND_IMAGES.srecLogo}
    alt="Sri Ramakrishna Engineering College Logo"
    fallbackText="SREC"
    className={`transition-transform duration-300 hover:scale-105 ${className}`}
  />
);

export const SnrTrustLogo: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16 rounded-xl bg-white object-contain p-1',
}) => (
  <ResilientImg
    src={BRAND_IMAGES.snrTrustLogo}
    alt="SNR Sons Charitable Trust Logo"
    fallbackText="SNR"
    className={`transition-transform duration-300 hover:scale-105 ${className}`}
  />
);

export const SrecCampusPhoto: React.FC<{ className?: string }> = ({
  className = 'w-full h-full object-cover',
}) => (
  <ResilientImg
    src={BRAND_IMAGES.srecCampus}
    alt="Sri Ramakrishna Engineering College Campus"
    fallbackText="Sri Ramakrishna Engineering College Campus"
    className={className}
  />
);

export interface CenteredBrandLogoTrioProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTitle?: boolean;
  subtitle?: string;
  className?: string;
}

export const CenteredBrandLogoTrio: React.FC<CenteredBrandLogoTrioProps> = ({
  size = 'lg',
  showTitle = true,
  subtitle,
  className = '',
}) => {
  const badgeClasses = {
    sm: 'w-12 h-12 sm:w-14 sm:h-14 p-1 rounded-xl',
    md: 'w-16 h-16 sm:w-20 sm:h-20 p-1.5 rounded-2xl',
    lg: 'w-20 h-20 sm:w-28 sm:h-28 p-2 rounded-2xl sm:rounded-3xl',
    xl: 'w-24 h-24 sm:w-36 sm:h-36 p-2.5 rounded-3xl',
  }[size];

  const logoClasses = {
    sm: 'w-full h-full object-contain',
    md: 'w-full h-full object-contain',
    lg: 'w-full h-full object-contain',
    xl: 'w-full h-full object-contain',
  }[size];

  return (
    <div className={`w-full flex flex-col items-center justify-center text-center animate-fade-up ${className}`}>
      {/* Centered Big Logos Trio with Staggered Organic Floating Animations */}
      <div className="flex items-center justify-center gap-3 sm:gap-6 md:gap-8 py-2">
        {/* Eta Helix Logo Badge */}
        <div
          className={`brand-badge-squircle animate-float-1 bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-700/80 shadow-md sm:shadow-lg backdrop-blur-sm shrink-0 flex items-center justify-center cursor-pointer ${badgeClasses}`}
          title="Eta Helix · Technology Partner"
        >
          <EtaHelixLogo className={logoClasses} />
        </div>

        {/* SREC Central Emblem Badge */}
        <div
          className={`brand-badge-squircle animate-float-2 animate-pulse-glow bg-white dark:bg-slate-900 border-2 border-emerald-600/30 dark:border-blue-500/40 shadow-lg sm:shadow-xl shrink-0 flex items-center justify-center scale-105 cursor-pointer ${badgeClasses}`}
          title="Sri Ramakrishna Engineering College (SREC)"
        >
          <SrecLogo className={logoClasses} />
        </div>

        {/* SNR Sons Trust Logo Badge */}
        <div
          className={`brand-badge-squircle animate-float-3 bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-700/80 shadow-md sm:shadow-lg backdrop-blur-sm shrink-0 flex items-center justify-center cursor-pointer ${badgeClasses}`}
          title="SNR Sons Charitable Trust"
        >
          <SnrTrustLogo className={logoClasses} />
        </div>
      </div>

      {showTitle && (
        <div className="mt-3.5 sm:mt-5 max-w-2xl px-2">
          <p className="font-display text-xs sm:text-sm font-bold tracking-[0.22em] sm:tracking-[0.28em] text-[#0F294A] dark:text-blue-400 uppercase">
            A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
          </p>
          <p className="mt-1 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-medium tracking-wide">
            {subtitle || 'Autonomous Institution · Affiliated to Anna University · Department of EEE · Coimbatore'}
          </p>
        </div>
      )}
    </div>
  );
};

export const SrecLetterheadBanner: React.FC<{
  subtitle?: string;
  rightSlot?: React.ReactNode;
}> = ({ subtitle, rightSlot }) => (
  <div className="w-full min-w-0 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 shadow-sm animate-fade-up">
    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
      <div className="brand-badge-squircle animate-float-2 shrink-0">
        <SrecLogo className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1.5 shadow-sm" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-[#0F294A] dark:text-blue-400 uppercase">
          A T T E N I X · SREC
        </p>
        <p className="text-xs sm:text-base font-bold uppercase tracking-wide text-[#0F294A] dark:text-slate-100 break-words mt-0.5">
          Sri Ramakrishna Engineering College (SREC)
        </p>
        <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 break-words mt-0.5">
          {subtitle ||
            'Built by Eta Helix for Sri Ramakrishna Engineering College (SREC) · Department of EEE'}
        </p>
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0 border-t border-slate-100 dark:border-slate-800 pt-2.5 md:border-t-0 md:pt-0">
      {rightSlot}
      <div className="flex items-center gap-2.5 sm:gap-3 md:border-l md:border-slate-200 dark:md:border-slate-700 md:pl-3.5">
        <div className="brand-badge-squircle animate-float-3">
          <SnrTrustLogo className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0 shadow-sm" />
        </div>
        <div className="brand-badge-squircle animate-float-1">
          <EtaHelixLogo className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white object-contain p-1 shrink-0 shadow-sm" />
        </div>
      </div>
    </div>
  </div>
);
