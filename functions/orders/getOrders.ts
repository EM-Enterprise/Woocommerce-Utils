import { useWoocommerce } from '@/api/useWoocommerce'
import { Order, validateOrders } from '@/schemas/orders/Order'
import { OrderFilterProps, parseWoocommerceOrderFilterProps, safeParseWoocommerceOrderFilterProps } from '@/schemas/filters/OrderFilter'
import z from 'zod'

export async function getOrders(filterProps: OrderFilterProps = {}): Promise<Order[] | never> {
  const filters = parseWoocommerceOrderFilterProps(filterProps)

  const { get } = useWoocommerce()

  const orders = await get<Order[]>('orders', filters)
  return validateOrders(orders)
}
