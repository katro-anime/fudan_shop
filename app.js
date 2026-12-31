(() => {
  const catalog = window.FUDAN_CATALOG;
  const currency = value => `${new Intl.NumberFormat("ar-SD", { maximumFractionDigits: 0 }).format(value)} ج.س`;
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
  const storage = {
    get(key, fallback) {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  };
  const originalProducts = catalog.products;
  let products = storage.get("fudan_catalog_override", originalProducts);
  if (!Array.isArray(products)) products = originalProducts;
  let cart = storage.get("fudan_cart", []);
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(row => products.some(product => product.id === row.id) && Number.isInteger(row.quantity) && row.quantity > 0);

  const serviceByKey = key => catalog.services.find(service => service.key === key);
  const productById = id => products.find(product => product.id === id);
  const whatsappUrl = message => `https://wa.me/${catalog.whatsapp}?text=${encodeURIComponent(message)}`;
  const assetUrl = file => `assets/${encodeURIComponent(file || "")}`;

  function getCount(key) {
    return products.filter(product => product.service === key).length;
  }

  function renderServiceRail(group, elementId) {
    const rail = document.getElementById(elementId);
    if (!rail) return;
    rail.innerHTML = catalog.services.filter(service => service.group === group).map(service => {
      const image = `<img src="${assetUrl(service.image)}" alt="${escapeHtml(service.name)}" loading="lazy" onerror="this.remove()">`;
      return `<a class="category-card" href="game.html?g=${encodeURIComponent(service.key)}">
        <div class="category-image">${image}<span class="category-placeholder">${escapeHtml(service.icon)}</span></div>
        <div class="category-name">${escapeHtml(service.name)}<small>${getCount(service.key)} باقات</small></div>
      </a>`;
    }).join("");
  }

  function initHome() {
    renderServiceRail("games", "gameServices");
    renderServiceRail("cards", "cardServices");
    renderServiceRail("subscriptions", "subscriptionServices");
    renderServiceRail("telecom", "telecomServices");
    const search = document.getElementById("serviceSearch");
    if (search) search.addEventListener("input", () => {
      const query = search.value.trim().toLocaleLowerCase();
      document.querySelectorAll(".category-card").forEach(card => {
        card.hidden = query.length > 0 && !card.textContent.toLocaleLowerCase().includes(query);
      });
    });
    const toggle = document.getElementById("menuToggle");
    const menu = document.getElementById("sideMenu");
    const backdrop = document.getElementById("menuBackdrop");
    const close = () => { menu?.classList.remove("open"); backdrop?.classList.remove("open"); };
    toggle?.addEventListener("click", () => { menu?.classList.add("open"); backdrop?.classList.add("open"); });
    document.getElementById("menuClose")?.addEventListener("click", close);
    backdrop?.addEventListener("click", close);
    menu?.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click", close));
  }

  function productCard(product) {
    const image = `<img src="${assetUrl(product.image || serviceByKey(product.service)?.image)}" alt="${escapeHtml(product.name)}" loading="lazy">`;
    return `<article class="product-card">
      ${image}
      <div class="product-card-content">
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description || "")}</p>
        <div class="product-card-footer"><strong class="sdg-price">${currency(product.price)}</strong>
          <button class="small-button" data-add-product="${product.id}">أضف للسلة</button>
        </div>
      </div>
    </article>`;
  }

  function initServicePage() {
    const params = new URLSearchParams(location.search);
    const key = params.get("g");
    const requestedGroup = params.get("group");
    const service = serviceByKey(key);
    const heading = document.getElementById("serviceTitle");
    const description = document.getElementById("serviceDescription");
    const filterRow = document.getElementById("serviceFilters");
    const grid = document.getElementById("productsGrid");
    if (service) {
      heading.textContent = service.name;
      description.textContent = `اختر الباقة المناسبة لخدمة ${service.name} وأرسل طلبك عبر واتساب.`;
    } else if (requestedGroup) {
      const groupNames = { games:"شحن الألعاب", cards:"البطاقات الرقمية", subscriptions:"الاشتراكات والخدمات", telecom:"خدمات الاتصالات" };
      heading.textContent = groupNames[requestedGroup] || "خدمات FUDAN SHOP";
    }

    const groups = [
      { key:"all", label:"الكل" },
      { key:"games", label:"الألعاب" },
      { key:"cards", label:"البطاقات" },
      { key:"subscriptions", label:"الاشتراكات" },
      { key:"telecom", label:"الاتصالات" }
    ];
    let active = service ? service.group : (requestedGroup || "all");
    let selectedService = service;
    const show = () => {
      filterRow.innerHTML = groups.map(group => `<button class="${active === group.key ? "active" : ""}" data-filter="${group.key}">${group.label}</button>`).join("");
      const allowedKeys = catalog.services.filter(item => active === "all" || item.group === active).map(item => item.key);
      const filtered = products.filter(product => selectedService ? product.service === selectedService.key : allowedKeys.includes(product.service));
      grid.innerHTML = filtered.length ? filtered.map(productCard).join("") : '<div class="empty-state">لا توجد باقات مضافة لهذا القسم حاليًا.</div>';
      grid.querySelectorAll("[data-add-product]").forEach(button => button.addEventListener("click", () => addToCart(Number(button.dataset.addProduct))));
    };
    filterRow.addEventListener("click", event => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      active = button.dataset.filter;
      selectedService = null;
      show();
    });
    show();
  }

  function saveCart() {
    storage.set("fudan_cart", cart);
    renderCart();
  }

  function addToCart(id) {
    if (!productById(id)) return;
    const item = cart.find(row => row.id === id);
    if (item) item.quantity += 1;
    else cart.push({ id, quantity:1 });
    saveCart();
    const button = document.querySelector(`[data-add-product="${id}"]`);
    if (button) {
      const previous = button.textContent;
      button.textContent = "تمت الإضافة";
      setTimeout(() => { if (button.isConnected) button.textContent = previous; }, 1100);
    }
  }

  function total() {
    return cart.reduce((sum, row) => sum + (productById(row.id)?.price || 0) * row.quantity, 0);
  }

  function renderCart() {
    document.querySelectorAll("[data-cart-count]").forEach(element => {
      element.textContent = cart.reduce((sum, row) => sum + row.quantity, 0);
    });
    const rows = document.getElementById("cartRows");
    const totalElement = document.getElementById("cartTotal");
    if (!rows || !totalElement) return;
    rows.innerHTML = cart.length ? cart.map(row => {
      const product = productById(row.id);
      if (!product) return "";
      return `<div class="cart-row"><span>${escapeHtml(product.name)}</span><strong>${currency(product.price * row.quantity)}</strong>
        <div class="qty-tools"><button data-qty="minus" data-id="${row.id}" aria-label="تقليل">−</button><span>${row.quantity}</span><button data-qty="plus" data-id="${row.id}" aria-label="زيادة">+</button><button data-qty="remove" data-id="${row.id}">حذف</button></div>
      </div>`;
    }).join("") : '<div class="empty-state">السلة فارغة. اختر باقة لإضافتها.</div>';
    totalElement.textContent = currency(total());
    rows.querySelectorAll("[data-qty]").forEach(button => button.addEventListener("click", () => {
      const id = Number(button.dataset.id);
      const row = cart.find(item => item.id === id);
      if (!row) return;
      if (button.dataset.qty === "remove") cart = cart.filter(item => item.id !== id);
      else if (button.dataset.qty === "plus") row.quantity += 1;
      else if (row.quantity > 1) row.quantity -= 1;
      else cart = cart.filter(item => item.id !== id);
      saveCart();
    }));
  }

  function initCart() {
    const modal = document.getElementById("cartModal");
    if (!modal) return;
    document.querySelectorAll("[data-open-cart]").forEach(button => button.addEventListener("click", () => modal.classList.add("open")));
    modal.querySelectorAll("[data-close-modal]").forEach(button => button.addEventListener("click", () => modal.classList.remove("open")));
    modal.addEventListener("click", event => { if (event.target === modal) modal.classList.remove("open"); });
    document.getElementById("checkoutButton")?.addEventListener("click", () => {
      if (!cart.length) return;
      const lines = cart.map(row => {
        const product = productById(row.id);
        return `- ${product.name} × ${row.quantity}: ${currency(product.price * row.quantity)}`;
      });
      const message = `السلام عليكم، أريد طلب من FUDAN SHOP:\n${lines.join("\n")}\nالإجمالي التقريبي: ${currency(total())}\nيرجى تأكيد السعر والتوفر.`;
      window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
    });
    renderCart();
  }

  function initTopup() {
    const form = document.getElementById("topupForm");
    form?.addEventListener("submit", event => {
      event.preventDefault();
      const network = document.getElementById("network").value;
      const phone = document.getElementById("phoneNumber").value.trim();
      const amount = document.getElementById("topupAmount").value;
      const message = `السلام عليكم، أريد طلب شحن رصيد:\nالشبكة: ${network}\nالرقم: ${phone}\nالقيمة: ${currency(Number(amount))}\nيرجى تأكيد السعر والتوفر.`;
      window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
    });
  }

  function initAdmin() {
    const tbody = document.getElementById("adminProducts");
    if (!tbody) return;
    const count = document.getElementById("adminProductCount");
    const form = document.getElementById("adminProductForm");
    const serviceSelect = document.getElementById("editService");
    serviceSelect.innerHTML = catalog.services.map(service => `<option value="${service.key}">${escapeHtml(service.name)}</option>`).join("");
    const save = () => {
      storage.set("fudan_catalog_override", products);
      render();
    };
    const render = () => {
      count.textContent = products.length;
      tbody.innerHTML = products.map(product => `<tr><td>${escapeHtml(product.name)}</td><td>${escapeHtml(serviceByKey(product.service)?.name || product.service)}</td><td>${currency(product.price)}</td><td><div class="admin-actions"><button data-edit="${product.id}">تعديل</button><button class="delete" data-delete="${product.id}">حذف</button></div></td></tr>`).join("");
      tbody.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => {
        const product = productById(Number(button.dataset.edit));
        if (!product) return;
        document.getElementById("adminFormTitle").textContent = "تعديل منتج";
        document.getElementById("editProductId").value = product.id;
        document.getElementById("editName").value = product.name;
        document.getElementById("editService").value = product.service;
        document.getElementById("editPrice").value = product.price;
        document.getElementById("editDescription").value = product.description || "";
        form.hidden = false;
        form.scrollIntoView({ behavior:"smooth", block:"center" });
      }));
      tbody.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", () => {
        const id = Number(button.dataset.delete);
        if (!confirm("حذف هذا المنتج من الكتالوج المحلي؟")) return;
        products = products.filter(product => product.id !== id);
        cart = cart.filter(row => row.id !== id);
        save();
      }));
    };
    document.getElementById("newProduct").addEventListener("click", () => {
      form.reset();
      document.getElementById("adminFormTitle").textContent = "إضافة منتج";
      document.getElementById("editProductId").value = "";
      form.hidden = false;
      form.scrollIntoView({ behavior:"smooth", block:"center" });
    });
    document.getElementById("cancelEdit").addEventListener("click", () => { form.hidden = true; });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const id = Number(document.getElementById("editProductId").value) || Date.now();
      const serviceKey = serviceSelect.value;
      const service = serviceByKey(serviceKey);
      const product = {
        id,
        service:serviceKey,
        name:document.getElementById("editName").value.trim(),
        price:Number(document.getElementById("editPrice").value),
        image:service.image,
        description:document.getElementById("editDescription").value.trim()
      };
      if (!product.name || !Number.isFinite(product.price) || product.price < 1) return;
      const index = products.findIndex(item => item.id === id);
      if (index >= 0) products[index] = product;
      else products.unshift(product);
      save();
      form.hidden = true;
    });
    document.getElementById("exportCatalog").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(products, null, 2)], { type:"application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "fudan-shop-catalog.json";
      link.click();
      URL.revokeObjectURL(link.href);
    });
    document.getElementById("resetCatalog").addEventListener("click", () => {
      if (!confirm("استعادة الأسعار والمنتجات الافتراضية على هذا الجهاز؟")) return;
      products = originalProducts;
      storage.set("fudan_catalog_override", products);
      render();
    });
    render();
  }

  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(link => {
    link.href = `https://wa.me/${catalog.whatsapp}`;
  });
  if (document.body.dataset.page === "home") initHome();
  if (document.body.dataset.page === "service") initServicePage();
  if (document.body.dataset.page === "topup") initTopup();
  if (document.body.dataset.page === "admin") initAdmin();
  initCart();
})();
