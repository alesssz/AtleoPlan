/*
 * Side margins shared by workout mode's top bar, exercise, rest bar and bottom
 * bar, the same as the other pages'. No maximum width: on a laptop the screen
 * uses the whole window, like a full-screen app.
 */
export const WORKOUT_COLUMN = 'w-full px-5 sm:px-8 lg:px-12'

/**
 * A table of sets: workout mode's (SetHeader, SetRow) and a past workout's
 * edit. Titles and rows take the same classes, so the columns line up and the
 * two screens look alike.
 */
export const SET_COLUMNS = {
  /** The titles' line. */
  header: 'mb-2 flex items-center gap-2 px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase sm:gap-3',
  /** A set's line. */
  row: 'flex items-center gap-2 rounded-xl p-1 sm:gap-3',
  /** The set's number, ▶, ✓ or the bin, or the room kept for one. */
  narrow: 'w-12 shrink-0',
  /** A value, sharing what the others leave. */
  value: 'min-w-0 flex-1',
  /** A value's large field: a button opening the stepper, or an input. */
  field: 'h-12 min-w-0 rounded-xl border border-input bg-transparent px-2 text-center text-lg font-semibold tabular-nums transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50',
} as const
