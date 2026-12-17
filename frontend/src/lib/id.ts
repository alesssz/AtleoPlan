/**
 * A new UUID, made in the browser: the device names its own rows, so a plan,
 * a workout or a photo's upload can be made with no network.
 *
 * crypto.randomUUID() exists only in a secure context (HTTPS or localhost):
 * the app opened from a phone at http://192.168.1.20:5673 has none. There the
 * same kind of UUID (version 4, random) is built from
 * crypto.getRandomValues(), which every page has (randomUuid below).
 */
export function newId(): string {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : randomUuid()
}

/** A version 4 UUID (RFC 9562) built from crypto.getRandomValues(). */
export function randomUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  // Byte 6: the version, 0100
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  // Byte 8: the variant, 10
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
