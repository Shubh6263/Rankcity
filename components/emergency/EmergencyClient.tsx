'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { EmergencyProblemSolver } from '@/components/emergency/EmergencyProblemSolver';
import { useUserLocation } from '@/lib/location/context';
import {
  EMERGENCY_CONTACTS,
  QUICK_NATIONAL_HELPLINES,
  EMERGENCY_CATEGORY_TABS,
  EmergencyCategory,
  filterEmergencyContacts,
  EmergencyContact,
} from '@/lib/emergency/data';
import { saveRecentContact } from '@/lib/emergency/recent';
import {
  Phone,
  PhoneCall,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  Copy,
  Check,
  Share2,
  AlertTriangle,
  Siren,
  Ambulance,
  Car,
  Flame,
  Droplet,
  ShieldAlert,
  Zap,
  Activity,
  HeartHandshake,
  ArrowRight,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';

const CITIES = [
  { slug: 'all', name: 'All India', badge: 'National' },
  { slug: 'indore', name: 'Indore', badge: 'Active Hub' },
  { slug: 'bhopal', name: 'Bhopal', badge: 'Capital' },
  { slug: 'mumbai', name: 'Mumbai', badge: 'Metro' },
  { slug: 'bengaluru', name: 'Bengaluru', badge: 'Tech Hub' },
  { slug: 'delhi', name: 'New Delhi', badge: 'NCR' },
];

function EmergencyDirectoryContent() {
  const searchParams = useSearchParams();
  const urlCity = searchParams?.get('city')?.toLowerCase();

  const { city: userCity } = useUserLocation();

  const initialCity = useMemo(() => {
    if (urlCity && CITIES.some((c) => c.slug === urlCity)) {
      return urlCity;
    }
    const detected = (userCity || '').toLowerCase();
    if (detected.includes('indore')) return 'indore';
    if (detected.includes('bhopal')) return 'bhopal';
    if (detected.includes('mumbai')) return 'mumbai';
    if (detected.includes('bengaluru') || detected.includes('bangalore')) return 'bengaluru';
    if (detected.includes('delhi')) return 'delhi';
    return 'all';
  }, [urlCity, userCity]);

  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [selectedCategory, setSelectedCategory] = useState<EmergencyCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareSuccess, setShareSuccess] = useState<string | null>(null);

  // Sync city if changed via query param
  useEffect(() => {
    if (urlCity && CITIES.some((c) => c.slug === urlCity)) {
      setSelectedCity(urlCity);
    }
  }, [urlCity]);

  const filteredContacts = useMemo(() => {
    return filterEmergencyContacts({
      city: selectedCity,
      category: selectedCategory,
      searchQuery,
    });
  }, [selectedCity, selectedCategory, searchQuery]);

  const handleCopyNumber = (contact: EmergencyContact) => {
    const cleanNumber = contact.phone.replace(/[^\d+]/g, '');
    navigator.clipboard.writeText(cleanNumber || contact.phone);
    setCopiedId(contact.id);
    saveRecentContact(contact);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShare = async (contact: EmergencyContact) => {
    saveRecentContact(contact);
    const text = `🚨 EMERGENCY CONTACT: ${contact.name}\n📞 Phone: ${contact.phone}${contact.altPhone ? ` / ${contact.altPhone}` : ''}\n📍 City: ${contact.cityName}\n🕒 Timing: ${contact.available}\nℹ️ ${contact.description}\nShared via RankCity Emergency Directory (https://rankcity.in/emergency)`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Emergency: ${contact.name}`,
          text,
          url: 'https://rankcity.in/emergency',
        });
        setShareSuccess(contact.id);
        setTimeout(() => setShareSuccess(null), 2000);
        return;
      } catch {
        // Fallback to whatsapp or clipboard
      }
    }
    // WhatsApp fallback
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const getCategoryIcon = (category: EmergencyCategory) => {
    switch (category) {
      case 'medical':
        return <Ambulance className="w-5 h-5 text-emerald-600" />;
      case 'road':
        return <Car className="w-5 h-5 text-amber-600" />;
      case 'police':
        return <ShieldAlert className="w-5 h-5 text-blue-600" />;
      case 'fire':
        return <Flame className="w-5 h-5 text-orange-600" />;
      case 'blood':
        return <Droplet className="w-5 h-5 text-rose-600" />;
      case 'women_child':
        return <ShieldCheck className="w-5 h-5 text-purple-600" />;
      case 'mental_health':
        return <Activity className="w-5 h-5 text-indigo-600" />;
      case 'civic_utility':
        return <Zap className="w-5 h-5 text-amber-600" />;
      case 'animal':
        return <HeartHandshake className="w-5 h-5 text-teal-600" />;
      default:
        return <Siren className="w-5 h-5 text-red-600" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50/60 text-neutral-900 pb-16 lg:pb-0">
      <Navbar />

      {/* Critical Life-Safety Announcement Bar */}
      <div className="bg-neutral-900 text-neutral-200 py-2.5 px-4 text-xs font-medium border-b border-neutral-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded-md bg-red-600 text-white font-black text-[10px] tracking-wider uppercase flex items-center gap-1 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              SOS
            </span>
            <span className="text-neutral-300">
              <strong className="text-white font-bold">Life-Threatening Emergency?</strong> Dial <strong className="text-amber-400 font-bold">112</strong> (All-in-One) or <strong className="text-emerald-400 font-bold">108</strong> (Ambulance) directly from any phone.
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            <a
              href="tel:112"
              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold transition-colors flex items-center gap-1 text-xs shadow-xs"
            >
              <PhoneCall className="w-3 h-3" />
              <span>Call 112</span>
            </a>
            <a
              href="tel:108"
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-bold transition-colors flex items-center gap-1 text-xs shadow-xs"
            >
              <Ambulance className="w-3 h-3" />
              <span>Call 108</span>
            </a>
          </div>
        </div>
      </div>

      {/* Top Problem Section: Smart Emergency Problem Assistant */}
      <section className="pt-6 sm:pt-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <EmergencyProblemSolver
          selectedCity={selectedCity}
          onSelectCategory={(cat) => setSelectedCategory(cat as EmergencyCategory)}
        />
      </section>

      {/* Hero Header */}
      <section className="bg-white border-b border-neutral-200/90 py-8 sm:py-12 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-200/80 text-red-700 text-xs font-bold mb-3 shadow-2xs">
              <Siren className="w-3.5 h-3.5 text-red-600 animate-pulse" />
              <span>24x7 Verified City Emergency Directory</span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-neutral-900 tracking-tight leading-tight">
              Emergency Numbers &amp; Contacts
            </h1>
            <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed font-normal">
              Direct contacts for local police control rooms, 24x7 trauma centers, ambulance fleets, blood banks, fire brigade, women safety, disaster management, and civic breakdown lines across Indian cities.
            </p>
          </div>

          {/* 1-Tap Speed Dial Quick Cards (National 24x7 Grid) */}
          <div className="mt-8">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-3 flex items-center gap-2">
              <span>Instant 1-Tap National Speed Dial</span>
              <span className="w-8 h-px bg-neutral-200" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {QUICK_NATIONAL_HELPLINES.map((item) => (
                <a
                  key={item.number}
                  href={`tel:${item.number}`}
                  className="group relative bg-white hover:bg-neutral-50 rounded-2xl p-4 border border-neutral-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 group-hover:bg-neutral-200/80 transition-colors">
                      {item.badge}
                    </span>
                    <PhoneCall className="w-4 h-4 text-neutral-400 group-hover:text-red-600 transition-colors" />
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-black text-neutral-900 group-hover:text-red-600 transition-colors tracking-tight">
                      {item.number}
                    </div>
                    <div className="text-xs font-bold text-neutral-800 line-clamp-1 mt-0.5">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] font-bold text-red-600 group-hover:underline">
                    <span>Tap to Call</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Filter & Contacts Directory Section */}
      <section className="py-8 sm:py-12 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Controls Bar: City Selector + Search Bar */}
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-neutral-200/90 shadow-sm space-y-4">
            {/* City Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Select City:
                </span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {CITIES.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setSelectedCity(c.slug)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      selectedCity === c.slug
                        ? 'bg-neutral-900 text-white shadow-xs'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className={`ml-1.5 text-[10px] px-1.5 py-0.2 rounded-full ${
                      selectedCity === c.slug ? 'bg-white/20 text-white' : 'bg-neutral-200/60 text-neutral-500'
                    }`}>
                      {c.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Live Search Engine Input */}
            <div className="relative">
              <Search className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search emergency by name, service (e.g. ambulance, police, trauma, blood bank, snake bite, gas leak)..."
                className="w-full pl-11 pr-24 py-3 bg-neutral-50 hover:bg-neutral-100/60 focus:bg-white border border-neutral-200 rounded-2xl text-xs sm:text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500 hover:text-neutral-900 px-2 py-1 bg-neutral-200/70 rounded-lg cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {EMERGENCY_CATEGORY_TABS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id as EmergencyCategory)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-red-600 text-white font-bold shadow-xs'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/80 hover:text-neutral-900'
                  }`}
                >
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Results Summary Header */}
          <div className="mt-6 flex items-center justify-between px-1 text-xs text-neutral-500">
            <div>
              Showing <strong className="text-neutral-900 font-bold">{filteredContacts.length}</strong> emergency contacts in{' '}
              <strong className="text-neutral-900 font-bold capitalize">
                {CITIES.find((c) => c.slug === selectedCity)?.name || 'All India'}
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>100% Free Public Helplines</span>
            </div>
          </div>

          {/* Emergency Cards Grid (2-Cards per row on Mobile view!) */}
          {filteredContacts.length === 0 ? (
            <div className="mt-8 bg-white rounded-3xl border border-neutral-200/80 p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-neutral-900">No emergency contacts matched your search</h3>
              <p className="text-xs text-neutral-500 max-w-md mx-auto">
                Try searching for &quot;Ambulance&quot;, &quot;Police&quot;, &quot;Hospital&quot;, &quot;Blood&quot; or select &quot;All India&quot; to see national 24x7 helplines.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedCity('all');
                  }}
                  className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-bold hover:bg-neutral-800 transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 md:gap-5">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  className={`bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 md:p-6 border transition-all flex flex-col justify-between hover:shadow-md ${
                    contact.isUrgentNational
                      ? 'border-red-200/90 shadow-2xs hover:border-red-300'
                      : 'border-neutral-200/80 hover:border-neutral-300'
                  }`}
                >
                  {/* Top Badges & Timing */}
                  <div>
                    <div className="flex items-start justify-between gap-1.5 sm:gap-3 mb-2 sm:mb-3">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-neutral-100 flex items-center justify-center shrink-0">
                          {getCategoryIcon(contact.category)}
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-neutral-100 text-neutral-600 truncate max-w-[70px] sm:max-w-none">
                          {contact.cityName}
                        </span>
                        {contact.isUrgentNational && (
                          <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200/60 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                            <span className="hidden sm:inline">Priority</span>
                          </span>
                        )}
                      </div>

                      <span className="text-[9px] sm:text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 sm:px-2.5 py-0.5 rounded-full border border-emerald-200/70 flex items-center gap-1 shrink-0">
                        <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600" />
                        <span>{contact.available}</span>
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="text-xs sm:text-base font-bold text-neutral-900 leading-snug tracking-tight line-clamp-2" title={contact.name}>
                      {contact.name}
                    </h2>

                    {/* Description */}
                    <p className="mt-1 sm:mt-2 text-[10px] sm:text-xs text-neutral-600 leading-relaxed line-clamp-2">
                      {contact.description}
                    </p>

                    {/* Address / Landmark (desktop view) */}
                    {contact.address && (
                      <div className="mt-2.5 hidden sm:flex items-start gap-1.5 text-[11px] text-neutral-500">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{contact.address}</span>
                      </div>
                    )}

                    {/* Official Authority Source (desktop view) */}
                    {contact.officialSource && (
                      <div className="mt-2 hidden sm:flex items-center gap-1 text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span className="truncate">Official: {contact.officialSource}</span>
                      </div>
                    )}
                  </div>

                  {/* Call & Action Center */}
                  <div className="mt-3 sm:mt-5 pt-3 sm:pt-4 border-t border-neutral-100 space-y-2">
                    {/* Primary Emergency Call Button */}
                    <a
                      href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                      onClick={() => saveRecentContact(contact)}
                      className="w-full py-2 sm:py-3 px-2 sm:px-4 rounded-xl sm:rounded-2xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-[11px] sm:text-sm font-bold flex items-center justify-between shadow-xs hover:shadow transition-all group"
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 truncate">
                        <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-bounce shrink-0" />
                        <span className="truncate">Call {contact.phone}</span>
                      </div>
                      <span className="text-[9px] sm:text-[11px] uppercase tracking-wider bg-white/20 px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg group-hover:bg-white/30 transition-colors hidden sm:inline shrink-0">
                        Dial 24x7
                      </span>
                    </a>

                    {/* Secondary Actions: Alternate Phone, Copy, Share */}
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      {contact.altPhone && (
                        <a
                          href={`tel:${contact.altPhone.replace(/[^\d+]/g, '')}`}
                          onClick={() => saveRecentContact(contact)}
                          className="flex-1 py-1.5 sm:py-2 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-[10px] sm:text-xs font-semibold text-center truncate flex items-center justify-center gap-1 transition-colors"
                          title={`Call Alt: ${contact.altPhone}`}
                        >
                          <Phone className="w-3 h-3 text-neutral-500 shrink-0" />
                          <span className="truncate">Alt: {contact.altPhone}</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyNumber(contact)}
                        className="py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] sm:text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0"
                        title="Copy Emergency Number"
                      >
                        {copiedId === contact.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-bold hidden sm:inline">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-neutral-500" />
                            <span className="hidden sm:inline">Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(contact)}
                        className="py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10px] sm:text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0"
                        title="Share Emergency Contact"
                      >
                        {shareSuccess === contact.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3 h-3 text-neutral-500" />
                        )}
                        <span className="hidden sm:inline">Share</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Emergency Safety Protocols Info Box */}
          <div className="mt-12 bg-white rounded-3xl border border-neutral-200/90 p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <span className="p-2.5 rounded-2xl bg-amber-50 text-amber-600">
                <AlertTriangle className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Critical Emergency Guidelines (Golden Hour Rules)
                </h3>
                <p className="text-xs text-neutral-500">
                  Essential steps to save life and property before emergency responders arrive
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 text-xs text-neutral-600 leading-relaxed">
              <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 space-y-1.5">
                <strong className="text-neutral-900 block font-bold text-sm">
                  1. Road Accidents &amp; Trauma
                </strong>
                <p>
                  Call <strong>108 / 112</strong> instantly. Under the Supreme Court Good Samaritan Guidelines, anyone assisting accident victims is legally protected and cannot be harassed by police or hospital authorities.
                </p>
              </div>

              <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 space-y-1.5">
                <strong className="text-neutral-900 block font-bold text-sm">
                  2. Online Bank &amp; UPI Cyber Fraud
                </strong>
                <p>
                  Report within the <strong>Golden Hour (within 2 hours)</strong> by dialling <strong>1930</strong> or logging onto cybercrime.gov.in. Banks can freeze transaction tokens before scammers withdraw cash.
                </p>
              </div>

              <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 space-y-1.5">
                <strong className="text-neutral-900 block font-bold text-sm">
                  3. Snake Bite &amp; Poisoning
                </strong>
                <p>
                  Do NOT tie tight tourniquets or cut the bite site. Immobilize the limb with a splint, keep the victim calm, and call <strong>108</strong> for government anti-snake venom (ASV) centres immediately.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export function EmergencyClient() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center text-xs text-neutral-400">Loading emergency directory...</div>}>
      <EmergencyDirectoryContent />
    </Suspense>
  );
}

export default EmergencyClient;


