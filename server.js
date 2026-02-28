// =====================================================
// ZapFood — Backend Node.js + Express
// =====================================================
// Instalação: npm install
// Dev: npm run dev
// Prod: npm start
// =====================================================

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

// ─── Config ───────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'zapfood_secret_key_2025';
const DELIVERY_FEE = 4.99;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── Simple JSON file-based DB ────────────────────
// (In production, replace with MySQL/PostgreSQL via Sequelize or Prisma)
const DB_PATH = path.join(__dirname, 'db.json');

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return { users: [], products: [], orders: [], categories: [], payments: [] };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Seed initial data if DB is empty
function seedDB() {
  const db = readDB();
  if (db.users.length === 0) {
    db.users.push({
      id: 'admin-001',
      name: 'Admin ZapFood',
      email: 'admin@zapfood.com',
      password: bcrypt.hashSync('admin123', 10),
      phone: '(11) 9 9999-0001',
      role: 'admin',
      createdAt: new Date().toISOString(),
    });
  }
  if (db.categories.length === 0) {
    db.categories = [
      { id: 1, name: 'Hambúrgueres', emoji: '🍔', slug: 'burger' },
      { id: 2, name: 'Pizzas', emoji: '🍕', slug: 'pizza' },
      { id: 3, name: 'Sushi', emoji: '🍣', slug: 'sushi' },
      { id: 4, name: 'Frango', emoji: '🍗', slug: 'chicken' },
      { id: 5, name: 'Saudável', emoji: '🥗', slug: 'salad' },
      { id: 6, name: 'Sobremesas', emoji: '🍰', slug: 'dessert' },
      { id: 7, name: 'Bebidas', emoji: '🥤', slug: 'drinks' },
      { id: 8, name: 'Massas', emoji: '🍝', slug: 'pasta' },
    ];
  }
  if (db.products.length === 0) {
    db.products = [
      { id: 1, name: 'Burger Smash Duplo', desc: 'Dois smash burgers, queijo americano, bacon, molho especial', price: 34.90, emoji: '🍔', categorySlug: 'burger', time: '20-30 min', badge: '🔥 Popular', active: true, createdAt: new Date().toISOString() },
      { id: 2, name: 'Burger Clássico', desc: 'Blend 160g, alface, tomate, picles, ketchup e mostarda', price: 26.90, emoji: '🍔', categorySlug: 'burger', time: '20-30 min', badge: '', active: true, createdAt: new Date().toISOString() },
      { id: 3, name: 'Pizza Margherita', desc: 'Molho de tomate, mussarela, manjericão fresco', price: 42.90, emoji: '🍕', categorySlug: 'pizza', time: '35-45 min', badge: '⭐ Top', active: true, createdAt: new Date().toISOString() },
      { id: 4, name: 'Pizza Pepperoni', desc: 'Molho de tomate, mussarela, pepperoni fatiado', price: 47.90, emoji: '🍕', categorySlug: 'pizza', time: '35-45 min', badge: '', active: true, createdAt: new Date().toISOString() },
      { id: 5, name: 'Combo Sushi 20 peças', desc: 'Variados de salmão, atum e camarão', price: 59.90, emoji: '🍣', categorySlug: 'sushi', time: '40-50 min', badge: '🆕 Novo', active: true, createdAt: new Date().toISOString() },
      { id: 6, name: 'Bowl Proteico', desc: 'Frango, quinoa, vegetais grelhados e molho tahine', price: 32.90, emoji: '🥗', categorySlug: 'salad', time: '20-30 min', badge: '💪 Fit', active: true, createdAt: new Date().toISOString() },
      { id: 7, name: 'Petit Gateau', desc: 'Bolo quente com calda de chocolate e sorvete de creme', price: 19.90, emoji: '🍰', categorySlug: 'dessert', time: '15-20 min', badge: '', active: true, createdAt: new Date().toISOString() },
      { id: 8, name: 'Milkshake 400ml', desc: 'Chocolate, morango ou baunilha', price: 21.90, emoji: '🥛', categorySlug: 'drinks', time: '15 min', badge: '🍫 Especial', active: true, createdAt: new Date().toISOString() },
    ];
  }
  writeDB(db);
}

seedDB();

// ─── Middlewares ──────────────────────────────────

// JWT Auth Middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token não fornecido' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado' });
  }
};

