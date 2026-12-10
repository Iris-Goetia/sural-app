const encoder = new TextEncoder();
const decoder = new TextDecoder();
const KDF_ITERATIONS = 310_000;

function toBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: KDF_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptStudySnapshot(snapshot, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) {
    throw new Error('Нөөцийн шифрлэлтийн нууц үг дор хаяж 12 тэмдэгт байх ёстой.');
  }
  if (!globalThis.crypto?.subtle) throw new Error('Энэ төхөөрөмж дээр аюулгүй шифрлэлт дэмжигдэхгүй байна.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const plaintext = encoder.encode(JSON.stringify(snapshot));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    version: 1,
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA-256',
    iterations: KDF_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    encryptedAt: new Date().toISOString(),
  };
}

export async function decryptStudySnapshot(payload, passphrase) {
  if (!payload || payload.version !== 1 || payload.algorithm !== 'AES-256-GCM' || payload.kdf !== 'PBKDF2-SHA-256' || payload.iterations !== KDF_ITERATIONS) {
    throw new Error('Энэ нөөцийн хувилбар дэмжигдэхгүй байна.');
  }
  if (typeof passphrase !== 'string' || passphrase.length < 12) {
    throw new Error('Нөөцийн шифрлэлтийн нууц үг дор хаяж 12 тэмдэгт байх ёстой.');
  }
  if (!globalThis.crypto?.subtle) throw new Error('Энэ төхөөрөмж дээр аюулгүй шифрлэлт дэмжигдэхгүй байна.');
  try {
    const key = await deriveKey(passphrase, fromBase64(payload.salt));
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(payload.iv) }, key, fromBase64(payload.ciphertext));
    return JSON.parse(decoder.decode(plaintext));
  } catch {
    throw new Error('Нууц үг буруу эсвэл нөөцийн файл гэмтсэн байна.');
  }
}
