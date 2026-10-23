'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUserLocation } from '@/lib/location/context';
import { CITIES_DIRECTORY } from '@/lib/location/cities';
import {
  Search,
  X,
  MapPin,
  TrendingUp,
  ArrowRight,
  Bed,
  Utensils,
  Pill,
  Scissors,
  Car,
  Siren,
  Building2,
} from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_SEARCHES = [
  { label: 'Hotels & Stays', query: 'hotels', icon: Bed },
  { label: 'Restaurants & Cafes', query: 'restaurants', icon: Utensils },
  { label: 'Hospitals & Clinics', query: 'hospitals', icon: Pill },
  { label: 'Emergency Helplines', query: 'emergency', icon: Siren },
  { label: 'Salons & Spas', query: 'salons', icon: Scissors },
  { label: 'Car Repair & Service', query: 'car repair', icon: Car },
];

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const { city: userCity } = useUserLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  const defaultCity = (userCity || 'Indore').toLowerCase().replace(/\s+/g, '-');
  const [query, setQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(defaultCity);

  // Sync default city when location updates
  useEffect(() => {
    if (userCity) {
      setSelectedCity(userCity.toLowerCase().replace(/\s+/g, '-'));
    }
  }, [userCity]);

  // Auto-focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Handle ESC key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const executeSearch = (searchQuery: string, citySlug?: string) => {
    const q = searchQuery.trim();
    const c = citySlug || selectedCity;
    onClose();

    if (!q) {
      router.push(`/${c}/hotels`);
      return;
    }
    router.push(`/search?q=${encodeURIComponent(q)}&city=${encodeURIComponent(c)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(query);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search businesses and places"
      className="fixed inset-0 z-[100] flex items-start justify-center p-4 sm:p-6 sm:pt-20 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <form onSubmit={handleSubmit} className="relative flex items-center gap-2 p-3 sm:p-4 border-b border-neutral-100 bg-white">
          <Search className="w-5 h-5 text-blue-600 shrink-0 ml-1" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search hotels, restaurants, hospitals in ${userCity || 'your city'}...`}
            className="flex-1 text-sm sm:text-base text-neutral-900 placeholder:text-neutral-400 bg-transparent border-0 focus:outline-none min-w-0 py-1"
          />

          {/* Clear query button */}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* City Selector */}
          <div className="hidden xs:flex items-center gap-1 px-2.5 py-1 bg-neutral-100/80 rounded-lg text-xs font-semibold text-neutral-700 shrink-0">
            <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-transparent border-0 focus:outline-none cursor-pointer text-xs font-semibold capitalize pr-1"
            >
              {CITIES_DIRECTORY.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Search CTA Button */}
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all cursor-pointer shrink-0"
          >
            Search
          </button>

          {/* Close Modal Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-full hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        {/* Quick Suggestions & Categories */}
        <div className="p-4 sm:p-5 bg-neutral-50/60 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
              <span>Popular Searches</span>
            </span>
            <span className="text-[11px] font-normal text-neutral-400">Press Enter to search</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {POPULAR_SEARCHES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => executeSearch(item.query)}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white hover:bg-blue-50/70 border border-neutral-200/80 hover:border-blue-200 text-left transition-all group cursor-pointer shadow-2xs"
                >
                  <div className="w-7 h-7 rounded-lg bg-neutral-100 group-hover:bg-blue-100 text-neutral-600 group-hover:text-blue-600 flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-neutral-800 group-hover:text-blue-700 truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Modal Footer Note */}
        <div className="px-4 py-3 bg-white border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <span>Search verified rankings across {CITIES_DIRECTORY.length} Indian commercial hubs</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push('/categories');
            }}
            className="font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 hover:underline cursor-pointer"
          >
            <span>All Categories</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

