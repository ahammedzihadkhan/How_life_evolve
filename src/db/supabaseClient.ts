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

/** Supabase handles sign-in only. All data goes through the API with the returned access token. */
export async function supabaseSignIn(
  email: string,
  password: string
): Promise<{ token?: string; userId?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.session) return { error: error?.message ?? 'Invalid email or password.' };
  return { token: data.session.access_token, userId: data.session.user.id };
}

export async function supabaseSignUp(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ token?: string; userId?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: { data: { display_name: params.name.trim() } },
  });
  if (error) return { error: error.message };
  if (!data.session) return { error: 'Account created! Check your email to confirm sign in.' };
  return { token: data.session.access_token, userId: data.session.user.id };
}

export async function supabaseSignInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Google sign-in is not configured on this site.' };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/` },
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}
