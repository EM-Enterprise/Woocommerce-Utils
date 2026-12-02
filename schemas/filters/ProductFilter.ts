import { extendBaseFilterPropsSchema } from '@/schemas/filters/BaseFilterProps'
import { createSchemaUtils } from '@marty-byrde/zod-utilities'
import { z } from 'zod'

const WoocommerceProductFilterPropsSchema = extendBaseFilterPropsSchema({
  status: z.enum(['draft', 'pending', 'private', 'publish', 'any']).default('any').optional(),
  include_status: z.array(z.enum(['draft', 'pending', 'private', 'publish', 'any'])).optional(),
  exclude_status: z.array(z.enum(['draft', 'pending', 'private', 'publish', 'any'])).optional(),

  type: z.enum(['simple', 'variable', 'grouped', 'external']).optional(),
  include_types: z.array(z.enum(['simple', 'variable', 'grouped', 'external'])).optional(),
  exclude_types: z.array(z.enum(['simple', 'variable', 'grouped', 'external'])).optional(),

  sku: z.string().optional(),
  slug: z.string().optional(),
  shipping_class: z.string().optional(),
  stock_status: z.enum(['instock', 'outofstock', 'onbackorder']).optional(),
})

export type ProductFilterProps = z.input<typeof WoocommerceProductFilterPropsSchema>
export const { safeParseWoocommerceProductFilterProps, parseWoocommerceProductFilterProps } = createSchemaUtils({ WoocommerceProductFilterPropsSchema })
