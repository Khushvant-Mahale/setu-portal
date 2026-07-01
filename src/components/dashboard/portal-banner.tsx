'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';

export type BannerSlideItem = {
  id?: string;
  badgeText: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  actionText?: string | null;
  actionHref?: string | null;
  bgGradient?: string | null;
};

type PortalBannerProps = {
  variant?: 'agent' | 'user' | 'processor' | 'admin' | 'service';
  customSlides?: BannerSlideItem[];
};

const DEFAULT_SLIDES: Record<string, BannerSlideItem[]> = {
  agent: [
    {
      id: 'prebuilt-agent-1',
      badgeText: 'MahaSeva Kendra Operations 2026',
      title: 'Instant DigiLocker Verification & Fast-Track Express Submissions Enabled!',
      description: 'Citizens can now submit applications with automated document verification and fast settlement payout tracking.',
      actionText: 'Explore Service Directory',
      actionHref: '/dashboard/agent/service-directory',
      bgGradient: 'from-blue-700 via-indigo-700 to-slate-900',
    },
    {
      id: 'prebuilt-agent-2',
      badgeText: 'New Wallet Top-Up Option',
      title: 'Automated Razorpay Instant Recharge with Zero Gateway Delay',
      description: 'Recharge agent balance seamlessly to continue submitting high-volume regional applications without interruption.',
      actionText: 'Top Up Wallet',
      actionHref: '/dashboard/agent/wallet',
      bgGradient: 'from-indigo-700 via-purple-800 to-slate-950',
    },
  ],
  user: [
    {
      id: 'prebuilt-user-1',
      badgeText: 'Setu Citizen Empowerment portal',
      title: 'Fast-Track Government Certificates Delivery Direct to Your Mobile!',
      description: 'Track real-time status of Income, Domicile, and Caste certificates with instant SMS & online verification.',
      actionText: 'Apply For New Certificate',
      actionHref: '/dashboard/user/new',
      bgGradient: 'from-emerald-700 via-teal-800 to-slate-900',
    },
    {
      id: 'prebuilt-user-2',
      badgeText: 'Digital Certificate Storage',
      title: 'Download Digitally Signed QR Verified Official Certificates Anytime',
      description: 'Access your completed applications and download official verified documents securely from your dashboard.',
      actionText: 'View Completed Records',
      actionHref: '/dashboard/user/applications?status=COMPLETED',
      bgGradient: 'from-blue-600 via-teal-700 to-slate-900',
    },
  ],
  processor: [
    {
      id: 'prebuilt-proc-1',
      badgeText: 'Official Verification Officer Desk',
      title: 'Automated Rule Checks & Expedited Verification Workflow Active',
      description: 'Ensure accurate verification of submitted citizen identity documents and rapid case processing.',
      actionText: 'View Unassigned Pool',
      actionHref: '/dashboard/processor/unassigned',
      bgGradient: 'from-slate-800 via-indigo-900 to-slate-950',
    },
  ],
  admin: [
    {
      id: 'prebuilt-admin-1',
      badgeText: 'System Governance & Control Center',
      title: 'New Service Pricing & Custom Appearance Control Active',
      description: 'Manage platform theme colors, configure regional district fees, and monitor system readiness.',
      actionText: 'Configure Theme & System Settings',
      actionHref: '/dashboard/admin/settings',
      bgGradient: 'from-slate-900 via-blue-950 to-indigo-950',
    },
    {
      id: 'prebuilt-admin-2',
      badgeText: 'Dynamic Carousel Customizer',
      title: 'Create & Publish Customized Promotional Banners For All Roles',
      description: 'Manage slide headlines, upload custom graphics, and target specific user workspaces.',
      actionText: 'Manage Banners',
      actionHref: '/dashboard/admin/banners',
      bgGradient: 'from-indigo-900 via-purple-950 to-slate-950',
    },
  ],
  service: [
    {
      id: 'prebuilt-service-1',
      badgeText: 'Government Scheme Notice',
      title: 'Complete Document Checklist Before Submitting Application',
      description: 'Ensure clear scanned copies of Aadhaar, Ration Card, and Income proofs to avoid verification delays or corrections.',
      actionText: 'View Guidelines',
      actionHref: '#guidelines',
      bgGradient: 'from-blue-600 via-blue-700 to-indigo-800',
    },
  ],
};

export function PortalBanner({ variant = 'agent', customSlides = [] }: PortalBannerProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  const defaults = DEFAULT_SLIDES[variant] ?? DEFAULT_SLIDES.agent;
  const slides = customSlides.length > 0 ? [...customSlides, ...defaults] : defaults;

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (!isVisible || slides.length === 0) return null;

  const slide = slides[currentIndex] ?? slides[0];
  const isNoneTheme = slide.bgGradient === 'none' || slide.bgGradient === 'transparent';

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${
        isNoneTheme ? 'bg-slate-950' : `bg-gradient-to-r ${slide.bgGradient || 'from-blue-700 via-indigo-700 to-slate-900'}`
      } text-white shadow-md transition-all duration-500 mb-6 group p-6`}
    >
      {/* Background Image full cover */}
      {slide.imageUrl && (
        <div className="absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt={slide.title || 'Banner'} className="w-full h-full object-cover" />
          {/* Subtle gradient scrim on left for clean text readability */}
          {!isNoneTheme && <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-transparent" />}
          {isNoneTheme && <div className="absolute inset-0 bg-slate-950/30" />}
        </div>
      )}

      {/* Decorative ambient backdrop glow elements for non-image gradient slides */}
      {!slide.imageUrl && !isNoneTheme && (
        <>
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute right-1/3 -bottom-12 h-40 w-40 rounded-full bg-blue-400/10 blur-xl pointer-events-none" />
        </>
      )}

      {/* Dismiss Button */}
      <button
        onClick={() => setIsVisible(false)}
        className="absolute top-4 right-4 text-white/70 hover:text-white transition p-1.5 rounded-lg hover:bg-white/10 z-20"
        title="Dismiss Banner"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Slide Content */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 min-h-[110px]">
        <div className="space-y-2 max-w-2xl animate-in fade-in duration-300" key={slide.id || currentIndex}>
          {slide.badgeText && (
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-sm bg-white/15 backdrop-blur-md border border-white/20 text-white">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>{slide.badgeText}</span>
            </div>
          )}

          {slide.title && (
            <h3 className="text-xl md:text-2xl font-bold text-white leading-tight drop-shadow-sm">
              {slide.title}
            </h3>
          )}

          {slide.description && (
            <p className="text-xs md:text-sm text-slate-200 font-medium leading-relaxed drop-shadow-xs max-w-xl">
              {slide.description}
            </p>
          )}
        </div>

        {slide.actionText && slide.actionHref && (
          <div className="shrink-0 z-10">
            <Link
              href={slide.actionHref}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs md:text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 hover:scale-105 active:scale-95"
            >
              <span>{slide.actionText}</span>
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </Link>
          </div>
        )}
      </div>

      {/* Carousel Navigation Arrows & Dots */}
      {slides.length > 1 && (
        <div className="relative z-20 mt-4 flex items-center justify-between border-t border-white/15 pt-3">
          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentIndex ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
                }`}
                title={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
              title="Previous Slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
              title="Next Slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
