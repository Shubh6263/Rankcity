// Utility to track and retrieve user's past-used / recent emergency contacts via localStorage

export interface RecentEmergencyContact {
  id: string;
  name: string;
  phone: string;
  altPhone?: string;
  category: string;
  cityName: string;
  timestamp: number;
  useCount: number;
}

const STORAGE_KEY = 'rankcity_emergency_recent_v1';
const MAX_RECENT_ITEMS = 6;

export const DEFAULT_QUICK_LINKS: RecentEmergencyContact[] = [
  {
    id: 'nat-112',
    name: 'National Emergency (All-in-One)',
    phone: '112',
    category: 'national',
    cityName: 'Pan-India',
    timestamp: Date.now(),
    useCount: 1,
  },
  {
    id: 'nat-108',
    name: 'Ambulance & Medical Trauma',
    phone: '108',
    category: 'medical',
    cityName: 'Pan-India',
    timestamp: Date.now() - 1000,
    useCount: 1,
  },
  {
    id: 'nat-100',
    name: 'Police Control Room (PCR)',
    phone: '100',
    category: 'police',
    cityName: 'Pan-India',
    timestamp: Date.now() - 2000,
    useCount: 1,
  },
  {
    id: 'nat-1930',
    name: 'Cyber Financial Fraud (UPI/Bank)',
    phone: '1930',
    category: 'police',
    cityName: 'Pan-India',
    timestamp: Date.now() - 3000,
    useCount: 1,
  },
];

export function getRecentContacts(): { items: RecentEmergencyContact[]; isCustomHistory: boolean } {
  if (typeof window === 'undefined') {
    return { items: DEFAULT_QUICK_LINKS, isCustomHistory: false };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { items: DEFAULT_QUICK_LINKS, isCustomHistory: false };
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return { items: parsed, isCustomHistory: true };
    }
  } catch (err) {
    console.error('Failed to parse recent emergency contacts from localStorage', err);
  }

  return { items: DEFAULT_QUICK_LINKS, isCustomHistory: false };
}

export function saveRecentContact(contact: {
  id: string;
  name: string;
  phone: string;
  altPhone?: string;
  category?: string;
  cityName?: string;
}): void {
  if (typeof window === 'undefined') return;

  try {
    const { items, isCustomHistory } = getRecentContacts();
    const existingList = isCustomHistory ? items : [];

    const existingIndex = existingList.findIndex((item) => item.id === contact.id || item.phone === contact.phone);
    let updatedList: RecentEmergencyContact[];

    if (existingIndex > -1) {
      const existing = existingList[existingIndex];
      const updatedItem: RecentEmergencyContact = {
        ...existing,
        name: contact.name || existing.name,
        phone: contact.phone || existing.phone,
        altPhone: contact.altPhone || existing.altPhone,
        category: contact.category || existing.category,
        cityName: contact.cityName || existing.cityName,
        timestamp: Date.now(),
        useCount: (existing.useCount || 1) + 1,
      };
      // Move to top
      updatedList = [
        updatedItem,
        ...existingList.slice(0, existingIndex),
        ...existingList.slice(existingIndex + 1),
      ];
    } else {
      const newItem: RecentEmergencyContact = {
        id: contact.id,
        name: contact.name,
        phone: contact.phone,
        altPhone: contact.altPhone,
        category: contact.category || 'medical',
        cityName: contact.cityName || 'Local',
        timestamp: Date.now(),
        useCount: 1,
      };
      updatedList = [newItem, ...existingList];
    }

    const limited = updatedList.slice(0, MAX_RECENT_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limited));

    // Dispatch custom event so all active components update immediately
    window.dispatchEvent(new CustomEvent('rankcity-emergency-recent-updated'));
  } catch (err) {
    console.error('Failed to save recent emergency contact to localStorage', err);
  }
}

export function clearRecentContacts(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('rankcity-emergency-recent-updated'));
  } catch (err) {
    console.error('Failed to clear recent emergency contacts', err);
  }
}

