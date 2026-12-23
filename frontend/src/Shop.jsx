import { useState } from 'react';
import { money } from './api.js';

const symbols = { Mouse: '🖱️', Keyboard: '⌨️', 'Laptop Stand': '💻', Headset: '🎧', 'USB-C Hub': '🔌' };

export function ProductArt({ category }) {
  return <div className="product-art" data-category={category} aria-hidden="true">{symbols[category]}</div>;
}

export function ProductCard({ product, onAdd, onCompare, comparing, saved, onSave, saving }) {
  return (
    <article className="product-card">
      <ProductArt category={product.category} />
      <div className="product-content">
        <span className="category">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="spec">{product.specs}</p>
        <div className="product-meta">
          <strong>{money(product.price)}</strong>
          <span className={product.inStock ? 'stock' : 'stock unavailable'}>{product.inStock ? 'In stock' : 'Out of stock'}</span>
        </div>
        {/*  */}
        <button className="primary full" disabled={!product.inStock} onClick={() => onAdd(product)}>Add to cart</button>
        <div className="product-actions">
          {/*  */}
          <button className="text-button" aria-pressed={comparing} onClick={() => onCompare(product.id)}>
            {comparing ? '✓ Comparing' : 'Compare'}
          </button>
          {/*  */}
          <button className="text-button" aria-pressed={saved} disabled={saving}
            aria-label={saved ? 'Remove ' + product.name + ' from wishlist' : 'Save ' + product.name}
            onClick={() => onSave(product.id)}>{saved ? '♥ Saved' : '♡ Save'}</button>
        </div>
      </div>
    </article>
  );
}
//->SE
export function Catalog({ products, config, ...actions }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const search = query.trim().toLowerCase();
  const visible = products.filter(product => (!category || product.category === category)
    && [product.name, product.specs, product.category, product.connection].some(value => value.toLowerCase().includes(search)));
  if (sort === 'low') visible.sort((a, b) => a.price - b.price);
  if (sort === 'high') visible.sort((a, b) => b.price - a.price);

  return (
    <section className="section" id="products" tabIndex={-1}>
      <div className="section-title">
        <h2>Explore Our Products</h2>
        <p>Find the right accessories for your setup.</p>
      </div>
      <div className="filters">
        <label>Search<input type="search" placeholder="Search accessories…" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <label>Category<select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>
          {config.categories.map(item => <option key={item}>{item}</option>)}
        </select></label>
        <label>Sort by<select value={sort} onChange={event => setSort(event.target.value)}>
          <option value="">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option>
        </select></label>
      </div>
      {visible.length ? <div className="product-grid">
        {visible.map(product => <ProductCard key={product.id} product={product} {...actions}
          saved={actions.wishlist.includes(product.id)} comparing={actions.selection.includes(product.id)} />)}
      </div> : <p className="empty">No accessories match your filters.</p>}
    </section>
  );
}

export function Cart({ products, entries, onQuantity, onClear, onOrder, ordering, user, navigate }) {
  const items = entries.map(entry => ({ ...entry, product: products.find(product => product.id === entry.id) }));
  const total = items.reduce((sum, { product, quantity }) => sum + (product?.price ?? 0) * quantity, 0);
  const unavailable = items.some(item => !item.product?.inStock);
  return (
    <section className="section">
      <div className="section-title"><h1>Your cart</h1></div>
      {!items.length ? <div className="empty"><p>Your cart is empty.</p><button className="primary" onClick={() => navigate('products')}>Browse products</button></div> :
        <div className="cart-layout">
          <div className="panel">
            {items.map(({ id, quantity, product }) => <div className="cart-item" key={id}>
              <div><strong>{product?.name || 'Unavailable product'}</strong><p>{product?.inStock ? money(product.price) + ' each' : 'Unavailable'}</p></div>
              <div className="quantity">
                {/*  */}
                <button disabled={ordering || quantity === 1} onClick={() => onQuantity(id, quantity - 1)} aria-label={'Decrease ' + (product?.name || id)}>−</button>
                <span>{quantity}</span>
                <button disabled={ordering || quantity === 10} onClick={() => onQuantity(id, quantity + 1)} aria-label={'Increase ' + (product?.name || id)}>+</button>
              </div>
              <button className="text-button" disabled={ordering} onClick={() => onQuantity(id, 0)}>Remove</button>
            </div>)}
            <button className="text-button clear" disabled={ordering} onClick={onClear}>Clear cart</button>
          </div>
          <aside className="panel order-summary">
            <h2>Order summary</h2>
            <div><span>Total</span><strong>{money(total)}</strong></div>
            <p>Demo checkout. No payment is collected.</p>
            {unavailable && <p>Remove unavailable products before checkout.</p>}
            {user
              ? <button className="primary full" disabled={ordering || unavailable} onClick={onOrder}>{ordering ? 'Placing order…' : 'Place demo order'}</button>
              : <button className="primary full" onClick={() => navigate('account')}>Sign in to order</button>}
          </aside>
        </div>}
    </section>
  );
}
// 2->
export function Compare({ products, onChange, selected, navigate }) {
  const compared = selected.map(id => products.find(product => product.id === id)).filter(Boolean);
  const fields = [
    ['Price', product => money(product.price)],
    ['Category', product => product.category],
    ['Connection', product => product.connection === 'None' ? 'No connection required' : product.connection],
    ['Operating systems', product => product.systems.join(', ')],
    ['Specs', product => product.specs],
    ['Availability', product => product.inStock ? 'In stock' : 'Out of stock'],
  ];
  return (
    <section className="section">
      <div className="section-title"><h1>Compare products</h1><p>Compare up to three accessories side by side.</p></div>
      <div className="compare-pickers">
        {[0, 1, 2].map(index => <label key={index}>Product {index + 1}
          <select value={selected[index] || ''} onChange={event => onChange(index, event.target.value)}>
            <option value="">Choose a product</option>
            {products.filter(product => !selected.includes(product.id) || product.id === selected[index])
              .map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select></label>)}
      </div>  
      {/*  */}
      {compared.length ? <div className="panel table-wrap"><table>
        <thead><tr><th scope="col">Specification</th>{compared.map(product => <th scope="col" key={product.id}>{product.name}</th>)}</tr></thead>
        <tbody>{fields.map(([label, value]) => <tr key={label}><th scope="row">{label}</th>
          {compared.map(product => <td key={product.id}>{value(product)}</td>)}</tr>)}</tbody>
      </table></div> : <div className="empty"><p>Choose products above or select Compare on a product card.</p>
        <button className="secondary" onClick={() => navigate('products')}>Browse products</button></div>}
    </section>
  );
}
