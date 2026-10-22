'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { RoleSwitcherBar } from '@/components/shared/RoleSwitcherBar';
import { useAuth } from '@/lib/auth/context';
import { Business, Category } from '@/types';
import { BusinessCard } from '@/components/business/BusinessCard';
import {
  Search,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Navigation,
  ShieldCheck,
  Tag,
  SlidersHorizontal,
  Bookmark,
  Check,
  ChevronRight,
  ExternalLink,
  X,
} from 'lucide-react';
import { generateBreadcrumbSchema, generateFAQSchema } from '@/lib/seo/schema';
import { CITIES_DIRECTORY } from '@/lib/location/cities';

function OfficialWhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-label="WhatsApp"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

function OfficialDirectionsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-label="Directions"
    >
      <path d="M21.707 11.293l-9-9a1 1 0 00-1.414 0l-9 9a1 1 0 000 1.414l9 9a1 1 0 001.414 0l9-9a1 1 0 000-1.414zM13 16.586V14h-3.5a1.5 1.5 0 01-1.5-1.5V9h2v3.5h3V9.414L16.586 13 13 16.586z" />
    </svg>
  );
}

export default function ExplorePage() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('Indore');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRating, setFilterRating] = useState<number>(0);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [savedBizIds, setSavedBizIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const cities = CITIES_DIRECTORY.map((c) => c.name);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, bizRes, favRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/businesses'),
          fetch(`/api/favorites?userId=${currentUser.id}`),
        ]);

        if (catRes.ok) {
          const cData = await catRes.json();
          setCategories(cData.categories || []);
        }

        if (bizRes.ok) {
          const bData = await bizRes.json();
          setBusinesses(bData.businesses || []);
        }

        if (favRes.ok) {
          const fData = await favRes.json();
          const ids = new Set<string>((fData.favorites || []).map((f: any) => f.businessId));
          setSavedBizIds(ids);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [currentUser.id]);

  const toggleFavorite = async (bizId: string) => {
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, businessId: bizId }),
      });
      if (res.ok) {
        const data = await res.json();
        setSavedBizIds((prev) => {
          const next = new Set(prev);
          if (data.isFavorite) next.add(bizId);
          else next.delete(bizId);
          return next;
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLeadAction = async (businessId: string, type: 'call' | 'whatsapp' | 'directions') => {
    try {
      await fetch(`/api/businesses/${businessId}/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Filter businesses
  const filtered = businesses.filter((b) => {
    const matchesCity = !selectedCity || b.city.toLowerCase() === selectedCity.toLowerCase();
    const matchesCat =
      selectedCategory === 'all' ||
      b.categoryId === selectedCategory ||
      categories.find((c) => c.slug === selectedCategory)?.id === b.categoryId;
    const matchesQuery =
      !searchQuery ||
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.locality && b.locality.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRating = filterRating === 0 || b.rating >= filterRating;
    const matchesVerified = !onlyVerified || b.isVerified;
    return matchesCity && matchesCat && matchesQuery && matchesRating && matchesVerified;
  });

  const sponsoredList = filtered.filter((b) => b.isFeatured || b.status === 'approved').slice(0, 3);
  const organicList = filtered.filter((b) => !sponsoredList.some((s) => s.id === b.id));

  const activeCategory = categories.find((c) => c.id === selectedCategory || c.slug === selectedCategory);
  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (onlyVerified ? 1 : 0) +
    (filterRating > 0 ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setOnlyVerified(false);
    setFilterRating(0);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-900">
      {/* Schema.org Breadcrumbs & AEO FAQ for Explore Directory */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateBreadcrumbSchema([
              { name: 'Home', url: '/' },
              { name: `Explore ${selectedCity} Businesses`, url: '/explore' },
            ])
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateFAQSchema([
              {
                question: `How can I find top verified businesses in ${selectedCity}?`,
                answer: `Use RankCity's interactive category filters, star rating sorting, and verified badges to compare and contact trusted local businesses in ${selectedCity}.`,
              },
              {
                question: 'Are reviews on RankCity verified?',
                answer:
                  'Yes, RankCity monitors and moderates customer reviews to prevent spam and ensure genuine consumer feedback.',
              },
            ])
          ),
        }}
      />

      <RoleSwitcherBar />
      <Navbar />

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-3.5 sm:px-6 lg:px-10 py-4 sm:py-8 space-y-5 sm:space-y-8">
        {/* Header Hero */}
        <div className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 shadow-lg relative overflow-hidden">
          {/* Subtle Ambient Decorative Lighting */}
          <div className="absolute -top-12 -right-12 w-48 h-48 sm:w-72 sm:h-72 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-36 h-36 sm:w-56 sm:h-56 rounded-full bg-indigo-400/20 blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-2 sm:space-y-3.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-blue-100 text-[11px] sm:text-xs font-semibold backdrop-blur-md border border-white/10 shadow-2xs">
              <MapPin className="w-3 h-3 text-blue-300 shrink-0" />
              <span>Local Directory · {selectedCity}</span>
            </div>

            <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-snug sm:leading-tight">
              Explore Top Verified Businesses in {selectedCity}
            </h1>

            <p className="text-blue-100/85 text-xs sm:text-sm lg:text-base leading-relaxed line-clamp-2 sm:line-clamp-none">
              Find trusted local services, compare verified profiles, call directly, or initiate WhatsApp inquiries with zero middlemen.
            </p>
          </div>

          {/* Unified Clean Search Bar */}
          <div className="mt-4 sm:mt-6 relative z-10">
            <div className="bg-white rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-xl border border-white/20 flex items-center gap-1.5 sm:gap-2">
              <div className="flex-1 flex items-center gap-2 pl-2 sm:pl-3 min-w-0">
                <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search hotels, clinics, cafes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-neutral-900 text-xs sm:text-sm placeholder:text-neutral-400 focus:outline-hidden py-1.5 sm:py-2 min-w-0 bg-transparent"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-neutral-400 hover:text-neutral-600 rounded-full cursor-pointer"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 border-l border-neutral-200 pl-2 pr-1.5 sm:pl-3 sm:pr-2 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  aria-label="City"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="text-neutral-800 text-xs sm:text-sm font-bold bg-transparent focus:outline-hidden py-1.5 cursor-pointer max-w-[85px] sm:max-w-none truncate"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer whitespace-nowrap shadow-2xs ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer whitespace-nowrap shadow-2xs ${
                selectedCategory === c.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Filter Trigger Button & Selected Tabs with Cut Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Left: Filter Trigger Button + Active Selected Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Trigger Button with Icon */}
            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs border ${
                activeFiltersCount > 0
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white text-neutral-800 border-neutral-200 hover:bg-neutral-50 hover:border-neutral-300'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="bg-white text-blue-600 text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Selected Tab: Category */}
            {selectedCategory !== 'all' && (
              <span className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold animate-in fade-in shadow-2xs">
                <span>{activeCategory?.name || selectedCategory}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="w-4 h-4 rounded-full bg-blue-200/80 hover:bg-blue-300 text-blue-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Remove category filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            )}

            {/* Selected Tab: Verified Only */}
            {onlyVerified && (
              <span className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold animate-in fade-in shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified Only</span>
                <button
                  type="button"
                  onClick={() => setOnlyVerified(false)}
                  className="w-4 h-4 rounded-full bg-emerald-200/80 hover:bg-emerald-300 text-emerald-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Remove verified filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            )}

            {/* Selected Tab: Rating */}
            {filterRating > 0 && (
              <span className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold animate-in fade-in shadow-2xs">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>{filterRating}+ Stars</span>
                <button
                  type="button"
                  onClick={() => setFilterRating(0)}
                  className="w-4 h-4 rounded-full bg-amber-200/80 hover:bg-amber-300 text-amber-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Remove rating filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            )}

            {/* Selected Tab: Search Query */}
            {searchQuery.trim() && (
              <span className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 rounded-xl bg-neutral-100 text-neutral-800 border border-neutral-300 text-xs font-semibold animate-in fade-in shadow-2xs">
                <Search className="w-3 h-3 text-neutral-500" />
                <span className="truncate max-w-[120px]">&quot;{searchQuery}&quot;</span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="w-4 h-4 rounded-full bg-neutral-300 hover:bg-neutral-400 text-neutral-900 flex items-center justify-center transition-colors cursor-pointer"
                  title="Clear search filter"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            )}

            {/* Clear All Option */}
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-neutral-500 hover:text-rose-600 text-xs font-bold underline underline-offset-2 ml-1 cursor-pointer transition-colors"
              >
                Clear all
              </button>
            )}
          </div>

          {/* Right: Results Count */}
          <div className="text-xs text-neutral-500 font-medium">
            Showing <strong className="text-neutral-900 font-bold">{filtered.length}</strong> businesses
          </div>
        </div>

        {/* SPONSORED PLACEMENT SECTION (Explicitly Labeled) */}
        {sponsoredList.length > 0 && (
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-amber-100 text-amber-900 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-amber-300 tracking-wider shrink-0 whitespace-nowrap">
                  Sponsored Placement
                </span>
                <span className="text-[11px] sm:text-xs text-neutral-500 leading-tight">
                  Paid advertising placements determined by server-authoritative monthly auctions
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sponsoredList.map((biz, idx) => (
                <BusinessCard
                  key={biz.id}
                  business={biz}
                  isSponsored={true}
                  sponsoredRank={idx + 1}
                  isFavorite={savedBizIds.has(biz.id)}
                  onToggleFavorite={(id) => toggleFavorite(id)}
                  onLeadAction={(type, id) => {
                    if (type === 'call' || type === 'whatsapp' || type === 'directions') {
                      handleLeadAction(id, type);
                    }
                  }}
                  variant="grid"
                  isPriority={idx < 2}
                />
              ))}
            </div>
          </div>
        )}

        {/* ORGANIC DISCOVERY SECTION */}
        <div className="space-y-3 sm:space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-neutral-200 gap-1">
            <div>
              <h2 className="text-base sm:text-xl font-bold text-neutral-900">Organic & Community Discovery</h2>
              <p className="text-[11px] sm:text-xs text-neutral-500 leading-tight">
                Ranked by customer reviews, proximity, and verified credentials — strictly independent of advertising spend
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {organicList.map((biz, idx) => (
              <BusinessCard
                key={biz.id}
                business={biz}
                isSponsored={false}
                isFavorite={savedBizIds.has(biz.id)}
                onToggleFavorite={(id) => toggleFavorite(id)}
                onLeadAction={(type, id) => {
                  if (type === 'call' || type === 'whatsapp' || type === 'directions') {
                    handleLeadAction(id, type);
                  }
                }}
                variant="grid"
                isPriority={idx < 2}
              />
            ))}
          </div>

          {organicList.length === 0 && (
            <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200 p-8">
              <Search className="w-10 h-10 text-neutral-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-neutral-800">No businesses match your active filter criteria</h3>
              <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                Try resetting your rating filters or choosing a different category to view more verified local listings.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setFilterRating(0);
                  setOnlyVerified(false);
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </main>

      {/* FILTER MODAL / DRAWER */}
      {isFilterModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-2xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsFilterModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-base text-neutral-900">Filters & Preferences</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* Filter 1: Verified Only */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Trust & Verification
                </span>
                <div
                  onClick={() => setOnlyVerified(!onlyVerified)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                    onlyVerified
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className={`w-5 h-5 ${onlyVerified ? 'text-emerald-600' : 'text-neutral-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-neutral-900">Verified Businesses Only</div>
                      <div className="text-[11px] text-neutral-500">Show partner businesses with verified badges</div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                      onlyVerified ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-neutral-300 bg-white'
                    }`}
                  >
                    {onlyVerified && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              </div>

              {/* Filter 2: Minimum Rating */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Minimum Star Rating
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 3.5, 4, 4.5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setFilterRating(r)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer flex flex-col items-center gap-1 ${
                        filterRating === r
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                      }`}
                    >
                      <span>{r === 0 ? 'Any' : `${r}+`}</span>
                      <Star
                        className={`w-3.5 h-3.5 ${
                          filterRating === r ? 'fill-white text-white' : 'fill-amber-400 text-amber-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Filter 3: Category */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                  Select Category
                </span>
                <select
                  aria-label="Filter Category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full text-xs font-semibold p-3 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white focus:outline-hidden focus:border-blue-600 cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-100 bg-neutral-50">
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-bold text-neutral-600 hover:text-neutral-900 hover:underline cursor-pointer"
              >
                Reset All
              </button>

              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow transition-all cursor-pointer"
              >
                Show Results ({filtered.length})
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
