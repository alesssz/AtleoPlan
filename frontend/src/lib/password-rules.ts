/*
 * What a new password must be, as the backend checks it (Password::defaults()
 * in AppServiceProvider, PasswordAvoidsAccount): the forms' schemas refuse it
 * before sending, and NewPasswordField crosses each rule off while it is typed.
 * The character classes are Laravel's own.
 */

export const PASSWORD_MIN_LENGTH = 10
/** bcrypt reads only the first 72 bytes. */
export const PASSWORD_MAX_LENGTH = 64
/** Shorter words of the name or address are in too many words to refuse. */
const MIN_ACCOUNT_WORD_LENGTH = 4

/** In characters, as PHP's mb_strlen counts: an emoji is one, not two. */
function length(password: string): number {
  return [...password].length
}

/** The rules a checklist shows, in its order. */
export const PASSWORD_RULES = {
  length: (password: string) => length(password) >= PASSWORD_MIN_LENGTH,
  cases: (password: string) => /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
  number: (password: string) => /\p{N}/u.test(password),
  // A space counts, as for Laravel
  symbol: (password: string) => /[\p{Z}\p{S}\p{P}]/u.test(password),
} as const

export type PasswordRule = keyof typeof PASSWORD_RULES

export function isTooLong(password: string): boolean {
  return length(password) > PASSWORD_MAX_LENGTH
}

/**
 * The words of the name and of the address before the @, lowercased, from
 * four letters or digits.
 * @param details the name and the email, as typed
 */
export function accountWords(details: string[]): string[] {
  const words = details.flatMap(detail => (detail.split('@')[0] ?? '').toLowerCase().split(/[^\p{L}\p{N}]+/u))
  return [...new Set(words.filter(word => length(word) >= MIN_ACCOUNT_WORD_LENGTH))]
}

/** Whether the password holds one of the account's words, in any case. */
export function holdsAccountWord(password: string, details: string[]): boolean {
  const lowered = password.toLowerCase()
  return accountWords(details).some(word => lowered.includes(word))
}
