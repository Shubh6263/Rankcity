'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useUserLocation } from '@/lib/location/context';
import {
  QUICK_NATIONAL_HELPLINES,
  filterEmergencyContacts,
  EmergencyContact,
} from '@/lib/emergency/data';
import { saveRecentContact } from '@/lib/emergency/recent';
import {
  PhoneCall,
  Siren,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  Ambulance,
  ShieldAlert,
  Flame,
  Droplet,
  ExternalLink,
} from 'lucide-react';

export function EmergencySection() {
  const { city: userCity } = useUserLocation();

  const citySlug = useMemo(() => {
    const c = (userCity || '').toLowerCase();
    if (c.includes('indore')) return 'indore';
    if (c.includes('bhopal')) return 'bhopal';
    if (c.includes('mumbai')) return 'mumbai';
    if (c.includes('bengaluru') || c.includes('bangalore')) return 'bengaluru';
    if (c.includes('delhi')) return 'delhi';
    return 'indore'; // Default featured hub
  }, [userCity]);

  // Curate top 4 local city-specific critical contacts (Hospital, Police, Blood Bank, Civic)
  const localContacts = useMemo(() => {
    const list = filterEmergencyContacts({ city: citySlug });
    // Filter to city-specific entries first
    const specific = list.filter((item) => item.city === citySlug);
    return (specific.length > 0 ? specific : list).slice(0, 4);
  }, [citySlug]);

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
              Immediate one-tap access to national rescue helplines and local city trauma centers, police control rooms, 24x7 blood banks, and disaster squads.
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

        {/* 1-Tap Speed Dial Bar (6 Core National Numbers) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 mb-8">
          {QUICK_NATIONAL_HELPLINES.map((item) => (
            <a
              key={item.number}
              href={`tel:${item.number}`}
              onClick={() => saveRecentContact({ id: `quick-${item.number}`, name: item.title, phone: item.number, category: 'national', cityName: 'Pan-India' })}
              className="bg-white hover:bg-neutral-50 rounded-2xl p-3 sm:p-3.5 border border-red-200/60 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9px] sm:text-[10px] font-bold text-red-600 uppercase tracking-wider truncate">
                  {item.badge}
                </span>
                <PhoneCall className="w-3.5 h-3.5 text-neutral-400 group-hover:text-red-600 transition-colors shrink-0" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-neutral-900 group-hover:text-red-600 transition-colors">
                  {item.number}
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-neutral-800 line-clamp-1">
                  {item.title}
                </div>
                <div className="text-[10px] sm:text-[11px] text-neutral-500 line-clamp-1">
                  {item.subtitle}
                </div>
              </div>
              <div className="mt-2.5 pt-2 border-t border-neutral-100 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-red-600">
                <span>Call Now</span>
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
            </a>
          ))}
        </div>

        {/* Local City Emergency Spotlight (2-Cards per row on Mobile view!) */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>
                Key Emergency Responders in <strong className="text-neutral-900 capitalize">{userCity || 'Indore'}</strong>
              </span>
            </div>
            <Link
              href={`/emergency?city=${citySlug}`}
              className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline flex items-center gap-1"
            >
              <span>View all {userCity || 'Indore'} contacts</span>
              <span>→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {localContacts.map((contact) => (
              <div
                key={contact.id}
                className="bg-white rounded-2xl p-3 sm:p-5 border border-neutral-200/90 shadow-2xs flex flex-col justify-between hover:border-red-200 hover:shadow-sm transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-neutral-100 text-neutral-600 truncate max-w-[80px]">
                      {contact.cityName}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 sm:px-2 py-0.5 rounded-full border border-emerald-200/60 flex items-center gap-1 shrink-0">
                      <Clock className="w-2.5 h-2.5 text-emerald-600" />
                      <span>{contact.available}</span>
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-sm font-bold text-neutral-900 line-clamp-1 leading-snug" title={contact.name}>
                    {contact.name}
                  </h3>
                  <p className="mt-1 text-[10px] sm:text-[11px] text-neutral-600 line-clamp-2 leading-relaxed">
                    {contact.description}
                  </p>
                </div>

                <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-neutral-100 flex items-center gap-1.5 sm:gap-2">
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                    onClick={() => saveRecentContact(contact)}
                    className="flex-1 py-1.5 sm:py-2 px-2 sm:px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors"
                  >
                    <PhoneCall className="w-3 h-3 shrink-0" />
                    <span className="truncate">Call {contact.phone}</span>
                  </a>
                  {contact.altPhone && (
                    <a
                      href={`tel:${contact.altPhone.replace(/[^\d+]/g, '')}`}
                      onClick={() => saveRecentContact(contact)}
                      className="py-1.5 sm:py-2 px-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] sm:text-xs font-semibold transition-colors shrink-0"
                      title={`Alt: ${contact.altPhone}`}
                    >
                      Alt
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

