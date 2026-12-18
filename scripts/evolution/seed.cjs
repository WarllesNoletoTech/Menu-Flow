const dir = process.env.EVIDENCE_DIR;
if (!dir || !require('node:path').isAbsolute(dir))
  throw Error('Defina EVIDENCE_DIR absoluto e privado fora do projeto.');
const lib = require('node:module').createRequire(process.cwd() + '/package.json');
const bcrypt = lib('bcrypt'),
  mongoose = lib('mongoose'),
  s = lib('./Menu-Flow-backend/dist/common/schemas');
const { randomUUID } = require('node:crypto'),
  fs = require('node:fs');
const { presets } = lib('./Menu-Flow-backend/dist/auth/employee-access');
(async () => {
  if (
    !/^mongodb:\/\/127\.0\.0\.1:27017\/evolution_lab_[a-z0-9_]+\?replicaSet=rs0$/.test(
      process.env.MONGODB_URI || '',
    )
  )
    throw Error('Apenas replica set local descartável');
  if (fs.existsSync(dir + '/mock.json')) throw Error('Crie um diretório de evidências vazio');
  const db = await mongoose.createConnection(process.env.MONGODB_URI).asPromise();
  try {
    if ((await db.db.listCollections().toArray()).length)
      throw Error('Utilize uma base nova antes de iniciar a API');
    if (!db.name.startsWith('evolution_lab_') || db.host !== '127.0.0.1') throw Error('local only');
    for (const name of ['Restaurant', 'RestaurantSettings', 'User', 'Product', 'Category', 'Order'])
      db.model(name, s[name + 'Schema']);
    const User = db.model('User'),
      password = randomUUID(),
      passwordHash = await bcrypt.hash(password, 4),
      users = {};
    async function add(role, pos, store, label = pos || role) {
      const v = await User.create({
        role,
        employeePosition: pos,
        name: 'Teste ' + label,
        email: randomUUID() + '@example.test',
        passwordHash,
        restaurantId: store?._id,
        permissions: pos ? presets[pos] : [],
        permissionVersion: 1,
        ...(pos === 'COURIER'
          ? {
              courierAvailable: true,
              courier: { pay: 'FIXED', limit: 3, fixed: 500, bps: 0, daily: 0, districts: [] },
            }
          : {}),
      });
      users[label] = { email: v.email, password };
      return v;
    }
    const customer = await add('CUSTOMER');
    await add('SUPER_ADMIN');
    for (let n = 0; n < 3; n++) {
      const shop = await db
        .model('Restaurant')
        .create({
          name: 'Cantina ' + n,
          slug: 'cantina-' + n,
          city: 'Belém',
          state: 'PA',
          address: 'Praça 1',
          open: true,
          ownAllowed: true,
          logisticsMode: 'OWN',
        });
      const restaurantId = shop._id;
      // Test-only historical debt: a later payment must never conceal an earlier invoice.
      if (n === 1) {
        const invoice = db.model('BillingInvoice', s.BillingInvoiceSchema);
        const month = new Date();
        const previous = offset => new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - offset, 1)).toISOString().slice(0,7);
        const dueDate = new Date(Date.now() - 86400000);
        await invoice.collection.insertMany([
          {restaurantId, period:previous(2), amountCents:4990, status:'OPEN', dueDate, completedOrderCount:0},
          {restaurantId, period:previous(1), amountCents:4990, status:'PAID', dueDate, paidAt:new Date(), completedOrderCount:0},
        ]);
      }
      await db
        .model('RestaurantSettings')
        .create({
          restaurantId,
          tableServiceEnabled: true,
          waiterAppEnabled: true,
          pickupEnabled: true,
          deliveryEnabled: false,
        });
      const cat = await db.model('Category').create({ restaurantId, name: 'Massas' });
      const product = await db
        .model('Product')
        .create({
          restaurantId,
          name: 'Ravioli',
          price: 29,
          priceCents: 2900,
          categoryId: cat._id,
          available: true,
        });
      await db
        .model('Order')
        .create({
          restaurantId,
          customerId: customer._id,
          orderNumber: 'pedido-' + n,
          customerName: 'Camila',
          phone: '5594999999999',
          status: 'COMPLETED',
          fulfillment: 'PICKUP',
          paymentMethod: 'PIX',
          items: [
            {
              productId: product._id,
              productName: 'Ravioli',
              quantity: 1,
              unitPrice: 29,
              unitPriceCents: 2900,
              addons: [],
            },
          ],
          subtotal: 29,
          subtotalCents: 2900,
          total: 29,
          totalCents: 2900,
        });
      if (n === 0) {
        await add('RESTAURANT_ADMIN', undefined, shop);
        for (const pos of ['KITCHEN', 'BAR', 'CASHIER', 'ATTENDANT', 'WAITER', 'STOCK', 'MANAGER'])
          await add('EMPLOYEE', pos, shop);
      }
      for (let i = 0; i < 2; i++) {
        const driver = await add('EMPLOYEE', 'COURIER', shop, 'D' + n + i);
        const entries = Array.from({ length: 50 }, (_, idx) => ({
          restaurantId,
          driver: driver._id,
          at: new Date(),
          key: randomUUID(),
          name: 'teste',
          amount: 500,
          type: 'DELIVERY',
          number: 'N' + idx,
        }));
        await db.collection('courier_earnings').insertMany(entries);
        await db
          .collection('courier_jobs')
          .insertMany(
            entries.map((e, idx) => ({
              restaurantId,
              driver: e.driver,
              closed: new Date(),
              ready: new Date(),
              assigned: new Date(),
              version: 1,
              source: 'WEB',
              fee: 500,
              stage: 'DONE',
              price: 500,
              number: e.number,
              neighborhood: 'Centro',
            })),
          );
      }
    }
    fs.writeFileSync(dir + '/mock.json', JSON.stringify(users), { mode: 0o600 });
  } finally {
    await db.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
