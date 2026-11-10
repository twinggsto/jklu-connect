/**
 * JKLU CONNECT — RFC 6238 TOTP Utility
 * File: src/lib/totp.ts
 * 
 * Supports computing valid 6-digit TOTP codes directly via Web Crypto API.
 */

/**
 * Decodes a Base32 string into a Uint8Array
 */
export function base32ToUint8Array(base32: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of base32.toUpperCase().replace(/=+$/, '')) {
    const val = alphabet.indexOf(char);
    if (val === -1) throw new Error(`Invalid Base32 character: ${char}`);
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substring(i, i + 8), 2));
  }
  return new Uint8Array(bytes);
}

/**
 * Generates standard 6-digit TOTP code using Web Crypto API HMAC-SHA1
 */
export async function generateTotpCode(secret: string, timestamp: number = Date.now()): Promise<string> {
  const subtle = (typeof window !== 'undefined' ? window.crypto : globalThis.crypto).subtle;
  const keyBytes = base32ToUint8Array(secret);
  const cryptoKey = await subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const epoch = Math.floor(timestamp / 1000);
  const timeStep = Math.floor(epoch / 30);

  // 8-byte big-endian time counter buffer
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setBigUint64(0, BigInt(timeStep), false); // Big endian

  const signature = await subtle.sign('HMAC', cryptoKey, buffer);
  const hmac = new Uint8Array(signature);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const code = (binary % 1000000).toString().padStart(6, '0');
  return code;
}
