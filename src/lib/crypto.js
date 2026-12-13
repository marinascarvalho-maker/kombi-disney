export const DEFAULT_ITERATIONS = 150000

function bytesToB64(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function b64ToBytes(value) {
  const bin = atob(value)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i)
  return out
}

async function deriveKey(password, salt, iterations, usages) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  )
}

export async function encryptJson(obj, password, iterations = DEFAULT_ITERATIONS) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt, iterations, ['encrypt'])
  const plain = new TextEncoder().encode(JSON.stringify(obj))
  const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
  return {
    v: 1,
    alg: 'AES-GCM',
    kdf: 'PBKDF2',
    hash: 'SHA-256',
    iterations,
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ciphertext: bytesToB64(new Uint8Array(buf)),
  }
}

export async function decryptJson(payload, password) {
  if (!payload || payload.alg !== 'AES-GCM' || payload.kdf !== 'PBKDF2' || !payload.ciphertext) {
    throw new Error('formato')
  }
  const salt = b64ToBytes(payload.salt)
  const iv = b64ToBytes(payload.iv)
  const iterations = Number(payload.iterations)
  if (!iterations || iterations < 10000) throw new Error('formato')
  const key = await deriveKey(password, salt, iterations, ['decrypt'])
  const buf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    b64ToBytes(payload.ciphertext),
  )
  return JSON.parse(new TextDecoder().decode(buf))
}
