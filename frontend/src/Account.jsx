import { useEffect, useState } from 'react';
import { api, money } from './api.js';

export default function Account({ user, products, onLogin, onLogout, onAdd, onSave, saving, navigate }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    if (!user?.email) return;
    let active = true;
    api('/orders').then(data => { if (active) setOrders(data); })
      .catch(problem => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [user?.email]);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      await onLogin(register ? 'register' : 'login', fields);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  if (!user) return (
    <section className="section account-form">
      <div className="section-title"><h1>{register ? 'Create an account' : 'Sign in'}</h1><p>Save favourite accessories and view demo orders.</p></div>
      <form className="panel form-stack" onSubmit={submit}>
        {/*  */}
        {register && <label>Name<input name="name" autoComplete="name" required maxLength={60} /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
          minLength={register ? 8 : undefined} required /></label>
        {error && <p className="validation" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="text-button" onClick={() => { setRegister(!register); setError(''); }}>
          {register ? 'Already have an account? Sign in' : 'New to KitPrism? Create an account'}
        </button>
        {/*  */}
      </form>
    </section>
  );
// ->
  const saved = products.filter(product => user.wishlist.includes(product.id));
  return (
    <section className="section">
      <div className="section-title account-heading">
        <div><h1>Hi, {user.name}</h1><p>{user.email}</p></div>
        <div className="button-row">
          {user.role === 'admin' && <button className="primary" onClick={() => navigate('admin')}>Manage products</button>}
          <button className="secondary" onClick={onLogout}>Sign out</button>
        </div>
      </div>
      <div className="account-layout">
        <section className="panel">
          <h2>Wishlist</h2>
          {saved.length ? saved.map(product => <div className="wishlist-item" key={product.id}>
            <div><strong>{product.name}</strong><p>{money(product.price)}</p></div>
            <div className="button-row">
              <button className="text-button" disabled={saving} onClick={() => onSave(product.id)}>Remove</button>
              <button className="secondary" disabled={!product.inStock} onClick={() => onAdd(product)}>Add to cart</button>
            </div>
          </div>) : <p className="hint">Your saved products will appear here.</p>}
        </section>
        <section className="panel">
          <h2>Demo orders</h2>
          {error ? <p role="alert" className="validation">{error}</p>
            : orders === null ? <p className="hint">Loading orders…</p>
            : orders.length ? orders.map(order => <article className="order" key={order.id}>
              <div><strong>Order #{order.id.slice(-8).toUpperCase()}</strong><strong>{money(order.total)}</strong></div>
              <p>{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              <ul>{order.items.map(item => <li key={item.id}>{item.quantity} × {item.name}</li>)}</ul>
            </article>) : <p className="hint">You haven’t placed an order yet.</p>}
        </section>
      </div>
    </section>
  );
}

export function Admin({ config, products, onProduct }) {
  const initial = {
    name: '', specs: '', price: '', category: config.categories[0],
    connection: config.connections[0], inStock: true, systems: [...config.platforms],
  };
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const field = (name, value) => setForm(current => ({ ...current, [name]: value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const product = await api(form.id ? '/products/' + form.id : '/products', {
        method: form.id ? 'PUT' : 'POST', body: { ...form, price: Number(form.price) },
      });
      onProduct(product);
      setForm(initial);
      setStatus(product.name + ' saved.');
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <div className="section-title"><h1>Manage products</h1><p>Add accessories and update product specifications or availability.</p></div>
      <div className="builder-layout">
        <div className="panel">
          <h2>Catalog</h2>
          {products.map(product => <div className="wishlist-item" key={product.id}>
            <div><strong>{product.name}</strong><p>{money(product.price)} · {product.inStock ? 'In stock' : 'Out of stock'}</p></div>
            <button className="text-button" disabled={busy} onClick={() => { setForm(product); setStatus(''); setError(''); }}>Edit</button>
          </div>)}
        </div>
        <form className="panel form-stack" onSubmit={submit}>
          <h2>{form.id ? 'Edit product' : 'Add product'}</h2>
          <label>Product name<input value={form.name} required maxLength={80} onChange={event => field('name', event.target.value)} /></label>
          <label>Specifications<input value={form.specs} required maxLength={180} onChange={event => field('specs', event.target.value)} /></label>
          <label>Price (₹)<input type="number" min="1" max="1000000" required value={form.price} onChange={event => field('price', event.target.value)} /></label>
          <label>Category<select value={form.category} onChange={event => field('category', event.target.value)}>
            {config.categories.map(category => <option key={category}>{category}</option>)}
          </select></label>
          <label>Connection<select value={form.connection} onChange={event => field('connection', event.target.value)}>
            {config.connections.map(connection => <option key={connection}>{connection}</option>)}
          </select></label>
          <fieldset><legend>Operating systems</legend><div className="checkboxes">
            {config.platforms.map(platform => <label key={platform}><input type="checkbox" checked={form.systems.includes(platform)}
              onChange={event => field('systems', event.target.checked
                ? [...form.systems, platform] : form.systems.filter(system => system !== platform))} />{platform}</label>)}
          </div></fieldset>
          <label className="inline-check"><input type="checkbox" checked={form.inStock} onChange={event => field('inStock', event.target.checked)} />In stock</label>
          {error && <p className="validation" role="alert">{error}</p>}
          {status && <p className="stock" role="status">{status}</p>}
          <div className="button-row">
            <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
            {form.id && <button type="button" className="secondary" disabled={busy} onClick={() => { setForm(initial); setError(''); }}>Cancel edit</button>}
          </div>
        </form>
      </div>
    </section>
  );
}
