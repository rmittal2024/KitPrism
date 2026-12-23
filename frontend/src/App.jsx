import { useEffect, useRef, useState } from 'react';
import { api, readCart } from './api.js';
import { Cart, Catalog, Compare } from './Shop.jsx';
import KitBuilder from './KitBuilder.jsx';
import Account, { Admin } from './Account.jsx';

const pages = ['home', 'products', 'build-kit', 'compare', 'cart', 'account', 'admin'];
function getPage() {
  const page = location.hash.slice(1);
  return pages.includes(page) ? page : 'home';
}

function Navbar({ user, count, compareCount, page }) {
  const link = (id, label) => (
    <a href={'#' + id} aria-current={page === id ? 'page' : undefined}>
      {label}
    </a>
  );

  return (
    <header className="header">
      <nav className="nav container" aria-label="Main navigation">
        <a className="brand" href="#home">
          <img className="brand-logo" src="/kitprism-logo.png" alt="" />
          Kit<span>Prism</span>
        </a>

        <div className="nav-links">
          {link('home', 'Home')}
          {link('products', 'Products')}
          {link('build-kit', 'Build Kit')}
          {link('compare', 'Compare' + (compareCount ? ' (' + compareCount + ')' : ''))}
        </div>

        <div className="nav-actions">
          {link('account', user ? 'Account' : 'Sign in')}
          <a className="nav-cart" href="#cart" aria-current={page === 'cart' ? 'page' : undefined}>
            Cart <span>{count}</span>
          </a>
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  return <section className="hero">
    <div className="hero-ring" aria-hidden="true" />
    <div className="hero-content">
      <span className="hero-label">SMART TECH SHOPPING</span>
      <h1>Shop Smarter.<br />Build Better.</h1>
      <p>Discover compatible accessories and build your perfect tech setup.</p>
      <div className="hero-actions">
        <a className="hero-primary" href="#products">Explore products</a>
        <a className="hero-secondary" href="#build-kit">Build your kit</a>
      </div>
    </div>
  </section>;
}

export default function App() {
  const [page, setPage] = useState(getPage);
  const [products, setProducts] = useState([]);
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(readCart);
  const [selection, setSelection] = useState([]);
  const [notice, setNotice] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [saving, setSaving] = useState(false);
  const checkout = useRef(null);
  const noticeTimer = useRef(null);
  const compareIds = selection.filter(Boolean);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    function hashChanged() {
      setPage(getPage());
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', hashChanged);
    return () => window.removeEventListener('hashchange', hashChanged);
  }, []);

  useEffect(() => {
    Promise.all([api('/products'), api('/config')]).then(([items, settings]) => {
      setProducts(items);
      setConfig(settings);
    }).catch(error => setLoadError(error.message));
    api('/me').then(setUser).catch(error => {
      if (error.status !== 401) notify(error.message, true);
    });
    return () => clearTimeout(noticeTimer.current);
  }, []);

  useEffect(() => {
    try { localStorage.setItem('kitprism-cart', JSON.stringify(cart)); } catch { /* Cart remains in memory. */ }
  }, [cart]);

  function navigate(next) {
    location.hash = next;
  }

  function notify(message, error = false) {
    clearTimeout(noticeTimer.current);
    setNotice({ message, error });
    noticeTimer.current = setTimeout(() => setNotice(null), 4300);
  }
// ADD->
  function addProducts(items) {
    if (ordering) return;
    setCart(current => {
      const entries = new Map(current.map(item => [item.id, item.quantity]));
      for (const item of items) entries.set(item.id, Math.min(10, (entries.get(item.id) || 0) + 1));
      return [...entries].map(([id, quantity]) => ({ id, quantity }));
    });
    notify(items.length === 1 ? items[0].name + ' added to your cart.' : 'Kit added to your cart.');
  }

  function changeQuantity(id, quantity) {
    setCart(current => current.flatMap(item => {
      if (item.id !== id) return [item];
      return quantity ? [{ id, quantity }] : [];
    }));
  }
// ->
  function toggleCompare(id) {
    if (compareIds.includes(id)) {
      setSelection(selection.map(item => item === id ? '' : item));
    } else if (compareIds.length < 3) {
      const slot = [0, 1, 2].find(index => !selection[index]);
      setSelection([0, 1, 2].map(index => index === slot ? id : selection[index] || ''));
      notify('Added to comparison.');
    } else {
      notify('Compare up to three products at a time.');
    }
  }

  async function toggleSave(id) {
    if (!user) {
      notify('Sign in to save accessories.');
      navigate('account');
      return;
    }
    setSaving(true);
    const saved = user.wishlist.includes(id);
    const ids = saved ? user.wishlist.filter(item => item !== id) : [...user.wishlist, id];
    try {
      setUser(await api('/me/wishlist', { method: 'PUT', body: { ids } }));
      notify(saved ? 'Removed from your wishlist.' : 'Saved to your wishlist.');
    } catch (error) {
      notify(error.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function login(mode, fields) {
    const account = await api('/auth/' + mode, { method: 'POST', body: fields });
    setUser(account);
    notify('Signed in as ' + account.name + '.');
  }

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
      checkout.current = null;
      notify('Signed out.');
    } catch (error) {
      notify(error.message, true);
    }
  }

  async function order() {
    const signature = JSON.stringify([user.email, cart]);
    if (checkout.current?.signature !== signature) {
      checkout.current = { signature, requestId: crypto.randomUUID() };
    }
    setOrdering(true);
    try {
      await api('/orders', { method: 'POST', body: { items: cart, requestId: checkout.current.requestId } });
      checkout.current = null;
      setCart([]);
      navigate('account');
      notify('Demo order placed.');
    } catch (error) {
      notify(error.message, true);
    } finally {
      setOrdering(false);
    }
  }

  const add = product => addProducts([product]);
  const shop = config && <Catalog products={products} config={config} onAdd={add} onCompare={toggleCompare}
    selection={compareIds} wishlist={user?.wishlist || []} onSave={toggleSave} saving={saving} />;
  let content;
  if (page === 'home') content = <><Hero />{shop}</>;
  if (page === 'products') content = shop;
  if (page === 'build-kit' && config) content = <KitBuilder products={products} config={config} onAddKit={items => { addProducts(items); navigate('cart'); }} />;
  if (page === 'compare') content = <Compare products={products} selected={selection} navigate={navigate}
    onChange={(slot, id) => setSelection([0, 1, 2].map(index => index === slot ? id : selection[index] || ''))} />;
  if (page === 'cart') content = <Cart products={products} entries={cart} onQuantity={changeQuantity}
    onClear={() => setCart([])} onOrder={order} ordering={ordering} user={user} navigate={navigate} />;
  if (page === 'account') content = <Account key={user?.email || 'guest'} user={user} products={products}
    onLogin={login} onLogout={logout} onAdd={add} onSave={toggleSave} saving={saving} navigate={navigate} />;
  if (page === 'admin' && config) content = user?.role === 'admin'
    ? <Admin products={products} config={config} onProduct={product => setProducts(items => items.some(item => item.id === product.id)
      ? items.map(item => item.id === product.id ? product : item) : [...items, product])} />
    : <section className="section"><h1>Admin access required</h1><a href="#account">Go to your account</a></section>;

  return <>
    <Navbar page={page} user={user} count={count} compareCount={compareIds.length} />
    <main className="container" id="main">
      {config || page === 'home' ? content : null}
      {!config && <div className="section">
        {loadError ? <div className="empty" role="alert"><p>{loadError}</p><button className="secondary" onClick={() => location.reload()}>Retry</button></div>
          : <p className="hint" role="status">Loading KitPrism…</p>}
      </div>}
    </main>
    <footer><div className="container footer-inner"><div><strong>KitPrism</strong><span>Shop Smarter. Build Better.</span></div><span>© 2026 KitPrism</span></div></footer>
    {notice && <div className={'toast' + (notice.error ? ' toast-error' : '')} role={notice.error ? 'alert' : 'status'}>
      <span>{notice.message}</span><button onClick={() => setNotice(null)} aria-label="Dismiss notification">×</button>
    </div>}
  </>;
}
