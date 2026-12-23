import express from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { categories, connections, platforms } from './catalog.js';
import { createStore, seedCatalog } from './store.js';

const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const uri = process.env.MONGODB_URI?.trim();
const store = await createStore(uri);
await seedCatalog(store);

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
if (adminEmail || adminPassword) {
  if (!adminEmail || !adminPassword || adminPassword.length < 8 || Buffer.byteLength(adminPassword) > 72) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8 characters minimum, 72 bytes maximum).');
  }
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  if (await store.get('accounts', adminEmail)) {
    await store.update('accounts', adminEmail, { passwordHash, role: 'admin' });
  } else {
    await store.create('accounts', { id: adminEmail, email: adminEmail, name: 'Store Admin', passwordHash, role: 'admin', wishlist: [] });
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
const sessionCookie = 'kitprism_session';
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: process.env.SECURE_COOKIES === 'true', path: '/' };
const hash = token => createHash('sha256').update(token).digest('hex');
const profile = ({ name, email, role, wishlist }) => ({ name, email, role, wishlist });
const clean = value => typeof value === 'string' ? value.trim() : '';
const reject = (response, status, error) => response.status(status).json({ error });

function readToken(request) {
  const token = request.headers.cookie?.split(/;\s*/).find(part => part.startsWith(sessionCookie + '='))?.slice(sessionCookie.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

async function startSession(response, account, status) {
  const token = randomBytes(32).toString('hex');
  await store.create('sessions', {
    id: hash(token), accountId: account.id, expiresAt: new Date(Date.now() + sessionLifetime),
  });
  response.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionLifetime });
  response.status(status).json(profile(account));
}

async function signInRequired(request, response, next) {
  const token = readToken(request);
  const session = token && await store.get('sessions', hash(token));
  if (session && new Date(session.expiresAt).getTime() > Date.now()) {
    request.account = await store.get('accounts', session.accountId);
  } else if (session) {
    await store.remove('sessions', session.id);
  }
  if (!request.account) return reject(response, 401, 'Sign in to continue.');
  next();
}

function adminRequired(request, response, next) {
  if (request.account.role !== 'admin') return reject(response, 403, 'Admin access is required.');
  next();
}

app.get('/api/config', (request, response) => response.json({
  categories, connections, platforms, storage: uri ? 'mongodb' : 'demo',
}));

app.get('/api/products', async (request, response) => {
  response.json(await store.list('products'));
});

app.post('/api/auth/register', async (request, response) => {
  const { name, email, password } = request.body ?? {};
  const username = clean(name);
  const normalized = clean(email).toLowerCase();
  if (!username || username.length > 60 || normalized.length > 254 || !/^\S+@\S+\.\S+$/.test(normalized)
      || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return reject(response, 400, 'Enter a name, valid email and a password of 8 characters or more (up to 72 bytes).');
  }
  try {
    const account = await store.create('accounts', {
      id: normalized, email: normalized, name: username, passwordHash: await bcrypt.hash(password, 10),
      role: 'customer', wishlist: [],
    });
    await startSession(response, account, 201);
  } catch (error) {
    if (error.code === 11000) return reject(response, 409, 'An account already uses that email.');
    throw error;
  }
});

const unavailablePassword = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
app.post('/api/auth/login', async (request, response) => {
  const { email, password } = request.body ?? {};
  const account = await store.get('accounts', clean(email).toLowerCase());
  const valid = typeof password === 'string' && Buffer.byteLength(password) <= 72
    && await bcrypt.compare(password, account?.passwordHash ?? unavailablePassword);
  if (!account || !valid) return reject(response, 401, 'Email or password is incorrect.');
  await startSession(response, account, 200);
});

app.post('/api/auth/logout', async (request, response) => {
  const token = readToken(request);
  if (token) await store.remove('sessions', hash(token));
  response.clearCookie(sessionCookie, cookieOptions).sendStatus(204);
});

