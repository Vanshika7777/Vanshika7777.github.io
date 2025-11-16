/* js/main.js — site logic (carousel, browse, detail, cart, theme, toasts) */

const CART_KEY = 'comicverse_cart_v3';
const $ = (s, ctx=document) => ctx.querySelector(s);
const $$ = (s, ctx=document) => Array.from((ctx||document).querySelectorAll(s));

// THEME toggle
function initThemeToggle(){
  $('#theme-toggle')?.addEventListener('click', ()=>{
    const html = document.documentElement;
    const t = html.getAttribute('data-theme') === 'marvel' ? 'dc' : 'marvel';
    html.setAttribute('data-theme', t);
    showToast(`Theme set to ${t.toUpperCase()}`, 'success');
  });
}

// CART helpers
function loadCart(){ try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; } catch(e){ return {}; } }
function saveCart(cart){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartCount(); }
function updateCartCount(){
  const cart = loadCart();
  const count = Object.values(cart).reduce((s,i)=>s + (i.qty||0), 0);
  $$('.cart-count').forEach(el => el.textContent = count);
}
updateCartCount();

// TOAST
let toastTimer;
function createToastContainer(){
  let el = $('#toast');
  if(!el){ el = document.createElement('div'); el.id='toast'; document.body.appendChild(el); }
  return el;
}
function showToast(msg, type='default'){
  const el = createToastContainer();
  el.className = 'toast toast-'+type;
  el.textContent = msg;
  el.style.transform = 'translateY(0)';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=> el.style.transform = 'translateY(120%)', 2600);
}

// HERO carousel
function initHeroCarousel(){
  const el = $('#home-carousel');
  if(!el || typeof COMICS === 'undefined') return;
  el.innerHTML = '';
  HERO_FEATURES.forEach(id => {
    const c = COMICS.find(x => x.id === id);
    if(!c) return;
    const slide = document.createElement('div');
    slide.className = 'hero-slide';
    slide.innerHTML = `
      <a class="slide-link" href="comic-detail.html?id=${c.id}">
        <img loading="lazy" src="${c.cover}" alt="${c.title}">
        <div class="slide-meta"><h3>${c.title}</h3><p>${c.synopsis.substring(0,100)}…</p></div>
      </a>`;
    el.appendChild(slide);
  });
  const slides = $$('.hero-slide', el);
  if(!slides.length) return;
  let idx=0;
  function show(i){ slides.forEach((s,ii)=> s.style.opacity = ii===i ? '1' : '0'); }
  show(idx);
  $('#carousel-prev')?.addEventListener('click', ()=>{ idx=(idx-1+slides.length)%slides.length; show(idx); });
  $('#carousel-next')?.addEventListener('click', ()=>{ idx=(idx+1)%slides.length; show(idx); });
  setInterval(()=>{ idx=(idx+1)%slides.length; show(idx); }, 4800);
}

// helper card creation
function formatMoney(n){ return '$' + Number(n).toFixed(2); }
function publisherAbbrev(name){ return (name||'').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase(); }
function createCard(c){
  const div = document.createElement('article');
  div.className = 'comic-card';
  div.innerHTML = `
    <a class="card-link" href="comic-detail.html?id=${c.id}" aria-label="${c.title}">
      <div class="cover-wrap"><img loading="lazy" src="${c.cover}" alt="${c.title}"></div>
      <div class="card-body">
        <div class="card-top">
          <h3 class="card-title">${c.title}</h3>
          <span class="publisher-badge">${publisherAbbrev(c.publisher)}</span>
        </div>
        <p class="card-meta">${c.publisher} • ${new Date(c.release).getFullYear()}</p>
        <div class="card-foot">
          <span class="price">${formatMoney(c.price)}</span>
          <button class="btn btn-sm add-small" data-id="${c.id}" title="Add to cart"><span class="material-icons">add_shopping_cart</span></button>
        </div>
      </div>
    </a>`;
  div.querySelector('.add-small')?.addEventListener('click', (e)=>{
    e.preventDefault(); e.stopPropagation();
    addItemToCart(c.id, 1);
    e.currentTarget.classList.add('pulse');
    setTimeout(()=> e.currentTarget.classList.remove('pulse'), 500);
  });
  return div;
}

// populate homepage sections
function populateIndex(){
  const nr = $('#new-releases');
  const ps = $('#popular-series');
  const pub = $('#publisher-spotlights');
  if(nr){ const newest = COMICS.slice().sort((a,b)=> new Date(b.release)-new Date(a.release)).slice(0,6); newest.forEach(c=> nr.appendChild(createCard(c))); }
  if(ps){ const popular = COMICS.slice(0,6); popular.forEach(c=> ps.appendChild(createCard(c))); }
  if(pub){ const publishers=[...new Set(COMICS.map(c=>c.publisher))]; publishers.forEach(p=> { const box=document.createElement('div'); box.className='pub-box'; box.innerHTML = `<h4>${p}</h4><p class="muted">Curated ${p} picks</p>`; pub.appendChild(box); }); }
}

