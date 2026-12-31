const defaultProducts = [
  { id:1, name:"PUBG Mobile - 3000 UC", category:"ألعاب", price:18000, badge:"الأكثر مبيعًا", logo:"PUBG", detail:"UC", glow:"#d79a38", gradient:"linear-gradient(145deg,#d8a244,#8f3e22)" },
  { id:2, name:"بطاقة PlayStation 25$", category:"بطاقات", price:42000, badge:"فوري", logo:"PS", detail:"$25", glow:"#3a74d1", gradient:"linear-gradient(145deg,#3676cf,#172956)" },
  { id:3, name:"Netflix Premium - شهر", category:"اشتراكات", price:14000, badge:"حصري", logo:"NET", detail:"PREMIUM", glow:"#d93447", gradient:"linear-gradient(145deg,#cf1d31,#39060c)" },
  { id:4, name:"شحن رصيد Google Play", category:"بطاقات", price:35000, badge:"متاح", logo:"PLAY", detail:"$20", glow:"#4ba55b", gradient:"linear-gradient(145deg,#5dae52,#17352a)" },
  { id:5, name:"Free Fire - 560 Diamonds", category:"ألعاب", price:11500, badge:"عرض خاص", logo:"FF", detail:"560", glow:"#dc7b38", gradient:"linear-gradient(145deg,#df9a3c,#7a2b1d)" },
  { id:6, name:"بطاقة Xbox 25$", category:"بطاقات", price:41000, badge:"فوري", logo:"XBOX", detail:"$25", glow:"#45ad62", gradient:"linear-gradient(145deg,#43a95a,#12331d)" },
  { id:7, name:"Spotify Premium - شهر", category:"اشتراكات", price:8000, badge:"الأفضل", logo:"SPOTIFY", detail:"Premium", glow:"#54bd73", gradient:"linear-gradient(145deg,#55c96b,#12341e)" },
  { id:8, name:"زيادة متابعين Instagram", category:"خدمات رقمية", price:22000, badge:"حقيقي", logo:"INSTAGRAM", detail:"حزمة", glow:"#cb4a9a", gradient:"linear-gradient(145deg,#9b51ce,#d64c75)" }
];

let products = JSON.parse(localStorage.getItem("fudanProducts") || "null") || defaultProducts;
let cart = JSON.parse(localStorage.getItem("fudanCart") || "[]");
let orders = JSON.parse(localStorage.getItem("fudanOrders") || "[]");
let activeCategory = "الكل";
let adminTab = "products";

const grid = document.getElementById("productGrid");
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const accountModal = document.getElementById("accountModal");
const checkoutModal = document.getElementById("checkoutModal");
const productModal = document.getElementById("productModal");
const adminPanel = document.getElementById("admin");

function formatSDG(value) {
  return new Intl.NumberFormat("ar-SD", { maximumFractionDigits: 0 }).format(value) + " ج.س";
}

function renderProducts(items = products) {
  grid.innerHTML = items.map(product => `
    <article class="product-card">
      <div class="product-image" style="--glow:${product.glow}">
        <span class="product-badge">${product.badge || "متاح"}</span>
        <div class="product-logo" style="--gradient:${product.gradient || "linear-gradient(145deg,#9b72f4,#4b337e)"}">${product.logo || "SD"}<small>${product.detail || ""}</small></div>
      </div>
      <div class="product-info">
        <h3>${product.name}</h3>
        <div class="product-bottom">
          <div class="price"><small>يبدأ من</small><strong>${formatSDG(product.price)}</strong></div>
          <button class="add-button" data-id="${product.id}" aria-label="أضف ${product.name} للسلة">+</button>
        </div>
      </div>
    </article>
  `).join("");
  document.querySelectorAll(".add-button").forEach(button => button.addEventListener("click", () => addToCart(Number(button.dataset.id))));
}

function filteredProducts() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  return products.filter(product =>
    (activeCategory === "الكل" || product.category === activeCategory) &&
    (!search || product.name.toLowerCase().includes(search) || product.category.includes(search))
  );
}

function addToCart(id) {
  const item = cart.find(entry => entry.id === id);
  if (item) item.quantity += 1;
  else cart.push({ id, quantity: 1 });
  saveCart();
  showToast("تمت الإضافة إلى السلة");
}

function saveCart() {
  localStorage.setItem("fudanCart", JSON.stringify(cart));
  renderCart();
}

