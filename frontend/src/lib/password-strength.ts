/*
 * How hard a new password is to guess, by zxcvbn-ts: it finds common
 * passwords, words, names, dates, keyboard runs and l33t, which the rules of
 * length and characters cannot. Its dictionaries weigh some hundreds of
 * kilobytes per language, so they load only when a new password is typed,
 * and stay out of the service worker's precache (vite.config.ts).
 */
import type { ZxcvbnFactory, ZxcvbnResult } from '@zxcvbn-ts/core'
import type { Language } from '@/i18n/languages'

/** 0 to 4, zxcvbn's score: 0–1 weak, 2 fair, 3 good, 4 strong. */
export type Strength = ZxcvbnResult['score']

export interface StrengthResult {
  score: Strength
  /** Why it is weak, in the language asked for; null when nothing to say. */
  warning: string | null
}

// English words are in passwords in every language; the language's own
// beside them
const ownDictionary = {
  it: () => import('@zxcvbn-ts/language-it'),
  en: () => import('@zxcvbn-ts/language-en'),
  es: () => import('@zxcvbn-ts/language-es-es'),
  de: () => import('@zxcvbn-ts/language-de'),
} satisfies Record<Language, () => Promise<unknown>>

const checkers = new Map<Language, Promise<ZxcvbnFactory>>()

/** Loaded once per language, on the first call. */
function checker(language: Language): Promise<ZxcvbnFactory> {
  let loading = checkers.get(language)
  if (loading === undefined) {
    loading = Promise.all([
      import('@zxcvbn-ts/core'),
      import('@zxcvbn-ts/language-common'),
      import('@zxcvbn-ts/language-en'),
      ownDictionary[language](),
    ]).then(([core, common, english, own]) => new core.ZxcvbnFactory({
      // The keys carry the language ("commonWords-it"), so they never collide
      dictionary: { ...common.dictionary, ...english.dictionary, ...own.dictionary },
      graphs: common.adjacencyGraphs,
      translations: own.translations,
    }))
    // A failed download is tried again next time
    loading.catch(() => checkers.delete(language))
    checkers.set(language, loading)
  }
  return loading
}

/**
 * @param userInputs the account's name and email, which count as known words
 * @throws when the dictionaries cannot be downloaded
 */
export async function checkStrength(password: string, language: Language, userInputs: string[]): Promise<StrengthResult> {
  // Word by word too: zxcvbn matches each input whole, and a password holds
  // "rossi", not "anna rossi"
  const words = userInputs.flatMap(input => input.split(/[^\p{L}\p{N}]+/u)).filter(word => word !== '')
  const result = await (await checker(language)).checkAsync(password, [...userInputs, ...words])
  return { score: result.score, warning: result.feedback.warning }
}
