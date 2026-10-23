'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export interface UserCoords {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface UserLocationState {
  coords: UserCoords | null;
  city: string; // User's real detected city/town e.g. "Indore", "Ujjain", "Dewas", "Jabalpur", etc.
  area: string; // Specific locality or neighborhood
  state: string; // State name
  source: 'browser_gps' | 'ip' | 'manual';
  isLoading: boolean;
  error: string | null;
  requestCurrentLocation: () => Promise<void>;
  setManualCity: (cityName: string) => void;
}

/**
 * Calculates straight line distance in km between two lat/lng coordinates (Haversine formula)
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // 1 decimal place e.g. 1.4 km
}

function cleanCityName(rawCity: string): string {
  if (!rawCity) return 'Indore';
  let cleaned = rawCity
    .replace(/ district/gi, '')
    .replace(/ tehsil/gi, '')
    .replace(/ taluka/gi, '')
    .replace(/ division/gi, '')
    .replace(/ city/gi, '')
    .replace(/ urban/gi, '')
    .trim();

  if (cleaned.toLowerCase() === 'bangalore') cleaned = 'Bengaluru';
  if (cleaned.toLowerCase() === 'delhi') cleaned = 'New Delhi';
  return cleaned || rawCity;
}

const LocationContext = createContext<UserLocationState | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [coords, setCoords] = useState<UserCoords | null>(null);
  const [city, setCity] = useState<string>('Indore');
  const [area, setArea] = useState<string>('All Localities');
  const [state, setState] = useState<string>('Madhya Pradesh');
  const [source, setSource] = useState<'browser_gps' | 'ip' | 'manual'>('manual');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const hasGpsResolved = useRef<boolean>(false);

  /**
   * Fast reverse geocoding via BigDataCloud (CORS-friendly, sub-300ms) with Nominatim fallback
   */
  const reverseGeocode = useCallback(
    async (latitude: number, longitude: number): Promise<{ city: string; area: string; state: string } | null> => {
      // 1. Try BigDataCloud
      try {
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
          { signal: AbortSignal.timeout(4500) }
        );
        if (res.ok) {
          const data = await res.json();
          const rawCity = data.city || data.locality || data.principalSubdivision || 'Indore';
          const detectedCity = cleanCityName(rawCity);
          const detectedArea = data.locality || data.principalSubdivision || 'Nearby';
          const detectedState = data.principalSubdivision || 'Madhya Pradesh';
          return { city: detectedCity, area: detectedArea, state: detectedState };
        }
      } catch (e) {
        console.warn('BigDataCloud reverse geocode fallback:', e);
      }

      // 2. Fallback to OpenStreetMap Nominatim
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'en',
              'User-Agent': 'RankCityApp/1.0',
            },
            signal: AbortSignal.timeout(5000),
          }
        );

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const addr = geoData.address || {};
          const rawCity =
            addr.city ||
            addr.town ||
            addr.city_district ||
            addr.municipality ||
            addr.county ||
            addr.state_district ||
            'Indore';
          const detectedCity = cleanCityName(rawCity);
          const detectedArea =
            addr.suburb ||
            addr.neighbourhood ||
            addr.residential ||
            addr.village ||
            addr.road ||
            'Near You';
          const detectedState = addr.state || 'Madhya Pradesh';
          return { city: detectedCity, area: detectedArea, state: detectedState };
        }
      } catch (e) {
        console.warn('Nominatim reverse geocode error:', e);
      }

      return null;
    },
    []
  );

  /**
   * Fast IP Geolocation: returns in ~150-300ms without requiring device permission
   */
  const detectLocationByIP = useCallback(async (): Promise<{ city: string; state: string; coords: UserCoords } | null> => {
    try {
      const res = await fetch('https://ipwho.is/', {
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.city) {
          return {
            city: cleanCityName(data.city),
            state: data.region || 'India',
            coords: {
              latitude: data.latitude,
              longitude: data.longitude,
            },
          };
        }
      }
    } catch (err) {
      console.warn('IP location fetch failed:', err);
    }
    return null;
  }, []);

  /**
   * Accurate GPS Geolocation using browser device sensors (GPS/Cell/WiFi)
   */
  const requestCurrentLocation = useCallback(async (): Promise<void> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          hasGpsResolved.current = true;
          setCoords({ latitude, longitude, accuracy });
          setSource('browser_gps');

          try {
            const geo = await reverseGeocode(latitude, longitude);
            if (geo) {
              setCity(geo.city);
              setArea(geo.area);
              setState(geo.state);

              localStorage.setItem(
                'rankcity_user_location',
                JSON.stringify({
                  city: geo.city,
                  area: geo.area,
                  state: geo.state,
                  coords: { latitude, longitude, accuracy },
                  source: 'browser_gps',
                })
              );
            }
          } catch (e) {
            console.error('Reverse geocode error:', e);
          }

          setIsLoading(false);
          resolve();
        },
        async (err) => {
          console.warn('Geolocation permission or error:', err.message);
          // If GPS denied/failed, fall back to fast IP detection
          const ipLoc = await detectLocationByIP();
          if (ipLoc) {
            setCity(ipLoc.city);
            setArea(ipLoc.city);
            setState(ipLoc.state);
            setCoords(ipLoc.coords);
            setSource('ip');

            localStorage.setItem(
              'rankcity_user_location',
              JSON.stringify({
                city: ipLoc.city,
                area: ipLoc.city,
                state: ipLoc.state,
                coords: ipLoc.coords,
                source: 'ip',
              })
            );
          }

          setIsLoading(false);
          resolve();
        },
        {
          enableHighAccuracy: true,
          timeout: 9000,
          maximumAge: 30000,
        }
      );
    });
  }, [reverseGeocode, detectLocationByIP]);

  // AUTO-DETECT USER LOCATION ON WEBSITE AND APP LOAD
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Immediately restore any cached location to avoid layout shift
    try {
      const cached = localStorage.getItem('rankcity_user_location');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.city) setCity(parsed.city);
        if (parsed.area) setArea(parsed.area);
        if (parsed.state) setState(parsed.state);
        if (parsed.coords) setCoords(parsed.coords);
        if (parsed.source) setSource(parsed.source);
      }
    } catch {
      // ignore
    }

    // 2. Automatically track location immediately on load
    let isCancelled = false;

    const performAutoDetection = async () => {
      setIsLoading(true);

      // Trigger IP detection immediately (super fast in <300ms)
      detectLocationByIP().then((ipLoc) => {
        if (!isCancelled && ipLoc && !hasGpsResolved.current) {
          setCity(ipLoc.city);
          setArea(ipLoc.city);
          setState(ipLoc.state);
          setCoords(ipLoc.coords);
          setSource('ip');
          setIsLoading(false);

          localStorage.setItem(
            'rankcity_user_location',
            JSON.stringify({
              city: ipLoc.city,
              area: ipLoc.city,
              state: ipLoc.state,
              coords: ipLoc.coords,
              source: 'ip',
            })
          );
        }
      });

      // Also trigger browser GPS
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            if (isCancelled) return;
            hasGpsResolved.current = true;
            const { latitude, longitude, accuracy } = pos.coords;
            setCoords({ latitude, longitude, accuracy });
            setSource('browser_gps');

            const geo = await reverseGeocode(latitude, longitude);
            if (!isCancelled && geo) {
              setCity(geo.city);
              setArea(geo.area);
              setState(geo.state);

              localStorage.setItem(
                'rankcity_user_location',
                JSON.stringify({
                  city: geo.city,
                  area: geo.area,
                  state: geo.state,
                  coords: { latitude, longitude, accuracy },
                  source: 'browser_gps',
                })
              );
            }
            setIsLoading(false);
          },
          (err) => {
            console.log('Browser GPS auto-track fallback to IP:', err.message);
            if (!isCancelled) {
              setIsLoading(false);
            }
          },
          {
            enableHighAccuracy: true,
            timeout: 8000,
            maximumAge: 60000,
          }
        );
      } else {
        setIsLoading(false);
      }
    };

    performAutoDetection();

    return () => {
      isCancelled = true;
    };
  }, [detectLocationByIP, reverseGeocode]);

  const setManualCity = (cityName: string) => {
    const cleaned = cleanCityName(cityName);
    setCity(cleaned);
    setArea('All Localities');
    setSource('manual');
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'rankcity_user_location',
        JSON.stringify({
          city: cleaned,
          area: 'All Localities',
          coords: null,
          source: 'manual',
        })
      );
    }
  };

  return (
    <LocationContext.Provider
      value={{
        coords,
        city,
        area,
        state,
        source,
        isLoading,
        error,
        requestCurrentLocation,
        setManualCity,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation(): UserLocationState {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useUserLocation must be used within a LocationProvider');
  }
  return context;
}
