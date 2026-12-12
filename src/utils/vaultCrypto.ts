function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateVaultKeySeedB64(): string {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  return bytesToBase64(randomBytes);
}

export function generateSafeDocId(prefix: string): string {
  const now = new Date();
  const stamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    '_',
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
    String(now.getUTCSeconds()).padStart(2, '0'),
  ].join('');
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const randHex = Array.from(randBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${stamp}_${randHex}`;
}

async function deriveAesKeyForBackup(
  vaultKeySeedB64: string,
  backupId: string,
  createdAtIso: string
): Promise<CryptoKey> {
  const seedBytes = base64ToBytes(vaultKeySeedB64);
  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    seedBytes.buffer as ArrayBuffer,
    { name: 'HKDF' },
    false,
    ['deriveKey']
  );

  const salt = new TextEncoder().encode(`shanti-vault:${backupId}`);
  const info = new TextEncoder().encode(`aes-256-gcm:${createdAtIso}`);

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info,
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptVaultJson(
  plaintextJson: string,
  vaultKeySeedB64: string,
  backupId: string,
  createdAtIso: string
): Promise<{
  encryptedPayloadB64: string;
  ivB64: string;
  checksumSha256: string;
  encryptionAlgorithm: string;
}> {
  const checksumSha256 = await sha256Hex(plaintextJson);
  const key = await deriveAesKeyForBackup(vaultKeySeedB64, backupId, createdAtIso);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);

  const plaintextBytes = new TextEncoder().encode(plaintextJson);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintextBytes
  );

  return {
    encryptedPayloadB64: bytesToBase64(new Uint8Array(cipherBuffer)),
    ivB64: bytesToBase64(iv),
    checksumSha256,
    encryptionAlgorithm: 'AES-256-GCM',
  };
}

export async function decryptVaultJson(
  encryptedPayloadB64: string,
  ivB64: string,
  expectedChecksumSha256: string,
  vaultKeySeedB64: string,
  backupId: string,
  createdAtIso: string
): Promise<string> {
  const key = await deriveAesKeyForBackup(vaultKeySeedB64, backupId, createdAtIso);
  const iv = base64ToBytes(ivB64);
  const cipherBytes = base64ToBytes(encryptedPayloadB64);

  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    cipherBytes.buffer as ArrayBuffer
  );

  const plaintextJson = new TextDecoder().decode(plainBuffer);
  const actualChecksum = await sha256Hex(plaintextJson);

  if (actualChecksum !== expectedChecksumSha256) {
    throw new Error('Backup integrity verification failed (SHA-256 mismatch).');
  }

  return plaintextJson;
}
