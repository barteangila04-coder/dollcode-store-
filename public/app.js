const money = value => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 2 }).format(value);
let products = [];
let cart = [];
let activeCategory = "All";

const grid = document.querySelector("#product-grid");
const cartDrawer = document.querySelector("#cart-drawer");
const overlay = document.querySelector("#overlay");

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Could not load products.");
    products = await response.json();
    renderProducts();
  } catch (error) {
    grid.innerHTML = `<p class="loading">The shop couldn't load. Please refresh the page.</p>`;
  }
}

function renderProducts() {
  const visible = activeCategory === "All" ? products : products.filter(p => p.category === activeCategory);
  grid.innerHTML = visible.map(p => `
    <article class="product-card">
      <div class="product-visual"><span class="product-tag">${p.tag}</span><span>${p.emoji}</span></div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3>${p.name}</h3>
        <p>${p.description}</p>
        <div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-button" data-add="${p.id}" ${p.stock < 1 ? "disabled" : ""}>${p.stock < 1 ? "SOLD OUT" : "ADD TO BAG +"}</button></div>
        <div class="stock-note">${p.stock} available</div>
      </div>
    </article>`).join("");
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  const existing = cart.find(item => item.id === id);
  const nextQty = (existing?.quantity || 0) + 1;
  if (nextQty > product.stock) return alert(`Only ${product.stock} ${product.name}(s) are available.`);
  if (existing) existing.quantity++;
  else cart.push({ id, quantity: 1 });
  renderCart();
}

function changeQuantity(id, change) {
  const item = cart.find(entry => entry.id === id);
  const product = products.find(p => p.id === id);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== id);
  else if (item.quantity > product.stock) item.quantity = product.stock;
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => {
    const p = products.find(product => product.id === item.id);
    return sum + p.price * item.quantity;
  }, 0);
  document.querySelector("#cart-count").textContent = count;
  document.querySelector("#cart-subtotal").textContent = money(subtotal);
  const container = document.querySelector("#cart-items");
  if (!cart.length) {
    container.innerHTML = `<p class="empty-cart">Your bag is waiting for something cute. 🎀</p>`;
    return;
  }
  container.innerHTML = cart.map(item => {
    const p = products.find(product => product.id === item.id);
    return `<div class="cart-line"><div class="cart-emoji">${p.emoji}</div><div><strong>${p.name}</strong><small>${money(p.price)} each</small><div class="quantity-controls"><button data-change="-1" data-id="${p.id}">−</button><span>${item.quantity}</span><button data-change="1" data-id="${p.id}">+</button></div></div><strong>${money(p.price * item.quantity)}</strong></div>`;
  }).join("");
}

function openCart() {
  cartDrawer.classList.add("open");
  overlay.classList.add("show");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  overlay.classList.remove("show");
}

async function checkout() {
  if (!cart.length) return alert("Your bag is empty. Add something cute first!");
  const button = document.querySelector("#checkout");
  button.disabled = true;
  button.textContent = "PROCESSING...";
  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Checkout failed.");
    const order = data.order;
    document.querySelector("#receipt-message").textContent = `Order #${order.id} is confirmed. Thank you for shopping DOLLCODE!`;
    document.querySelector("#receipt-details").innerHTML =
      order.items.map(item => `${item.quantity} × ${item.name} — ${money(item.lineTotal)}`).join("<br>") +
      `<hr><strong>Total: ${money(order.total)}</strong><br><small>Calculated by the COBOL checkout program.</small>`;
    cart = [];
    await loadProducts();
    renderCart();
    closeCart();
    document.querySelector("#receipt-modal").classList.add("show");
  } catch (error) {
    alert(error.message);
  } finally {
    button.disabled = false;
    button.textContent = "CHECK OUT ♡";
  }
}

document.addEventListener("click", event => {
  const add = event.target.closest("[data-add]");
  if (add) addToCart(Number(add.dataset.add));
  const change = event.target.closest("[data-change]");
  if (change) changeQuantity(Number(change.dataset.id), Number(change.dataset.change));
  const filter = event.target.closest("[data-category]");
  if (filter) {
    activeCategory = filter.dataset.category;
    document.querySelectorAll(".filter").forEach(button => button.classList.toggle("active", button === filter));
    renderProducts();
  }
  const nav = event.target.closest("[data-nav-category]");
  if (nav) {
    activeCategory = nav.dataset.navCategory;
    document.querySelectorAll(".filter").forEach(button => button.classList.toggle("active", button.dataset.category === activeCategory));
    renderProducts();
  }
});

document.querySelector("#open-cart").addEventListener("click", openCart);
document.querySelector("#close-cart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.querySelector("#checkout").addEventListener("click", checkout);
document.querySelector("#close-receipt").addEventListener("click", () => document.querySelector("#receipt-modal").classList.remove("show"));
document.querySelector("#continue-shopping").addEventListener("click", () => document.querySelector("#receipt-modal").classList.remove("show"));
loadProducts();
renderCart();
