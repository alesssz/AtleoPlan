/*
 * An exercise's summary line (itemSummary) wrapping only between its parts:
 * split inside one, "90 / sec" over two lines reads as two values. Each part
 * keeps the "·" after it, so no line starts with one.
 */
import { Fragment } from 'react'
import { SUMMARY_SEPARATOR } from './plan-format'

export function SummaryParts({ text }: { text: string }) {
  const parts = text.split(SUMMARY_SEPARATOR)
  const dot = SUMMARY_SEPARATOR.trimEnd()
  return parts.map((part, index) => (
    <Fragment key={index}>
      {index > 0 && ' '}
      <span className="whitespace-nowrap">{index < parts.length - 1 ? `${part}${dot}` : part}</span>
    </Fragment>
  ))
}
