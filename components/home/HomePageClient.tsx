'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Show, SignInButton } from '@clerk/nextjs';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Category, LocationHierarchy, Business } from '@/types';
import { BusinessCard } from '@/components/business/BusinessCard';
import { BusinessListSkeleton } from '@/components/business/BusinessCardSkeleton';
import { EmergencySection } from '@/components/home/EmergencySection';
import { HomeFaqAccordion } from '@/components/home/HomeFaqAccordion';
import { useUserLocation, calculateDistanceKm } from '@/lib/location/context';
import { useViewMode } from '@/lib/layout/viewMode';
import {
  Search,
  MapPin,
  Star,
  Heart,
  Phone,
  MessageCircle,
  Navigation,
  ArrowRight,
  Bed,
  Utensils,
  PlusCircle,
  ShoppingBag,
  Pill,
  Scissors,
  Dumbbell,
  Car,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Navigation2,
  Loader2,
  ChevronDown,
} from 'lucide-react';

import {
  getCachedBusinesses,
  setCachedBusinesses,
  getCachedCategories,
  setCachedCategories,
} from '@/lib/cache/dataCache';
import { CITIES_DIRECTORY } from '@/lib/location/cities';

export function HomePageClient() {
  const router = useRouter();
  const { city: userCity, area: userArea, coords: userCoords, isLoading: isLocLoading, source: locSource, requestCurrentLocation } = useUserLocation();
  const [viewMode] = useViewMode();
  
  // Hydration-safe initial state (identical between server SSR and client first pass)
  const [isMounted, setIsMounted] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<LocationHierarchy[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(userCity.toLowerCase());
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedCity(userCity.toLowerCase().replace(/\s+/g, '-'));
  }, [userCity]);

  useEffect(() => {
    setIsMounted(true);
    // 1. Immediately hydrate from client cache (0ms instant display without SSR hydration mismatch)
    const cachedBiz = getCachedBusinesses();
    if (cachedBiz && cachedBiz.length > 0) {
      setBusinesses(cachedBiz);
      setIsLoading(false);
    }
    const cachedCat = getCachedCategories();
    if (cachedCat) {
      setCategories(cachedCat.categories);
      setLocations(cachedCat.locations);
    }

    // 2. Fresh background revalidation from API
    async function loadData() {
      try {
        const [cRes, bRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/businesses'),
        ]);
        if (cRes.ok && bRes.ok) {
          const cData = await cRes.json();
          const bData = await bRes.json();
          const cats = cData.categories || [];
          const locs = cData.locations || [];
          const bizs = bData.businesses || [];
          setCategories(cats);
          setLocations(locs);
          setBusinesses(bizs);
          setCachedBusinesses(bizs);
          if (cats.length > 0) {
            setCachedCategories(cats, locs);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      router.push(`/${selectedCity}/hotels`);
      return;
    }
    router.push(`/search?q=${encodeURIComponent(searchQuery)}&city=${encodeURIComponent(selectedCity)}`);
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Pure live sponsored businesses from Supabase
  const sponsoredItems = businesses.slice(0, 4).map((b, idx) => {
    const rankColors = [
      'bg-amber-500 text-white',
      'bg-slate-400 text-white',
      'bg-amber-700 text-white',
      'bg-slate-600 text-white',
    ];
    return {
      rank: idx + 1,
      rankBadgeColor: rankColors[idx] || 'bg-blue-600 text-white',
      biz: b,
    };
  });

  // Curate Top Rated (Organic & Non-Paid)
  const topRatedBusinesses = businesses
    .filter((b) => b.rating >= 4.5)
    .slice(0, 4);

  // Popular Categories matching Customer UI/UX architecture:
  // 🏨 Hotels, 🍽 Restaurants, 🏥 Hospitals, 💊 Pharmacies, 💇 Salons, 🏋 Gyms, 🛍 Shops, 🚗 Automotive
  const citySlug = selectedCity || 'indore';
  const popularCategories = [
    { label: 'Hotels', href: '/' + citySlug + '/hotels', icon: Bed, bg: 'bg-blue-50 text-blue-600' },
    { label: 'Restaurants', href: '/' + citySlug + '/restaurants', icon: Utensils, bg: 'bg-orange-50 text-orange-600' },
    { label: 'Hospitals', href: '/' + citySlug + '/healthcare', icon: PlusCircle, bg: 'bg-cyan-50 text-cyan-600' },
    { label: 'Pharmacies', href: '/' + citySlug + '/healthcare', icon: Pill, bg: 'bg-emerald-50 text-emerald-600' },
    { label: 'Salons', href: '/' + citySlug + '/services', icon: Scissors, bg: 'bg-rose-50 text-rose-600' },
    { label: 'Gyms', href: '/' + citySlug + '/services', icon: Dumbbell, bg: 'bg-purple-50 text-purple-600' },
    { label: 'Shops', href: '/' + citySlug + '/shopping', icon: ShoppingBag, bg: 'bg-pink-50 text-pink-600' },
    { label: 'Automotive', href: '/' + citySlug + '/services', icon: Car, bg: 'bg-amber-50 text-amber-600' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900 pb-16 lg:pb-0">
      <Navbar />

      {/* Hero Search Section - Compact Height & Mobile-Optimized Layout */}
      <section className="relative overflow-hidden min-h-[300px] sm:min-h-[380px] lg:min-h-[420px] flex items-center justify-center">
        {/* Panoramic City Landmark Sunset Background with Contrast Gradient */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-700"
          style={{
            backgroundImage: `url('/hero-cityscape.png')`,
          }}
        >
          {/* Subtle gradient overlay to enhance text readability while showcasing the stunning lake, sunset, and architecture */}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/95 via-neutral-950/60 to-neutral-900/40" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-12 lg:py-16 text-center flex flex-col items-center">
          {/* Heading text */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight max-w-3xl drop-shadow-sm">
            Discover the Best Businesses in Your City
          </h1>
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm lg:text-base text-neutral-200 max-w-2xl font-normal leading-relaxed drop-shadow-sm mb-3.5 sm:mb-6">
            Top-rated, trusted and verified local businesses — all in one place.
          </p>

          {/* Mobile Hero Search Card (exact pixel-match with user reference image) */}
          <form
            id="hero-search-form-mobile"
            onSubmit={handleSearchSubmit}
            className="sm:hidden w-full max-w-md bg-white rounded-3xl p-3.5 shadow-2xl border border-neutral-100/90 flex flex-col gap-2.5"
          >
            {/* Row 1: Search Input */}
            <div className="flex items-center gap-2.5 bg-[#f8fafd] border border-slate-200/70 rounded-2xl px-3 py-2">
              <div className="w-8 h-8 rounded-full bg-blue-50/90 flex items-center justify-center shrink-0">
                <Search className="w-4 h-4 text-blue-600 stroke-[2.2]" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hotels, restaurants, hospitals..."
                className="w-full text-sm text-neutral-800 placeholder:text-neutral-500 font-normal bg-transparent border-0 focus:outline-none min-w-0"
              />
            </div>

            {/* Subtle Divider */}
            <div className="border-b border-neutral-100 -mx-1" />

            {/* Row 2: Location Selector */}
            <div className="relative flex items-center justify-between bg-[#f8fafd] border border-slate-200/70 rounded-2xl px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={requestCurrentLocation}
                  disabled={isLocLoading}
                  title="Detect GPS location"
                  className="w-8 h-8 rounded-full bg-blue-50/90 flex items-center justify-center shrink-0 cursor-pointer hover:bg-blue-100/80 transition-colors z-10"
                >
                  {isLocLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  ) : locSource === 'browser_gps' ? (
                    <MapPin className="w-4 h-4 text-emerald-600 fill-emerald-600 shrink-0" />
                  ) : (
                    <MapPin className="w-4 h-4 text-blue-600 fill-blue-600 shrink-0" />
                  )}
                </button>
                <div className="relative flex-1 min-w-0">
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="w-full text-sm font-semibold text-neutral-900 bg-transparent border-0 focus:outline-none cursor-pointer capitalize pr-6 truncate appearance-none"
                  >
                    {CITIES_DIRECTORY.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-neutral-700 stroke-[2.5] shrink-0 pointer-events-none ml-1" />
            </div>

            {/* Row 3: Blue Search Action Button */}
            <button
              type="submit"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-2xl text-sm font-semibold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 text-white stroke-[2.5]" />
              <span>Search</span>
            </button>
          </form>

          {/* Desktop Hero Search Bar (Single horizontal pill) */}
          <form
            id="hero-search-form"
            onSubmit={handleSearchSubmit}
            className="hidden sm:flex w-full max-w-3xl bg-white backdrop-blur-xl p-1.5 rounded-full shadow-2xl items-center border border-neutral-100"
          >
            {/* Search Input */}
            <div className="flex items-center gap-2 px-3.5 py-2 flex-1 min-w-0">
              <Search className="w-4 h-4 text-neutral-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hotels, restaurants, hospitals..."
                className="w-full text-sm text-neutral-800 placeholder:text-neutral-400 bg-transparent border-0 focus:outline-none min-w-0"
              />
            </div>

            {/* Location Selector */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-l border-neutral-200 shrink-0">
              <button
                type="button"
                onClick={requestCurrentLocation}
                disabled={isLocLoading}
                title="Detect exact GPS location"
                className="cursor-pointer shrink-0"
              >
                {isLocLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : locSource === 'browser_gps' ? (
                  <MapPin className="w-4 h-4 text-emerald-600 fill-emerald-600 shrink-0" />
                ) : (
                  <MapPin className="w-4 h-4 text-blue-600 fill-blue-600 shrink-0" />
                )}
              </button>
              <div className="relative flex items-center">
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="text-sm font-semibold bg-transparent border-0 focus:outline-none text-neutral-800 cursor-pointer capitalize pr-4 truncate"
                >
                  {CITIES_DIRECTORY.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-neutral-500 shrink-0 absolute right-0 pointer-events-none" />
              </div>
            </div>

            {/* Desktop Search Button */}
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-full text-sm font-bold transition-all shadow-md hover:shadow-lg whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <Search className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Search</span>
            </button>
          </form>

          {/* Live Location Pill Notification */}
          {locSource === 'browser_gps' && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs backdrop-blur-xs">
              <Navigation2 className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
              <span>Using your live GPS location: <strong>{userArea}</strong> in {userCity}</span>
            </div>
          )}
        </div>
      </section>

      {/* Floating Popular Categories Row */}
      <section className="relative z-20 max-w-5xl mx-auto px-4 -mt-7 sm:-mt-8 w-full">
        <div className="bg-white rounded-2xl shadow-xl border border-neutral-100 p-3 sm:p-4 grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-3">
          {popularCategories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <Link
                key={idx}
                href={cat.href}
                className="flex flex-col items-center justify-center p-2 rounded-xl hover:bg-neutral-50 transition-all group text-center"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${cat.bg} flex items-center justify-center mb-1.5 shadow-2xs group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-semibold text-neutral-700 group-hover:text-blue-600 transition-colors truncate max-w-full">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 1: Sponsored Near You 🔥 */}
      <section className="pt-10 pb-12 bg-white">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between mb-7">
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
                Sponsored Near You
              </h2>
              <span className="text-xs uppercase px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 font-black border border-rose-100">
                Sponsored
              </span>
            </div>
            <Link
              href="/explore"
              className="text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group"
            >
              <span>View All</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>

          {!isMounted || isLoading ? (
            <BusinessListSkeleton count={3} variant={isMounted ? viewMode : 'list'} />
          ) : sponsoredItems.length === 0 ? (
            <div className="bg-neutral-50 rounded-2xl border border-neutral-200/80 p-8 text-center space-y-3">
              <span className="text-2xl">🚀</span>
              <h3 className="text-base font-bold text-neutral-900">Be the First Business in Your City!</h3>
              <p className="text-xs text-neutral-500 max-w-md mx-auto">
                No sponsored businesses are listed in this area yet. List your business now to secure the #1 sponsored rank.
              </p>
              <div className="pt-2">
                <Link
                  href="/add-business"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                >
                  <span>Add Your Business (Free)</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className={viewMode === 'list' ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'}>
            {sponsoredItems.map((item, idx) => {
              const { rank, biz } = item;
              const isFav = !!favorites[biz.id];
              const dist = userCoords && biz.latitude && biz.longitude
                ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, biz.latitude, biz.longitude)
                : null;

              return (
                <BusinessCard
                  key={biz.id}
                  business={biz}
                  isSponsored={true}
                  sponsoredRank={rank}
                  distanceKm={dist}
                  isFavorite={isFav}
                  onToggleFavorite={(id, e) => toggleFavorite(e, id)}
                  variant={viewMode}
                  isPriority={idx < 2}
                />
              );
            })}
        </div>
      )}
        </div>
      </section>

      {/* Section 2: Top Rated Businesses ⭐ (Organic Quality — Non-Paid) */}
      <section className="py-12 bg-neutral-50/70 border-t border-neutral-100">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex items-center justify-between mb-7">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
                  Top Rated Near You
                </h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                  Organic Quality
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                Highest rated local businesses based on verified reviews — no paid sponsored ranking.
              </p>
            </div>
            <Link
              href="/explore"
              className="text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group"
            >
              <span>Explore All</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>

          {!isMounted || isLoading ? (
            <BusinessListSkeleton count={3} variant={isMounted ? viewMode : 'list'} />
          ) : topRatedBusinesses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-neutral-200/80 p-8 text-center space-y-2">
              <span className="text-xl">📍</span>
              <h3 className="text-sm font-bold text-neutral-800">No Rated Listings Yet</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Verified customer ratings will appear here as soon as local businesses are added and reviewed.
              </p>
            </div>
          ) : (
            <div className={viewMode === 'list' ? 'space-y-4' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'}>
            {topRatedBusinesses.map((biz, idx) => {
              const isFav = !!favorites[biz.id];
              const dist = userCoords && biz.latitude && biz.longitude
                ? calculateDistanceKm(userCoords.latitude, userCoords.longitude, biz.latitude, biz.longitude)
                : null;

              return (
                <BusinessCard
                  key={biz.id}
                  business={biz}
                  isSponsored={false}
                  distanceKm={dist}
                  isFavorite={isFav}
                  onToggleFavorite={(id, e) => toggleFavorite(e, id)}
                  variant={viewMode}
                  isPriority={idx < 2}
                />
              );
            })}
          </div>
        )}
        </div>
      </section>

      {/* Emergency Section: 24x7 Helplines & City Emergency Contacts */}
      <EmergencySection />

      {/* Section 3: Grow Your Business with RankCity Banner */}
      <section className="py-14 bg-white">
        <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10">
          <div
            className="banner-modern-bg relative overflow-hidden bg-cover bg-no-repeat border border-blue-200/70 rounded-2xl sm:rounded-3xl p-5 sm:p-10 md:p-14 min-h-[200px] sm:min-h-[260px] flex items-center shadow-sm"
          >
            <div className="max-w-[55%] sm:max-w-md md:max-w-xl space-y-2 sm:space-y-3">
              <h2 className="text-lg xs:text-xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-neutral-950 tracking-tight leading-[1.15]">
                Grow Your Business with RankCity
              </h2>
              <div className="pt-1 sm:pt-2">
                <Show when="signed-in">
                  <Link
                    href="/publisher/websites"
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-7 sm:py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg sm:rounded-xl text-xs sm:text-base font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
                  >
                    <span>List Your Business</span>
                  </Link>
                </Show>
                <Show when="signed-out">
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:px-7 sm:py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg sm:rounded-xl text-xs sm:text-base font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
                    >
                      <span>List Your Business</span>
                    </button>
                  </SignInButton>
                </Show>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Answer Engine Optimization (AEO) FAQ Section */}
      <HomeFaqAccordion />

      <Footer />
    </div>
  );
}

export default HomePageClient;

