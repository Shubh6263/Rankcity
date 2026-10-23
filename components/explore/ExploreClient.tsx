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
  LayoutGrid,
  Rows,
  CheckCircle2,
  Zap,
  Users,
  UtensilsCrossed,
  Hotel,
  Plus,
  Dumbbell,
  ShoppingBag,
  Scissors,
  Car,
} from 'lucide-react';
import { useViewMode } from '@/lib/layout/viewMode';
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

const QUICK_HERO_CATEGORIES = [
  {
    label: 'Restaurants',
    slug: 'restaurants',
    icon: UtensilsCrossed,
    badgeBg: 'bg-amber-500/25',
    badgeColor: 'text-amber-300',
  },
  {
    label: 'Hotels',
    slug: 'hotels',
    icon: Hotel,
    badgeBg: 'bg-purple-500/25',
    badgeColor: 'text-purple-300',
  },
  {
    label: 'Hospitals',
    slug: 'healthcare',
    icon: Plus,
    badgeBg: 'bg-rose-500/25',
    badgeColor: 'text-rose-300',
  },
  {
    label: 'Gyms',
    slug: 'gyms-fitness',
    icon: Dumbbell,
    badgeBg: 'bg-cyan-500/25',
    badgeColor: 'text-cyan-300',
  },
  {
    label: 'Shopping',
    slug: 'shopping',
    icon: ShoppingBag,
    badgeBg: 'bg-emerald-500/25',
    badgeColor: 'text-emerald-300',
  },
  {
    label: 'Salons',
    slug: 'beauty-salons-spa',
    icon: Scissors,
    badgeBg: 'bg-violet-500/25',
    badgeColor: 'text-violet-300',
  },
  {
    label: 'Automotive',
    slug: 'automotive-repairs',
    icon: Car,
    badgeBg: 'bg-yellow-500/25',
    badgeColor: 'text-yellow-300',
  },
  {
    label: 'More',
    slug: 'all',
    icon: LayoutGrid,
    badgeBg: 'bg-blue-500/25',
    badgeColor: 'text-blue-300',
  },
];

