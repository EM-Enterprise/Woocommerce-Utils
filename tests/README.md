Run the default offline suite (including coverage) with `npm test`. No credentials
or network connection are required. Run only the response schema fixtures with
`npm run test:schemas`.

The fixtures check product, variation, and order responses, their collection
parsers, numeric/date/null transformations, nested data, and invalid field types.
See [fixture provenance](fixtures/woocommerce/README.md). Request filter and
credential schemas are not response schemas and are outside this contract suite.

The live suite uses `@woocommerce/woocommerce-rest-api` to fetch raw response data
and validates the client's `response.data` against the schemas.
Run the opt-in live suite with `npm run test:live` on Node 18 or newer. Supply
these variables through the environment or the git-ignored root `.env`:

```dotenv
DOMAIN=https://your-test-store.example
CONSUMER_KEY=ck_your_read_key
CONSUMER_SECRET=cs_your_read_secret
# Optional: otherwise discover a parent among the first 100 variable products.
WOOCOMMERCE_TEST_VARIABLE_PRODUCT_ID=123
# Optional: sample 1–100 records per endpoint, default 20.
WOOCOMMERCE_TEST_SAMPLE_SIZE=20
```

`DOMAIN` is the store root (including a WordPress subdirectory if needed), without
`/wp-json/wc/v3`. Use a seeded test store and an API key with read access to products
and orders. The store must contain a product, an order, and a variable product with
at least one variation. The suite performs only GET requests, uses HTTPS Basic
authentication, rejects redirects, and times out each request after 30 seconds.
It neither creates records nor saves API responses. Diagnostics omit response
bodies and authentication headers.

Missing configuration, HTTP errors, empty collections, and schema mismatches fail
the live run rather than silently skipping coverage. The suite samples the first
page; it does not exhaustively scan the store or guarantee coverage of every
product type, order status, plugin, or WooCommerce version. Parsing success and
selected preserved values are checked because schema fallbacks can otherwise
hide incompatibilities. The current schemas intentionally normalize prices and
dates and rename order `line_items` to `items`.

CI's default `npm test` stays offline even if API secrets are present. To run live
checks in a trusted CI environment, explicitly invoke `npm run test:live` with the
same three credentials. The live configuration disables coverage collection.
