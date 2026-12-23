export const categories = ['Mouse', 'Keyboard', 'Laptop Stand', 'Headset', 'USB-C Hub'];
export const platforms = ['Windows', 'macOS', 'ChromeOS'];
export const connections = ['Bluetooth', 'USB-A', 'USB-C', '3.5 mm', 'None'];

export const products = [
  ['wireless-mouse', 'Wireless Mouse', 'Mouse', 699, 'USB-A', '1600 DPI · USB receiver', true, platforms],
  ['mechanical-keyboard', 'Mechanical Keyboard', 'Keyboard', 1499, 'USB-A', 'Wired · Blue switches', true, ['Windows', 'macOS']],
  ['laptop-stand', 'Laptop Stand', 'Laptop Stand', 899, 'None', 'Aluminium · 11–16 inch laptops', true, platforms],
  ['gaming-headset', 'Gaming Headset', 'Headset', 1999, '3.5 mm', 'Over-ear · Boom microphone', false, platforms],
  ['usb-c-hub', 'USB-C Hub', 'USB-C Hub', 1299, 'USB-C', '4 ports · USB-A and HDMI', true, platforms],
  ['travel-mouse', 'Travel Mouse', 'Mouse', 1099, 'Bluetooth', 'Silent clicks · Rechargeable', true, platforms],
  ['compact-keyboard', 'Compact Keyboard', 'Keyboard', 1799, 'Bluetooth', '75% layout · Rechargeable', true, platforms],
  ['meeting-headset', 'Meeting Headset', 'Headset', 1299, 'USB-C', 'In-line mute · Boom microphone', true, ['Windows', 'macOS']],
  ['foldable-stand', 'Foldable Stand', 'Laptop Stand', 599, 'None', 'Adjustable · 10–15 inch laptops', true, platforms],
  ['travel-hub', 'Travel Hub', 'USB-C Hub', 1899, 'USB-C', '6 ports · HDMI and SD reader', true, ['Windows', 'macOS']],
].map(([id, name, category, price, connection, specs, inStock, systems]) => ({
  id, name, category, price, connection, specs, inStock, systems,
}));
