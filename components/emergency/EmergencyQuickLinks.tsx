'use client';

import React, { useState, useEffect } from 'react';
import { PhoneCall, Copy, Check, Clock, RotateCcw, Zap, Sparkles } from 'lucide-react';
import {
  getRecentContacts,
  saveRecentContact,
  clearRecentContacts,
  RecentEmergencyContact,
} from '@/lib/emergency/recent';

export function EmergencyQuickLinks() {
  const [recentState, setRecentState] = useState<{
    items: RecentEmergencyContact[];
    isCustomHistory: boolean;
  }>({ items: [], isCustomHistory: false });

  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    // Initial fetch on mount
    setRecentState(getRecentContacts());

    // Listen for custom event whenever a contact is clicked or called anywhere on the page
    const handleUpdate = () => {
      setRecentState(getRecentContacts());
    };

    window.addEventListener('rankcity-emergency-recent-updated', handleUpdate);
    return () => {
      window.removeEventListener('rankcity-emergency-recent-updated', handleUpdate);
    };
  }, []);

  const handleCall = (contact: RecentEmergencyContact) => {
    saveRecentContact({
      id: contact.id,
      name: contact.name,
      phone: contact.phone,
      altPhone: contact.altPhone,
      category: contact.category,
      cityName: contact.cityName,
    });
  };

  const handleCopy = (contact: RecentEmergencyContact) => {
    const cleanNumber = contact.phone.replace(/[^\d+]/g, '');
    navigator.clipboard.writeText(cleanNumber || contact.phone);
    setCopiedId(contact.id);
    saveRecentContact({
      id: contact.id,
      name: contact.name,
      phone: contact.phone,
      altPhone: contact.altPhone,
      category: contact.category,
      cityName: contact.cityName,
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!recentState.items || recentState.items.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-6 border border-neutral-200/90 shadow-2xs mt-4">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-2.5 border-b border-neutral-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 fill-amber-500" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-neutral-900 flex items-center gap-1.5">
              <span>{recentState.isCustomHistory ? '⚡ Aapke Recent Quick Links' : '⚡ Popular Quick Dial Links'}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-neutral-100 text-neutral-600">
                {recentState.isCustomHistory ? 'Past Activity' : 'Default Quick'}
              </span>
            </h3>
            <p className="text-[10px] sm:text-xs text-neutral-500 line-clamp-1">
              {recentState.isCustomHistory
                ? 'Aapke past use ke hisab se 1-tap call access'
                : 'Aap jo numbers use karenge wo yahan automatically save hote rahenge'}
            </p>
          </div>
        </div>

        {recentState.isCustomHistory && (
          <button
            type="button"
            onClick={clearRecentContacts}
            className="text-[11px] font-semibold text-neutral-500 hover:text-red-600 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer shrink-0"
            title="Reset recent history"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Reset History</span>
          </button>
        )}
      </div>

      {/* 2-Cards per row on Mobile! */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
        {recentState.items.map((contact) => (
          <div
            key={contact.id}
            className="group relative bg-neutral-50/70 hover:bg-white rounded-2xl p-2.5 sm:p-3.5 border border-neutral-200/80 hover:border-red-300 hover:shadow-xs transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white border border-neutral-200 text-neutral-700 truncate max-w-[85px] sm:max-w-none">
                  {contact.cityName}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(contact)}
                  className="p-1 text-neutral-400 hover:text-neutral-900 rounded-md hover:bg-neutral-200/60 transition-colors cursor-pointer"
                  title="Copy number"
                >
                  {copiedId === contact.id ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              <div className="text-base sm:text-xl font-black text-neutral-900 group-hover:text-red-600 transition-colors tracking-tight truncate">
                {contact.phone}
              </div>

              <h4 className="text-[11px] sm:text-xs font-bold text-neutral-800 line-clamp-1 mt-0.5" title={contact.name}>
                {contact.name}
              </h4>
            </div>

            <div className="mt-2.5 pt-2 border-t border-neutral-200/60 flex items-center justify-between">
              <a
                href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                onClick={() => handleCall(contact)}
                className="w-full py-1.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
              >
                <PhoneCall className="w-3 h-3 animate-bounce" />
                <span>Call Now</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

