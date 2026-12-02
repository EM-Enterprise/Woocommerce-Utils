import { config } from 'dotenv'
import WooCommerceRestApi from '@woocommerce/woocommerce-rest-api'
import { parseProducts } from '@/schemas/products/Product'
import { parseProductVariations } from '@/schemas/products/ProductVariation'
import { parseOrders } from '@/schemas/orders/Order'
import { expectNumericValue, expectValidDate, parseContract } from '../helpers/schemaContract'

config()

type ApiRecord = Record<string, unknown>
let api: WooCommerceRestApi
let sampleSize: number

beforeAll(() => {
  const missing = ['DOMAIN', 'CONSUMER_KEY', 'CONSUMER_SECRET'].filter((key) => !process.env[key]?.trim())
  if (missing.length) throw new Error(`Live tests require ${missing.join(', ')} in the environment or .env. See tests/README.md.`)

  const storeUrl = new URL(process.env.DOMAIN!)

  if (storeUrl.protocol !== 'https:' || storeUrl.username || storeUrl.password || storeUrl.search || storeUrl.hash) {
    throw new Error('DOMAIN must be an HTTPS store URL without credentials, query parameters, or a fragment.')
  }

  sampleSize = Number(process.env.WOOCOMMERCE_TEST_SAMPLE_SIZE ?? 20)
  if (!Number.isInteger(sampleSize) || sampleSize < 1 || sampleSize > 100) throw new Error('WOOCOMMERCE_TEST_SAMPLE_SIZE must be an integer from 1 to 100.')

  api = new WooCommerceRestApi({
    url: storeUrl.toString().replace(/\/+$/, ''),
    consumerKey: process.env.CONSUMER_KEY!,
    consumerSecret: process.env.CONSUMER_SECRET!,
    version: 'wc/v3',
    timeout: 30000,
    axiosConfig: {
      maxRedirects: 0,
      // Handle HTTP errors below without exposing Axios request credentials.
      validateStatus: () => true,
    },
  })
})

// Fetch raw responses through the official client: our higher-level helpers
// transform and combine resources, which could conceal a schema incompatibility.
async function fetchCollection(route: string, params: Record<string, string> = {}): Promise<ApiRecord[]> {
  let response: { status: number; data: unknown }
  try {
    response = await api.get(route, { per_page: sampleSize, page: 1, ...params })
  } catch {
    throw new Error(`GET ${route} failed: network error, redirect, or 30-second timeout.`)
  }
  if (response.status < 200 || response.status >= 300) throw new Error(`GET ${route} returned HTTP ${response.status}. Check the store URL and API read permissions.`)
  const body = response.data
  if (typeof body === 'string') {
    throw new Error(`GET ${route} did not return JSON.`)
  }
  if (!Array.isArray(body) || body.some((item) => item === null || typeof item !== 'object' || Array.isArray(item))) {
    throw new Error(`GET ${route} did not return a collection of objects.`)
  }
  if (body.length === 0) throw new Error(`GET ${route} returned no records. Seed the test store before running the live suite.`)
  return body
}

describe('Live WooCommerce wc/v3 response contracts (GET only)', () => {
  it('validates a sample of raw products', async () => {
    const raw = await fetchCollection('products')
    const parsed = parseContract(parseProducts, raw, 'GET products')
    expect(parsed).toHaveLength(raw.length)
    raw.forEach((product, index) => {
      expect(parsed[index].id).toBe(product.id)
      expect(parsed[index].type).toBe(product.type)
      expect(parsed[index].status).toBe(product.status)
      expectNumericValue(parsed[index].price, product.price)
      expectValidDate(parsed[index].date_modified)
    })
  })

  it('validates raw variations of a variable product', async () => {
    let parentId = process.env.WOOCOMMERCE_TEST_VARIABLE_PRODUCT_ID
    if (parentId !== undefined && !/^[1-9]\d*$/.test(parentId)) throw new Error('WOOCOMMERCE_TEST_VARIABLE_PRODUCT_ID must be a positive integer.')
    if (!parentId) {
      const parents = await fetchCollection('products', { type: 'variable', per_page: '100' })
      const parent = parents.find((product) => Array.isArray(product.variations) && product.variations.length > 0)
      if (!parent || !Number.isInteger(parent.id)) {
        throw new Error('No variable product with variations in the first 100 results. Seed one or set WOOCOMMERCE_TEST_VARIABLE_PRODUCT_ID.')
      }
      parentId = String(parent.id)
    }
    const route = `products/${parentId}/variations`
    const raw = await fetchCollection(route)
    const parsed = parseContract(parseProductVariations, raw, `GET ${route}`)

    expect(parsed).toHaveLength(raw.length)

    raw.forEach((variation, index) => {
      expect(parsed[index].id).toBe(variation.id)
      expect(parsed[index].status).toBe(variation.status)
      expectNumericValue(parsed[index].price, variation.price)
      expectValidDate(parsed[index].date_created)
    })
  })

  it('validates a sample of raw orders and their transformed line items', async () => {
    const raw = await fetchCollection('orders')
    const parsed = parseContract(parseOrders, raw, 'GET orders')

    expect(parsed).toHaveLength(raw.length)

    raw.forEach((order, index) => {
      expect(parsed[index].id).toBe(order.id)

      // Parsing success alone misses silent .catch() fallbacks.
      expect(parsed[index].status).toBe(order.status)
      expect(parsed[index].currency).toBe(order.currency)
      expectNumericValue(parsed[index].total, order.total)
      expectValidDate(parsed[index].date_created)
      expect(Array.isArray(order.line_items)).toBe(true)
      expect(parsed[index].items).toHaveLength((order.line_items as unknown[]).length)
    })
  })
})
