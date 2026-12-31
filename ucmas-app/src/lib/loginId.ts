/**
 * Members sign in with just their name — no email. Supabase Auth still needs
 * an email-shaped identifier, so a name is turned into a fixed, private one
 * under a made-up domain: the same name always gives the same address.
 *
 * IMPORTANT: api/_admin.ts has a copy of loginNameToEmail (the serverless
 * functions can't import from src/). Both must stay identical, otherwise an
 * account would be created under one address and looked up under another.
 */
export const MEMBER_EMAIL_DOMAIN = 'members.ucmas.local';

/** Names match regardless of case and extra spaces: "Sambo  KETH" = "sambo keth". */
export function normalizeLoginName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

// Lowercase RFC 4648 base32 (a-z, 2-7), no padding. Lowercase only, because
// Supabase lowercases emails; letters/digits only, so any script (Khmer
// included) becomes a valid email name.
const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567';

export function encodeBase32(bytes: Uint8Array): string {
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

/** What the sign-in form sends: real emails and full Login IDs pass through unchanged. */
export function toLoginEmail(input: string): string {
  const value = input.trim();
  return value.includes('@') ? value : loginNameToEmail(value);
}
