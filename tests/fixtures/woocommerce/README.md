These synthetic, anonymous fixtures model raw WooCommerce `wc/v3` responses,
based on the official response property reference checked on 2026-12-02:

- [Products](https://developer.woocommerce.com/docs/apis/rest-api/v3/products/)
- [Product variations](https://developer.woocommerce.com/docs/apis/rest-api/v3/product-variations/)
- [Orders](https://developer.woocommerce.com/docs/apis/rest-api/v3/orders/)

They are deliberately authored independently of the Zod definitions. Prices and
timestamps retain their API string representation. Nested attributes, metadata,
images, taxes, shipping, fees, coupons, and refunds exercise the supported fields.
The variation has no `name`, and the order has no plugin-specific shipment fields.
Some API fields absent from the library's schemas are included to ensure extra
response fields remain compatible. These tests cover the supported projection of
the API, rather than requiring every WooCommerce response field to be exported.

When a live test exposes a mismatch, reproduce it here using anonymous data and
add assertions for the intended parsed result before changing the schema. Never
copy credentials, customer information, or store metadata into fixtures.
