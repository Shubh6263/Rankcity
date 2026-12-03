'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useUserLocation } from '@/lib/location/context';
import { QUICK_NATIONAL_HELPLINES } from '@/lib/emergency/data';
import { saveRecentContact } from '@/lib/emergency/recent';
import { Siren, ArrowRight } from 'lucide-react';

export function EmergencySection() {
  const { city: userCity } = useUserLocation();

  const citySlug = useMemo(() => {
    const c = (userCity || '').toLowerCase();
    if (c.includes('bhopal')) return 'bhopal';
    if (c.includes('mumbai')) return 'mumbai';
    if (c.includes('bengaluru') || c.includes('bangalore')) return 'bengaluru';
    if (c.includes('delhi')) return 'delhi';
    return 'all'; // Default
  }, [userCity]);

  return (
    <section className="py-12 bg-white border-t border-neutral-200/90">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100/80 text-red-700 text-xs font-bold mb-2.5">
              <Siren className="w-3.5 h-3.5 text-red-600 animate-pulse" />
              <span>24x7 Public Safety &amp; Helplines</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight flex items-center gap-2">
              <span>Emergency Services &amp; Contacts</span>
              <span className="hidden sm:inline-block text-xs font-bold px-2.5 py-0.5 rounded-full bg-red-600 text-white">
                SOS 24x7
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1.5 max-w-2xl leading-relaxed">
              Immediate one-tap access to national rescue helplines and verified emergency services.
            </p>
          </div>

          <Link
            href={`/emergency?city=${citySlug}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs hover:shadow self-start md:self-auto shrink-0 group"
          >
            <span>Full Emergency Directory</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* 1-Tap Speed Dial Bar (6 Core National Numbers in High-Definition Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {QUICK_NATIONAL_HELPLINES.map((item) => (
            <a
              key={item.number}
              href={`tel:${item.number}`}
              onClick={() => saveRecentContact({ id: `quick-${item.number}`, name: item.title, phone: item.number, category: 'national', cityName: 'Pan-India' })}
              className={`relative w-full aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden border ${item.borderColor || 'border-neutral-200/80'} shadow-xs hover:shadow-xl transition-all duration-300 group bg-white flex items-center justify-center cursor-pointer`}
              title={`Call ${item.number} ${item.title}`}
            >
              {item.imageCard ? (
                <img
                  src={item.imageCard}
                  alt={`${item.number} ${item.title} - ${item.badge}`}
                  className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-300"
                />
              ) : (
                <span className="text-xl font-bold">{item.number}</span>
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
