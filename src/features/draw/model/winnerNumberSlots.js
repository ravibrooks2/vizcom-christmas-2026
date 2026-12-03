export const DIGITS = '0123456789'
export const NUMERIC_CYCLES = 3
export const TARGET_ROW = DIGITS.length * (NUMERIC_CYCLES - 1)
export const FINAL_SYMBOL = 'vizcom-crystal'
export const FINAL_SYMBOL_ROW = DIGITS.length * NUMERIC_CYCLES
export const SYMBOLS = Object.freeze([...DIGITS.repeat(NUMERIC_CYCLES), FINAL_SYMBOL])
