import { coreRequest } from './coreClient';

const ORDERS_PATH = '/integrations/ecommerce/v1/orders';
const money = value => Number(value || 0).toFixed(2);
const dateOnly = value => new Date(value || Date.now()).toISOString().slice(0, 10);

function externalUserIdFromSession() {
  try {
    const user = JSON.parse(localStorage.getItem('archon_user') || '{}');
    // This is the gateway user's stable ownership key. Never fall back to
    // email: two accounts or a changed email must not share an order stream.
    return user.external_user_id || user.externalUserId || user.user_id || user.userId || user._id || user.id || null;
  } catch { return null; }
}

function toOrder(order) {
  const externalOrderId = order.external_order_id || order.externalOrderId || order.orderNumber || order.id;
  return {
    ...order,
    // The Core list/detail endpoints are already restricted by
    // external_customer_id. Their response intentionally omits customer PII,
    // so dashboard code must not filter these records by email again.
    isCustomerScoped: true,
    id: externalOrderId,
    // Core subsequent calls always use external_order_id, not order_no.
    orderNumber: externalOrderId,
    externalOrderId,
    smartChainOrderNumber: order.order_no,
    date: order.order_date,
    totalAmount: Number(order.total || 0),
    status: String(order.status || 'NEW').toUpperCase(),
    deliveryStatus: String(order.status || 'NEW').toUpperCase(),
    items: (order.items || []).map(item => ({
      ...item,
      id: item.product_id,
      productId: item.product_id,
      title: item.product_name,
      price: Number(item.unit_price || 0),
      total: Number(item.subtotal || 0)
    }))
  };
}

function requireExternalUserId(params = {}) {
  const externalUserId = params.external_customer_id || params.externalCustomerId || externalUserIdFromSession();
  if (!externalUserId) throw new Error('A signed-in customer account with a stable user ID is required to read SmartChain orders.');
  return externalUserId;
}

export const orderService = {
  getOrders: async (params = {}) => {
    const externalUserId = requireExternalUserId(params);
    const summaries = [];
    let beforeOrderId = params.before_order_id;
    do {
      const query = new URLSearchParams({ external_customer_id: externalUserId, per_page: String(params.per_page || 100) });
      if (beforeOrderId) query.set('before_order_id', beforeOrderId);
      const page = await coreRequest(`${ORDERS_PATH}?${query}`);
      summaries.push(...(page.data || []));
      beforeOrderId = page.next_before_order_id;
    } while (beforeOrderId);

    // Listing results are enough for the dashboard. Do not make every order
    // disappear because one detail request is unavailable or delayed.
    const details = await Promise.allSettled(summaries.map(order =>
      orderService.getOrder(order.external_order_id, { external_customer_id: externalUserId })
    ));
    return details.map((result, index) =>
      result.status === 'fulfilled' ? result.value : toOrder(summaries[index])
    );
  },

  getOrder: async (externalOrderId, params = {}) => {
    const externalUserId = params.external_customer_id || params.externalCustomerId || externalUserIdFromSession();
    const query = externalUserId ? `?${new URLSearchParams({ external_customer_id: externalUserId })}` : '';
    return toOrder(await coreRequest(`${ORDERS_PATH}/${encodeURIComponent(externalOrderId)}${query}`));
  },

  trackOrder: externalOrderId => orderService.getOrder(externalOrderId),

  createOrder: async orderData => {
    const externalOrderId = orderData.external_order_id || orderData.externalOrderId || orderData.orderNumber ||
      `AN-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase();
    const externalUserId = orderData.external_customer_id || orderData.externalCustomerId || externalUserIdFromSession();
    if (!externalUserId) throw new Error('A signed-in customer account with a stable user ID is required to submit an order.');
    const items = (orderData.items || []).map((item, index) => ({
      external_line_id: String(item.external_line_id || item.externalLineId || `${externalOrderId}-${index + 1}`),
      product_id: Number(item.productId || item.dbId || item.id),
      quantity: Number(item.quantity), unit: item.unit || 'PCS', unit_price: money(item.price ?? item.unit_price)
    }));
    // SmartChain Core has no shipping/discount fields and validates that the
    // submitted order total exactly matches the persisted line amounts.
    const coreTotal = items.reduce(
      (sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0),
      0
    );
    const payload = {
      external_order_id: String(externalOrderId),
      external_customer_id: String(externalUserId),
      customer_name: orderData.customerName,
      customer_contact: orderData.customerPhone || orderData.customerEmail,
      customer_address: orderData.deliveryAddress,
      order_date: dateOnly(orderData.order_date || orderData.date),
      required_delivery_date: dateOnly(orderData.required_delivery_date || orderData.requiredDeliveryDate || Date.now() + 86400000),
      currency: 'PHP', total: money(coreTotal), items
    };
    const acknowledgment = await coreRequest(ORDERS_PATH, { method: 'POST', body: JSON.stringify(payload) });
    return toOrder({ ...acknowledgment, ...payload, status: acknowledgment.status || 'NEW' });
  },

  cancelOrder: (externalOrderId, reason) => coreRequest(`${ORDERS_PATH}/${encodeURIComponent(externalOrderId)}/cancellation-requests`, {
    method: 'POST',
    body: JSON.stringify({ external_request_id: `CANCEL-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase(), reason })
  }),

  requestRefund: (externalOrderId, { reason, quantity = 1, externalLineId, externalLineIds = [] }) => {
    const lineIds = externalLineId ? [externalLineId] : externalLineIds;
    if (!lineIds.length) return Promise.reject(new Error('A SmartChain order line is required to request a return.'));
    return Promise.all(lineIds.map((lineId, index) => coreRequest('/integrations/ecommerce/v1/return-requests', {
      method: 'POST',
      body: JSON.stringify({
        external_request_id: `RETURN-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase(),
        external_order_id: externalOrderId, external_line_id: lineId, quantity: Number(quantity), reason
      })
    })));
  },

  updateOrderStatus: () => Promise.reject(new Error('Order status is managed by SmartChain and cannot be updated through the Core API.')),
  approveRefund: () => Promise.reject(new Error('Return approval is managed by SmartChain and cannot be updated through the Core API.')),
  rejectRefund: () => Promise.reject(new Error('Return approval is managed by SmartChain and cannot be updated through the Core API.'))
};

export default orderService;
