import { z, ZodError } from 'zod'

// Keep diagnostics useful without printing order/customer data or metadata values.
export function parseContract<T>(parse: (input: unknown) => T, input: unknown, context: string): T {
  try {
    return parse(input)
  } catch (error) {
    const prettifiedErrors = z.prettifyError(error as ZodError)
    throw new Error(`${context}: \n ${prettifiedErrors}`)
  }
}

export function expectValidDate(value: unknown) {
  expect(value).toBeInstanceOf(Date)
  expect(Number.isFinite((value as Date).getTime())).toBe(true)
}

export function expectNumericValue(actual: unknown, raw: unknown) {
  const expected = raw === null || raw === '' ? null : Number(raw)
  expect(actual).toBe(expected)
  if (actual !== null) expect(Number.isFinite(actual)).toBe(true)
}
