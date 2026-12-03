/** Lower case, without accents, for searching names: "Panca" finds "pança". */
export function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}
