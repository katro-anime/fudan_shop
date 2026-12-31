import { supabase } from "./supabase-config.js";

(() => {
  const catalog = window.FUDAN_CATALOG || { services: [], whatsapp: "249110292075" };
  const $ = id => document.getElementById(id);
  const currency = value => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(value || 0)) + " ج.س";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const asset = value => {
    const raw = String(value || "");
    if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) return raw;
    return raw ? (raw.startsWith("assets/") ? raw : "assets/" + raw.replace(/^\//,"")) : "favicon.svg";
  };
  let products = [];
  let cart = [];
  const groupFor = key => catalog.services.find(s => s.key === key)?.group || "games";
  const serviceFor = key => catalog.services.find(s => s.key === key);
  const productById = id => products.find(p => p.id === id);
  const imageFor = p => asset(p.image_url || p.image || serviceFor(p.game_key)?.image);
  const readCart = () => { try { const x=JSON.parse(localStorage.getItem("fudan_cart")||"[]"); return Array.isArray(x)?x:[]; } catch { return []; } };
  const saveCart = () => { localStorage.setItem("fudan_cart", JSON.stringify(cart)); renderCart(); };
  const setStatus = (node, message, error=false) => { if (!node) return; node.textContent=message; node.hidden=false; node.style.color=error?"#b42318":"#17633a"; };

  async function loadProducts() {
    const { data, error } = await supabase.from("products")
      .select("id,name,description,category,game_key,image_url,price,active,delivery_method")
      .eq("active", true).order("name");
    if (error) throw error;
    products = (data || []).map(p => ({...p, price:Number(p.price||0)}));
    cart = readCart().filter(row => products.some(p=>p.id===row.id) && Number.isInteger(row.quantity) && row.quantity>0);
    saveCart();
  }

  function renderRails() {
    for (const group of ["games","cards","subscriptions","telecom"]) {
      const rail = $(({games:"gameServices",cards:"cardServices",subscriptions:"subscriptionServices",telecom:"telecomServices"})[group]);
      if (!rail) continue;
      const services = catalog.services.filter(s=>s.group===group);
      rail.innerHTML = services.map(s=>{
        const count=products.filter(p=>p.game_key===s.key).length;
        return '<a class="category-card" href="game.html?g='+encodeURIComponent(s.key)+'"><div class="category-image"><img src="'+esc(asset(s.image))+'" alt="'+esc(s.name)+'" loading="lazy" onerror="this.remove()"><span class="category-placeholder">'+esc(s.icon)+'</span></div><div class="category-name">'+esc(s.name)+'<small>'+count+' باقات</small></div></a>';
      }).join("");
    }
  }

  function productCard(p) {
    return '<article class="product-card"><img src="'+esc(imageFor(p))+'" alt="'+esc(p.name)+'" loading="lazy" onerror="this.src=\'favicon.svg\'"><div class="product-card-content"><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"")+'</p><div class="product-card-footer"><strong class="sdg-price">'+currency(p.price)+'</strong><button class="small-button" data-add-product="'+esc(p.id)+'">أضف للسلة</button></div></div></article>';
  }

  function initHome() {
    renderRails();
    const search=$("serviceSearch");
    search?.addEventListener("input",()=>{const q=search.value.trim().toLocaleLowerCase();document.querySelectorAll(".category-card").forEach(card=>card.hidden=q&&!card.textContent.toLocaleLowerCase().includes(q));});
    const menu=$("sideMenu"), backdrop=$("menuBackdrop");
    const close=()=>{menu?.classList.remove("open");backdrop?.classList.remove("open");};
    $("menuToggle")?.addEventListener("click",()=>{menu?.classList.add("open");backdrop?.classList.add("open");});
    $("menuClose")?.addEventListener("click",close);backdrop?.addEventListener("click",close);
    menu?.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener("click",close));
    const notice=document.querySelector(".catalog-notice");
    if(notice) notice.textContent="الأسعار والتوفر المعروضان يتم تحديثهما من قاعدة بيانات FUDAN SHOP.";
  }

  function initService() {
    const params=new URLSearchParams(location.search), key=params.get("g"), requested=params.get("group");
    const service=serviceFor(key), heading=$("serviceTitle"), desc=$("serviceDescription"), filters=$("serviceFilters"), grid=$("productsGrid");
    const groupNames={games:"شحن الألعاب",cards:"البطاقات الرقمية",subscriptions:"الاشتراكات والخدمات",telecom:"خدمات الاتصالات"};
    if(service){heading.textContent=service.name;desc.textContent="اختر الباقة المناسبة وأضفها إلى سلتك.";}
    else if(requested) heading.textContent=groupNames[requested]||"خدمات FUDAN SHOP";
    const groups=[{key:"all",label:"الكل"},{key:"games",label:"الألعاب"},{key:"cards",label:"البطاقات"},{key:"subscriptions",label:"الاشتراكات"},{key:"telecom",label:"الاتصالات"}];
    let active=service?service.group:(requested||"all"), selected=service;
    const show=()=>{
      filters.innerHTML=groups.map(g=>'<button class="'+(active===g.key?"active":"")+'" data-filter="'+g.key+'">'+g.label+'</button>').join("");
      const list=products.filter(p=>selected?p.game_key===selected.key:active==="all"||groupFor(p.game_key)===active);
      grid.innerHTML=list.length?list.map(productCard).join(""):'<div class="empty-state">لا توجد منتجات متاحة في هذا القسم حالياً.</div>';
    };
    filters?.addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;active=b.dataset.filter;selected=null;show();});
    show();
  }

  function addToCart(id) {
    const p=productById(id);if(!p)return;
    const row=cart.find(x=>x.id===id);if(row)row.quantity++;else cart.push({id,quantity:1});
    saveCart();
    const button=document.querySelector('[data-add-product="'+CSS.escape(id)+'"]');
    if(button){const old=button.textContent;button.textContent="أُضيفت للسلة";setTimeout(()=>{if(button.isConnected)button.textContent=old;},900);}
  }
  const total=()=>cart.reduce((sum,row)=>sum+(productById(row.id)?.price||0)*row.quantity,0);

  function renderCart() {
    document.querySelectorAll("[data-cart-count]").forEach(el=>el.textContent=cart.reduce((s,r)=>s+r.quantity,0));
    const rows=$("cartRows"), totalEl=$("cartTotal");if(!rows||!totalEl)return;
    rows.innerHTML=cart.length?cart.map(row=>{const p=productById(row.id);if(!p)return"";return '<div class="cart-row"><span>'+esc(p.name)+'</span><strong>'+currency(p.price*row.quantity)+'</strong><div class="qty-tools"><button data-qty="minus" data-id="'+esc(p.id)+'">−</button><span>'+row.quantity+'</span><button data-qty="plus" data-id="'+esc(p.id)+'">+</button><button data-qty="remove" data-id="'+esc(p.id)+'">حذف</button></div></div>';}).join(""):'<div class="empty-state">السلة فارغة. اختر باقة لإضافتها.</div>';
    totalEl.textContent=currency(total());
    rows.querySelectorAll("[data-qty]").forEach(b=>b.addEventListener("click",()=>{const row=cart.find(x=>x.id===b.dataset.id);if(!row)return;if(b.dataset.qty==="remove"||(b.dataset.qty==="minus"&&row.quantity===1))cart=cart.filter(x=>x.id!==row.id);else if(b.dataset.qty==="plus")row.quantity++;else row.quantity--;saveCart();}));
  }

  function initCart() {
    const modal=$("cartModal");if(!modal)return;
    document.querySelectorAll("[data-open-cart]").forEach(b=>b.addEventListener("click",()=>modal.classList.add("open")));
    modal.querySelectorAll("[data-close-modal]").forEach(b=>b.addEventListener("click",()=>modal.classList.remove("open")));
    modal.addEventListener("click",e=>{if(e.target===modal)modal.classList.remove("open");});
    $("checkoutButton")?.addEventListener("click",async()=>{
      const msg=$("checkoutMessage");if(!cart.length){setStatus(msg,"السلة فارغة.",true);return;}
      const {data:{session}}=await supabase.auth.getSession();
      if(!session){location.href="login.html?next=checkout";return;}
      const delivery=$("deliveryData")?.value.trim()||"", note=$("customerNote")?.value.trim()||"";
      if(!delivery){setStatus(msg,"أدخل بيانات التسليم المطلوبة (مثل Player ID أو رقم الهاتف).",true);return;}
      const button=$("checkoutButton");button.disabled=true;button.textContent="جارٍ إنشاء الطلب...";
      let completed=0, failed=null;
      try{
        for(const row of cart){
          const p=productById(row.id);
          const {error}=await supabase.rpc("create_order_and_charge",{
            p_product_id:p.id,p_quantity:row.quantity,
            p_delivery_data:{customer_input:delivery,game_key:p.game_key,delivery_method:p.delivery_method||"player_id"},
            p_customer_note:note
          });
          if(error)throw error;
          completed++;
        }
        cart=[];saveCart();setStatus(msg,"تم تسجيل "+completed+" طلب بنجاح وخصم قيمته من محفظتك. يمكنك متابعة الحالة من حسابك.");
        $("deliveryData").value="";$("customerNote").value="";
        setTimeout(()=>{location.href="account.html";},1800);
      }catch(error){
        failed=error;setStatus(msg,completed?"تم تسجيل "+completed+" طلب/طلبات، وتعذر إكمال الباقي: "+error.message:"تعذر إنشاء الطلب: "+error.message,true);
      }finally{button.disabled=false;button.textContent="تأكيد الشراء من المحفظة";}
    });
    renderCart();
  }

  function initTopup() {
    const form=$("topupForm");if(!form)return;
    (async()=>{const {data,error}=await supabase.from("payment_accounts").select("id,provider,account_name,account_number,instructions,fee_percent").eq("active",true).order("sort_order");
      if(error){setStatus($("topupMessage"),"تعذر تحميل حسابات الدفع: "+error.message,true);return;}
      window.FUDAN_PAYMENT_ACCOUNTS=data||[];
      $("paymentAccount").innerHTML='<option value="">اختر حساب التحويل</option>'+window.FUDAN_PAYMENT_ACCOUNTS.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.provider)+' — '+esc(a.account_name)+' ('+esc(a.account_number)+')'+(Number(a.fee_percent)>0?' — رسوم '+a.fee_percent+'%':'')+'</option>').join("");
      $("paymentAccount").addEventListener("change",()=>{const a=window.FUDAN_PAYMENT_ACCOUNTS.find(x=>x.id===$("paymentAccount").value);$("paymentDetails").textContent=a?[a.account_name,a.account_number,a.instructions].filter(Boolean).join(" — "):"";});
    })();
    form.addEventListener("submit",async e=>{
      e.preventDefault();const msg=$("topupMessage");
      const {data:{session}}=await supabase.auth.getSession();
      if(!session){location.href="login.html?next=topup";return;}
      const accountId=$("paymentAccount").value;
      const account=window.FUDAN_PAYMENT_ACCOUNTS?.find(x=>x.id===accountId);
      if(!account){setStatus(msg,"اختر حساب الدفع أولاً.",true);return;}
      const amount=Number($("topupAmount").value),fee=Number((amount*Number(account.fee_percent||0)/100).toFixed(2));
      const payload={user_id:session.user.id,payment_account_id:account.id,provider:account.provider,amount,fee,reference_number:$("paymentReference").value.trim(),customer_note:$("topupNote")?.value.trim()||"",status:"pending"};
      const {error}=await supabase.from("topup_requests").insert(payload);
      if(error){setStatus(msg,"تعذر إرسال طلب الشحن: "+error.message,true);return;}
      form.reset();setStatus(msg,"تم إرسال طلب الشحن بنجاح. سيظهر في حسابك بعد مراجعته من الإدارة.");
    });
  }

  document.addEventListener("click",e=>{const b=e.target.closest("[data-add-product]");if(b)addToCart(b.dataset.addProduct);});
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a=>a.href="https://wa.me/"+catalog.whatsapp);
  initCart();

  (async()=>{
    try{await loadProducts();if(document.body.dataset.page==="home")initHome();if(document.body.dataset.page==="service")initService();if(document.body.dataset.page==="topup")initTopup();}
    catch(error){console.error(error);const target=$("productsGrid")||$("gameServices")||$("authMessage");if(target)target.innerHTML='<div class="empty-state">تعذر تحميل المنتجات من قاعدة البيانات: '+esc(error.message)+'</div>';}
  })();
})();