'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { RoleSwitcherBar } from '@/components/shared/RoleSwitcherBar';
import { Category, LocationHierarchy } from '@/types';
import {
  Search,
  MapPin,
  Tag,
  ArrowRight,
  TrendingUp,
  Building2,
  UtensilsCrossed,
  Stethoscope,
  Scissors,
  Dumbbell,
  ShoppingBag,
  Tv,
  Car,
  Home,
  GraduationCap,
  Wrench,
  Sparkles,
  Scale,
  Plane,
  Laptop,
  Heart,
  Printer,
  Truck,
  Gem,
  Briefcase,
  Layers,
  ChevronRight,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { generateBreadcrumbSchema, generateFAQSchema } from '@/lib/seo/schema';
import { CITIES_DIRECTORY } from '@/lib/location/cities';

export function CategoriesClient() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<LocationHierarchy[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Indore');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories || []);
          setLocations(data.locations || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const getCategoryMeta = (name: string) => {
    switch (name) {
      case 'Building2':
        return {
          icon: <Building2 className="w-6 h-6 text-indigo-600" />,
          bg: 'bg-indigo-50 border-indigo-100',
        };
      case 'UtensilsCrossed':
        return {
          icon: <UtensilsCrossed className="w-6 h-6 text-amber-600" />,
          bg: 'bg-amber-50 border-amber-100',
        };
      case 'Stethoscope':
        return {
          icon: <Stethoscope className="w-6 h-6 text-rose-600" />,
          bg: 'bg-rose-50 border-rose-100',
        };
      case 'Scissors':
        return {
          icon: <Scissors className="w-6 h-6 text-pink-600" />,
          bg: 'bg-pink-50 border-pink-100',
        };
      case 'Dumbbell':
        return {
          icon: <Dumbbell className="w-6 h-6 text-cyan-600" />,
          bg: 'bg-cyan-50 border-cyan-100',
        };
      case 'ShoppingBag':
        return {
          icon: <ShoppingBag className="w-6 h-6 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
        };
      case 'Tv':
        return {
          icon: <Tv className="w-6 h-6 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
        };
      case 'Car':
        return {
          icon: <Car className="w-6 h-6 text-orange-600" />,
          bg: 'bg-orange-50 border-orange-100',
        };
      case 'Home':
        return {
          icon: <Home className="w-6 h-6 text-teal-600" />,
          bg: 'bg-teal-50 border-teal-100',
        };
      case 'GraduationCap':
        return {
          icon: <GraduationCap className="w-6 h-6 text-violet-600" />,
          bg: 'bg-violet-50 border-violet-100',
        };
      case 'Wrench':
        return {
          icon: <Wrench className="w-6 h-6 text-amber-700" />,
          bg: 'bg-amber-50 border-amber-100',
        };
      case 'Sparkles':
        return {
          icon: <Sparkles className="w-6 h-6 text-yellow-600" />,
          bg: 'bg-yellow-50 border-yellow-100',
        };
      case 'Scale':
        return {
          icon: <Scale className="w-6 h-6 text-slate-700" />,
          bg: 'bg-slate-50 border-slate-100',
        };
      case 'Plane':
        return {
          icon: <Plane className="w-6 h-6 text-sky-600" />,
          bg: 'bg-sky-50 border-sky-100',
        };
      case 'Laptop':
        return {
          icon: <Laptop className="w-6 h-6 text-blue-700" />,
          bg: 'bg-blue-50 border-blue-100',
        };
      case 'Heart':
        return {
          icon: <Heart className="w-6 h-6 text-red-600" />,
          bg: 'bg-red-50 border-red-100',
        };
      case 'Printer':
        return {
          icon: <Printer className="w-6 h-6 text-neutral-700" />,
          bg: 'bg-neutral-100 border-neutral-200',
        };
      case 'Truck':
        return {
          icon: <Truck className="w-6 h-6 text-emerald-700" />,
          bg: 'bg-emerald-50 border-emerald-100',
        };
      case 'Gem':
        return {
          icon: <Gem className="w-6 h-6 text-purple-600" />,
          bg: 'bg-purple-50 border-purple-100',
        };
      case 'Briefcase':
        return {
          icon: <Briefcase className="w-6 h-6 text-slate-800" />,
          bg: 'bg-slate-50 border-slate-100',
        };
      default:
        return {
          icon: <Tag className="w-6 h-6 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
        };
    }
  };

  const filteredCategories = categories.filter((cat) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = cat.name.toLowerCase().includes(q);
    const descMatch = cat.description ? cat.description.toLowerCase().includes(q) : false;
    const subMatch = cat.subcategories?.some((s) => s.name.toLowerCase().includes(q));
    return nameMatch || descMatch || subMatch;
  });

  const totalSubcategories = categories.reduce(
    (acc, cat) => acc + (cat.subcategories?.length || 0),
    0
  );

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-900 selection:bg-blue-600 selection:text-white">
      {/* Schema.org Breadcrumbs & Category Hub AEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            generateBreadcrumbSchema([
              { name: 'Home', url: '/' },
              { name: 'Categories Directory', url: '/categories' },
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
                question: 'What business categories are available on RankCity?',
                answer:
                  'RankCity organizes local businesses into verified hierarchies including Hotels & Stays, Food & Dining, Healthcare & Clinics, Salons & Wellness, Shopping & Retail, and Automotive Services.',
              },
              {
                question: 'How do I search businesses by category?',
                answer:
                  'Browse through the categories below or use the search bar to find specialized local services and connect directly with verified owners in your city.',
              },
            ])
          ),
        }}
      />

      <RoleSwitcherBar />
      <Navbar />

      {/* Hero Banner Section */}
      <section className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white relative overflow-hidden py-10 sm:py-14 px-4 sm:px-6 lg:px-10">
        {/* Subtle decorative lighting */}
        <div className="absolute -top-16 -right-16 w-64 h-64 sm:w-96 sm:h-96 rounded-full bg-blue-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        <div className="max-w-[1400px] mx-auto relative z-10 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold backdrop-blur-md border border-white/20 shadow-xs">
            <Layers className="w-3.5 h-3.5 text-blue-200 shrink-0" />
            <span>Complete Local Catalog · 50+ Sectors</span>
          </div>

          <div className="max-w-3xl space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Explore All Business Categories in {selectedCity}
            </h1>
            <p className="text-blue-100/90 text-xs sm:text-base leading-relaxed">
              Find verified restaurants, hotels, hospitals, gyms, salons, shops, and services. Browse subcategories or click any sector to explore top-rated local profiles.
            </p>
          </div>

          {/* Search & City Filter Bar */}
          <div className="pt-2 max-w-2xl">
            <div className="bg-white rounded-2xl p-1.5 shadow-2xl flex items-center gap-2 border border-white/40">
              <div className="flex-1 flex items-center gap-2 pl-3 min-w-0">
                <Search className="w-4 h-4 text-neutral-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Search by category, service, or keyword (e.g. cafe, dentist, gym)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs sm:text-sm text-neutral-800 placeholder:text-neutral-400 bg-transparent border-0 focus:outline-none py-1.5"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-neutral-400 hover:text-neutral-600 rounded-full cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 border-l border-neutral-200 pl-2.5 pr-2 shrink-0">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  aria-label="City"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="text-neutral-800 text-xs sm:text-sm font-bold bg-transparent border-0 focus:outline-none cursor-pointer max-w-[85px] sm:max-w-none truncate py-1.5"
                >
                  {CITIES_DIRECTORY.map((c) => (
                    <option key={c.slug} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-blue-100/80 font-medium">
            <span>
              <strong className="text-white font-bold">{categories.length}</strong> Main Sectors
            </span>
            <span>·</span>
            <span>
              <strong className="text-white font-bold">{totalSubcategories}</strong> Verified Subcategories
            </span>
            <span>·</span>
            <span>100% Direct Phone &amp; WhatsApp Connect</span>
          </div>
        </div>
      </section>

      {/* Main Category Cards Grid */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8">
        {/* Results Count & Status */}
        <div className="flex items-center justify-between gap-3 text-xs text-neutral-500 border-b border-neutral-200 pb-3">
          <div>
            Showing <strong className="text-neutral-900 font-bold">{filteredCategories.length}</strong> Categories
            {searchQuery && <span> matching &ldquo;{searchQuery}&rdquo;</span>}
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
            >
              Clear Filter
            </button>
          )}
        </div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-neutral-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-neutral-200 rounded-md w-3/4" />
                    <div className="h-3 bg-neutral-100 rounded-md w-1/2" />
                  </div>
                </div>
                <div className="h-16 bg-neutral-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-12 text-center space-y-3">
            <span className="text-3xl">🔍</span>
            <h3 className="text-base font-bold text-neutral-900">No categories found</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              We couldn&apos;t find any categories matching &ldquo;{searchQuery}&rdquo;. Try a different keyword like food, doctor, or salon.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all cursor-pointer"
            >
              View All Categories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCategories.map((cat) => {
              const meta = getCategoryMeta(cat.iconName);
              return (
                <div
                  key={cat.id}
                  className="bg-white rounded-2xl border border-neutral-200/90 hover:border-blue-300 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-xl ${meta.bg} border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}
                      >
                        {meta.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-neutral-900 group-hover:text-blue-600 transition-colors leading-snug">
                          {cat.name}
                        </h2>
                        {cat.description && (
                          <p className="text-xs text-neutral-500 mt-1 line-clamp-2 leading-relaxed">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Subcategories list */}
                    {cat.subcategories && cat.subcategories.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-neutral-100">
                        <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
                          Popular Subcategories
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.subcategories.slice(0, 6).map((sub) => (
                            <Link
                              key={sub.id}
                              href={`/search?q=${encodeURIComponent(sub.name)}&city=${encodeURIComponent(selectedCity)}`}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-neutral-50 hover:bg-blue-50 text-neutral-700 hover:text-blue-700 border border-neutral-200/70 hover:border-blue-200 transition-colors"
                            >
                              {sub.name}
                            </Link>
                          ))}
                          {cat.subcategories.length > 6 && (
                            <Link
                              href={`/explore?category=${cat.slug}&city=${encodeURIComponent(selectedCity)}`}
                              className="px-2 py-1 rounded-lg text-xs font-semibold text-blue-600 hover:underline"
                            >
                              +{cat.subcategories.length - 6} more
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Action Link */}
                  <div className="pt-4 mt-4 border-t border-neutral-100 flex items-center justify-between">
                    <span className="text-[11px] text-neutral-400 font-medium">
                      {cat.subcategories?.length || 0} subcategories
                    </span>
                    <Link
                      href={`/explore?category=${cat.slug}&city=${encodeURIComponent(selectedCity)}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 group-hover:text-blue-700 transition-colors"
                    >
                      <span>Explore {selectedCity}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default CategoriesClient;

