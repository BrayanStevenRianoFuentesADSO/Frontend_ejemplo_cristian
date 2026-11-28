import { CONFIG } from './config.js';
import { api } from './api.js';
import { session } from './session.js';
import { demoApi } from './demo.js';

const root = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const demoRole = new URLSearchParams(location.search).get('demo');
const demo = ['cliente', 'admin'].includes(demoRole);
const client = demo ? demoApi : api;
const state = {
  auth: demo ? { id: '1', role: demoRole.toUpperCase(), email: 'valentina@ejemplo.com' } : null,
  route: 'inicio', authMode: 'login', categories: [], products: [], orders: [],
  cart: new Map(), search: '', category: '', sort: 'nombre', layout: 'grid',
  orderScope: demoRole === 'admin' ? 'all' : 'mine', loading: false, error: '', mobile: false,
};
let generation = 0;
let demoFilter = null;
const money = value => new Intl.NumberFormat(CONFIG.locale, { style: 'currency', currency: CONFIG.currency, maximumFractionDigits: 2 }).format(Number(value));
const number = value => new Intl.NumberFormat(CONFIG.locale).format(value);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isAdmin = () => state.auth?.role === 'ADMIN';
const cartCount = () => [...state.cart.values()].reduce((sum, line) => sum + line.quantity, 0);
const cartTotal = () => [...state.cart.values()].reduce((sum, line) => sum + Number(line.product.precio) * line.quantity, 0);

const paths = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z"/>',
  box: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 5v9l9 5 9-5V8M12 13v9M7 5.8l9 5"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 10 9 5 9-5M3 18l9 5 9-5"/>',
  order: '<path d="M6 3h12v19l-3-2-3 2-3-2-3 2V3Z M9 8h6M9 12h6M9 16h3"/>',
  cart: '<path d="M2 3h3l3 13h11l3-9H6M9 21h.01M18 21h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  logout: '<path d="M9 3H4v18h5M9 12h12m-4-4 4 4-4 4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 9M20 3v5h-5"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18M16 14h5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z"/><path d="m8 12 3 3 5-6"/>',
};
function icon(name, extra = '') { return `<svg class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.box}</svg>`; }
function brand() { return `<span class="brand-mark">n<span>•</span></span><span class="brand-word">nexo<span>PORTAL DE PEDIDOS</span></span>`; }
function notify(message, type = 'success') {
  const toast = document.createElement('div'); toast.className = `toast ${type}`; toast.textContent = message;
  document.querySelector('#toasts').append(toast); setTimeout(() => toast.remove(), 6500);
}
function errorBox(message) { return `<div class="error-box" role="alert">${esc(message)}</div>`; }
function empty(title, body, action = '') { return `<div class="empty">${icon('box')}<h3>${esc(title)}</h3><p>${esc(body)}</p>${action}</div>`; }
function setRoute(route) { location.hash = route; if (state.route === route) render(); }
function openDialog(content) {
  dialog.innerHTML = `<button class="icon-btn dialog-close" data-action="close-dialog" aria-label="Cerrar ventana">${icon('close')}</button>${content}`;
  if (!dialog.open) dialog.showModal();
}
function closeDialog() { if (dialog.open) dialog.close(); }
dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });

// Las ilustraciones son SVG locales; no representan fotos del catálogo.
function productArt(product, small = false) {
  const variant = Number(product.id) % 6;
  const arts = [
    '<rect x="32" y="48" width="96" height="66" rx="9"/><path d="M32 69h96M63 69v45M96 69v45"/><path d="M45 48v-7h70v7"/>',
    '<path d="M64 108h46M87 108V67M87 67l26-30M113 37l-28-9-26 25 27 15 27-31Z"/><path d="M43 115h80"/>',
    '<rect x="23" y="54" width="114" height="56" rx="8"/><path d="M36 68h8m9 0h8m9 0h8m9 0h8m9 0h8m9 0h4M36 81h8m9 0h8m9 0h8m9 0h8m9 0h8M53 95h54"/>',
    '<path d="M48 31h69v91H48zM58 31v91M70 54h30M70 65h25M70 96h10"/><path d="M44 42h12M44 59h12M44 76h12M44 93h12"/>',
    '<path d="M40 85V69a40 40 0 0 1 80 0v16M49 59a32 32 0 0 1 62 0"/><rect x="33" y="74" width="22" height="39" rx="10"/><rect x="105" y="74" width="22" height="39" rx="10"/>',
    '<path d="M65 30h30v17l11 15v53a9 9 0 0 1-9 9H63a9 9 0 0 1-9-9V62l11-15V30Z"/><path d="M65 39h30M55 73h50M65 99h30"/>',
  ];
  return `<div class="product-art tone-${variant} ${small ? 'small' : ''}"><span class="art-orbit"></span><svg viewBox="0 0 160 150" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${arts[variant]}</svg></div>`;
}

