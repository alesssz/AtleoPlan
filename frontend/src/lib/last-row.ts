/*
 * Grids of cards that never leave a row half empty (D1.5), as Home's plan
 * days: the last row's cards share the whole row. Three columns are drawn as
 * six, so two cards left take three each and one takes all six; two columns
 * give an odd last card both. The classes are written out whole, or Tailwind
 * would not find them.
 */

/** For a grid of `@2xl:grid-cols-2 @4xl:grid-cols-6` (two, then three across). */
export function twoThenThreeSpan(index: number, count: number): string {
  const classes = []
  classes.push(count % 2 === 1 && index === count - 1 ? '@2xl:col-span-2' : '@2xl:col-span-1')
  const left = count % 3
  const inLastRow = left > 0 && index >= count - left
  classes.push(inLastRow ? (left === 1 ? '@4xl:col-span-6' : '@4xl:col-span-3') : '@4xl:col-span-2')
  return classes.join(' ')
}

/** For a grid of `@2xl:grid-cols-2`. */
export function twoSpan(index: number, count: number): string {
  return count % 2 === 1 && index === count - 1 ? '@2xl:col-span-2' : ''
}