export function ExploreClient() {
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
  const [viewMode, setViewMode] = useViewMode();
  const [showAllCategories, setShowAllCategories] = useState(false);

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
      categories.find((c) => c.slug === selectedCategory)?.id === b.categoryId ||
      ((b as any).categoryName && (b as any).categoryName.toLowerCase().includes(selectedCategory.toLowerCase()));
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

  const activeCategory =
    categories.find((c) => c.id === selectedCategory || c.slug === selectedCategory) ||
    QUICK_HERO_CATEGORIES.find((q) => q.slug === selectedCategory);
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
        {/* Header Hero Banner with gloss.png Background */}
        <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-blue-400/20 bg-[#003bbf] text-white">
          {/* Background Illustration & Responsive Lighting */}
          <div className="absolute inset-0 pointer-events-none select-none">
            {/* The gloss.png illustration featuring the 3D character with magnifying glass and Rajwada palace on the right */}
            <img
              src="/gloss.png"
              alt="RankCity Directory Banner"
              className="w-full h-full object-cover object-right"
              aria-hidden="true"
            />
            {/* Smooth royal blue gradient overlay on the left so all text and badges remain crisp and readable */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0032a4] via-[#0032a4]/75 to-transparent sm:from-[#0032a4]/80 sm:via-[#0032a4]/40 lg:from-[#0032a4]/65 lg:via-[#0032a4]/10 lg:to-transparent" />
          </div>

          <div className="relative z-10 p-4 sm:p-5 lg:p-6 flex flex-col justify-between space-y-2.5 sm:space-y-3.5">
            {/* Top Content Area */}
            <div className="max-w-2xl lg:max-w-[55%] space-y-1 sm:space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[11px] sm:text-xs font-semibold backdrop-blur-md border border-white/20 shadow-xs">
                <MapPin className="w-3 h-3 text-blue-200 shrink-0" />
                <span>Local Directory - {selectedCity}</span>
              </div>

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight leading-tight">
                Explore Top Verified Businesses in {selectedCity}
              </h1>
            </div>

            {/* Unified Search Bar matching reference */}
            <div className="w-full relative z-10 pt-1">
              <div className="bg-gradient-to-b from-white/70 to-white/50 hover:from-white/80 hover:to-white/60 focus-within:from-white/90 focus-within:to-white/80 backdrop-blur-2xl rounded-full p-1 sm:p-1.5 shadow-[0_8px_32px_0_rgba(0,0,0,0.2)] border border-white/60 ring-1 ring-white/50 transition-all flex items-center gap-1.5 sm:gap-2">
                <div className="flex-1 flex items-center gap-2 pl-3 sm:pl-4 min-w-0">
                  <Search className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-500 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search for hotels, clinics, restaurants, salons, more..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-neutral-900 text-xs sm:text-sm font-semibold placeholder:text-neutral-500 focus:outline-none py-1.5 sm:py-2 min-w-0 bg-transparent"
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

                <div className="flex items-center gap-1 sm:gap-1.5 border-l border-neutral-300/80 pl-2.5 sm:pl-3.5 pr-1.5 sm:pr-2 shrink-0">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  <select
                    aria-label="City"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="text-neutral-800 text-xs sm:text-sm font-bold bg-transparent focus:outline-none py-1.5 cursor-pointer max-w-[85px] sm:max-w-none truncate"
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('explore-results-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 sm:px-6 py-2 sm:py-2.5 rounded-full flex items-center gap-1.5 sm:gap-2 shadow-md shadow-blue-900/30 ring-1 ring-white/30 transition-all shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* Quick Categories Row integrated directly into banner matching reference */}
            <div className="w-full pt-1 flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_HERO_CATEGORIES.map((item) => {
                const isActive =
                  item.slug === 'all'
                    ? selectedCategory === 'all'
                    : selectedCategory === item.slug ||
                      categories.find((c) => c.slug === item.slug)?.id === selectedCategory;

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      if (item.slug === 'all') {
                        setSelectedCategory('all');
                        setShowAllCategories((prev) => !prev);
                      } else {
                        const found = categories.find((c) => c.slug === item.slug);
                        setSelectedCategory(isActive ? 'all' : (found?.id || item.slug));
                      }
                    }}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer backdrop-blur-md border ${
                      isActive
                        ? 'bg-blue-600 text-white border-white/40 ring-2 ring-white/30 shadow-md'
                        : 'bg-[#0b2b77]/75 hover:bg-[#0b2b77]/95 text-white/95 border-white/10 shadow-xs'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-md ${item.badgeBg} ${item.badgeColor} flex items-center justify-center shrink-0`}>
                      <item.icon className="w-3.5 h-3.5" />
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Expandable Extended Categories Bar (shown when 'More' is clicked or niche category selected) */}
        {showAllCategories && (
          <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/80 animate-in fade-in slide-in-from-top-2 duration-200 shadow-xs">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-200">
              <span className="text-xs font-bold text-neutral-700">All Available Directory Categories</span>
              <button
                type="button"
                onClick={() => setShowAllCategories(false)}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded-full cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
                }`}
              >
                All Categories
              </button>
              {categories.map((c) => {
                const isSelected = selectedCategory === c.id || selectedCategory === c.slug;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Trigger Button & Selected Tabs with Cut Buttons */}
        <div id="explore-results-section" className="flex flex-wrap items-center justify-between gap-3 text-xs scroll-mt-20">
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
                <span>{activeCategory ? ('name' in activeCategory ? activeCategory.name : activeCategory.label) : selectedCategory}</span>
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
          <div className="flex items-center gap-2.5">
            {/* View Mode Toggle: Grid vs Table */}
            <div className="flex items-center gap-0.5 bg-neutral-100 p-0.5 rounded-lg border border-neutral-200">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  viewMode === 'grid'
                    ? 'bg-white text-blue-600 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  viewMode === 'list'
                    ? 'bg-white text-blue-600 shadow-2xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
                title="Table View"
              >
                <Rows className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-xs text-neutral-500 font-medium">
            Showing <strong className="text-neutral-900 font-bold">{filtered.length}</strong> businesses
            </div>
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

            <div className={viewMode === 'list' ? "space-y-4" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"}>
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
                  variant={viewMode}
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

          <div className={viewMode === 'list' ? "space-y-4" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"}>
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
                variant={viewMode}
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

export default ExploreClient;