function authView() {
  const register = state.authMode === 'register';
  root.innerHTML = `<div class="auth-layout"><section class="auth-story"><a class="brand" href="#inicio">${brand()}</a><div class="auth-intro"><span class="eyebrow light">MENOS VUELTAS. MÁS CONEXIONES.</span><h1>Un espacio.<br>Todo conectado.</h1><p>Descubre el catálogo, organiza tus compras y encuentra cada pedido en su lugar.</p><div class="auth-visual"><div class="orbit one"></div><div class="orbit two"></div><div class="floating-card">${icon('box')}<span>Tu próximo pedido<br><strong>empieza aquí.</strong></span><span class="round-check">${icon('check')}</span></div><div class="mini-label">CATÁLOGO + PEDIDOS + EQUIPO</div></div></div><footer>Hecho para que comprar se sienta sencillo.</footer></section><main id="main" class="auth-panel"><div class="auth-form-wrap"><span class="eyebrow">BIENVENIDO A NEXO</span><h2>${register ? 'Hagamos espacio<br>para tu cuenta.' : 'Qué bueno<br>tenerte de vuelta.'}</h2><p class="muted">${register ? 'Crea tu cuenta y empieza a explorar el catálogo.' : 'Inicia sesión para continuar con tus pedidos.'}</p><div class="tabs"><button data-action="auth-mode" data-value="login" class="${!register ? 'active' : ''}">Iniciar sesión</button><button data-action="auth-mode" data-value="register" class="${register ? 'active' : ''}">Crear cuenta</button></div><form id="auth-form"><div data-form-error></div>${register ? '<label>Nombre completo<input name="nombre" autocomplete="name" placeholder="¿Cómo te llamas?" maxlength="150" required></label>' : ''}<label>Correo electrónico<input type="email" name="email" autocomplete="username" placeholder="tu@correo.com" maxlength="254" required></label><label>Contraseña<div class="password-field"><input id="password" type="password" name="password" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="${register ? 'Al menos 12 caracteres' : 'Tu contraseña'}" minlength="${register ? '12' : '1'}" maxlength="72" required><button type="button" data-action="toggle-password" aria-controls="password">Mostrar</button></div></label>${register ? '<p class="field-note">La cuenta se crea con acceso de cliente.</p>' : ''}<button class="button primary full" type="submit">${register ? 'Crear mi cuenta' : 'Entrar a mi espacio'}</button></form><p class="session-note">${icon('shield')}Tu sesión se mantiene en esta pestaña. Al recargar, vuelve a iniciar sesión.</p><a class="demo-link" href="?demo=cliente#inicio">Explorar una demostración de solo lectura</a></div><footer class="auth-footer">Nexo · Portal de pedidos<span>Simple por fuera. Conectado por dentro.</span></footer></main></div>`;
}

