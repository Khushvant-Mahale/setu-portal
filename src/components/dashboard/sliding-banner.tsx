'use client';

import { useState, useEffect, useCallback } from 'react';

type Slide = {
  id: number;
  title: string;
  subtitle: string;
  tagline: string;
  gradient: string;
  ctaText: string;
};

const DEFAULT_SLIDES: Slide[] = [
  {
    id: 1,
    tagline: 'MAHA E-SEVA PORTAL',
    title: 'Unified Citizen Services',
    subtitle: 'Apply for official Caste, Domicile, and Income Certificates through automated verification and routing workflows.',
    gradient: 'from-blue-600 via-indigo-700 to-blue-800',
    ctaText: 'Explore Directory',
  },
  {
    id: 2,
    tagline: 'SECURE WALLET SYSTEM',
    title: 'Automated Wallet & Escrow',
    subtitle: 'Funds are securely debited and held in escrow. Payouts are released to processors only after you verify deliverables.',
    gradient: 'from-teal-600 via-cyan-700 to-emerald-800',
    ctaText: 'Manage Wallet',
  },
  {
    id: 3,
    tagline: 'VERIFIED DELIVERABLES',
    title: 'Watermarked Output Previews',
    subtitle: 'Inspect completed certificates inside a secure watermarked viewer to protect quality and safety before downloading.',
    gradient: 'from-orange-500 via-rose-600 to-red-700',
    ctaText: 'Track Applications',
  },
];

export function SlidingBanner() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % DEFAULT_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + DEFAULT_SLIDES.length) % DEFAULT_SLIDES.length);
  }, []);

  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [isHovered, nextSlide]);

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:shadow-md"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        className="relative h-[280px] w-full sm:h-[240px] md:h-[220px]"
      >
        {DEFAULT_SLIDES.map((slide, index) => {
          const isActive = index === currentSlide;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 flex flex-col justify-center px-8 py-6 transition-all duration-700 ease-in-out sm:px-12 ${
                isActive 
                  ? 'opacity-100 translate-x-0 pointer-events-auto' 
                  : 'opacity-0 translate-x-8 pointer-events-none'
              }`}
            >
              {/* Slide Background Gradient */}
              <div className={`absolute inset-0 bg-gradient-to-r ${slide.gradient} opacity-95`} />
              
              {/* Subtle background graphic details */}
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />
              
              {/* Slide Content */}
              <div className="relative z-10 max-w-2xl text-white">
                <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold tracking-wider text-white backdrop-blur-sm uppercase">
                  {slide.tagline}
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-3xl">
                  {slide.title}
                </h2>
                <p className="mt-2 text-sm text-blue-50/90 leading-relaxed max-w-xl md:text-base">
                  {slide.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={prevSlide}
        type="button"
        className="absolute left-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/10 text-white backdrop-blur-sm transition-all hover:bg-black/30 active:scale-95"
        aria-label="Previous slide"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
      </button>
      
      <button
        onClick={nextSlide}
        type="button"
        className="absolute right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/10 text-white backdrop-blur-sm transition-all hover:bg-black/30 active:scale-95"
        aria-label="Next slide"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {DEFAULT_SLIDES.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            type="button"
            className={`h-2 rounded-full transition-all duration-300 ${
              index === currentSlide ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
