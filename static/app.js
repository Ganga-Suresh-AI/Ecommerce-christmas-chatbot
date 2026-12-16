const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const categoryImages = {
  'Laptops & Computing': 'photo-1496181133206-80ce9b88a853',
  'Smartphones & Tablets': 'photo-1511707171634-5f897ff02aa9',
  'Audio & Wearables': 'photo-1505740420928-5e560c06d30e',
  'Home & Kitchen Appliances': 'photo-1556911220-e15b29be8c8f',
  'Smart Home & Accessories': 'photo-1550009158-9ebf69173e03',
  'Fitness & Lifestyle': 'photo-1544367567-0f2fcb009e0b'
};
const categoryShort = {
  'Laptops & Computing': 'For the tech lover', 'Smartphones & Tablets': 'Little things, big joy',
  'Audio & Wearables': 'Turn up the merry', 'Home & Kitchen Appliances': 'Cosy starts here',
  'Smart Home & Accessories': 'Clever little comforts', 'Fitness & Lifestyle': 'A fresh-start feeling'
};
const state = { products: [], category: 'all', search: '', sort: 'featured', visible: 12, cart: readCart(), favorites: new Set() };
const byId = (id) => document.getElementById(id);
function readCart() { try { return JSON.parse(localStorage.getItem('holly-pine-cart') || '{}'); } catch { return {}; } }
function saveCart() { localStorage.setItem('holly-pine-cart', JSON.stringify(state.cart)); }
function safe(value) { return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
function imageFor(category) { return `https://images.unsplash.com/${categoryImages[category] || categoryImages['Smart Home & Accessories']}?auto=format&fit=crop&w=700&q=80`; }
function productImage(product, index) {
  const imageId = categoryImages[product.Category] || categoryImages['Smart Home & Accessories'];
  const variants = ['photo-1496181133206-80ce9b88a853','photo-1511707171634-5f897ff02aa9','photo-1505740420928-5e560c06d30e','photo-1556911220-e15b29be8c8f','photo-1550009158-9ebf69173e03','photo-1544367567-0f2fcb009e0b'];
  const key = String(product.Product_ID || index).split('').reduce((n, c) => n + c.charCodeAt(0), 0);
  return `https://images.unsplash.com/${index < 6 ? imageId : variants[key % variants.length]}?auto=format&fit=crop&w=700&q=80`;
}
async function loadProducts() {
  try {
    const response = await fetch('/api/products');
    if (!response.ok) throw new Error('Could not load products');
    const data = await response.json(); state.products = data.products || [];
    byId('all-count').textContent = state.products.length.toLocaleString('en-IN');
    renderCategories(); renderTabs(); renderProducts();
    renderCart();
  } catch {
    byId('product-grid').innerHTML = '<div class="empty-state">We couldn’t fetch the Christmas collection just now. Please refresh and try again.</div>';
    byId('result-count').textContent = 'The collection is taking a little breather.';
  }
}
function categories() { return [...new Set(state.products.map((item) => item.Category).filter(Boolean))]; }
function renderCategories() {
  byId('category-grid').innerHTML = categories().map((category) => `<button class="category-card" data-category="${safe(category)}"><img loading="lazy" src="${imageFor(category)}" alt="${safe(category)} gift inspiration"><span>${safe(category)}<small>${safe(categoryShort[category] || 'A lovely little surprise')} <b>→</b></small></span></button>`).join('');
  byId('category-grid').querySelectorAll('.category-card').forEach((button) => button.addEventListener('click', () => selectCategory(button.dataset.category)));
}
function renderTabs() {
  const tabs = byId('category-tabs'); const allButton = tabs.querySelector('[data-filter="all"]');
  tabs.innerHTML = ''; tabs.appendChild(allButton);
  for (const category of categories()) {
    const button = document.createElement('button'); button.className = 'filter-chip'; button.dataset.filter = category;
    button.innerHTML = `${safe(category)} <span>${state.products.filter((item) => item.Category === category).length}</span>`; tabs.appendChild(button);
  }
  tabs.querySelectorAll('.filter-chip').forEach((button) => button.addEventListener('click', () => selectCategory(button.dataset.filter)));
}
function selectCategory(category) {
  state.category = category; state.visible = 12; byId('shop').scrollIntoView({ behavior: 'smooth' }); renderProducts();
  document.querySelectorAll('.filter-chip').forEach((button) => button.classList.toggle('selected', button.dataset.filter === category));
}
function filteredProducts() {
  const products = state.products.filter((product) => {
    const matchesCategory = state.category === 'all' || product.Category === state.category;
    const text = `${product.Product_Name} ${product.Brand} ${product.Category} ${product.Key_Specifications}`.toLowerCase();
    return matchesCategory && text.includes(state.search.toLowerCase());
  });
  if (state.sort === 'price-low') products.sort((a, b) => a.Offer_Price_INR - b.Offer_Price_INR);
  if (state.sort === 'price-high') products.sort((a, b) => b.Offer_Price_INR - a.Offer_Price_INR);
  if (state.sort === 'rating') products.sort((a, b) => b.Rating - a.Rating);
  if (state.sort === 'discount') products.sort((a, b) => b.Discount_Pct - a.Discount_Pct);
  return products;
}
function renderProducts() {
  const products = filteredProducts();
  byId('result-count').textContent = `${products.length.toLocaleString('en-IN')} lovely ${products.length === 1 ? 'find' : 'finds'}${state.category === 'all' ? '' : ` in ${state.category}`}`;
  byId('product-grid').innerHTML = products.slice(0, state.visible).map((product) => {
    const id = String(product.Product_ID); const out = String(product.Stock_Status || '').toLowerCase().includes('out');
    const low = String(product.Stock_Status || '').toLowerCase().includes('low'); const discount = Math.round(Number(product.Discount_Pct || 0) * 100);
    const liked = state.favorites.has(id);
    return `<article class="product-card"><div class="product-image-wrap"><img loading="lazy" src="${productImage(product, state.products.indexOf(product))}" alt="${safe(product.Product_Name)}"><span class="sale-pill">${discount}% OFF</span><button class="wish-button ${liked ? 'liked' : ''}" data-favorite="${safe(id)}" aria-label="${liked ? 'Remove from' : 'Add to'} wishlist">${liked ? '♥' : '♡'}</button></div><div class="product-info"><div class="product-category">${safe(product.Category)} · ${safe(product.Brand)}</div><h3 class="product-name" title="${safe(product.Product_Name)}">${safe(product.Product_Name)}</h3><div class="product-rating"><span class="stars">★★★★★</span><strong>${Number(product.Rating || 0).toFixed(1)}</strong><span class="review-count">(${Number(product.Review_Count || 0).toLocaleString('en-IN')})</span></div><div class="price-row"><strong class="offer-price">${currency.format(Number(product.Offer_Price_INR || 0))}</strong><span class="mrp-price">${currency.format(Number(product.MRP_INR || 0))}</span><span class="saving-note">Save ${currency.format(Number(product.Savings_INR || 0))}</span></div><div class="stock-note ${out ? 'out' : low ? 'low' : ''}">${out ? '✕ Currently sold out' : low ? '⚡ Just a few left' : '✧ In stock · Ships for Christmas'}</div><button class="add-button" data-add="${safe(id)}" ${out ? 'disabled' : ''}>${out ? 'OUT OF STOCK' : 'ADD TO BAG  +'}</button></div></article>`;
  }).join('') || '<div class="empty-state">No gifts found — try another search or category.</div>';
  byId('load-more').style.display = products.length > state.visible ? 'inline-block' : 'none';
  byId('product-grid').querySelectorAll('[data-add]').forEach((button) => button.addEventListener('click', () => addToCart(button.dataset.add)));
  byId('product-grid').querySelectorAll('[data-favorite]').forEach((button) => button.addEventListener('click', () => toggleFavorite(button.dataset.favorite)));
}
function toggleFavorite(id) { state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id); renderProducts(); toast(state.favorites.has(id) ? 'Saved to your merry wishlist ♡' : 'Removed from your wishlist'); }
function addToCart(id) {
  const product = state.products.find((item) => String(item.Product_ID) === String(id));
  if (!product || String(product.Stock_Status).toLowerCase().includes('out')) return;
  state.cart[id] = (state.cart[id] || 0) + 1; saveCart(); renderCart(); toast('A little magic added to your bag ✨');
}
function cartEntries() { return Object.entries(state.cart).map(([id, quantity]) => ({ product: state.products.find((item) => String(item.Product_ID) === String(id)), quantity, id })).filter((item) => item.product); }
function renderCart() {
  const entries = cartEntries(); const count = entries.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = entries.reduce((sum, item) => sum + Number(item.product.Offer_Price_INR || 0) * item.quantity, 0);
  byId('cart-count').textContent = count; byId('drawer-count').textContent = `(${count})`; byId('cart-subtotal').textContent = currency.format(subtotal);
  byId('cart-items').innerHTML = entries.map(({ product, quantity, id }) => `<div class="cart-line"><img src="${productImage(product, state.products.indexOf(product))}" alt=""><div class="cart-line-info"><strong>${safe(product.Product_Name)}</strong><small>${safe(product.Brand)}</small><b>${currency.format(Number(product.Offer_Price_INR || 0))}</b></div><div class="quantity-control"><button data-quantity="${safe(id)}" data-change="-1" aria-label="Remove one">−</button><span>${quantity}</span><button data-quantity="${safe(id)}" data-change="1" aria-label="Add one">+</button></div></div>`).join('');
  byId('cart-empty').classList.toggle('show', count === 0); byId('cart-summary').classList.toggle('hidden', count === 0);
  byId('cart-items').querySelectorAll('[data-quantity]').forEach((button) => button.addEventListener('click', () => changeQuantity(button.dataset.quantity, Number(button.dataset.change))));
}
function changeQuantity(id, amount) { state.cart[id] = (state.cart[id] || 0) + amount; if (state.cart[id] <= 0) delete state.cart[id]; saveCart(); renderCart(); }
function openCart() { byId('cart-drawer').classList.add('open'); byId('drawer-scrim').classList.add('show'); byId('cart-drawer').setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
function closeCart() { byId('cart-drawer').classList.remove('open'); byId('drawer-scrim').classList.remove('show'); byId('cart-drawer').setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
let toastTimer;
function toast(message) { const element = byId('toast'); element.textContent = message; element.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('show'), 2300); }
function applySearch(value) { state.search = value.trim(); state.visible = 12; renderProducts(); }
byId('shop-search').addEventListener('input', (event) => { byId('header-search').value = event.target.value; applySearch(event.target.value); });
byId('header-search').addEventListener('input', (event) => { byId('shop-search').value = event.target.value; applySearch(event.target.value); });
byId('header-search').addEventListener('keydown', (event) => { if (event.key === 'Enter') byId('shop').scrollIntoView({ behavior: 'smooth' }); });
document.addEventListener('keydown', (event) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); byId('header-search').focus(); } if (event.key === 'Escape') { closeCart(); closeChat(); } });
byId('sort-select').addEventListener('change', (event) => { state.sort = event.target.value; renderProducts(); });
byId('load-more').addEventListener('click', () => { state.visible += 12; renderProducts(); });
document.querySelectorAll('[data-category-link]').forEach((link) => link.addEventListener('click', () => selectCategory(link.dataset.categoryLink)));
byId('cart-open').addEventListener('click', openCart); byId('cart-close').addEventListener('click', closeCart); byId('drawer-scrim').addEventListener('click', closeCart);
byId('continue-shopping').addEventListener('click', () => { closeCart(); byId('shop').scrollIntoView({ behavior: 'smooth' }); });
byId('checkout-button').addEventListener('click', () => byId('checkout-dialog').showModal());
byId('checkout-close').addEventListener('click', () => byId('checkout-dialog').close());
byId('checkout-form').addEventListener('submit', (event) => {
  event.preventDefault();
  state.cart = {}; saveCart(); renderCart(); byId('checkout-dialog').close(); closeCart(); event.target.reset();
  toast('Demo checkout complete — no payment was processed. Happy holidays! 🎁');
});
byId('account-button').addEventListener('click', () => toast('A little Holly & Pine account magic is coming soon ✨'));
byId('mobile-menu').addEventListener('click', () => document.querySelector('.main-nav').classList.toggle('open'));
document.querySelectorAll('.main-nav a').forEach((link) => link.addEventListener('click', () => document.querySelector('.main-nav').classList.remove('open')));
byId('newsletter-form').addEventListener('submit', (event) => { event.preventDefault(); toast('You’re on the nice list! Watch your inbox ✨'); event.target.reset(); });
function openChat() { byId('chat-widget').classList.add('open'); byId('chat-widget').setAttribute('aria-hidden', 'false'); byId('chat-input').focus(); }
function closeChat() { byId('chat-widget').classList.remove('open'); byId('chat-widget').setAttribute('aria-hidden', 'true'); }
byId('chat-launcher').addEventListener('click', openChat); byId('chat-close').addEventListener('click', closeChat);
function addMessage(text, kind) {
  const message = document.createElement('div'); message.className = `message ${kind === 'user' ? 'user-message' : 'bot-message'}`;
  if (kind !== 'user') { const avatar = document.createElement('span'); avatar.className = 'message-avatar'; avatar.textContent = '✳'; message.appendChild(avatar); }
  const body = document.createElement('div'); body.textContent = text; message.appendChild(body);
  const messages = byId('chat-messages'); messages.appendChild(message); messages.scrollTop = messages.scrollHeight;
}
async function sendChat(message) {
  const question = message.trim(); if (!question) return;
  document.querySelector('.quick-prompts')?.remove(); addMessage(question, 'user'); byId('chat-input').value = '';
  const messages = byId('chat-messages'); const typing = document.createElement('div'); typing.className = 'typing-indicator'; typing.textContent = 'Holly is finding the perfect thing…'; messages.appendChild(typing); messages.scrollTop = messages.scrollHeight;
  try {
    const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: question }) });
    const result = await response.json(); typing.remove(); addMessage(result.reply || result.error || 'I couldn’t find an answer just now.', 'bot');
  } catch { typing.remove(); addMessage('I can’t reach the festive assistant right now. Please check that the shop server is running and try again.', 'bot'); }
}
byId('chat-form').addEventListener('submit', (event) => { event.preventDefault(); sendChat(byId('chat-input').value); });
document.querySelectorAll('.quick-prompts button').forEach((button) => button.addEventListener('click', () => sendChat(button.textContent)));
renderCart(); loadProducts();
