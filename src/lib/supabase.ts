import { createClient, type User } from '@supabase/supabase-js';
import supabaseConfig from '../../supabase-config.json';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || supabaseConfig.supabaseUrl;
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  supabaseConfig.supabasePublishableKey;

export const SUPABASE_PROJECT_URL = SUPABASE_URL;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface SupabaseErrorInfo {
  error: string;
  code?: string;
  operationType: OperationType;
  table: string | null;
}

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export function handleSupabaseError(
  error: unknown,
  operationType: OperationType,
  table: string | null
): never {
  const errObj = error as { message?: string; code?: string } | null;
  const errInfo: SupabaseErrorInfo = {
    error: errObj?.message || (error instanceof Error ? error.message : String(error)),
    code: errObj?.code,
    operationType,
    table,
  };
  console.error('Supabase Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

export function toSnakeCaseKey(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
}

export function toCamelCaseKey(key: string): string {
  return key.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

export function toSnakeRow(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) {
      out[toSnakeCaseKey(k)] = v;
    }
  });
  return out;
}

export function toCamelRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  Object.entries(row).forEach(([k, v]) => {
    out[toCamelCaseKey(k)] = v === null ? undefined : v;
  });
  return out as T;
}

export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  schemaReady: boolean;
}> {
  try {
    const { error } = await supabase
      .from('institution_settings')
      .select('id')
      .limit(1);
    if (error) {
      if (isSchemaMissingError(error)) {
        return { connected: true, schemaReady: false };
      }
      return { connected: true, schemaReady: true };
    }
    return { connected: true, schemaReady: true };
  } catch {
    return { connected: false, schemaReady: false };
  }
}

export const signInWithGoogleOAuth = async (
  redirectPath = '/login'
): Promise<{ url?: string; inIframe: boolean }> => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const redirectTo = origin ? `${origin}${redirectPath}` : undefined;
  const inIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: inIframe,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) throw error;

  if (inIframe && data?.url && typeof window !== 'undefined') {
    try {
      if (window.top) {
        window.top.location.href = data.url;
      }
    } catch {
      // Cross-origin iframe sandbox prevents programmatic top navigation; caller shows direct link
    }
    return { url: data.url, inIframe: true };
  }

  return { url: data?.url, inIframe: false };
};

export const signInWithCredentials = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
};

export const sendResetEmail = async (email: string) => {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: origin ? `${origin}/reset-password` : undefined,
  });
  if (error) throw error;
};

export const changeCurrentPassword = async (newPassword: string) => {
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
  return data;
};

export const logOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

export function isEligibleAuthUser(user: User | null): boolean {
  if (!user) return false;
  const provider = user.app_metadata?.provider;
  if (provider === 'email') return true;
  return Boolean(user.email_confirmed_at || user.confirmed_at);
}

/**
 * Provisions an Email/Password account using a non-persisted secondary Supabase client
 * so the active Administrator session stays signed in.
 */
export const provisionEmailPasswordAccount = async (
  email: string,
  password: string,
  metadata?: Record<string, unknown>
): Promise<{ uid: string; needsEmailConfirm: boolean }> => {
  const provisioner = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'sb-provisioner-temp',
    },
  });

  const { data, error } = await provisioner.auth.signUp({
    email,
    password,
    options: metadata ? { data: metadata } : undefined,
  });
  if (error) throw error;
  if (!data.user?.id) {
    throw new Error('Account creation did not return a user ID.');
  }

  return {
    uid: data.user.id,
    needsEmailConfirm: !data.session,
  };
};

export const ADMIN_MASTER_KEY_ENV =
  (import.meta.env.VITE_ADMIN_MASTER_KEY as string | undefined)?.trim() || '';

export async function hashSecretSha256(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value.trim());
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
