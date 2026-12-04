/*
 * A long list already loaded, shown a page at a time: rendering all of it
 * at once would be slow on a phone, and the user rarely wants the end.
 */
import { useState } from 'react'

const PAGE = 15

export function useShownCount() {
  const [shown, setShown] = useState(PAGE)
  return {
    shown,
    showMore: () => setShown(count => count + PAGE),
    /** A new search, filter or order starts from the first page. */
    reset: () => setShown(PAGE),
  }
}