// Admin Middleware
const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Acesso negado' });
  next();
};

// Validation helper
const validate = (fields, body) => {
  const missing = fields.filter(f => !body[f]);
  return missing.length ? missing : null;
};

// ─── ROUTES ──────────────────────────────────────

// ── Auth ──
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, phone } = req.body;
  const missing = validate(['name', 'email', 'password'], req.body);
  if (missing) return res.status(400).json({ error: `Campos obrigatórios: ${missing.join(', ')}` });
  if (password.length < 6) return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });

  const db = readDB();
  if (db.users.find(u => u.email === email)) {
    return res.status(409).json({ error: 'E-mail já cadastrado' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = { id: uuidv4(), name, email, phone: phone || '', password: hashedPassword, role: 'customer', createdAt: new Date().toISOString() };
  db.users.push(user);
  writeDB(db);

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  const { password: _, ...userSafe } = user;
  res.status(201).json({ token, user: userSafe });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'E-mail e senha são obrigatórios' });

  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(401).json({ error: 'Credenciais inválidas' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(401).json({ error: 'Credenciais inválidas' });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  const { password: _, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Usuário não encontrado' });
  const { password: _, ...userSafe } = user;
  res.json(userSafe);
});

// ── Categories ──
app.get('/api/categories', (req, res) => {
  const db = readDB();
  res.json(db.categories);
});

// ── Products ──
app.get('/api/products', (req, res) => {
  const db = readDB();
  let products = db.products.filter(p => p.active);
  const { category, search } = req.query;
  if (category && category !== 'all') products = products.filter(p => p.categorySlug === category);
  if (search) products = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.desc.toLowerCase().includes(search.toLowerCase()));
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find(p => p.id == req.params.id);
  if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json(product);
});

app.post('/api/products', authMiddleware, adminMiddleware, (req, res) => {
  const { name, desc, price, emoji, categorySlug, time, badge } = req.body;
  const missing = validate(['name', 'price', 'emoji', 'categorySlug'], req.body);
  if (missing) return res.status(400).json({ error: `Campos obrigatórios: ${missing.join(', ')}` });

  const db = readDB();
  const newProduct = {
    id: Date.now(),
    name, desc: desc || '', price: parseFloat(price),
    emoji, categorySlug, time: time || '30 min',
    badge: badge || '', active: true,
    createdAt: new Date().toISOString()
  };
  db.products.push(newProduct);
  writeDB(db);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex(p => p.id == req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produto não encontrado' });
  db.products[idx] = { ...db.products[idx], ...req.body, id: db.products[idx].id };
  writeDB(db);
  res.json(db.products[idx]);
});

app.delete('/api/products/:id', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex(p => p.id == req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produto não encontrado' });
  db.products[idx].active = false; // Soft delete
  writeDB(db);
  res.json({ message: 'Produto removido' });
});

// ── Coupons ──
const COUPONS = { 'ZAPFOOD10': 10, 'PROMO20': 20, 'DESCONTO5': 5 };
app.post('/api/coupons/validate', authMiddleware, (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Código do cupom é obrigatório' });
  const discount = COUPONS[code.toUpperCase()];
  if (!discount) return res.status(404).json({ error: 'Cupom inválido ou expirado' });
  res.json({ code: code.toUpperCase(), discount, type: 'fixed' });
});

// ── Orders ──
app.post('/api/orders', authMiddleware, (req, res) => {
  const { items, address, payment, coupon } = req.body;
  if (!items?.length) return res.status(400).json({ error: 'Itens do pedido são obrigatórios' });
  if (!address?.street) return res.status(400).json({ error: 'Endereço é obrigatório' });
  if (!payment) return res.status(400).json({ error: 'Forma de pagamento é obrigatória' });

  const db = readDB();

  // Validate and price items from DB
  const orderItems = [];
  for (const item of items) {
    const product = db.products.find(p => p.id === item.id && p.active);
    if (!product) return res.status(404).json({ error: `Produto #${item.id} não encontrado` });
    orderItems.push({ id: product.id, name: product.name, emoji: product.emoji, price: product.price, qty: item.qty });
  }

  const subtotal = orderItems.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = coupon && COUPONS[coupon.toUpperCase()] ? COUPONS[coupon.toUpperCase()] : 0;
  const total = Math.max(0, subtotal - discount) + DELIVERY_FEE;

  const user = db.users.find(u => u.id === req.user.id);
  const order = {
    id: 'ZF' + Date.now().toString().slice(-6),
    userId: req.user.id,
    userName: user?.name || 'Cliente',
    items: orderItems,
    address,
    payment,
    subtotal: parseFloat(subtotal.toFixed(2)),
    discount,
    deliveryFee: DELIVERY_FEE,
    total: parseFloat(total.toFixed(2)),
    status: 'received',
    statusHistory: [{ status: 'received', time: new Date().toISOString() }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.orders.push(order);

  // Payment record
  db.payments.push({
    id: uuidv4(),
    orderId: order.id,
    method: payment,
    amount: order.total,
    status: payment === 'pix' ? 'pending' : 'confirmed',
    createdAt: new Date().toISOString(),
  });

  writeDB(db);

  // Simulate status progression (in production, use proper queue/websockets)
  const statuses = ['preparing', 'delivering', 'delivered'];
  statuses.forEach((status, i) => {
    setTimeout(() => {
      const currentDB = readDB();
      const o = currentDB.orders.find(x => x.id === order.id);
      if (o) {
        o.status = status;
        o.statusHistory.push({ status, time: new Date().toISOString() });
        o.updatedAt = new Date().toISOString();
        writeDB(currentDB);
      }
    }, (i + 1) * 60000); // 1min, 2min, 3min
  });

  res.status(201).json(order);
});

app.get('/api/orders', authMiddleware, (req, res) => {
  const db = readDB();
  let orders = db.orders;
  if (req.user.role !== 'admin') {
    orders = orders.filter(o => o.userId === req.user.id);
  }
  res.json(orders.reverse());
});

app.get('/api/orders/:id', authMiddleware, (req, res) => {
  const db = readDB();
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });
  if (req.user.role !== 'admin' && order.userId !== req.user.id) return res.status(403).json({ error: 'Acesso negado' });
  res.json(order);
});

app.put('/api/orders/:id/status', authMiddleware, adminMiddleware, (req, res) => {
  const { status } = req.body;
  const validStatuses = ['received', 'preparing', 'delivering', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) return res.status(400).json({ error: 'Status inválido' });

  const db = readDB();
  const order = db.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido não encontrado' });

  order.status = status;
  order.statusHistory.push({ status, time: new Date().toISOString() });
  order.updatedAt = new Date().toISOString();
  writeDB(db);
  res.json(order);
});

// ── Users (Admin) ──
app.get('/api/users', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const users = db.users.map(({ password: _, ...u }) => u);
  res.json(users);
});

app.delete('/api/users/:id', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Usuário não encontrado' });
  db.users.splice(idx, 1);
  writeDB(db);
  res.json({ message: 'Usuário removido' });
});

