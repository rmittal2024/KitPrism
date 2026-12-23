import { useState } from 'react';
import { money } from './api.js';

//->
function compatibility(product, system, availableConnections) {
  if (!product.systems.includes(system)) return product.name + ' does not list support for ' + system + '.';
  if (product.connection !== 'None' && !availableConnections.includes(product.connection)) {
    return product.name + ' requires ' + product.connection + '.';
  }
  return '';
}

export default function KitBuilder({ products, config, onAddKit }) {
  //->
  const [system, setSystem] = useState(config.platforms[0]);
  const [ports, setPorts] = useState(['USB-A', 'Bluetooth']);
  const [budget, setBudget] = useState('3500');
  const [wishlist, setWishlist] = useState(['Mouse', 'Keyboard', 'Laptop Stand']);
  const [kit, setKit] = useState({});
  const [message, setMessage] = useState('');

  const activeProducts = Object.values(kit).map(id => products.find(product => product.id === id)).filter(Boolean);
  const issues = activeProducts.map(product => compatibility(product, system, ports)
    || (!product.inStock ? product.name + ' is out of stock.' : '')).filter(Boolean);
    // ->
  const total = activeProducts.reduce((sum, product) => sum + product.price, 0);
  const validBudget = Number.isFinite(Number(budget)) && Number(budget) > 0;
  const overBudget = validBudget && total > Number(budget);

  // -> 
  function recommend() {
    const picks = {};
    const unavailable = [];
    if (!validBudget || !wishlist.length) {
      setMessage('Enter a budget and choose at least one accessory category.');
      return;
    }
    for (const category of wishlist) {
      const candidates = products.filter(product => product.category === category && product.inStock && !compatibility(product, system, ports))
        .sort((a, b) => a.price - b.price);
      if (candidates.length) picks[category] = candidates[0].id;
      else unavailable.push(category);
    }
    setKit(picks);
    setMessage(unavailable.length ? 'No compatible in-stock options for ' + unavailable.join(', ') + '.' : 'Selected the lowest-priced compatible option in each requested category.');
  }

  return (
    <section className="section">
      <div className="section-title"><h1>Smart Kit Builder</h1><p>Check compatibility with your setup and keep your accessories within budget.</p></div>
      <div className="builder-layout">
        <div className="panel form-stack">
          <h2>Your setup</h2>
          <label>Operating system<select value={system} onChange={event => { setSystem(event.target.value); setMessage(''); }}>
            {config.platforms.map(item => <option key={item}>{item}</option>)}
          </select></label>
          <fieldset><legend>Connections you have</legend>
            <div className="checkboxes">{config.connections.filter(item => item !== 'None').map(item =>
              <label key={item}><input type="checkbox" checked={ports.includes(item)}
                onChange={event => { setPorts(event.target.checked ? [...ports, item] : ports.filter(port => port !== item)); setMessage(''); }} />{item}</label>)}</div>
          </fieldset>
          <label>Budget (₹)<input type="number" min="1" max="1000000" value={budget} onChange={event => { setBudget(event.target.value); setMessage(''); }} /></label>
          <fieldset><legend>Categories to recommend</legend>
            <div className="checkboxes">{config.categories.map(item => <label key={item}><input type="checkbox"
              checked={wishlist.includes(item)} onChange={event => {
                setWishlist(event.target.checked ? [...wishlist, item] : wishlist.filter(category => category !== item)); setMessage('');
              }} />{item}</label>)}</div>
          </fieldset>
          {/* -> */}
          <button className="primary" onClick={recommend}>Recommend a kit</button>
        </div>
        <div className="panel form-stack">
          <h2>Your kit</h2>
          {config.categories.map(category => <label key={category}>{category}
            <select value={kit[category] || ''} onChange={event => { setKit({ ...kit, [category]: event.target.value }); setMessage(''); }}>
              <option value="">None selected</option>
              {products.filter(product => product.category === category).map(product =>
                <option key={product.id} value={product.id}>{product.name} · {money(product.price)}</option>)}
            </select></label>)}
          {message && <p className="hint" role="status">{message}</p>}
          {/*  */}
          {!!issues.length && <ul className="validation">{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
          {!!activeProducts.length && !issues.length && <p className="stock">✓ Compatible with your selected setup</p>}
          <div className="kit-total"><span>Kit total</span><strong>{money(total)}</strong></div>
          {overBudget && <p className="validation">Over budget by {money(total - Number(budget))}.</p>}
          
          <button className="primary" disabled={!activeProducts.length || !!issues.length || overBudget || !validBudget}
            onClick={() => onAddKit(activeProducts)}>Add kit to cart</button>
        </div>
      </div>
    </section>
  );
}