function navItem(route, name, symbol, count = '') { return `<a href="#${route}" class="nav-item ${state.route === route ? 'active' : ''}" ${state.route === route ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${name}</span>${count !== '' ? `<small>${count}</small>` : ''}</a>`; }
function shell(content) {
  const email = state.auth.email;
  const names = { inicio: 'Resumen', catalogo: 'Catálogo', categorias: 'Categorías', pedidos: 'Pedidos', carrito: 'Nuevo pedido' };
  root.innerHTML = `<div class="workspace ${state.mobile ? 'mobile-open' : ''}"><aside class="sidebar"><a class="brand" href="#inicio">${brand()}</a><div class="workspace-label"><span class="workspace-dot"></span>MI ESPACIO <span class="role-tag">${isAdmin() ? 'ADMIN' : 'CLIENTE'}</span></div><div class="nav-caption">PRINCIPAL</div><nav aria-label="Navegación principal">${navItem('inicio', 'Resumen', 'home')}${navItem('catalogo', 'Catálogo', 'box', state.products.length)}${navItem('categorias', 'Categorías', 'layers')}${navItem('pedidos', isAdmin() ? 'Pedidos' : 'Mis pedidos', 'order')}${navItem('carrito', 'Nuevo pedido', 'cart', cartCount() || '')}</nav><div class="sidebar-card">${icon('layers')}<h3>Todo empieza<br>con una buena elección.</h3><p>Explora productos y arma tu próximo pedido.</p><a href="#catalogo">Explorar catálogo</a></div><div class="sidebar-bottom"><div class="avatar">${esc(email.charAt(0).toUpperCase())}</div><div><strong>${isAdmin() ? 'Administrador' : 'Mi cuenta'}</strong><small title="${esc(email)}">${esc(email)}</small></div><button class="icon-btn" data-action="logout" aria-label="Cerrar sesión">${icon('logout')}</button></div></aside><div class="main-shell"><header class="topbar"><div class="breadcrumb"><button class="icon-btn mobile-menu" data-action="mobile-menu" aria-label="Abrir navegación">${icon('menu')}</button><span>Mi espacio</span><span class="crumb-slash">/</span><strong>${names[state.route]}</strong></div><div class="top-actions"><form id="lookup-form" class="quick-search">${icon('search')}<input name="id" type="number" min="1" step="1" placeholder="Buscar pedido por ID" aria-label="Buscar pedido por ID" required><button class="sr-only" type="submit">Buscar pedido</button></form><button class="cart-button" data-action="go-cart" aria-label="Abrir nuevo pedido">${icon('cart')}<span>${cartCount()}</span></button><span class="top-avatar">${esc(email.charAt(0).toUpperCase())}</span></div></header>${demo ? `<div class="demo-banner"><span>Vista de demostración · datos de ejemplo, sin conexión a la API</span><div><a href="?demo=${isAdmin() ? 'cliente' : 'admin'}#inicio">Ver como ${isAdmin() ? 'cliente' : 'administrador'}</a><a href="./">Conectar mi cuenta</a></div></div>` : ''}<main id="main" class="main-content" tabindex="-1">${content}</main><footer class="workspace-footer">Nexo · Un lugar para cada pedido.<span>Moneda de visualización: ${CONFIG.currency}</span></footer></div></div>`;
}

function heading(eyebrow, title, description, action = '') { return `<section class="page-heading"><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${description}</p></div>${action}</section>`; }
function productCard(product) {
  return `<article class="product-card"><button class="art-button" data-action="product-detail" data-id="${product.id}" aria-label="Ver ${esc(product.nombre)}">${productArt(product)}</button><div class="product-copy"><span class="product-category">${esc(product.categoriaNombre)}</span><h3><button data-action="product-detail" data-id="${product.id}">${esc(product.nombre)}</button></h3><div class="product-bottom"><strong>${money(product.precio)}</strong><button class="add-button" data-action="add-cart" data-id="${product.id}" aria-label="Agregar ${esc(product.nombre)} al pedido">${icon('plus')}</button></div></div></article>`;
}
function ordersTable(orders, compact = false) {
  if (!orders.length) return empty('Tu historia de pedidos empieza aquí.', 'Elige productos del catálogo para crear tu primer pedido.', '<a class="button secondary" href="#catalogo">Explorar catálogo</a>');
  return `<div class="table-scroll"><table><thead><tr><th>Pedido</th>${isAdmin() ? '<th>Cliente</th>' : ''}<th>Productos</th>${!compact ? '<th>Subtotal</th><th>Descuento</th>' : ''}<th>Total</th><th><span class="sr-only">Acción</span></th></tr></thead><tbody>${orders.map(o => `<tr><td><span class="order-id">${icon('order')}#${esc(o.id)}</span></td>${isAdmin() ? `<td>${esc(o.cliente)}</td>` : ''}<td>${number((o.detalles || []).reduce((sum, d) => sum + Number(d.cantidad), 0))} unidades</td>${!compact ? `<td>${money(o.subtotal)}</td><td>${money(o.descuento)}</td>` : ''}<td class="table-money">${money(o.total)}</td><td><button class="text-button" data-action="order-detail" data-id="${o.id}">Ver detalle</button></td></tr>`).join('')}</tbody></table></div>`;
}
function dashboard() {
  const orderTotal = state.orders.reduce((sum, o) => sum + Number(o.total), 0);
  const stats = [ ['box', 'Productos disponibles', state.products.length, 'En tu catálogo'], ['layers', 'Categorías', state.categories.length, 'Para encontrar lo que buscas'], ['order', isAdmin() ? 'Pedidos recibidos' : 'Mis pedidos', state.orders.length, isAdmin() ? 'Vista global' : 'Tu historial'], ['wallet', 'Importe acumulado', money(orderTotal), 'Total de los pedidos cargados'] ];
  const sorted = [...state.orders].sort((a,b) => Number(b.id) - Number(a.id));
  return heading('TU ESPACIO, EN ORDEN', 'Todo en su lugar<span class="lime-dot">.</span>', 'Una mirada a tu catálogo, tus compras y lo que viene.', '<a href="#catalogo" class="button primary">'+icon('plus')+'Crear un pedido</a>') + `<section class="hero-card"><div><span class="eyebrow">BIEN ELEGIDO. BIEN CONECTADO.</span><h2>Lo que necesitas.<br><em>Un poco más cerca.</em></h2><p>Descubre el catálogo y convierte tus próximas ideas en un pedido.</p><a href="#catalogo" class="button dark">Explorar productos</a></div><div class="hero-art" aria-hidden="true"><span class="hero-circle"></span><span class="hero-circle second"></span><div class="hero-cube cube-one">${icon('box')}</div><div class="hero-cube cube-two">${icon('layers')}</div><span class="hero-label">EL SIGUIENTE PASO<br><b>EMPIEZA AQUÍ.</b></span></div><span class="hero-edition">NEXO / TU CATÁLOGO</span></section><section class="stats-grid" aria-label="Resumen de datos">${stats.map(([symbol,label,value,note])=>`<article class="stat-card"><div><span>${label}</span>${icon(symbol)}</div><strong>${typeof value === 'number' ? number(value) : value}</strong><p>${note}</p></article>`).join('')}</section><section class="section-block"><div class="section-title"><div><span class="eyebrow">UNA SELECCIÓN PARA TI</span><h2>Encuentra tu próximo esencial</h2></div><a href="#catalogo" class="text-button">Ver catálogo completo</a></div><div class="product-grid featured">${state.products.slice(0,4).map(productCard).join('') || empty('El catálogo está por comenzar.', 'Los productos aparecerán aquí cuando estén disponibles.')}</div></section><div class="overview-bottom"><section class="panel"><div class="panel-title"><h2>${isAdmin() ? 'Últimos pedidos registrados' : 'Tus últimos pedidos'}</h2><a href="#pedidos" class="text-button">Ver todos</a></div>${ordersTable(sorted.slice(0,4), true)}</section><section class="panel categories-overview"><div class="panel-title"><h2>Explora por categoría</h2></div>${state.categories.slice(0,4).map((c,i)=>`<button class="category-row" data-action="explore-category" data-id="${c.id}"><span class="category-symbol tone-${i%6}">${icon('layers')}</span><span><strong>${esc(c.nombre)}</strong><small>${state.products.filter(p=>String(p.categoriaId)===String(c.id)).length} productos</small></span>${icon('search')}</button>`).join('') || '<p class="muted">Aún no hay categorías.</p>'}</section></div>`;
}