function cartTotal() {
  return cart.reduce((sum, entry) => {
    const product = products.find(item => item.id === entry.id);
    return sum + (product ? product.price * entry.quantity : 0);
  }, 0);
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById("cartCount").textContent = count;
  const items = document.getElementById("cartItems");
  if (!cart.length) {
    items.innerHTML = '<div class="empty-cart"><div><div style="font-size:42px;margin-bottom:8px">🛒</div><strong>السلة فارغة</strong><p>أضف منتجات لتبدأ طلبك</p></div></div>';
  } else {
    items.innerHTML = cart.map(entry => {
      const product = products.find(item => item.id === entry.id);
      if (!product) return "";
      return `<div class="cart-item">
        <div class="cart-thumb" style="--gradient:${product.gradient || "#6d4ab7"}">${product.logo || "SD"}</div>
        <div><h4>${product.name}</h4><strong>${formatSDG(product.price * entry.quantity)}</strong></div>
        <div class="quantity"><button data-action="minus" data-id="${product.id}">−</button><span>${entry.quantity}</span><button data-action="plus" data-id="${product.id}">+</button></div>
      </div>`;
    }).join("");
  }
  document.getElementById("cartTotal").textContent = formatSDG(cartTotal());
  document.querySelectorAll(".quantity button").forEach(button => button.addEventListener("click", () => changeQuantity(Number(button.dataset.id), button.dataset.action)));
}

function changeQuantity(id, action) {
  const item = cart.find(entry => entry.id === id);
  if (!item) return;
  item.quantity += action === "plus" ? 1 : -1;
  if (item.quantity <= 0) cart = cart.filter(entry => entry.id !== id);
  saveCart();
}

function openLayer(element) {
  overlay.classList.add("open");
  element.classList.add("open");
}

function closeLayers() {
  overlay.classList.remove("open");
  cartDrawer.classList.remove("open");
  accountModal.classList.remove("open");
  checkoutModal.classList.remove("open");
  productModal.classList.remove("open");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function openAdmin() {
  closeLayers();
  adminPanel.classList.add("open");
  window.scrollTo({ top:0, behavior:"smooth" });
  history.replaceState(null, "", "#admin");
  renderAdmin();
}

function closeAdmin() {
  adminPanel.classList.remove("open");
  history.replaceState(null, "", location.pathname);
  window.scrollTo({ top:0, behavior:"smooth" });
}

function renderAdmin() {
  const sales = orders.reduce((sum, order) => sum + order.total, 0);
  document.getElementById("adminStats").innerHTML = `
    <div class="admin-stat"><small>المنتجات</small><strong>${products.length}</strong></div>
    <div class="admin-stat"><small>الطلبات</small><strong>${orders.length}</strong></div>
    <div class="admin-stat"><small>إيرادات تجريبية</small><strong>${formatSDG(sales)}</strong></div>
    <div class="admin-stat"><small>العملاء</small><strong>${new Set(orders.map(order => order.email)).size}</strong></div>
  `;
  document.querySelectorAll("[data-admin-tab]").forEach(button => button.classList.toggle("active", button.dataset.adminTab === adminTab));
  const title = { products:"المنتجات", orders:"الطلبات", settings:"الإعدادات" }[adminTab];
  document.getElementById("adminTitle").textContent = title;
  const table = document.getElementById("adminTable");
  document.getElementById("addProductButton").style.display = adminTab === "products" ? "inline-flex" : "none";

  if (adminTab === "products") {
    table.innerHTML = `<table class="admin-table"><thead><tr><th>المنتج</th><th>التصنيف</th><th>السعر</th><th>الإجراء</th></tr></thead><tbody>${products.map(product => `
      <tr><td>${product.name}</td><td>${product.category}</td><td>${formatSDG(product.price)}</td><td><div class="table-actions"><button data-edit="${product.id}">تعديل</button><button class="danger" data-delete="${product.id}">حذف</button></div></td></tr>`).join("")}</tbody></table>`;
    table.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => editProduct(Number(button.dataset.edit))));
    table.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => deleteProduct(Number(button.dataset.delete))));
  } else if (adminTab === "orders") {
    table.innerHTML = `<table class="admin-table"><thead><tr><th>الرقم</th><th>البريد</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>${orders.length ? orders.map(order => `<tr><td>#${order.id}</td><td>${order.email}</td><td>${formatSDG(order.total)}</td><td>تجريبي</td></tr>`).join("") : '<tr><td colspan="4">لا توجد طلبات بعد</td></tr>'}</tbody></table>`;
  } else {
    table.innerHTML = `<table class="admin-table"><tbody><tr><td>اسم المتجر</td><td>فودان ستور السودان</td></tr><tr><td>العملة</td><td>الجنيه السوداني (ج.س)</td></tr><tr><td>حالة المتجر</td><td>تجريبي — يحتاج ربط دفع وطلبات حقيقية</td></tr></tbody></table>`;
  }
}