// Browse behavior
function initBrowseControls(){
  const catalog = $('#catalog'); if(!catalog) return;
  const pubSel = $('#filter-publisher'); const genreSel = $('#filter-genre'); const sortSel = $('#sort-by'); const searchBox = $('#search-box');
  const publishers = ['all', ...new Set(COMICS.map(c => c.publisher))]; const genres = ['all', ...new Set(COMICS.flatMap(c=>c.genres))];
  publishers.forEach(p=> pubSel.appendChild(new Option(p,p))); genres.forEach(g=> genreSel.appendChild(new Option(g,g)));

  function render(list){ catalog.innerHTML=''; if(list.length===0){ catalog.innerHTML='<p class="muted">No results.</p>'; return; } list.forEach(c=> catalog.appendChild(createCard(c))); }
  function apply(){
    let list = COMICS.slice(); const pub = pubSel.value; const gen = genreSel.value; const sort = sortSel.value; const q = (searchBox.value||'').trim().toLowerCase();
    if(pub!=='all') list = list.filter(x=> x.publisher===pub); if(gen!=='all') list = list.filter(x=> x.genres.includes(gen)); if(q) list = list.filter(x=> x.title.toLowerCase().includes(q) || x.characters.join(' ').toLowerCase().includes(q));
    if(sort==='price-asc') list.sort((a,b)=> a.price - b.price); if(sort==='title-asc') list.sort((a,b)=> a.title.localeCompare(b.title)); if(sort==='date-desc') list.sort((a,b)=> new Date(b.release)-new Date(a.release));
    render(list);
  }

  pubSel.addEventListener('change', apply); genreSel.addEventListener('change', apply); sortSel.addEventListener('change', apply); searchBox.addEventListener('input', ()=>setTimeout(apply, 150));

  const params = new URLSearchParams(location.search); const filter = params.get('filter'); if(filter){ const [k,v] = filter.split(':'); if(k==='publisher') pubSel.value = v; }
  apply();
}

// DETAIL page
function initDetailPage(){
  const params = new URLSearchParams(location.search); const id = params.get('id'); if(!id) return;
  const c = COMICS.find(x => x.id === id); if(!c) return;
  $('#detail-cover').src = c.cover; $('#detail-title').textContent = c.title; $('#detail-publisher').textContent = `${c.publisher} • ${new Date(c.release).toLocaleDateString()}`; $('#detail-price').textContent = formatMoney(c.price); $('#detail-synopsis').textContent = c.synopsis; $('#detail-creators').textContent = c.creators;
  $('#add-to-cart')?.addEventListener('click', ()=>{ const qty = Math.max(1, Number($('#qty').value)||1); addItemToCart(c.id, qty); });
  $('#buy-now')?.addEventListener('click', ()=>{ addItemToCart(c.id, Math.max(1, Number($('#qty').value)||1)); location.href = 'cart.html'; });
}

// CART page
function addItemToCart(id, qty=1){
  const comic = COMICS.find(c => c.id === id); if(!comic) return;
  const cart = loadCart(); if(!cart[id]) cart[id] = {...comic, qty:0}; cart[id].qty = (cart[id].qty||0) + qty; saveCart(cart); showToast(`${comic.title} added`, 'success');
}
function initCartPage(){
  const container = $('#cart-items'); if(!container) return;
  function render(){
    const cart = loadCart(); container.innerHTML=''; const ids = Object.keys(cart); if(!ids.length){ container.innerHTML='<p class="muted">Your cart is empty.</p>'; $('#cart-total').textContent = formatMoney(0); return; }
    let total = 0; ids.forEach(id=>{ const item = cart[id]; const row = document.createElement('div'); row.className='cart-row'; row.innerHTML = `<img src="${item.cover}" alt="${item.title}"><div class="cart-info"><h4>${item.title}</h4><p class="muted">${item.publisher}</p><p class="price">${formatMoney(item.price)}</p></div><div class="cart-controls"><input type="number" min="1" value="${item.qty}" data-id="${id}" class="cart-qty"><button class="btn btn-ghost remove" data-id="${id}">Remove</button></div>`; container.appendChild(row); total += item.price * item.qty; });
    $('#cart-total').textContent = formatMoney(total);
    $$('.cart-qty', container).forEach(inp=> inp.addEventListener('change', e=>{ const id = e.target.dataset.id; const v = Math.max(1, Number(e.target.value)||1); const cart = loadCart(); if(cart[id]){ cart[id].qty = v; saveCart(cart); render(); }}));
    $$('.remove', container).forEach(btn=> btn.addEventListener('click', e=>{ const id = e.target.dataset.id; const cart = loadCart(); delete cart[id]; saveCart(cart); render(); }));
  }
  $('#checkout')?.addEventListener('click', ()=>{ localStorage.removeItem(CART_KEY); updateCartCount(); showToast('Thank you! (Simulated order)', 'success'); render(); });
  $('#clear-cart')?.addEventListener('click', ()=>{ localStorage.removeItem(CART_KEY); updateCartCount(); showToast('Cart cleared'); render(); });
  render();
}

// INIT
function initAll(){
  initThemeToggle(); updateCartCount(); initHeroCarousel(); populateIndex(); initBrowseControls(); initDetailPage(); initCartPage();
  $('#mobile-menu-btn')?.addEventListener('click', ()=> document.body.classList.toggle('show-mobile-nav'));
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll); else initAll();