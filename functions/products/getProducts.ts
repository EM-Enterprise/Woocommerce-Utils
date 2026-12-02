import { useWoocommerce } from '@/api/useWoocommerce'
import { parseProducts, Product, validateProduct } from '@/schemas/products/Product'
import { parseWoocommerceProductFilterProps, ProductFilterProps } from '@/schemas/filters/ProductFilter'
import { parseProductVariations, ProductVariation } from '@/schemas/products/ProductVariation'
import Bottleneck from 'bottleneck'

export async function getProducts(filterProps: ProductFilterProps): Promise<Product[] | never> {
  const filters = parseWoocommerceProductFilterProps(filterProps)
  const { get } = useWoocommerce()

  let products = await get<Product[]>('products', filters)

  // collect product variations and add them to the products array
  products = await collectVariations(products)

  return parseProducts(products)
}

/**
 * Collects all variations for every variable product in the products array and adds them to the products array, while removing the variable parent products, as they add no value.
 * @param products The products array to collect variations for.
 * @returns Returns the products array with all variations added.
 */
async function collectVariations(products: Product[]): Promise<Product[]> {
  const variableProducts = products.filter((p) => p.type === 'variable')

  const limiter = new Bottleneck({ maxConcurrent: 25, minTime: 250 })

  const promises = variableProducts.map((variableParentProduct, i) =>
    limiter.schedule(() =>
      getProductVariations(variableParentProduct.id).then((variations): Product[] => {
        return [
          ...variations.map((variation) => {
            variableParentProduct.variations = []
            variation.name = `${variableParentProduct.name} - ${variation.name}`

            return validateProduct(Object.assign(Object.create(variableParentProduct), variation))
          }),
        ]
      }),
    ),
  )

  const productVariations = await Promise.all(promises)

  return [...products.filter((p) => p.type !== 'variable'), ...productVariations.flat()]
}

/**
 * Fetches all variations for a given variable product.
 * @param parentId The id of the variable product to fetch variations for.
 */
async function getProductVariations(parentId: Product['id']): Promise<ProductVariation[] | never> {
  const { get } = useWoocommerce()

  const variations = await get<ProductVariation[]>(`products/${parentId}/variations`)
  return parseProductVariations(variations)
}