function filteredProducts() {
  let products = state.category && demoFilter !== null ? demoFilter : state.products;
  if (state.category && demoFilter === null) products = products.filter(p => String(p.categoriaId) === state.category);
  const query = state.search.toLocaleLowerCase('es');
  products = products.filter(p => `${p.nombre} ${p.categoriaNombre}`.toLocaleLowerCase('es').includes(query));
  return [...products].sort((a,b) => state.sort === 'price-asc' ? Number(a.precio)-Number(b.precio) : state.sort === 'price-desc' ? Number(b.precio)-Number(a.precio) : a.nombre.localeCompare(b.nombre, 'es'));
}
function catalog() {
  const products = filteredProducts();
  return heading('EL CATÁLOGO', 'Buenas elecciones, a tu alcance.', 'Explora, compara y construye tu próximo pedido.', isAdmin() ? `<button class="button primary" data-action="new-product">${icon('plus')}Nuevo producto</button>` : '')+`<div class="catalog-toolbar"><label class="search-field">${icon('search')}<input id="catalog-search" placeholder="Buscar productos o categorías" value="${esc(state.search)}" aria-label="Buscar en el catálogo"></label><div class="toolbar-right"><label class="sort-label">Ordenar por<select id="sort" aria-label="Ordenar catálogo"><option value="nombre" ${state.sort==='nombre'?'selected':''}>Nombre</option><option value="price-asc" ${state.sort==='price-asc'?'selected':''}>Menor precio</option><option value="price-desc" ${state.sort==='price-desc'?'selected':''}>Mayor precio</option></select></label><button class="icon-btn bordered" data-action="toggle-layout" aria-label="Cambiar a vista ${state.layout==='grid'?'lista':'cuadrícula'}">${icon(state.layout==='grid'?'list':'grid')}</button></div></div><div class="category-chips"><button data-action="filter-category" data-id="" class="chip ${!state.category?'active':''}">Todos los productos <small>${state.products.length}</small></button>${state.categories.map(c=>`<button data-action="filter-category" data-id="${c.id}" class="chip ${state.category===String(c.id)?'active':''}">${esc(c.nombre)}</button>`).join('')}</div><div class="results-line"><span><strong>${products.length}</strong> productos para explorar</span><span>Precios en ${CONFIG.currency}</span></div><div id="catalog-results" class="product-grid ${state.layout==='list'?'list-layout':''}">${products.length ? products.map(productCard).join('') : empty('No encontramos coincidencias.', 'Prueba con otra búsqueda o categoría.')}</div>`;
}
function categoriesView() {
  return heading('CADA COSA EN SU LUGAR', 'Un catálogo bien organizado.', 'Encuentra productos por categoría y explora sus detalles.', isAdmin()?`<button class="button primary" data-action="new-category">${icon('plus')}Nueva categoría</button>`:'')+`<div class="category-grid">${state.categories.map((c,i)=>`<article class="category-card"><div class="category-symbol tone-${i%6}">${icon('layers')}</div><span class="eyebrow">CATEGORÍA #${c.id}</span><h2>${esc(c.nombre)}</h2><p>${state.products.filter(p=>String(p.categoriaId)===String(c.id)).length} productos en el catálogo</p><div><button class="button secondary" data-action="explore-category" data-id="${c.id}">Ver productos</button><button class="text-button" data-action="category-detail" data-id="${c.id}">Detalle</button></div></article>`).join('') || empty('Aún no hay categorías.', isAdmin()?'Crea la primera categoría para organizar el catálogo.':'Pronto encontrarás nuevas categorías aquí.')}</div>`;
}
function ordersView() {
  return heading('CADA COMPRA CUENTA', isAdmin() && state.orderScope==='all' ? 'Todos los pedidos, una sola vista.' : 'Tu historial, siempre a mano.', 'Consulta los productos, cantidades e importes de cada pedido.', `<button class="button secondary" data-action="export-orders">${icon('download')}Exportar CSV</button>`)+`<section class="panel"><div class="panel-title orders-panel-title"><div><h2>${isAdmin()&&state.orderScope==='all'?'Pedidos registrados':'Mis pedidos'} <span class="count-badge">${state.orders.length}</span></h2></div>${isAdmin()?`<div class="segmented"><button data-action="order-scope" data-value="all" class="${state.orderScope==='all'?'active':''}">Todos</button><button data-action="order-scope" data-value="mine" class="${state.orderScope==='mine'?'active':''}">Solo míos</button></div>`:''}</div>${ordersTable([...state.orders].sort((a,b)=>Number(b.id)-Number(a.id)))}</section><p class="field-note">El backend actual no registra fecha ni estado de envío; esta vista muestra únicamente los datos disponibles.</p>`;
}
function cartView() {
  const lines = [...state.cart.values()];
  return heading('TU PRÓXIMA BUENA ELECCIÓN', 'Un pedido a tu medida.', 'Revisa tus productos y confirma cuando todo esté listo.', '<a href="#catalogo" class="button secondary">Seguir explorando</a>')+(lines.length?`<div class="cart-layout"><section class="panel cart-lines"><div class="panel-title"><h2>Productos seleccionados <span class="count-badge">${lines.length}</span></h2><button class="text-button" data-action="clear-cart">Vaciar</button></div>${lines.map(({product:p,quantity})=>`<article class="cart-line">${productArt(p,true)}<div class="cart-line-info"><span class="product-category">${esc(p.categoriaNombre)}</span><h3>${esc(p.nombre)}</h3><p>${money(p.precio)} por unidad</p><button class="text-button remove" data-action="remove-cart" data-id="${p.id}">Quitar producto</button></div><div class="quantity"><button data-action="quantity-minus" data-id="${p.id}" aria-label="Reducir cantidad de ${esc(p.nombre)}">−</button><input type="number" min="1" max="10000" step="1" value="${quantity}" data-quantity="${p.id}" aria-label="Cantidad de ${esc(p.nombre)}"><button data-action="quantity-plus" data-id="${p.id}" aria-label="Aumentar cantidad de ${esc(p.nombre)}">+</button></div><strong>${money(Number(p.precio)*quantity)}</strong></article>`).join('')}</section><aside class="panel cart-summary"><span class="eyebrow">CASI LISTO</span><h2>Resumen del pedido</h2><div><span>Productos diferentes</span><strong>${lines.length}</strong></div><div><span>Unidades</span><strong>${cartCount()}</strong></div><div class="summary-total"><span>Subtotal estimado</span><strong>${money(cartTotal())}</strong></div><p>El servidor aplica los precios y beneficios vigentes. Verás los importes definitivos al crear el pedido.</p><button class="button primary full" data-action="confirm-order">Revisar y confirmar</button><span class="checkout-note">${icon('shield')}Este pedido se vincula a tu cuenta.</span></aside></div>`:empty('Tu próximo pedido está por empezar.', 'Agrega productos del catálogo y los encontrarás aquí.', '<a href="#catalogo" class="button primary">Explorar catálogo</a>'));
}

