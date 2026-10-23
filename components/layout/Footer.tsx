'use client';

import React from 'react';
import Link from 'next/link';
import { usePwa } from '@/lib/pwa/context';
import {
  ShieldCheck,
  Siren,
  ArrowUpRight,
  MapPin,
  Building2,
  ExternalLink,
  Sparkles,
} from 'lucide-react';

export function Footer() {
  const { isInstalled } = usePwa();

  // In native PWA App mode: Render sleek minimalist app footer without web clutter
  if (isInstalled) {
    return (
      <footer className="py-6 px-4 text-center text-[11px] text-neutral-400 border-t border-neutral-100 bg-neutral-50/50 pb-20">
        <p className="font-semibold text-neutral-700">RankCity Mobile App</p>
        <p className="mt-0.5 text-neutral-400">Discover Indore &amp; Indian Cities • Powered by webloft</p>
      </footer>
    );
  }

  // In Website Browser mode: Clean, Professional, Balanced Multi-Column Footer
  return (
    <footer className="bg-neutral-950 text-neutral-400 text-xs border-t border-neutral-800/90 relative">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-24 sm:pb-12">
        {/* Main Footer Grid: 12-Column Responsive Balanced Layout */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-12 gap-8 lg:gap-10 mb-12">
          {/* Brand & Trust Column (4 cols on lg) */}
          <div className="col-span-2 md:col-span-4 lg:col-span-4 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center p-2.5 px-3.5 bg-white rounded-2xl shadow-sm hover:opacity-95 transition-opacity"
            >
              <img
                src="/rankcity-logo.png"
                alt="RankCity - Discover Local Businesses"
                className="h-8 sm:h-9 w-auto object-contain"
              />
            </Link>

            <p className="text-neutral-400 text-xs sm:text-[13px] leading-relaxed max-w-sm font-normal">
              India&apos;s premier verified local business discovery engine and transparent monthly sponsored rankings platform. Connecting consumers with top-rated local services across Indian cities.
            </p>
          </div>

          {/* Col 1: Explore & Categories (2 cols on lg) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
              <span>Categories</span>
            </h4>
            <ul className="space-y-2.5 text-neutral-400">
              <li>
                <Link href="/indore/hotels" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Hotels &amp; Resorts</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/indore/restaurants" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Restaurants &amp; Cafes</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/indore/healthcare" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Hospitals &amp; Clinics</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/indore/shopping" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Shopping &amp; Retail</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>All 50+ Sectors</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-white transition-colors flex items-center justify-between group text-blue-400">
                  <span>Discover Leaderboard</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 2: Top Cities Directory (2 cols on lg) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
              <span>Top Cities</span>
            </h4>
            <ul className="space-y-2.5 text-neutral-400">
              <li>
                <Link href="/indore/hotels" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Indore, MP</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">Active</span>
                </Link>
              </li>
              <li>
                <Link href="/bhopal/restaurants" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Bhopal, MP</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">Capital</span>
                </Link>
              </li>
              <li>
                <Link href="/mumbai/hotels" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Mumbai, MH</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">Metro</span>
                </Link>
              </li>
              <li>
                <Link href="/bengaluru/services" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Bengaluru, KA</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">Tech</span>
                </Link>
              </li>
              <li>
                <Link href="/delhi/healthcare" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>New Delhi, NCR</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">NCR</span>
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-white transition-colors flex items-center justify-between group text-blue-400">
                  <span>All Cities Directory</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: For Businesses (2 cols on lg) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
              <span>For Businesses</span>
            </h4>
            <ul className="space-y-2.5 text-neutral-400">
              <li>
                <Link href="/add-business" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Add Business (Free)</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Pricing &amp; Bids</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>How Rankings Work</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/publisher" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Business Dashboard</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/publisher/wallet" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Merchant Wallet</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/publisher/campaigns/new" className="hover:text-white transition-colors flex items-center justify-between group text-emerald-400">
                  <span>Sponsor Listing</span>
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Support & Legal (2 cols on lg) */}
          <div className="col-span-1 md:col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
              <span>Support &amp; Safety</span>
            </h4>
            <ul className="space-y-2.5 text-neutral-400">
              <li>
                <Link
                  href="/emergency"
                  className="text-red-400 hover:text-red-300 font-bold flex items-center justify-between group transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    <span>24x7 Emergency</span>
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-950/80 text-red-300 border border-red-800/60 font-bold">SOS</span>
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Contact Support</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Terms of Service</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Privacy Policy</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-white transition-colors flex items-center justify-between group">
                  <span>Refund Policy</span>
                  <ArrowUpRight className="w-3 h-3 text-neutral-600 group-hover:text-neutral-300 transition-colors opacity-0 group-hover:opacity-100" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, Trust Badges, Legal */}
        <div className="pt-8 border-t border-neutral-800/80 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-center sm:text-left">
            <span>© {new Date().getFullYear()} RankCity Technologies India Pvt. Ltd. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 flex-wrap justify-center text-[11px] text-neutral-400">
            <span className="flex items-center gap-1.5">
              <span>🇮🇳</span>
              <span>Made for Indian Cities</span>
            </span>
            <span className="w-1 h-1 rounded-full bg-neutral-700 hidden sm:inline" />
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>100% Verified Profiles</span>
            </span>
            <span className="w-1 h-1 rounded-full bg-neutral-700 hidden sm:inline" />
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Transparent Second-Price Bids</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
