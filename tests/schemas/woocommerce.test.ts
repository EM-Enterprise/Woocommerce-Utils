import product from '../fixtures/woocommerce/product.json'
import variation from '../fixtures/woocommerce/product-variation.json'
import order from '../fixtures/woocommerce/order.json'
import { parseProduct, parseProducts, safeParseProduct } from '@/schemas/products/Product'
import { parseProductVariation, parseProductVariations, safeParseProductVariation } from '@/schemas/products/ProductVariation'
import { parseOrder, parseOrders, safeParseOrder } from '@/schemas/orders/Order'
import { expectNumericValue, expectValidDate } from '../helpers/schemaContract'

describe('WooCommerce wc/v3 product response contract', () => {
  it('parses a raw response and preserves supported fields while normalizing prices and dates', () => {
    const parsed = parseProduct(product)
    expect(parsed).toMatchObject({ id: 101, name: product.name, type: 'simple', status: 'publish', short_description: null, stock_quantity: 5 })
    for (const key of ['price', 'regular_price', 'sale_price', 'weight', 'average_rating'] as const) expectNumericValue(parsed[key], product[key])
    expect(parsed.dimensions).toEqual({ length: 10, width: 5, height: null })
    expectValidDate(parsed.date_created)
    expectValidDate(parsed.date_modified)
    expectValidDate(parsed.date_on_sale_from)
    expect(parsed.date_on_sale_to).toBeNull()
    expectValidDate(parsed.images[0].date_created)
    expect(parsed.categories).toEqual(product.categories)
    expect(parsed.attributes).toEqual(product.attributes)
    expect(parsed.meta_data).toEqual(product.meta_data)
    expect(parseProducts([product])).toEqual([parsed])
  })

  it.each(['simple', 'variable', 'grouped', 'external'])('accepts a %s product', (type) => {
    expect(parseProduct({ ...product, type }).type).toBe(type)
  })

  it('accepts an unpriced product with unmanaged stock and no sale', () => {
    const parsed = parseProduct({ ...product, price: '', regular_price: '', sale_price: '', weight: '', manage_stock: false, stock_quantity: null, date_on_sale_from: null })
    expect(parsed).toMatchObject({ price: null, regular_price: null, sale_price: null, weight: null, stock_quantity: null, date_on_sale_from: null })
  })

  it.each([
    ['id', { ...product, id: '101' }],
    ['price', { ...product, price: {} }],
    ['type', { ...product, type: 'unsupported' }],
    ['images.0.src', { ...product, images: [{ ...product.images[0], src: 42 }] }],
    ['attributes.0.options.0', { ...product, attributes: [{ ...product.attributes[0], options: [42] }] }],
  ])('rejects invalid %s', (path, input) => {
    const result = safeParseProduct(input)
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.map((issue) => issue.path.join('.'))).toContain(path)
  })
})

describe('WooCommerce wc/v3 variation response contract', () => {
  it('accepts a response without a name and normalizes prices, dimensions, and dates', () => {
    const parsed = parseProductVariation(variation)
    expect(parsed).toMatchObject({ id: 102, name: '', sku: variation.sku, attributes: variation.attributes, meta_data: variation.meta_data })
    for (const key of ['price', 'regular_price', 'sale_price', 'weight'] as const) expectNumericValue(parsed[key], variation[key])
    expectValidDate(parsed.date_created)
    expectValidDate(parsed.date_modified)
    expect(parsed.dimensions).toEqual({ length: 10, width: 5, height: null })
    expect(parseProductVariations([variation])).toEqual([parsed])
  })

  it.each([true, false, 'parent'])('accepts the API stock management value %s', (manage_stock) => {
    expect(parseProductVariation({ ...variation, manage_stock }).manage_stock).toBe(Boolean(manage_stock))
  })

  it('accepts nullable stock and empty sale prices', () => {
    expect(parseProductVariation({ ...variation, stock_quantity: null, sale_price: '', date_on_sale_from: null })).toMatchObject({
      stock_quantity: null,
      sale_price: null,
      date_on_sale_from: null,
    })
  })

  it.each([
    ['id', { ...variation, id: '102' }],
    ['stock_quantity', { ...variation, stock_quantity: '5' }],
    ['attributes.0.id', { ...variation, attributes: [{ id: '1', name: 'Color', option: 'Blue' }] }],
  ])('rejects invalid %s', (path, input) => {
    const result = safeParseProductVariation(input)
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.map((issue) => issue.path.join('.'))).toContain(path)
  })
})

describe('WooCommerce wc/v3 order response contract', () => {
  it('parses nested order data and renames line_items to items', () => {
    const parsed = parseOrder(order)
    expect(parsed).toMatchObject({ id: 301, number: 301, status: 'completed', currency: 'EUR', customer_note: null })
    for (const key of ['discount_total', 'discount_tax', 'shipping_total', 'shipping_tax', 'total', 'total_tax'] as const) expectNumericValue(parsed[key], order[key])
    for (const key of ['date_created', 'date_modified', 'date_paid', 'date_completed'] as const) expectValidDate(parsed[key])
    expect(parsed.billing).toMatchObject({ email: 'customer@example.com', company: null, address_2: null })
    expect(parsed.items[0]).toMatchObject({ product_id: 101, quantity: 1, total: 19.95, total_tax: 3.99, price: 19.95, taxes: [{ id: 1, total: 3.99, subtotal: 3.99 }] })
    expect(parsed).not.toHaveProperty('line_items')
    expect(parsed.tax_lines[0]).toMatchObject({ tax_total: 3.99, shipping_tax_total: 0.8 })
    expect(parsed.shipping_lines[0]).toMatchObject({ total: 4, total_tax: 0.8 })
    expect(parsed.fee_lines).toHaveLength(1)
    expect(parsed.coupon_lines).toEqual(order.coupon_lines)
    expect(parsed.refunds).toEqual([{ id: 406, total: '-1.00' }])
    expect(parsed.meta_data).toEqual(order.meta_data)
    expect(parseOrders([order])).toEqual([parsed])
  })

  it('accepts an unpaid guest order without plugin shipment fields or line items', () => {
    const parsed = parseOrder({ ...order, status: 'pending', customer_id: 0, date_paid: null, date_completed: null, line_items: [], refunds: [] })
    expect(parsed).toMatchObject({ status: 'pending', customer_id: 0, date_paid: null, date_completed: null, items: [], refunds: [] })
    expect(parsed.shipments).toBeUndefined()
  })

  it.each([
    ['billing.email', { ...order, billing: { ...order.billing, email: 123 } }],
    ['total', { ...order, total: 29.74 }],
    ['line_items.0.quantity', { ...order, line_items: [{ ...order.line_items[0], quantity: '1' }] }],
    ['line_items.0.taxes.0.total', { ...order, line_items: [{ ...order.line_items[0], taxes: [{ id: 1, total: false }] }] }],
  ])('rejects invalid %s', (path, input) => {
    const result = safeParseOrder(input)
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.map((issue) => issue.path.join('.'))).toContain(path)
  })
})
