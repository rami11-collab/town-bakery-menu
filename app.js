const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const state = {
  category: CATEGORIES[0].id,
  selected: null,
  optionIndex: 0,
  quantity: 1,
  cart: JSON.parse(localStorage.getItem('townBakeryCartArabic') || '[]')
};

const money = value => `$${Number(value).toFixed(2)}`;
const categoryById = id => CATEGORIES.find(category => category.id === id);

function optionCode(option, index, item) {
  if (item.category === 'Man2oushe') return ['S', 'M', 'L'][index] || option.label;
  if (item.category === 'Pizza') return ['S', 'M', 'L'][index] || option.label;
  return option.label || '';
}

function renderCategories() {
  $('#categories').innerHTML = CATEGORIES.map(category => `
    <button class="category-button ${category.id === state.category ? 'active' : ''}"
      type="button" role="tab" aria-selected="${category.id === state.category}"
      data-category="${category.id}">${category.ar}</button>
  `).join('');
  $$('.category-button').forEach(button => {
    button.addEventListener('click', () => {
      state.category = button.dataset.category;
      renderCategories();
      renderMenu();
      $('#categoryHeading').scrollIntoView({behavior:'smooth', block:'start'});
    });
  });
}

function renderMenu() {
  const category = categoryById(state.category);
  $('#categoryHeading').textContent = category.ar;
  const items = MENU_ITEMS.filter(item => item.category === state.category);
  $('#menuList').innerHTML = items.map(item => {
    const prices = item.options && item.options.length
      ? `<div class="size-preview">${item.options.map((option, index) => `
          <span><b>${optionCode(option,index,item)}</b><em>${money(option.price)}</em></span>`).join('')}</div>`
      : `<div class="single-price">${money(item.price)}</div>`;
    return `
      <button class="product-card" type="button" data-product="${item.id}">
        <span class="product-photo" aria-hidden="true"></span>
        <span class="product-info">
          <h2 class="product-name">${item.nameAr}</h2>
          <span class="product-description">${item.descriptionAr || ''}</span>
          ${prices}
        </span>
      </button>`;
  }).join('');
  $$('.product-card').forEach(card => card.addEventListener('click', () => openProduct(card.dataset.product)));
}

function openProduct(id) {
  state.selected = MENU_ITEMS.find(item => item.id === id);
  state.optionIndex = 0;
  state.quantity = 1;
  renderProductSheet();
  openSheet('productSheet');
}

function renderProductSheet() {
  const item = state.selected;
  const options = item.options && item.options.length ? item.options : [{label:'',labelAr:'',price:item.price}];
  $('#productContent').innerHTML = `
    <h2 class="product-sheet-title">${item.nameAr}</h2>
    <p class="product-sheet-description">${item.descriptionAr || ''}</p>
    ${options.length > 1 ? `<div class="option-list">${options.map((option,index)=>`
      <button type="button" class="option-button ${index === state.optionIndex ? 'active' : ''}" data-option="${index}">
        <span class="option-code">${optionCode(option,index,item)}</span>
        <span class="option-ar">${option.labelAr || ''}</span>
        <span class="option-price">${money(option.price)}</span>
      </button>`).join('')}</div>` : `<div class="single-price">${money(options[0].price)}</div>`}
    <div class="quantity-row">
      <span>الكمية</span>
      <div class="quantity-control"><button type="button" id="minus">−</button><b>${state.quantity}</b><button type="button" id="plus">+</button></div>
    </div>
    <button class="add-button" type="button" id="addProduct">إضافة إلى الطلب — ${money(options[state.optionIndex].price * state.quantity)}</button>`;

  $$('[data-option]').forEach(button => button.addEventListener('click', () => {
    state.optionIndex = Number(button.dataset.option);
    renderProductSheet();
  }));
  $('#minus').addEventListener('click', () => { state.quantity = Math.max(1, state.quantity - 1); renderProductSheet(); });
  $('#plus').addEventListener('click', () => { state.quantity += 1; renderProductSheet(); });
  $('#addProduct').addEventListener('click', addSelectedProduct);
}

function addSelectedProduct() {
  const item = state.selected;
  const options = item.options && item.options.length ? item.options : [{label:'',labelAr:'',price:item.price}];
  const option = options[state.optionIndex];
  const key = `${item.id}-${option.label || 'base'}`;
  const existing = state.cart.find(line => line.key === key);
  if (existing) existing.quantity += state.quantity;
  else state.cart.push({key,id:item.id,nameAr:item.nameAr,optionAr:option.labelAr || '',optionCode:optionCode(option,state.optionIndex,item),price:option.price,quantity:state.quantity});
  saveCart();
  closeSheets();
}

