import mongoose from 'mongoose';
import { products } from './catalog.js';

const collections = {
  products: new mongoose.Schema({
    name: String, category: String, price: Number, connection: String,
    specs: String, inStock: Boolean, systems: [String],
  }),
  accounts: new mongoose.Schema({
    name: String, email: String, passwordHash: String, role: String, wishlist: [String],
  }),
  sessions: new mongoose.Schema({ accountId: String, expiresAt: Date }),
  orders: new mongoose.Schema({
    accountId: String, items: [{ _id: false, id: String, name: String, price: Number, quantity: Number }],
    total: Number, createdAt: Date,
  }),
};

export async function createStore(uri) {
  if (!uri) {
    const data = Object.fromEntries(Object.keys(collections).map(key => [key, new Map()]));
    return {
      async list(key, filter = {}) {
        return [...data[key].values()].filter(row =>
          Object.entries(filter).every(([field, value]) => row[field] === value));
      },
      async get(key, id) { return data[key].get(id) ?? null; },
      async create(key, row) {
        if (data[key].has(row.id)) throw Object.assign(new Error('Duplicate entry'), { code: 11000 });
        data[key].set(row.id, row);
        return row;
      },
      async update(key, id, changes) {
        const row = data[key].get(id);
        if (!row) return null;
        Object.assign(row, changes);
        return row;
      },
      async remove(key, id) { data[key].delete(id); },
    };
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  collections.sessions.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const models = Object.fromEntries(Object.entries(collections).map(([key, schema]) => {
    schema.add({ _id: String });
    schema.set('versionKey', false);
    return [key, mongoose.model(key, schema, key)];
  }));
  const publicRow = row => {
    if (!row) return null;
    const { _id, ...fields } = row;
    return { id: _id, ...fields };
  };

  return {
    async list(key, filter) { return (await models[key].find(filter).lean()).map(publicRow); },
    async get(key, id) { return publicRow(await models[key].findById(id).lean()); },
    async create(key, { id, ...fields }) {
      return publicRow((await models[key].create({ _id: id, ...fields })).toObject());
    },
    async update(key, id, changes) {
      return publicRow(await models[key].findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after' }).lean());
    },
    async remove(key, id) { await models[key].findByIdAndDelete(id); },
  };
}

export async function seedCatalog(store) {
  for (const product of products) {
    if (await store.get('products', product.id)) continue;
    try {
      await store.create('products', { ...product });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
}