// ── Analytics (Admin) ──
app.get('/api/analytics', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const today = new Date().toDateString();
  const todayOrders = db.orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const totalOrders = db.orders.length;
  const totalRevenue = db.orders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.total, 0);
  const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
  const avgTicket = todayOrders.length ? todayRevenue / todayOrders.length : 0;

  res.json({
    todayOrders: todayOrders.length,
    todayRevenue: parseFloat(todayRevenue.toFixed(2)),
    totalOrders,
    totalRevenue: parseFloat(totalRevenue.toFixed(2)),
    avgTicket: parseFloat(avgTicket.toFixed(2)),
    totalUsers: db.users.length,
    totalProducts: db.products.filter(p => p.active).length,
  });
});

// ── Payments ──
app.put('/api/payments/:orderId/confirm', authMiddleware, adminMiddleware, (req, res) => {
  const db = readDB();
  const payment = db.payments.find(p => p.orderId === req.params.orderId);
  if (!payment) return res.status(404).json({ error: 'Pagamento não encontrado' });
  payment.status = 'confirmed';
  payment.confirmedAt = new Date().toISOString();
  writeDB(db);
  res.json(payment);
});

// ── Health check ──
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── 404 Handler ──────────────────────────────────
app.use('/api/*', (req, res) => res.status(404).json({ error: 'Rota não encontrada' }));

// ─── Error Handler ────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

// ─── Start ────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 ZapFood API rodando em http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/api/health`);
  console.log(`👤 Admin: admin@zapfood.com / admin123\n`);
});

module.exports = app;
