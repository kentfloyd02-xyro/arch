import { coreRequest } from './coreClient';

const CATALOG_PATH = '/integrations/ecommerce/v1/products';

function toProduct(product) {
  return {
    ...product,
    id: String(product.id),
    dbId: String(product.id),
    customId: String(product.id),
    title: product.name,
    price: product.selling_price == null ? 0 : Number(product.selling_price),
    stock: product.available_stock ?? 0,
    image: product.image_url || '/assets/images/leveling_mortar_1785519746126.png',
    isActive: product.publishable === true
  };
}

const catalogIsReadOnly = () => {
  throw new Error('Product management is not available through the SmartChain Core API. Manage catalog and inventory in SmartChain.');
};

export const productService = {
  getProducts: async (params = {}) => {
    const products = [];
    let cursor = params.cursor;
    do {
      const query = new URLSearchParams();
      if (params.per_page) query.set('per_page', params.per_page);
      if (cursor) query.set('cursor', cursor);
      const page = await coreRequest(`${CATALOG_PATH}${query.size ? `?${query}` : ''}`);
      products.push(...(page.data || []).map(toProduct));
      cursor = page.next_cursor;
    } while (cursor);
    return products;
  },
  getCategories: async () => [...new Set((await productService.getProducts()).map(product => product.category).filter(Boolean))],
  // Core exposes only the publishable catalog. Keep these names so callers
  // fail clearly instead of silently changing local state.
  getProduct: catalogIsReadOnly,
  updateStock: catalogIsReadOnly,
  createProduct: catalogIsReadOnly,
  updateProduct: catalogIsReadOnly,
  archiveProduct: catalogIsReadOnly,
  restoreProduct: catalogIsReadOnly,
  deleteProduct: catalogIsReadOnly
};

export default productService;
