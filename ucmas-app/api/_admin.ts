// Shared by every /api/*.ts admin endpoint: verifies the caller is signed in
// AND is an admin (via the service_role key, never exposed to the browser),
// then hands back an admin Supabase client to use for the actual work.
import { createClient } from '@supabase/supabase-js';

export async function requireAdmin(req: any) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return { status: 500, error: 'Server is not configured for admin actions.' };
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return { status: 401, error: 'Missing Authorization header.' };
  }

  const anonClient = createClient(supabaseUrl, anonKey);
  const { data: userData, error: userError } = await anonClient.auth.getUser(token);
  if (userError || !userData?.user) {
    return { status: 401, error: 'Invalid session.' };
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: callerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('is_admin')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profileError || !callerProfile?.is_admin) {
    return { status: 403, error: 'Only admins can do this.' };
  }

  return { adminClient, callerId: userData.user.id as string };
}

/**
 * Members don't need a real email — admins only set a name + password, and
 * members sign in by typing that name. Supabase Auth still needs an
 * email-shaped identifier, so the name is turned into a fixed, private one.
 *
 * IMPORTANT: this is a copy of loginNameToEmail in src/lib/loginId.ts (the
 * serverless functions can't import from src/). Both must stay identical.
 */
const MEMBER_EMAIL_DOMAIN = 'members.ucmas.local';
const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567'; // lowercase RFC 4648, no padding

function normalizeLoginName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function encodeBase32(bytes: Uint8Array): string {
  let out = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits > 0) out += BASE32[(buffer << (5 - bits)) & 31];
  return out;
}

export function loginNameToEmail(name: string): string {
  const bytes = new TextEncoder().encode(normalizeLoginName(name));
  return `u${encodeBase32(bytes)}@${MEMBER_EMAIL_DOMAIN}`;
}

// Email names longer than this are rejected by mail systems, so longer
// login names can't be used (about 12 Khmer letters or 38 Latin letters).
export const MAX_EMAIL_NAME_LENGTH = 64;
