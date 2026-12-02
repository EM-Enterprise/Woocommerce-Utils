import { extendBaseFilterPropsSchema } from '@/schemas/filters/BaseFilterProps'
import { createSchemaUtils } from '@marty-byrde/zod-utilities'
import { z } from 'zod'

const WoocommerceOrderFilterPropsSchema = extendBaseFilterPropsSchema({
  status: z.enum(['pending', 'processing', 'on-hold', 'completed', 'cancelled', 'refunded', 'failed', 'trash', 'any']).default('any').optional(),
})

export type OrderFilterProps = z.input<typeof WoocommerceOrderFilterPropsSchema>
export const { safeParseWoocommerceOrderFilterProps, parseWoocommerceOrderFilterProps } = createSchemaUtils({ WoocommerceOrderFilterPropsSchema })

/**
 * Validates a given object against the OrderFilterPropsSchema and provides default values for required properties.
 */
export function validateOrderFilterProps(object: any) {
  return WoocommerceOrderFilterPropsSchema.parse(object)
}
