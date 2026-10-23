'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Sparkles } from 'lucide-react';

import { HOME_FAQS, type FAQItem } from '@/lib/seo/homeFaqs';
export { HOME_FAQS, type FAQItem };

export function HomeFaqAccordion() {
  // First item open by default for immediate preview, user can toggle any
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section className="py-10 sm:py-12 bg-neutral-50/70 border-t border-neutral-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left Column: Heading & Intro (Sticky on desktop) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>Frequently Asked Questions</span>
            </span>

            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-neutral-900 tracking-tight leading-snug">
              Everything You Need to Know About RankCity
            </h2>

            <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed font-normal">
              Click on any question to view detailed answers about rankings, verification, and free local discovery across your city.
            </p>

            {/* Quick Assistance Box */}
            <div className="pt-1">
              <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-neutral-200/80 shadow-2xs flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-neutral-900">
                    Still have questions?
                  </h4>
                  <p className="text-[11px] sm:text-xs text-neutral-500 mt-0.5 leading-relaxed">
                    Can&apos;t find what you need? Our local support team is here to assist.
                  </p>
                  <a
                    href="mailto:support@rankcity.in"
                    className="inline-flex items-center text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline mt-1.5"
                  >
                    Reach Support &rarr;
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: FAQ Dropdown Accordion List */}
          <div className="lg:col-span-7 space-y-2.5">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={idx}
                  className={`bg-white rounded-xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-blue-400 ring-2 ring-blue-500/10 shadow-2xs'
                      : 'border-neutral-200/80 hover:border-neutral-300 shadow-2xs'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full text-left px-4 py-3 sm:px-4.5 sm:py-3.5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors hover:bg-neutral-50/60"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-neutral-900 leading-snug">
                        {faq.q}
                      </span>
                    </div>

                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isOpen
                          ? 'bg-blue-600 text-white rotate-180'
                          : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200/80'
                      }`}
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-4.5 pb-3.5 pt-1 text-xs sm:text-[13px] text-neutral-600 leading-relaxed border-t border-neutral-100 pl-11 sm:pl-12 animate-in fade-in-50 duration-150">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
