/*
 * Weights between the API's kilograms and the user's unit, and numbers read
 * as the user typed them. The API always speaks kilograms; only the screen
 * shows pounds.
 */
import type { WeightUnit } from './format'

/** How many kilograms make a pound, exactly. */
export const KG_PER_LB = 0.45359237

/**
 * A weight stored in kilograms, in the user's unit.
 * @param kg the weight in kilograms
 * @param unit the user's unit
 * @returns the same weight in that unit: 80 kg → 176.37 lb
 */
export function weightIn(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB
}

/**
 * A weight in the user's unit, in kilograms for the API, rounded to the three
 * decimals the database keeps: 135 lb → 61.235 kg.
 * @param unit the user's unit
 */
export function toKilograms(value: number, unit: WeightUnit): number {
  const kg = unit === 'kg' ? value : value * KG_PER_LB
  return Math.round(kg * 1000) / 1000
}

/**
 * Reads a decimal number as typed, with a dot or a comma: "82.5", "82,5".
 * @returns the number; null for an empty field; NaN when it is not a number
 */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  // Only digits and one separator; Number() alone would accept "1e3" or " "
  if (!/^\d+(?:[.,]\d+)?$/.test(trimmed)) return Number.NaN
  return Number(trimmed.replace(',', '.'))
}

/**
 * Reads a whole number as typed: "90".
 * @returns the number; null for an empty field; NaN when it is not one
 */
export function parseWhole(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN
}