function render() {
  if (!state.auth) return authView();
  if (state.loading) return shell(heading('UN MOMENTO', 'Estamos poniendo todo en su lugar.', 'Cargando tu espacio…')+'<div class="skeleton-grid">'+Array(6).fill('<div class="skeleton"></div>').join('')+'</div>');
  if (state.error) return shell(heading('NO PUDIMOS CARGAR TU ESPACIO', 'Intentémoslo una vez más.', 'La información permanece en tu backend.')+errorBox(state.error)+'<button class="button primary" data-action="reload">'+icon('refresh')+'Volver a intentar</button>');
  const routes = { inicio: dashboard, catalogo: catalog, categorias: categoriesView, pedidos: ordersView, carrito: cartView };
  shell((routes[state.route] || dashboard)());
}

async function loadData() {
  const currentGeneration = ++generation;
  state.loading=true; state.error=''; render();
  try {
    const [categories, products, orders] = await Promise.all([
      client.categories.list(), client.products.list(),
      isAdmin() && state.orderScope==='all' ? client.orders.list() : client.orders.mine(),
    ]);
    if (currentGeneration !== generation || !state.auth) return;
    state.categories=categories; state.products=products; state.orders=orders;
    state.loading=false; demoFilter=null; render();
  } catch (error) {
    if (currentGeneration !== generation || !state.auth) return;
    state.loading=false; state.error=error.message; render();
  }
}
session.onChange(reason => {
  ++generation; state.auth=null; state.cart.clear(); state.categories=[];state.products=[];state.orders=[];
  state.error='';state.loading=false;state.mobile=false;closeDialog();render();
  if (reason==='expired') notify('Tu sesión terminó. Inicia sesión nuevamente para continuar.', 'error');
});