function saveCart() {
  localStorage.setItem('townBakeryCartArabic', JSON.stringify(state.cart));
  renderCartBadges();
}

function cartCount() { return state.cart.reduce((sum,line) => sum + line.quantity, 0); }
function cartTotal() { return state.cart.reduce((sum,line) => sum + line.price * line.quantity, 0); }

function renderCartBadges() {
  const count = cartCount();
  $('#headerCount').textContent = count;
  $('#floatingCount').textContent = count;
  $('#floatingTotal').textContent = money(cartTotal());
  $('#floatingCart').classList.toggle('show', count > 0);
}

function openCart() {
  renderCart();
  openSheet('cartSheet');
}

function renderCart() {
  if (!state.cart.length) {
    $('#cartItems').innerHTML = '<div class="cart-empty">السلة فارغة حالياً.</div>';
  } else {
    $('#cartItems').innerHTML = state.cart.map((line,index) => `
      <div class="cart-row">
        <div>
          <h3>${line.nameAr}</h3>
          <small>${line.optionAr ? `${line.optionCode} — ${line.optionAr}` : ''}</small>
          <div class="cart-controls">
            <button type="button" data-action="minus" data-index="${index}">−</button>
            <b>${line.quantity}</b>
            <button type="button" data-action="plus" data-index="${index}">+</button>
            <button type="button" class="remove" data-action="remove" data-index="${index}">حذف</button>
          </div>
        </div>
        <strong class="cart-row-price">${money(line.price * line.quantity)}</strong>
      </div>`).join('');
  }
  $('#cartTotal').textContent = money(cartTotal());
  $$('[data-action]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.index);
    if (button.dataset.action === 'plus') state.cart[index].quantity += 1;
    if (button.dataset.action === 'minus') state.cart[index].quantity = Math.max(1, state.cart[index].quantity - 1);
    if (button.dataset.action === 'remove') state.cart.splice(index,1);
    saveCart();
    renderCart();
  }));
}

function openSheet(id) {
  $('#overlay').classList.add('show');
  $(`#${id}`).classList.add('show');
  $(`#${id}`).setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
}

function closeSheets() {
  $('#overlay').classList.remove('show');
  $$('.bottom-sheet').forEach(sheet => { sheet.classList.remove('show'); sheet.setAttribute('aria-hidden','true'); });
  document.body.style.overflow = '';
}

function sendOrder(event) {
  event.preventDefault();
  if (!state.cart.length) { alert('أضف صنفاً واحداً على الأقل.'); return; }
  const name = $('#customerName').value.trim();
  const method = $('[name="method"]:checked').value;
  const location = $('#location').value.trim();
  const notes = $('#notes').value.trim();
  const lines = state.cart.map(line => `- ${line.nameAr}${line.optionAr ? ` (${line.optionCode} - ${line.optionAr})` : ''} × ${line.quantity} = ${money(line.price * line.quantity)}`);
  const message = [
    'طلب جديد - فرن الضيعة',
    `الاسم: ${name}`,
    `طريقة الاستلام: ${method}`,
    method === 'توصيل' ? `الموقع: ${location || '-'}` : '',
    '',
    'الأصناف:',
    ...lines,
    '',
    `المجموع: ${money(cartTotal())}`,
    notes ? `ملاحظات: ${notes}` : '',
    'الدفع: نقداً أو عبر Whish'
  ].filter(Boolean).join('\n');
  window.open(`https://wa.me/96181981824?text=${encodeURIComponent(message)}`, '_blank');
}

renderCategories();
renderMenu();
renderCartBadges();
$('#headerCart').addEventListener('click', openCart);
$('#floatingCart').addEventListener('click', openCart);
$('#overlay').addEventListener('click', closeSheets);
$$('[data-close]').forEach(button => button.addEventListener('click', closeSheets));
$('#orderForm').addEventListener('submit', sendOrder);
$$('[name="method"]').forEach(radio => radio.addEventListener('change', () => {
  const delivery = $('[name="method"]:checked').value === 'توصيل';
  $('#locationField').classList.toggle('hidden', !delivery);
  $('#location').required = delivery;
}));
