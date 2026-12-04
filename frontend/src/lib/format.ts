/*
 * Numbers in the user's language: "82,5 kg" in Italian, Spanish and German,
 * "82.5 kg" in English. Never `${value} kg`: the separator would be wrong in
 * three languages out of four.
 */

export type WeightUnit = 'kg' | 'lb'

const INTL_UNITS: Record<WeightUnit, string> = {
  kg: 'kilogram',
  lb: 'pound',
}

/** 1234.5 → "1.234,5" (de), "1,234.5" (en). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language, options).format(value)
}

/**
 * 82.5 → "82,5 kg" (it). Two decimals at most (plates go down to 1.25 kg),
 * none when whole.
 */
export function formatWeight(value: number, language: string, unit: WeightUnit = 'kg'): string {
  return formatNumber(value, language, {
    style: 'unit',
    unit: INTL_UNITS[unit],
    // "kg" and "lb", not "kilograms"
    unitDisplay: 'short',
    maximumFractionDigits: 2,
  })
}

/** Home's heading: "giovedì 5 novembre" (it), "Thursday, November 5" (en). */
export function formatLongDate(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

/** A day without its weekday: "5 ottobre" (it), "October 5" (en). */
export function formatDayMonth(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long' }).format(date)
}

/**
 * A date in a row or a chart: "5 ott 2026" (it), "Oct 5, 2026" (en); without
 * the year where everything shown is recent. An ISO text is read as a moment.
 */
export function formatShortDate(date: Date | string, language: string, { year = true }: { year?: boolean } = {}): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: year ? 'numeric' : undefined }).format(new Date(date))
}

/** The time of day with seconds, "10:42:15", for the moment of an attempt. */
export function formatClockTime(date: Date, language: string): string {
  return new Intl.DateTimeFormat(language, { timeStyle: 'medium' }).format(date)
}

/** For Home's week strip and a workout's box: "lun" and "5". */
export function formatDayParts(date: Date, language: string): { weekday: string, day: string } {
  return {
    weekday: new Intl.DateTimeFormat(language, { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat(language, { day: 'numeric' }).format(date),
  }
}

/**
 * A time trained: "45 min", "1 h 5 min" (it), "1 hr 5 min" (en),
 * "1 Std., 5 Min." (de). Rounded to the minute, at least "1 min" above zero.
 */
export function formatDuration(seconds: number, language: string): string {
  const total = seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const part = (value: number, unit: 'hour' | 'minute') => formatNumber(value, language, { style: 'unit', unit, unitDisplay: 'short' })
  if (hours === 0) return part(minutes, 'minute')
  // 'narrow': "1 h 5 min" in Italian, not "1 h e 5 min"
  return minutes === 0 ? part(hours, 'hour') : new Intl.ListFormat(language, { style: 'narrow', type: 'unit' }).format([part(hours, 'hour'), part(minutes, 'minute')])
}

/**
 * "today", "yesterday", "3 days ago". Calendar days in the device's time
 * zone, not 24-hour periods: a workout at 23:00 is "yesterday" at 08:00 the
 * next morning.
 */
export function formatDaysAgo(date: Date, today: Date, language: string): string {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  // Rounded: a daylight-saving change adds or removes an hour
  const days = Math.round((now.getTime() - day.getTime()) / 86_400_000)
  return new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(-days, 'day')
}

/**
 * When a workout ran, in the device's time zone: "18:05–19:12" (it),
 * "6:05 – 7:12 PM" (en). Ended on another day (left open overnight), the
 * end's date too, "18:05 – 20 nov, 08:10": true, and the time trained,
 * shown beside it, still says how long the training was. Not ended, the
 * start alone.
 */
export function formatTimeRange(start: Date, end: Date | null, language: string): string {
  const time = new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' })
  if (end === null) return time.format(start)
  const sameDay = start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth() && start.getDate() === end.getDate()
  if (sameDay) return time.formatRange(start, end)
  const dayAndTime = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  return `${time.format(start)} – ${dayAndTime.format(end)}`
}

/**
 * A workout's date and times, as its page in history and the summary after
 * Finish write them: "giovedì 19 novembre 2026 · 11:01–12:07" (it).
 */
export function formatWorkoutWhen(start: Date, end: Date | null, language: string): string {
  const date = new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(start)
  return `${date} · ${formatTimeRange(start, end, language)}`
}