app.get('/api/me', signInRequired, (request, response) => response.json(profile(request.account)));

app.put('/api/me/wishlist', signInRequired, async (request, response) => {
  const ids = request.body?.ids;
  if (!Array.isArray(ids) || ids.length > 200 || ids.some(id => typeof id !== 'string')) {
    return reject(response, 400, 'Invalid wishlist.');
  }
  const available = new Set((await store.list('products')).map(product => product.id));
  const wishlist = [...new Set(ids)].filter(id => available.has(id));
  const account = await store.update('accounts', request.account.id, { wishlist });
  response.json(profile(account));
});

app.get('/api/orders', signInRequired, async (request, response) => {
  const orders = await store.list('orders', { accountId: request.account.id });
  response.json(orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post('/api/orders', signInRequired, async (request, response) => {
  const { items, requestId } = request.body ?? {};
  if (typeof requestId !== 'string' || !/^[0-9a-f-]{36}$/.test(requestId) || !Array.isArray(items)
      || items.length < 1 || items.length > 30 || items.some(item => typeof item?.id !== 'string'
      || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)
      || new Set(items.map(item => item.id)).size !== items.length) {
    return reject(response, 400, 'Use a cart with 1 to 30 products and up to 10 units per product.');
  }

  const id = hash(JSON.stringify([request.account.id, requestId])).slice(0, 24);
  const existing = await store.get('orders', id);
  if (existing) return response.json(existing);
  const catalog = new Map((await store.list('products')).map(product => [product.id, product]));
  const orderItems = [];
  for (const { id: productId, quantity } of items) {
    const product = catalog.get(productId);
    if (!product?.inStock) return reject(response, 409, 'A product in your cart is unavailable. Refresh the catalog.');
    orderItems.push({ id: product.id, name: product.name, price: product.price, quantity });
  }

  try {
    const order = await store.create('orders', {
      id, accountId: request.account.id, items: orderItems,
      total: orderItems.reduce((total, item) => total + item.price * item.quantity, 0), createdAt: new Date(),
    });
    response.status(201).json(order);
  } catch (error) {
    if (error.code !== 11000) throw error;
    response.json(await store.get('orders', id));
  }
});

function productFields(body = {}) {
  const { category, price, connection, inStock, systems } = body;
  const name = clean(body.name);
  const specs = clean(body.specs);
  if (!name || name.length > 80 || !specs || specs.length > 180 || !categories.includes(category)
      || !connections.includes(connection) || typeof inStock !== 'boolean' || !Number.isInteger(price)
      || price < 1 || price > 1000000 || !Array.isArray(systems) || systems.length === 0
      || systems.some(system => !platforms.includes(system))) return null;
  return { name, specs, category, price, connection, inStock, systems: [...new Set(systems)] };
}

app.post('/api/products', signInRequired, adminRequired, async (request, response) => {
  const fields = productFields(request.body);
  if (!fields) return reject(response, 400, 'Enter valid product details and at least one operating system.');
  response.status(201).json(await store.create('products', { id: randomUUID(), ...fields }));
});

app.put('/api/products/:id', signInRequired, adminRequired, async (request, response) => {
  const fields = productFields(request.body);
  if (!fields) return reject(response, 400, 'Enter valid product details and at least one operating system.');
  const product = await store.update('products', request.params.id, fields);
  if (!product) return reject(response, 404, 'Product not found.');
  response.json(product);
});

app.use('/api', (request, response) => reject(response, 404, 'API route not found.'));
const site = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
if (existsSync(resolve(site, 'index.html'))) app.use(express.static(site));
app.use((error, request, response, next) => {
  if (response.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return reject(response, 400, 'Invalid JSON.');
  if (error.status === 413) return reject(response, 413, 'Request is too large.');
  console.error(error);
  reject(response, 500, 'Something went wrong. Try again.');
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`KitPrism API on http://localhost:${port} (${uri ? 'MongoDB' : 'in-memory demo'})`));
