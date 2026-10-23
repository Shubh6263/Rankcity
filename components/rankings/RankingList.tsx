'use client';

import React from 'react';
import Link from 'next/link';
import { Website, Campaign, Business } from '@/types';
import { BusinessCard } from '@/components/business/BusinessCard';

interface RankingItem {
  campaign: Campaign;
  website: Website;
  business?: Business;
  publisher: {
    id: string;
    name: string;
    companyName?: string;
  };
}

interface RankingListProps {
  items: RankingItem[];
  onBidClick?: (campaign: Campaign) => void;
  onRecordClick?: (websiteId: string, targetUrl: string) => void;
  variant?: 'grid' | 'list';
}

export function RankingList({
  items,
  variant = 'list',
}: RankingListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-neutral-200 p-8">
        <p className="text-neutral-500 text-sm mb-4">No active sponsored businesses matching your filters.</p>
        <Link
          href="/publisher/campaigns/new"
          className="inline-block px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
        >
          Be the First to Bid for Rank #1
        </Link>
      </div>
    );
  }

  return (
    <div className={variant === 'list' ? 'space-y-4' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'}>
      {items.map(({ campaign, website }) => (
        <BusinessCard
          key={campaign.id}
          business={website}
          isSponsored={true}
          sponsoredRank={campaign.currentRank}
          variant={variant}
        />
      ))}
    </div>
  );
}
