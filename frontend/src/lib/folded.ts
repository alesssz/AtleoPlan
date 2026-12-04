/** Lower case, without accents, for searching names: "Panca" finds "pança". */
export function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** Whether a search finds an exercise, by its name or another one it goes by. */
export function matchesSearch(exercise: { name: string, aliases: string[] }, search: string): boolean {
  const wanted = folded(search.trim())
  return [exercise.name, ...exercise.aliases].some(name => folded(name).includes(wanted))
}