async function showProduct(id) {
  const p=await client.products.get(id);
  if (!p) throw new Error('No encontramos ese producto.');
  openDialog(`<div class="product-detail-art">${productArt(p)}</div><span class="eyebrow">${esc(p.categoriaNombre)}</span><h2>${esc(p.nombre)}</h2><p class="muted">Producto #${p.id} · Disponible en el catálogo</p><strong class="detail-price">${money(p.precio)}</strong><button class="button primary full" data-action="add-cart" data-id="${p.id}">${icon('plus')}Agregar a mi pedido</button>`);
}
function orderDetail(o) {
  return `<span class="eyebrow">PEDIDO #${esc(o.id)}</span><h2>Una buena elección.</h2><p class="muted">Cliente: ${esc(o.cliente)}</p><div class="detail-lines">${(o.detalles||[]).map(d=>`<div><span><strong>${esc(d.productoNombre)}</strong><small>${d.cantidad} × ${money(d.precioUnitario)}</small></span><b>${money(d.importe)}</b></div>`).join('') || '<p>Este pedido histórico no tiene detalles registrados.</p>'}</div><div class="detail-totals"><div><span>Subtotal</span><strong>${money(o.subtotal)}</strong></div><div><span>Descuento aplicado</span><strong>− ${money(o.descuento)}</strong></div><div class="final-total"><span>Total</span><strong>${money(o.total)}</strong></div></div><button class="button secondary full" data-action="close-dialog">Cerrar detalle</button>`;
}
function categoryForm() { openDialog(`<span class="eyebrow">ORGANIZA EL CATÁLOGO</span><h2>Nueva categoría</h2><p class="muted">Un nombre claro hace más fácil encontrar cada producto.</p><form id="category-form"><div data-form-error></div><label>Nombre<input name="nombre" maxlength="100" required placeholder="Ej. Espacio de trabajo"></label><button class="button primary full" type="submit">Crear categoría</button></form>`); }
function productForm() {
  if (!state.categories.length) return notify('Crea primero una categoría para asociar el producto.', 'error');
  openDialog(`<span class="eyebrow">CRECE TU CATÁLOGO</span><h2>Nuevo producto</h2><form id="product-form"><div data-form-error></div><label>Nombre<input name="nombre" maxlength="150" required placeholder="Nombre del producto"></label><label>Categoría<select name="categoriaId" required><option value="">Selecciona una categoría</option>${state.categories.map(c=>`<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></label><label>Precio (${CONFIG.currency})<input name="precio" type="number" min="0.01" max="99999999999999999.99" step="0.01" required placeholder="0.00"></label><button class="button primary full" type="submit">Crear producto</button></form>`);
}
function addCart(id) {
  const product=state.products.find(p=>String(p.id)===String(id));
  if (!product) throw new Error('Actualiza el catálogo para agregar este producto.');
  const key=String(id); const existing=state.cart.get(key);
  if (!existing && state.cart.size>=100) throw new Error('El pedido admite hasta 100 productos diferentes.');
  if (existing?.quantity>=10000) throw new Error('Máximo 10000 unidades por producto.');
  state.cart.set(key,{product,quantity:(existing?.quantity||0)+1});render();notify('Producto agregado a tu pedido.');
}
function exportOrders() {
  const cell=value=>'"'+String(value??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"';
  const rows=[['Pedido','Cliente','Subtotal','Descuento','Total'],...state.orders.map(o=>[o.id,o.cliente,o.subtotal,o.descuento,o.total])];
  const blob=new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='pedidos-nexo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

document.addEventListener('click',async event=>{
  if(event.target.closest('.skip')) {event.preventDefault();const main=document.querySelector('#main');main?.setAttribute('tabindex','-1');main?.focus();return;}
  const button=event.target.closest('[data-action]');if (!button) return;
  const action=button.dataset.action,id=button.dataset.id;
  if (button.disabled) return;
  try {
    if (action==='auth-mode') {state.authMode=button.dataset.value;authView();}
    else if(action==='toggle-password') {const input=document.querySelector('#password');input.type=input.type==='password'?'text':'password';button.textContent=input.type==='password'?'Mostrar':'Ocultar';}
    else if(action==='logout') {if(demo){location.href='./';return;}session.end();notify('Sesión cerrada.');}
    else if(action==='mobile-menu') {state.mobile=!state.mobile;render();}
    else if(action==='go-cart') setRoute('carrito');
    else if(action==='close-dialog') closeDialog();
    else if(action==='reload') await loadData();
    else if(action==='toggle-layout') {state.layout=state.layout==='grid'?'list':'grid';render();}
    else if(action==='product-detail') {button.disabled=true;await showProduct(id);}
    else if(action==='add-cart') addCart(id);
    else if(action==='new-category') {if(isAdmin()) categoryForm();}
    else if(action==='new-product') {if(isAdmin()) productForm();}
    else if(action==='order-detail') {button.disabled=true;openDialog(orderDetail(await client.orders.get(id)));}
    else if(action==='category-detail') {button.disabled=true;const c=await client.categories.get(id);const products=await client.products.byCategory(id);openDialog(`<span class="eyebrow">CATEGORÍA #${esc(c.id)}</span><h2>${esc(c.nombre)}</h2><p class="muted">${products.length} productos disponibles</p><div class="detail-lines">${products.map(p=>`<div><strong>${esc(p.nombre)}</strong><span>${money(p.precio)}</span></div>`).join('')||'<p>Aún no hay productos en esta categoría.</p>'}</div><button class="button primary full" data-action="explore-category" data-id="${c.id}">Explorar productos</button>`);}
    else if(action==='filter-category'||action==='explore-category') {button.disabled=true;demoFilter=id?await client.products.byCategory(id):null;state.category=String(id||'');closeDialog();if(state.route!=='catalogo') setRoute('catalogo');else render();}
    else if(action==='order-scope') {state.orderScope=button.dataset.value;await loadData();}
    else if(action==='remove-cart') {state.cart.delete(String(id));render();}
    else if(action==='clear-cart') {state.cart.clear();render();}
    else if(action==='quantity-minus'||action==='quantity-plus') {const line=state.cart.get(String(id));if(line){line.quantity=Math.min(10000,Math.max(1,line.quantity+(action==='quantity-plus'?1:-1)));render();}}
    else if(action==='confirm-order') {if(!state.cart.size)return;openDialog(`<span class="eyebrow">CONFIRMA TU ELECCIÓN</span><h2>¿Creamos tu pedido?</h2><p class="muted">${cartCount()} unidades en ${state.cart.size} productos. El total definitivo se calcula en el servidor.</p><div class="confirm-total"><span>Subtotal estimado</span><strong>${money(cartTotal())}</strong></div><form id="order-form"><div data-form-error></div><button class="button primary full" type="submit">Confirmar y crear pedido</button></form><button class="button secondary full" data-action="close-dialog">Seguir revisando</button>`);}
    else if(action==='export-orders') exportOrders();
  }catch(error){notify(error.message,'error');}finally{if(button.isConnected)button.disabled=false;}
});

