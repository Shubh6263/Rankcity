'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth/context';
import { MobileLocationDrawer } from '@/components/layout/MobileLocationDrawer';
import { SearchModal } from '@/components/layout/SearchModal';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { NotificationDrawer } from '@/components/layout/NotificationDrawer';
import {
  SignInButton,
  SignUpButton,
  Show,
  UserButton,
} from '@clerk/nextjs';
import { CITIES_DIRECTORY } from '@/lib/location/cities';
import {
  Bell,
  MapPin,
  ChevronDown,
  Menu,
  X,
  User,
  Heart,
  Compass,
  Clock,
  Home as HomeIcon,
  Search,
  Building2,
  Bed,
  Utensils,
  PlusCircle,
  Pill,
  Scissors,
  Dumbbell,
  ShoppingBag,
  Car,
  TrendingUp,
  ShieldCheck,
  Wallet,
  Receipt,
  Star,
  Sparkles,
  Users,
  LayoutDashboard,
  LogOut,
  HelpCircle,
  Layers,
  ArrowRight,
  CheckCircle2,
  Phone,
  BarChart3,
  Briefcase,
  Store,
  Siren,
} from 'lucide-react';

interface MegaItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  description: string;
}

import { useUserLocation } from '@/lib/location/context';
import {
  Navigation2,
  Loader2,
} from 'lucide-react';

