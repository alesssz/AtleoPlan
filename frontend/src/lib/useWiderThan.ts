/*
 * Whether an element is at least so wide: a container query that React can
 * read, for a part of a page that should not be drawn at all, and so not
 * fetch anything, where it does not fit. Its own width, not the window's: the
 * sidebar takes a share of the window, more with its labels from 1024 px.
 */
import { useCallback, useState, type RefCallback } from 'react'

/**
 * @param width in CSS pixels
 * @returns the ref to give the element, and whether it is that wide; false
 *          until measured, and in jsdom, which lays nothing out
 */
export function useWiderThan<T extends HTMLElement>(width: number): [RefCallback<T>, boolean] {
  const [wide, setWide] = useState(false)

  const ref = useCallback((element: T | null) => {
    if (element === null) return
    // Measured at once, before the first paint, so a wide screen does not
    // show the narrow layout for a frame
    setWide(element.getBoundingClientRect().width >= width)
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWide(entry.contentRect.width >= width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [width])

  return [ref, wide]
}