document.addEventListener('input',event=>{
  if(event.target.id==='catalog-search') {
    state.search=event.target.value;
    // Actualiza sin reconstruir el input para conservar foco y cursor.
    const products=filteredProducts();document.querySelector('#catalog-results').innerHTML=products.length?products.map(productCard).join(''):empty('No encontramos coincidencias.','Prueba con otra búsqueda o categoría.');
    document.querySelector('.results-line strong').textContent=products.length;
  }
});
document.addEventListener('change',event=>{
  if(event.target.id==='sort'){state.sort=event.target.value;render();}
  if(event.target.matches('[data-quantity]')){const line=state.cart.get(event.target.dataset.quantity);if(line){const n=Number(event.target.value);if(!Number.isInteger(n)||n<1||n>10000){notify('La cantidad debe ser un entero entre 1 y 10000.','error');event.target.value=line.quantity;return;}line.quantity=n;render();}}
});

document.addEventListener('submit',async event=>{
  const form=event.target;if(!['auth-form','category-form','product-form','order-form','lookup-form'].includes(form.id))return;
  event.preventDefault();if(!form.reportValidity())return;
  const submit=form.querySelector('[type="submit"]');if(submit?.disabled)return;
  const errorTarget=form.querySelector('[data-form-error]');if(errorTarget)errorTarget.textContent='';
  const original=submit?.innerHTML;if(submit){submit.disabled=true;if(!submit.classList.contains('sr-only'))submit.textContent='Procesando…';}
  const data=Object.fromEntries(new FormData(form));
  try{
    if(form.id==='auth-form'){
      if(new TextEncoder().encode(data.password).length>72)throw new Error('La contraseña no puede superar 72 bytes. Algunos caracteres ocupan más de un byte.');
      if(state.authMode==='register'){
        await api.auth.register({nombre:data.nombre.trim(),email:data.email.trim(),password:data.password});
        state.authMode='login';authView();document.querySelector('[name="email"]').value=data.email.trim();notify('Tu cuenta está lista. Inicia sesión para continuar.');
      }else{
        const response=await api.auth.login({email:data.email.trim(),password:data.password});
        session.start(response,data.email.trim());state.auth=session.get();state.orderScope=isAdmin()?'all':'mine';state.route='inicio';location.hash='inicio';await loadData();
      }
    }else if(form.id==='category-form'){
      await client.categories.create({nombre:data.nombre.trim()});closeDialog();await loadData();notify('Categoría creada.');
    }else if(form.id==='product-form'){
      await client.products.create({nombre:data.nombre.trim(),precio:Number(data.precio),categoriaId:Number(data.categoriaId)});closeDialog();await loadData();notify('Producto creado.');
    }else if(form.id==='order-form'){
      const detalles=[...state.cart.values()].map(({product,quantity})=>({productoId:product.id,cantidad:quantity}));
      const order=await client.orders.create(detalles);state.cart.clear();closeDialog();state.route='pedidos';location.hash='pedidos';await loadData();openDialog(orderDetail(order));notify('Tu pedido se creó correctamente.');
    }else if(form.id==='lookup-form'){
      const order=await client.orders.get(data.id);openDialog(orderDetail(order));form.reset();
    }
  }catch(error){if(errorTarget?.isConnected){errorTarget.className='error-box';errorTarget.setAttribute('role','alert');errorTarget.textContent=error.message;}else notify(error.message,'error');}
  finally{if(submit?.isConnected){submit.disabled=false;submit.innerHTML=original;}}
});

window.addEventListener('hashchange',()=>{const route=location.hash.slice(1);state.route=['inicio','catalogo','categorias','pedidos','carrito'].includes(route)?route:'inicio';state.mobile=false;render();window.scrollTo(0,0);});
// El menú móvil se retira del recorrido de teclado cuando está cerrado.
const mobileMedia=matchMedia('(max-width:680px)');
function syncMobileMenu(){const aside=document.querySelector('.sidebar');if(aside)aside.inert=mobileMedia.matches&&!state.mobile;const toggle=document.querySelector('[data-action="mobile-menu"]');toggle?.setAttribute('aria-expanded',String(state.mobile));}
new MutationObserver(syncMobileMenu).observe(root,{childList:true});
mobileMedia.addEventListener('change',syncMobileMenu);
state.route=['inicio','catalogo','categorias','pedidos','carrito'].includes(location.hash.slice(1))?location.hash.slice(1):'inicio';
render();if(demo)loadData();