export function Navbar() {
  const { currentUser } = useAuth();
  const { city: userCity, area: userArea, isLoading: isLocLoading, source: locSource, requestCurrentLocation, setManualCity } = useUserLocation();
  const router = useRouter();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [activeMenu, setActiveMenu] = useState<'categories' | 'cities' | 'business' | 'citySelect' | 'account' | null>(null);
  const [isLocationDrawerOpen, setIsLocationDrawerOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [showSearchIcon, setShowSearchIcon] = useState(false);

  // Dynamic Search Icon Visibility: Always visible on other pages; on Home page, visible when hero search scrolls behind header
  useEffect(() => {
    if (pathname !== '/') {
      setShowSearchIcon(true);
      return;
    }

    const checkHeroSearchScroll = () => {
      const heroForm = document.getElementById('hero-search-form');
      if (heroForm) {
        const rect = heroForm.getBoundingClientRect();
        // If bottom of hero search form is past the header (header is 64px tall)
        setShowSearchIcon(rect.bottom <= 64);
      } else {
        setShowSearchIcon(window.scrollY > 260);
      }
    };

    checkHeroSearchScroll();
    window.addEventListener('scroll', checkHeroSearchScroll, { passive: true });
    window.addEventListener('resize', checkHeroSearchScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', checkHeroSearchScroll);
      window.removeEventListener('resize', checkHeroSearchScroll);
    };
  }, [pathname]);

  const navRef = useRef<HTMLDivElement>(null);

  // Scroll detection matching reference UI
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Click outside to close open menus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setActiveMenu(null);
    setIsSidebarOpen(false);
    setIsNotificationsOpen(false);
  }, [pathname]);

  const cities = CITIES_DIRECTORY.map((c) => ({
    name: c.name,
    slug: c.slug,
    badge: c.badge,
  }));

  const handleCitySelect = (cityName: string, slug: string) => {
    setManualCity(cityName);
    setActiveMenu(null);
    router.push(`/${slug}/hotels`);
  };

  // Mega-menu datasets matching RankCity local business discovery
  const popularCategories: MegaItem[] = [
    {
      title: 'Hotels & Resorts',
      href: '/indore/hotels',
      icon: <Bed className="w-4 h-4" />,
      description: 'Luxury suites, boutique stays & verified hotels',
    },
    {
      title: 'Restaurants & Cafes',
      href: '/indore/restaurants',
      icon: <Utensils className="w-4 h-4" />,
      description: 'Fine dine, street food & family eateries',
    },
    {
      title: 'Hospitals & Medical',
      href: '/indore/healthcare',
      icon: <PlusCircle className="w-4 h-4" />,
      description: 'Multi-speciality hospitals, clinics & diagnostics',
    },
  ];

  const lifestyleCategories: MegaItem[] = [
    {
      title: 'Pharmacies 24/7',
      href: '/indore/healthcare',
      icon: <Pill className="w-4 h-4" />,
      description: 'Emergency chemists, medical supplies & stores',
    },
    {
      title: 'Salons & Spas',
      href: '/indore/services',
      icon: <Scissors className="w-4 h-4" />,
      description: 'Unisex hair styling, skin care & wellness spas',
    },
    {
      title: 'Gyms & Fitness',
      href: '/indore/services',
      icon: <Dumbbell className="w-4 h-4" />,
      description: 'Fitness centers, trainers, crossfit & yoga',
    },
  ];

  const commerceCategories: MegaItem[] = [
    {
      title: 'Shopping & Retail',
      href: '/indore/shopping',
      icon: <ShoppingBag className="w-4 h-4" />,
      description: 'Malls, fashion boutiques & electronics stores',
    },
    {
      title: 'Automotive & Repairs',
      href: '/indore/services',
      icon: <Car className="w-4 h-4" />,
      description: 'Car workshops, authorized service & detailing',
    },
    {
      title: 'All Categories',
      href: '/categories',
      icon: <Layers className="w-4 h-4" />,
      description: 'Explore full catalog across 50+ local sectors',
    },
  ];

  const businessSolutions: MegaItem[] = [
    {
      title: 'Pricing & Plans',
      href: '/pricing',
      icon: <Receipt className="w-4 h-4" />,
      description: 'Free business listing vs monthly sponsored bid estimator',
    },
    {
      title: 'How Rankings Work',
      href: '/how-it-works',
      icon: <HelpCircle className="w-4 h-4" />,
      description: 'Transparent monthly maximum bids & minimum-required prices',
    },
    {
      title: 'Sponsored Ranking',
      href: '/publisher/campaigns/new',
      icon: <TrendingUp className="w-4 h-4" />,
      description: 'Compete for #1 city ranking via transparent monthly bids',
    },
    {
      title: 'Lead Generation Engine',
      href: '/publisher/leads',
      icon: <Phone className="w-4 h-4" />,
      description: 'Receive verified call, WhatsApp & direction leads',
    },
    {
      title: 'Business Verification',
      href: '/publisher/verification',
      icon: <ShieldCheck className="w-4 h-4" />,
      description: 'Earn the trust badge and verified business status',
    },
  ];

  const businessTools: MegaItem[] = [
    {
      title: 'Merchant Wallet',
      href: '/publisher/wallet',
      icon: <Wallet className="w-4 h-4" />,
      description: 'Instant UPI/Card recharge for uninterrupted ranking',
    },
    {
      title: 'Live Auction Center',
      href: '/publisher/bids',
      icon: <Sparkles className="w-4 h-4" />,
      description: 'Real-time outbid notifications & second-price auctions',
    },
    {
      title: 'Performance Analytics',
      href: '/publisher/analytics',
      icon: <BarChart3 className="w-4 h-4" />,
      description: 'Track impressions, profile views, and lead conversions',
    },
  ];

  const cityShowcase: MegaItem[] = CITIES_DIRECTORY.map((c) => ({
    title: `${c.name}, ${c.state}`,
    href: `/${c.slug}/hotels`,
    icon: <MapPin className="w-4 h-4" />,
    description: c.localities,
  }));

  // Customer Mobile Bottom Navigation Bar items:
  const mobileBottomNav = [
    { label: 'Home', href: '/', icon: HomeIcon, isActive: pathname === '/' },
    { label: 'Explore', href: '/explore', icon: Compass, isActive: pathname.startsWith('/explore') || pathname.includes('/hotels') },
    { label: 'Emergency', href: '/emergency', icon: Siren, isActive: pathname === '/emergency', isEmergency: true },
    { label: 'Saved', href: '/saved', icon: Heart, isActive: pathname === '/saved' },
    { label: 'Account', href: '/account', icon: User, isActive: pathname === '/account' || pathname === '/profile' },
  ];

  const toggleMenu = (menu: 'categories' | 'cities' | 'business' | 'citySelect' | 'account') => {
    setActiveMenu((prev) => (prev === menu ? null : menu));
  };

  return (
    <>
      <header
        ref={navRef}
        className={`sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md transition-all duration-300 ${
          scrolled
            ? 'border-b border-neutral-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]'
            : 'border-b border-neutral-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
          {/* Left: Hamburger + Brand Wordmark + Navigation Menus */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-8 xl:gap-9 shrink-0 min-w-0">
            {/* Sidebar Hamburger Button — single node, no responsive-hiding, identical on SSR + client */}
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="-ml-1 p-2 text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer shrink-0 flex items-center justify-center lg:hidden"
              aria-label="Open sidebar menu"
              title="Open Menu"
            >
              <Menu className="w-5.5 h-5.5" />
            </button>

            <Link href="/" className="flex items-center gap-2 group shrink-0 py-1">
              <img
                src="/rankcity-logo.png"
                alt="RankCity - Discover Local Businesses"
                width={120}
                height={36}
                className="h-8 sm:h-9 md:h-10 w-auto min-w-[90px] object-contain transition-transform group-hover:scale-102 shrink-0"
              />
            </Link>

            {/* Desktop Navigation Menus matching Reference UI */}
            <nav className="hidden lg:flex items-center gap-2 xl:gap-3 text-[13px] font-medium text-neutral-600">
              {/* 1. Home Direct Link */}
              <Link
                href="/"
                className={`px-3 py-1.5 rounded-full transition-colors ${
                  pathname === '/'
                    ? 'text-neutral-900 font-semibold bg-neutral-100'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                Home
              </Link>

              {/* 2. Explore Direct Link */}
              <Link
                href="/explore"
                className={`px-3 py-1.5 rounded-full transition-colors ${
                  pathname.startsWith('/explore')
                    ? 'text-neutral-900 font-semibold bg-neutral-100'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                Explore
              </Link>

              {/* 3. Categories Mega-menu Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu('categories')}
                  onMouseEnter={() => setActiveMenu('categories')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                    activeMenu === 'categories'
                      ? 'text-neutral-900 font-semibold bg-neutral-100'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  <span>Categories</span>
                  <ChevronDown
                    className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${
                      activeMenu === 'categories' ? 'rotate-180 text-neutral-900' : ''
                    }`}
                  />
                </button>

                {/* Categories Mega Dropdown */}
                {activeMenu === 'categories' && (
                  <div
                    onMouseLeave={() => setActiveMenu(null)}
                    className="absolute left-0 mt-2 w-[760px] bg-white border border-neutral-200/90 rounded-2xl shadow-2xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    <div className="grid grid-cols-3 gap-5">
                      {/* Column 1: Popular */}
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 px-2">
                          Popular
                        </div>
                        <ul className="space-y-1">
                          {popularCategories.map((item) => (
                            <ListItem key={item.title} item={item} />
                          ))}
                        </ul>
                      </div>

                      {/* Column 2: Lifestyle & Care */}
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 px-2">
                          Care & Lifestyle
                        </div>
                        <ul className="space-y-1">
                          {lifestyleCategories.map((item) => (
                            <ListItem key={item.title} item={item} />
                          ))}
                        </ul>
                      </div>

                      {/* Column 3: Commerce & Auto */}
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 px-2">
                          Commerce & Auto
                        </div>
                        <ul className="space-y-1">
                          {commerceCategories.map((item) => (
                            <ListItem key={item.title} item={item} />
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Footer bar */}
                    <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between px-2 text-xs text-neutral-500">
                      <span>Looking for a specific business or service?</span>
                      <Link
                        href="/categories"
                        className="font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        <span>Browse 50+ Categories</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Cities Mega-menu Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu('cities')}
                  onMouseEnter={() => setActiveMenu('cities')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                    activeMenu === 'cities'
                      ? 'text-neutral-900 font-semibold bg-neutral-100'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  <span>Cities</span>
                  <ChevronDown
                    className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${
                      activeMenu === 'cities' ? 'rotate-180 text-neutral-900' : ''
                    }`}
                  />
                </button>

                {/* Cities Dropdown */}
                {activeMenu === 'cities' && (
                  <div
                    onMouseLeave={() => setActiveMenu(null)}
                    className="absolute left-0 mt-2 w-[540px] bg-white border border-neutral-200/90 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    <div className="flex items-center justify-between mb-2 px-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                        Top Discovery Cities ({cityShowcase.length})
                      </span>
                      <span className="text-[10px] text-blue-600 font-semibold">
                        Pan-India Hubs
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
                      {cityShowcase.map((item) => (
                        <ListItem key={item.title} item={item} />
                      ))}
                    </div>
                    <div className="mt-3 pt-3 border-t border-neutral-100 px-2 flex items-center justify-between text-xs text-neutral-500">
                      <span>Currently active in {cityShowcase.length} commercial hubs</span>
                      <Link href="/explore" className="font-semibold text-blue-600 hover:text-blue-700">
                        View City Directory
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. For Business Mega-menu Trigger */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleMenu('business')}
                  onMouseEnter={() => setActiveMenu('business')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                    activeMenu === 'business'
                      ? 'text-neutral-900 font-semibold bg-neutral-100'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                  }`}
                >
                  <span>For Business</span>
                  <ChevronDown
                    className={`w-3 h-3 text-neutral-400 transition-transform duration-200 ${
                      activeMenu === 'business' ? 'rotate-180 text-neutral-900' : ''
                    }`}
                  />
                </button>

                {/* For Business Dropdown */}
                {activeMenu === 'business' && (
                  <div
                    onMouseLeave={() => setActiveMenu(null)}
                    className="absolute left-0 mt-2 w-[580px] bg-white border border-neutral-200/90 rounded-2xl shadow-2xl p-5 z-50 animate-in fade-in zoom-in-95 duration-150"
                  >
                    <div className="grid grid-cols-2 gap-5">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 px-2">
                          Growth Solutions
                        </div>
                        <ul className="space-y-1">
                          {businessSolutions.map((item) => (
                            <ListItem key={item.title} item={item} />
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 px-2">
                          Merchant Tools
                        </div>
                        <ul className="space-y-1">
                          {businessTools.map((item) => (
                            <ListItem key={item.title} item={item} />
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between px-2 text-xs">
                      <span className="text-neutral-500">Already a registered partner?</span>
                      <Show when="signed-in">
                        <Link
                          href="/publisher"
                          className="font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                        >
                          <span>Open Business Dashboard</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </Show>
                      <Show when="signed-out">
                        <SignInButton mode="modal">
                          <button
                            type="button"
                            className="font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                          >
                            <span>Sign in to Dashboard</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </SignInButton>
                      </Show>
                    </div>
                  </div>
                )}
              </div>
              {/* 5. Emergency Directory Link */}
              <Link
                href="/emergency"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all font-semibold ${
                  pathname === '/emergency'
                    ? 'text-red-700 bg-red-100'
                    : 'text-red-600 hover:text-red-700 bg-red-50/70 hover:bg-red-100/70 border border-red-200/60 shadow-2xs'
                }`}
                title="24x7 City Emergency Directory & Helplines"
              >
                <span className="flex h-2 w-2 relative shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
                </span>
                <span>Emergency</span>
              </Link>
            </nav>
          </div>

          {/* Right Action Center: City Selector + Dashboard + Add Business CTA + Notification + Clerk Auth */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4 shrink-0">
            {/* 1. Interactive City & Live Location Selector Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    setIsLocationDrawerOpen(true);
                  } else {
                    toggleMenu('citySelect');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-full transition-all cursor-pointer shadow-2xs"
              >
                {isLocLoading ? (
                  <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                ) : locSource === 'browser_gps' ? (
                  <Navigation2 className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600 shrink-0 animate-pulse" />
                ) : locSource === 'ip' ? (
                  <Navigation2 className="w-3.5 h-3.5 text-blue-600 fill-blue-600 shrink-0" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                )}
                <span className="max-w-[70px] sm:max-w-[110px] truncate font-semibold text-neutral-900">{userCity || (isLocLoading ? 'Locating...' : 'Indore')}</span>
                <ChevronDown
                  className={`w-3 h-3 text-neutral-400 transition-transform ${
                    activeMenu === 'citySelect' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {activeMenu === 'citySelect' && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-neutral-200 rounded-2xl shadow-xl py-2.5 z-50 animate-in fade-in zoom-in-95">
                  {/* GPS Auto-detect Button */}
                  <div className="px-2.5 pb-2 border-b border-neutral-100">
                    <button
                      type="button"
                      disabled={isLocLoading}
                      onClick={async () => {
                        await requestCurrentLocation();
                        setActiveMenu(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      {isLocLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      ) : (
                        <Navigation2 className="w-4 h-4 text-blue-600 fill-blue-600" />
                      )}
                      <div className="text-left flex-1 min-w-0">
                        <div className="leading-tight">
                          {isLocLoading ? 'Detecting GPS...' : 'Use Current Location'}
                        </div>
                        <div className="text-[10px] text-blue-600/80 font-normal truncate">
                          {userArea ? `${userArea} (${userCity})` : 'Exact GPS nearby discovery'}
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase text-neutral-400 tracking-wider">
                    Select City Manually
                  </div>
                  {cities.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => handleCitySelect(c.name, c.slug)}
                      className={`w-full text-left px-3.5 py-1.5 text-xs font-medium flex items-center justify-between hover:bg-neutral-50 transition-colors ${
                        userCity === c.name ? 'text-blue-600 font-bold bg-blue-50/50' : 'text-neutral-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{c.name}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-neutral-100 text-neutral-500 font-normal">
                          {c.badge}
                        </span>
                      </div>
                      {userCity === c.name && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Global Header Search Button */}
            {showSearchIcon && (
              <button
                type="button"
                onClick={() => setIsSearchModalOpen(true)}
                aria-label="Search RankCity"
                title="Search businesses, services & places"
                className="p-2 text-neutral-600 hover:text-blue-600 rounded-full hover:bg-neutral-100 transition-all cursor-pointer shrink-0 animate-in fade-in zoom-in-90 duration-200"
              >
                <Search className="w-4.5 h-4.5" />
              </button>
            )}

            {/* 2. For Business / Dashboard Quick Outline Button (Only when signed-in) */}
            <Show when="signed-in">
              <Link
                href="/publisher"
                className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-900 border border-neutral-200 rounded-full hover:bg-neutral-50 transition-colors"
              >
                <span>Dashboard</span>
              </Link>
            </Show>

            {/* 3. Primary "Add Your Business" CTA (Hidden on small mobile to prevent header overflow) */}
            <Link
              href="/add-business"
              className="hidden sm:inline-flex px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full shadow-xs hover:shadow transition-all whitespace-nowrap cursor-pointer items-center gap-1.5"
            >
              <span>Add Your Business</span>
            </Link>

            {/* 4. Notification Bell Button (Placed BEFORE Profile / Avatar) */}
            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              aria-label="Open notifications"
              className="relative p-2 text-neutral-600 hover:text-neutral-900 rounded-full hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
              title="Notifications"
            >
              <Bell className="w-4.5 h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600" />
                </span>
              )}
            </button>

            {/* 5. Clerk Auth / Profile Controls */}
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:text-neutral-950 bg-neutral-100/90 hover:bg-neutral-200/80 rounded-full transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <div className="flex items-center gap-2 pl-0.5 shrink-0">
                <Link
                  href="/profile"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:text-blue-600 bg-neutral-100/90 hover:bg-neutral-200/80 rounded-full transition-colors cursor-pointer"
                  title="Edit Profile"
                >
                  <User className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Profile</span>
                </Link>
                <UserButton />
              </div>
            </Show>
          </div>
        </div>
      </header>

      {/* App Slide-Over Sidebar Menu */}
      <AppSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onOpenLocationDrawer={() => setIsLocationDrawerOpen(true)}
      />

      {/* App Notification Center Drawer */}
      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onUnreadCountChange={setUnreadCount}
      />

      {/* Customer Mobile Bottom Navigation Bar: Home | Explore | Saved | Account */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-neutral-200 py-1 px-2 flex items-center justify-around shadow-lg pointer-events-auto pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        {mobileBottomNav.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Link
              key={idx}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-center touch-manipulation select-none active:scale-95 transition-all ${
                item.isActive
                  ? (item as any).isEmergency
                    ? 'text-red-600 font-bold'
                    : 'text-blue-600 font-bold'
                  : (item as any).isEmergency
                  ? 'text-red-500 hover:text-red-700 font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900 font-medium'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5 shrink-0" />
              <span className="text-[10px] leading-tight tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile City & Location Bottom Drawer */}
      <MobileLocationDrawer
        isOpen={isLocationDrawerOpen}
        onClose={() => setIsLocationDrawerOpen(false)}
        onSelectCity={handleCitySelect}
      />

      {/* Global Quick Search Modal */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
      />
    </>
  );
}

// Reusable ListItem matching the reference UI hover behavior and styling
function ListItem({ item }: { item: MegaItem }) {
  return (
    <li>
      <Link
        href={item.href}
        className="group flex gap-2.5 items-start rounded-xl p-2 hover:bg-neutral-50 transition-colors"
      >
        <div className="border border-neutral-200 rounded-lg p-2 text-neutral-600 bg-neutral-50/50 group-hover:bg-neutral-950 group-hover:text-white group-hover:scale-105 transition-all duration-200 shrink-0">
          {item.icon}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-neutral-900 group-hover:text-neutral-950 leading-tight">
            {item.title}
          </div>
          <p className="text-[11px] text-neutral-500 line-clamp-1 pt-0.5 leading-snug">
            {item.description}
          </p>
        </div>
      </Link>
    </li>
  );
}
