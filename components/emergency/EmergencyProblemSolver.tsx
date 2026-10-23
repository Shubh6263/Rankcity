'use client';

import React, { useState, useMemo } from 'react';
import {
  EMERGENCY_SCENARIOS,
  EmergencyScenario,
  findMatchingScenario,
} from '@/lib/emergency/triage';
import {
  EMERGENCY_CONTACTS,
  EmergencyContact,
} from '@/lib/emergency/data';
import { saveRecentContact } from '@/lib/emergency/recent';
import { EmergencyQuickLinks } from '@/components/emergency/EmergencyQuickLinks';
import {
  Search,
  Sparkles,
  PhoneCall,
  AlertTriangle,
  Clock,
  ShieldCheck,
  X,
  ArrowRight,
  Siren,
  Ambulance,
  MapPin,
  Flame,
  Droplet,
  Car,
  ShieldAlert,
} from 'lucide-react';

interface EmergencyProblemSolverProps {
  selectedCity: string;
  onSelectCategory?: (category: string) => void;
}

export function EmergencyProblemSolver({ selectedCity, onSelectCategory }: EmergencyProblemSolverProps) {
  const [problemQuery, setProblemQuery] = useState('');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [activeCategoryKey, setActiveCategoryKey] = useState<string | null>(null);

  // Categories under the search section as requested: hospital, road, etc.
  const emergencyCategories = [
    { id: 'medical', label: '🏥 Hospital & Medical', query: 'chest pain medical', scenarioId: 'heart-attack' },
    { id: 'road', label: '🚗 Road & Accidents', query: 'road accident crash', scenarioId: 'road-accident' },
    { id: 'police', label: '👮 Police & Safety', query: 'police emergency pcr', scenarioId: 'women-distress' },
    { id: 'cyber', label: '💳 Cyber & Bank Fraud', query: 'cyber fraud online', scenarioId: 'cyber-fraud' },
    { id: 'fire', label: '🔥 Fire & Gas Leak', query: 'gas leak cylinder fire', scenarioId: 'fire-gas' },
    { id: 'blood', label: '🩸 24x7 Blood Bank', query: 'blood urgent platelets', scenarioId: 'urgent-blood' },
    { id: 'women_child', label: '🛡️ Women & Child', query: 'women harassment safety', scenarioId: 'women-distress' },
    { id: 'animal', label: '🐾 Animal Emergency', query: 'animal dog injured bite', scenarioId: 'injured-animal' },
    { id: 'mental_health', label: '🧠 Mental Health', query: 'depression panic helpline', scenarioId: 'mental-health' },
    { id: 'civic_utility', label: '⚡ Civic & Power Shock', query: 'electric shock power line', scenarioId: 'electric-shock' },
  ];

  // Quick scenario chips for 1-tap triage
  const quickScenarios = [
    { id: 'road-accident', label: '🚗 Road Accident / Trauma', query: 'accident' },
    { id: 'cyber-fraud', label: '💳 Cyber Fraud / Paise kat gaye', query: 'cyber fraud' },
    { id: 'heart-attack', label: '🫀 Chest Pain / Heart Attack', query: 'chest pain' },
    { id: 'snake-bite', label: '🐍 Snake / Animal Bite', query: 'snake bite' },
    { id: 'women-distress', label: '🛡️ Women Distress / Stalking', query: 'women harassment' },
    { id: 'fire-gas', label: '🔥 Fire / Cylinder Gas Leak', query: 'cylinder leak' },
    { id: 'urgent-blood', label: '🩸 Urgent Blood / Platelets', query: 'blood required' },
    { id: 'mental-health', label: '🧠 Depression / Panic Crisis', query: 'suicide panic' },
    { id: 'injured-animal', label: '🐾 Injured Stray Animal', query: 'dog injured' },
    { id: 'electric-shock', label: '⚡ Electric Shock / Broken Wire', query: 'electric shock' },
  ];

  // Matched scenario based on query or explicit chip click
  const matchedScenario: EmergencyScenario | null = useMemo(() => {
    if (activeScenarioId) {
      return EMERGENCY_SCENARIOS.find((s) => s.id === activeScenarioId) || null;
    }
    return findMatchingScenario(problemQuery);
  }, [problemQuery, activeScenarioId]);

  // Suggested contacts for this scenario filtered by city
  const matchedContacts: EmergencyContact[] = useMemo(() => {
    if (!matchedScenario) return [];
    const contactIds = matchedScenario.suggestedContactIds || [];
    return EMERGENCY_CONTACTS.filter((c) => {
      const isIdMatch = contactIds.includes(c.id);
      const isCategoryMatch = c.category === matchedScenario.category || (matchedScenario.category === 'medical' && c.category === 'road');
      if (!isIdMatch && !isCategoryMatch) return false;

      // Filter by city: allow 'all' or selected city
      if (selectedCity && selectedCity !== 'all') {
        return c.city === 'all' || c.city === selectedCity;
      }
      return true;
    }).slice(0, 4);
  }, [matchedScenario, selectedCity]);

  const handleCategoryClick = (cat: { id: string; query: string; scenarioId: string }) => {
    setActiveCategoryKey(cat.id);
    setActiveScenarioId(cat.scenarioId);
    setProblemQuery(cat.query);
    if (onSelectCategory) {
      onSelectCategory(cat.id);
    }
  };

  const handleChipClick = (scenarioId: string, query: string) => {
    setActiveScenarioId(scenarioId);
    setProblemQuery(query);
    setActiveCategoryKey(null);
  };

  const handleClear = () => {
    setProblemQuery('');
    setActiveScenarioId(null);
    setActiveCategoryKey(null);
  };

  const handleRecordCall = (contact: { id: string; name: string; phone: string; category?: string; cityName?: string }) => {
    saveRecentContact(contact);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-neutral-200/90 border-t-4 border-t-red-600 relative">
        <div className="max-w-4xl mx-auto">
          {/* Header Badge & Title */}
          <div className="text-center space-y-2 mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-200/80">
              <Sparkles className="w-3.5 h-3.5 text-red-600" />
              <span>AI Emergency Problem Assistant • समस्या समाधान केंद्र</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-neutral-950 tracking-tight">
              Apni Problem Batayein — Instant Emergency Guidance
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-2xl mx-auto font-normal leading-relaxed">
              Yahan apni emergency ya samasya likhein ya direct category select karein. Hamara system turant <strong className="text-neutral-900 font-semibold">right helpline number, 5-minute first aid steps</strong> aur <strong className="text-neutral-900 font-semibold">nearest responder</strong> suggest karega.
            </p>
          </div>

          {/* Problem Input Search Box */}
          <div className="relative max-w-3xl mx-auto">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-neutral-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={problemQuery}
                onChange={(e) => {
                  setProblemQuery(e.target.value);
                  setActiveScenarioId(null);
                  setActiveCategoryKey(null);
                }}
                placeholder="e.g. Accident on road, Bank fraud paise kat gaye, Cylinder gas leak, Saap ne kaat liya, Chest pain..."
                className="w-full pl-12 pr-24 py-3.5 sm:py-4 bg-neutral-50 hover:bg-neutral-100/60 focus:bg-white text-neutral-950 rounded-2xl text-xs sm:text-sm font-medium placeholder:text-neutral-400 border-2 border-neutral-200 focus:border-red-600 focus:outline-none focus:ring-4 focus:ring-red-600/10 shadow-2xs transition-all"
              />
              {problemQuery && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-3 p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 rounded-xl transition-colors cursor-pointer"
                  title="Clear input"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Emergency Categories Section (Under Search Bar as requested: Hospital, Road, etc.) */}
            <div className="mt-3.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-[11px] font-bold text-neutral-500 whitespace-nowrap mr-1 shrink-0 flex items-center gap-1">
                  <span>Categories:</span>
                </span>
                {emergencyCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border flex items-center gap-1.5 ${
                      activeCategoryKey === cat.id
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs font-bold'
                        : 'bg-neutral-50 hover:bg-neutral-100 text-neutral-800 border-neutral-200'
                    }`}
                  >
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Scenario Selection Chips (Without any ugly scrollbar) */}
            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[11px] font-bold text-neutral-400 whitespace-nowrap mr-1 shrink-0">
                Quick Scenarios:
              </span>
              {quickScenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleChipClick(sc.id, sc.query)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                    activeScenarioId === sc.id
                      ? 'bg-red-600 text-white border-red-600 shadow-xs font-bold'
                      : 'bg-neutral-100/70 hover:bg-neutral-200/80 text-neutral-600 border-neutral-200/60'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Suggestion Card (Appears as soon as problem is identified) */}
          {matchedScenario ? (
            <div className="mt-6 bg-gradient-to-b from-red-50/40 via-white to-neutral-50/60 text-neutral-900 rounded-3xl p-4 sm:p-7 shadow-sm border-2 border-red-200/90 animate-in fade-in slide-in-from-top-3 duration-200">
              {/* Top Match Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                    <Siren className="w-5 h-5 text-red-600 animate-pulse" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        Detected Emergency
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200/70">
                        Severity: {matchedScenario.severity.toUpperCase()}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-neutral-950 mt-0.5">
                      {matchedScenario.title} • {matchedScenario.hindiTitle}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs font-bold text-neutral-500 hover:text-neutral-900 flex items-center gap-1 self-end sm:self-auto px-2.5 py-1 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close Solution</span>
                </button>
              </div>

              {/* Golden Hour Lifeline Highlight */}
              {matchedScenario.goldenHourTip && (
                <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-950 flex items-start gap-2.5 leading-relaxed">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold block mb-0.5 text-amber-950">
                      Golden Hour Lifeline Rule:
                    </strong>
                    <span className="text-neutral-700 font-normal">{matchedScenario.goldenHourTip}</span>
                  </div>
                </div>
              )}

              {/* Immediate 1-Tap Call Hotlines (2 Cards per row on mobile!) */}
              <div className="mt-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2.5">
                  Direct Emergency Dial (Tap to Call Instantly):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                  {matchedScenario.primaryHotlines.map((hl) => (
                    <a
                      key={hl.number}
                      href={`tel:${hl.number}`}
                      onClick={() => handleRecordCall({
                        id: `hotline-${hl.number}`,
                        name: hl.label,
                        phone: hl.number,
                        category: matchedScenario.category,
                        cityName: 'Pan-India',
                      })}
                      className="flex flex-col justify-between p-3 sm:p-3.5 rounded-2xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold shadow-xs hover:shadow transition-all group"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white/20 text-white uppercase tracking-wider truncate max-w-[90px] sm:max-w-none">
                          {hl.badge}
                        </span>
                        <PhoneCall className="w-3.5 h-3.5 text-white/80 group-hover:scale-110 transition-transform" />
                      </div>
                      <div>
                        <div className="text-xl sm:text-2xl font-black leading-tight tracking-tight">
                          {hl.number}
                        </div>
                        <div className="text-[11px] sm:text-xs font-semibold text-white/90 line-clamp-1 mt-0.5">
                          {hl.label}
                        </div>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-white/20 text-[10px] font-bold text-white/80 flex items-center justify-between">
                        <span>Tap to Call</span>
                        <span>→</span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              {/* Step-by-Step Immediate Guidance (What to do right now) */}
              <div className="mt-6 pt-5 border-t border-neutral-200/80">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-3 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Immediate 5-Minute Action Steps (First Aid / Protocol):</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
                  {matchedScenario.immediateGuidance.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 sm:p-3.5 rounded-2xl bg-white border border-neutral-200/90 shadow-2xs text-xs space-y-1"
                    >
                      <strong className="font-bold text-neutral-950 block text-xs">
                        {item.step}
                      </strong>
                      <p className="text-neutral-700 leading-relaxed font-normal text-[11px] sm:text-xs">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* What to Tell the Operator on the Call */}
              <div className="mt-5 p-3.5 sm:p-4 rounded-2xl bg-blue-50/80 border border-blue-200/70 text-xs text-blue-950 space-y-2">
                <strong className="font-bold flex items-center gap-1.5 text-blue-950">
                  <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                  <span>Call Par Operator Ko Ye Zaroor Batayein (Checklist):</span>
                </strong>
                <ul className="space-y-1 pl-4 list-disc text-neutral-800 leading-relaxed font-normal text-[11px] sm:text-xs">
                  {matchedScenario.whatToTellOperator.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>

              {/* City Specific Key Hospitals / Responders (2 Cards per row on mobile!) */}
              {matchedContacts.length > 0 && (
                <div className="mt-6 pt-5 border-t border-neutral-200/80">
                  <div className="flex items-center justify-between mb-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-neutral-800">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" />
                      <span>Recommended Local Responders for this Emergency:</span>
                    </div>
                    <span className="text-[11px] text-neutral-500">
                      City: <strong className="capitalize text-neutral-900">{selectedCity}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
                    {matchedContacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="p-3 rounded-2xl border border-neutral-200/90 bg-white flex flex-col justify-between hover:border-red-300 transition-colors shadow-2xs"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[10px] text-neutral-500 mb-1">
                            <span className="font-bold text-neutral-700 truncate max-w-[80px]">{contact.cityName}</span>
                            <span className="text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200/60 text-[9px]">
                              {contact.available}
                            </span>
                          </div>
                          <h5 className="text-[11px] sm:text-xs font-bold text-neutral-950 line-clamp-1" title={contact.name}>
                            {contact.name}
                          </h5>
                          <p className="text-[10px] sm:text-[11px] text-neutral-600 line-clamp-2 mt-0.5 leading-relaxed">
                            {contact.description}
                          </p>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-neutral-100 flex items-center justify-between">
                          <a
                            href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                            onClick={() => handleRecordCall(contact)}
                            className="w-full py-1.5 px-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs transition-colors"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span className="truncate">Call {contact.phone}</span>
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : problemQuery.trim().length > 1 ? (
            /* When user typed something that didn't match a specific scenario */
            <div className="mt-6 bg-white text-neutral-900 rounded-3xl p-4 sm:p-6 shadow-sm border border-neutral-200/90 animate-in fade-in">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h4 className="text-sm font-bold text-neutral-950">
                    Universal Emergency Helplines for &quot;{problemQuery}&quot;
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs font-bold text-neutral-500 hover:text-neutral-900 px-2 py-1 rounded-lg hover:bg-neutral-100 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <p className="text-xs text-neutral-700 leading-relaxed mb-4">
                Agar aap kisi gambhir sankat me hain, toh bina der kiye niche diye gaye National All-in-One Helpline <strong>112</strong> ya Medical Ambulance <strong>108</strong> par turant call karein:
              </p>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <a
                  href="tel:112"
                  onClick={() => handleRecordCall({ id: 'nat-112', name: 'National Emergency 112', phone: '112', category: 'national', cityName: 'Pan-India' })}
                  className="p-3 sm:p-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-between shadow-xs transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs truncate">Call 112 (Police, Fire, Medical)</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md hidden sm:inline">24x7</span>
                </a>

                <a
                  href="tel:108"
                  onClick={() => handleRecordCall({ id: 'nat-108', name: 'Ambulance 108', phone: '108', category: 'medical', cityName: 'Pan-India' })}
                  className="p-3 sm:p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-between shadow-xs transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Ambulance className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs truncate">Call 108 (Emergency Ambulance)</span>
                  </div>
                  <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md hidden sm:inline">Free</span>
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Past Use / Recently Used Quick Links Section */}
      <EmergencyQuickLinks />
    </div>
  );
}
