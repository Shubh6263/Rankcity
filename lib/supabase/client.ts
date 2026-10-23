import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const createDummyClient = () => {
  const dummyQuery: any = () => ({
    select: () => Promise.resolve({ data: [], error: null }),
    insert: () => Promise.resolve({ data: [], error: null }),
    upsert: () => Promise.resolve({ data: [], error: null }),
    update: () => ({
      eq: () => Promise.resolve({ data: [], error: null }),
    }),
    delete: () => ({
      eq: () => Promise.resolve({ data: [], error: null }),
    }),
  });
  return {
    from: dummyQuery,
  };
};

// Client-side and public-safe Supabase client (fallback to null/dummy if missing during build)
export const supabase: SupabaseClient | any = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : (createDummyClient() as any);

// Re-export note: Privileged server mutations must import `supabaseAdmin` from `@/lib/supabase/server`
