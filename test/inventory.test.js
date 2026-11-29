const test = require('node:test');
const assert = require('node:assert').strict;
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

const lastUnit = { id: 1, name: 'Rice', stock: 1, reserved: 0 };
const oneSellableError = {
  ok: false,
  msg: 'Rice is out of stock (1 sellable available)'
};

test('check accepts qty 1 when sellable is 1', () => {
  assert.deepEqual(inventory.check([lastUnit], [{ id: lastUnit.id, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects qty 2 when sellable is 1', () => {
  assert.deepEqual(inventory.check([lastUnit], [{ id: lastUnit.id, qty: 2 }]), oneSellableError);
});

test('CURRENT BEHAVIOUR: check accepts qty 0 when sellable is 1', () => {
  // Call the inventory helper directly because checkout normalizes zero to one.
  assert.deepEqual(inventory.check([lastUnit], [{ id: lastUnit.id, qty: 0 }]), { ok: true });
});

test('stock 4 minus reserved 3 leaves one unit that check accepts', () => {
  const product = { ...lastUnit, stock: 4, reserved: 3 };
  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(inventory.check([product], [{ id: product.id, qty: 1 }]), { ok: true });
});

test('cancelling a pending order restores stock without changing reservations', () => {
  const product = {
    id: 1,
    sku: 'RICE-1',
    name: 'Rice',
    hsn: '1006',
    price: 50,
    stock: 5,
    reserved: 2
  };
  // Match the stored line shape in routes/orders.js.
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  }];
  const order = { id: 1001, status: 'pending', paymentMode: 'cash', items };
  const db = { products: [product], orders: [order] };

  const beforeOrder = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const result = orders.cancel(db, order.id, 'Cancelled in test');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.equal(result.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual({ beforeOrder, afterReserve, afterCancel }, {
    beforeOrder: { stock: 5, reserved: 2 },
    afterReserve: { stock: 3, reserved: 2 },
    afterCancel: { stock: 5, reserved: 2 }
  });
});

test('checkout caps total quantity at sellable stock and cancellation restores it once', () => {
  const product = {
    id: 1,
    sku: 'RICE-1',
    name: 'Rice',
    hsn: '1006',
    price: 50,
    stock: 5,
    reserved: 2
  };
  const line = { id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 };
  const order = {
    id: 1001,
    status: 'pending',
    paymentMode: 'cash',
    items: [line, { ...line, qty: 1 }]
  };
  const db = { products: [product], orders: [] };

  assert.equal(inventory.check(db.products, [line, line]).ok, false);
  assert.deepEqual(inventory.check(db.products, order.items), { ok: true });

  inventory.reserve(db.products, order.items);
  db.orders.push(order);
  assert.equal(product.stock, 2);

  assert.equal(orders.cancel(db, order.id).ok, true);
  assert.equal(product.stock, 5);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.equal(product.stock, 5);
  assert.equal(product.reserved, 2);
});