function saveProducts() {
  localStorage.setItem("fudanProducts", JSON.stringify(products));
  renderProducts(filteredProducts());
  renderCart();
  renderAdmin();
}

function openProductModal(product) {
  document.getElementById("productModalTitle").textContent = product ? "تعديل المنتج" : "إضافة منتج";
  document.getElementById("productId").value = product?.id || "";
  document.getElementById("productName").value = product?.name || "";
  document.getElementById("productCategory").value = product?.category || "ألعاب";
  document.getElementById("productPrice").value = product?.price || "";
  document.getElementById("productBadge").value = product?.badge || "";
  openLayer(productModal);
}

function editProduct(id) {
  openProductModal(products.find(product => product.id === id));
}

function deleteProduct(id) {
  if (!confirm("هل تريد حذف هذا المنتج؟")) return;
  products = products.filter(product => product.id !== id);
  saveProducts();
  showToast("تم حذف المنتج");
}

document.getElementById("categories").addEventListener("click", event => {
  if (event.target.tagName !== "BUTTON") return;
  document.querySelectorAll(".categories button").forEach(button => button.classList.remove("active"));
  event.target.classList.add("active");
  activeCategory = event.target.dataset.category;
  renderProducts(filteredProducts());
});

document.getElementById("searchToggle").addEventListener("click", () => {
  document.getElementById("searchWrap").classList.toggle("open");
  if (document.getElementById("searchWrap").classList.contains("open")) document.getElementById("searchInput").focus();
});
document.getElementById("searchInput").addEventListener("input", () => renderProducts(filteredProducts()));
document.getElementById("cartButton").addEventListener("click", () => openLayer(cartDrawer));
document.getElementById("closeCart").addEventListener("click", closeLayers);
document.getElementById("accountButton").addEventListener("click", () => openLayer(accountModal));
document.getElementById("closeAccount").addEventListener("click", closeLayers);
document.getElementById("closeCheckout").addEventListener("click", closeLayers);
document.getElementById("closeProductModal").addEventListener("click", closeLayers);
overlay.addEventListener("click", closeLayers);
document.getElementById("adminNav").addEventListener("click", event => { event.preventDefault(); openAdmin(); });
document.getElementById("closeAdmin").addEventListener("click", closeAdmin);

document.querySelectorAll("[data-admin-tab]").forEach(button => button.addEventListener("click", () => {
  adminTab = button.dataset.adminTab;
  renderAdmin();
}));
document.getElementById("addProductButton").addEventListener("click", () => openProductModal());

document.getElementById("productForm").addEventListener("submit", event => {
  event.preventDefault();
  const idValue = document.getElementById("productId").value;
  const product = {
    id: idValue ? Number(idValue) : Date.now(),
    name: document.getElementById("productName").value.trim(),
    category: document.getElementById("productCategory").value,
    price: Number(document.getElementById("productPrice").value),
    badge: document.getElementById("productBadge").value.trim() || "متاح",
    logo: "SD",
    detail: "رقمي",
    glow:"#9b72f4",
    gradient:"linear-gradient(145deg,#9b72f4,#4b337e)"
  };
  if (idValue) products = products.map(item => item.id === Number(idValue) ? product : item);
  else products.unshift(product);
  saveProducts();
  closeLayers();
  showToast("تم حفظ المنتج");
});

document.getElementById("checkoutButton").addEventListener("click", () => {
  if (!cart.length) { showToast("أضف منتجًا إلى السلة أولًا"); return; }
  cartDrawer.classList.remove("open");
  document.getElementById("checkoutTotal").textContent = formatSDG(cartTotal());
  openLayer(checkoutModal);
});

document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  closeLayers();
  showToast("تم تسجيل الدخول بنجاح");
});

document.getElementById("checkoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const email = event.target.querySelector('input[type="email"]').value;
  orders.unshift({ id:Date.now(), email, total:cartTotal(), items:cart.map(item => ({ ...item })) });
  localStorage.setItem("fudanOrders", JSON.stringify(orders));
  closeLayers();
  cart = [];
  saveCart();
  renderAdmin();
  showToast("تم تسجيل الطلب التجريبي بنجاح");
});

renderProducts();
renderCart();
if (location.hash === "#admin") openAdmin();
