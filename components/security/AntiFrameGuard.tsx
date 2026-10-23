'use client';

import { useEffect } from 'react';

/**
 * Client-Side Frame Busting Protection
 * Prevents malicious clones or phishing proxies from embedding RankCity inside an iframe.
 */
export function AntiFrameGuard() {
  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.top && window.top !== window.self) {
        // Break out of unauthorized iframe proxy wrapper
        window.top.location.href = window.self.location.href;
      }
    } catch {
      // If cross-origin security prevents accessing window.top.location, force redirect self
      window.location.replace(window.location.href);
    }
  }, []);

  return null;
}

