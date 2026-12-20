import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = (import.meta as { env?: Record<string, string | undefined> }).env;
const supabaseUrl = env?.VITE_SUPABASE_URL;
const supabaseAnonKey = env?.VITE_SUPABASE_ANON_KEY;

const hasValidConfig = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-anon-public-key')
);

// Keep auth JWT tokens strictly in memory (never in localStorage).
// Only ephemeral PKCE code-verifier values are placed in sessionStorage so
// OAuth redirects (e.g. Google sign-in) can complete the handshake.
const memoryAuthStore = new Map<string, string>();

const memoryOnlyStorage = {
  getItem(key: string): string | null {
    if (typeof window !== 'undefined' && key.includes('code-verifier')) {
      try {
        return window.sessionStorage.getItem(key);
      } catch {
        return memoryAuthStore.get(key) ?? null;
      }
    }
    return memoryAuthStore.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    if (typeof window !== 'undefined' && key.includes('code-verifier')) {
      try {
        window.sessionStorage.setItem(key, value);
        return;
      } catch {
        // Fallback to in-memory store
      }
    }
    memoryAuthStore.set(key, value);
  },
  removeItem(key: string): void {
    memoryAuthStore.delete(key);
    if (typeof window !== 'undefined' && key.includes('code-verifier')) {
      try {
        window.sessionStorage.removeItem(key);
      } catch {
        // Ignore storage errors
      }
    }
  },
};

// Keep client creation strictly client-side so Vite SSR rendering never initializes browser auth storage.
export const supabase: SupabaseClient | null =
  typeof window !== 'undefined' && hasValidConfig && supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: 'pkce',
          storage: memoryOnlyStorage,
        },
      })
    : null;

export const isSupabaseConfigured: boolean = Boolean(supabase);

export const dbMode: 'supabase' | 'local' = isSupabaseConfigured ? 'supabase' : 'local';
