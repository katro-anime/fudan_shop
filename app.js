import { supabase } from "./supabase-config.js";

(() => {
  const catalog=window.FUDAN_CATALOG||{services:[],whatsapp:"249110292075"};
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
  const asset=v=>{const s=String(v||"");return /^https?:\/\//i.test(s)||s.startsWith("data:")?s:(s?(s.startsWith("assets/")?s:"assets/"+s.replace(/^\//,"")):"favicon.svg");};
  const service=k=>catalog.services.find(s=>s.key===k);
  const groupName={games:"شحن الألعاب",cards:"بطاقات الألعاب",subscriptions:"الاشتراكات والتطبيقات",telecom:"الخدمات الأخرى"};
  let products=[],cart=[],walletBalance=null,activeProduct=null;
  const cartKey="fudan_cart_v2";
  const getCart=()=>{try{const x=JSON.parse(localStorage.getItem(cartKey)||"[]");return Array.isArray(x)?x:[]}catch{return[]}};
  const saveCart=()=>{const safe=cart.map(row=>{const copy={...row};try{const d=JSON.parse(copy.delivery_data||"{}");if(d&&typeof d==="object"&&d.account_type==="account")delete d.password;copy.delivery_data=JSON.stringify(d);}catch{}return copy;});localStorage.setItem(cartKey,JSON.stringify(safe));renderCart();};
  const product=id=>products.find(p=>String(p.id)===String(id));
  const img=p=>asset(p.image_url||service(p.game_key)?.image);
  const setMsg=(el,msg,bad=false)=>{if(!el)return;el.textContent=msg;el.hidden=false;el.dataset.type=bad?"error":"success";};
  const validGroups=["games","cards","subscriptions","telecom"];
  // The catalog service is the source of truth; product.category is only a fallback.
  const groupOf=p=>{
    const catalogGroup=service(p.game_key)?.group;
    if(validGroups.includes(catalogGroup))return catalogGroup;
    return validGroups.includes(p.category)?p.category:"";
  };
  async function loadProducts(){
    const {data,error}=await supabase.from("products").select("id,name,description,category,game_key,image_url,price,active,delivery_method").eq("active",true).order("name");
    if(error)throw error;
    products=(data||[]).map(p=>({...p,price:Number(p.price||0)}));
    cart=getCart().filter(x=>product(x.id)&&Number.isInteger(Number(x.quantity))&&Number(x.quantity)>0).map(x=>({...x,quantity:Number(x.quantity),delivery_data:x.delivery_data||""}));
    saveCart();
  }
  async function getBalance(){
    const {data:{session}}=await supabase.auth.getSession();if(!session)return null;
    const {data,error}=await supabase.from("wallets").select("balance").eq("user_id",session.user.id).maybeSingle();
    if(error)throw error;walletBalance=Number(data?.balance||0);return walletBalance;
  }
  function card(p){
    return '<article class="shop-product"><a class="shop-product-image" href="game.html?g='+encodeURIComponent(p.game_key)+'&product='+encodeURIComponent(p.id)+'"><img loading="eager" fetchpriority="high" decoding="async" src="'+esc(img(p))+'" alt="'+esc(p.name)+'" onerror="this.src=\'favicon.svg\'"></a><div class="shop-product-body"><span class="product-category">'+esc(groupName[groupOf(p)]||"منتج رقمي")+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||"شحن سريع وآمن عبر FUDAN SHOP.")+'</p><div class="shop-product-bottom"><strong>'+money(p.price)+'</strong><button class="shop-add" data-details="'+esc(p.id)+'">اختر الباقة</button></div></div></article>';
  }
  function renderHome(){
    const mapping={games:"gameServices",cards:"cardServices",subscriptions:"subscriptionServices",telecom:"telecomServices"};
    for(const [g,id] of Object.entries(mapping)){
      const el=$(id);if(!el)continue;
      const items=catalog.services.filter(s=>s.group===g);
      el.innerHTML=items.map(s=>{
        const count=products.filter(p=>p.game_key===s.key).length;
        return '<a class="shop-category" href="game.html?g='+encodeURIComponent(s.key)+'"><span class="shop-category-img"><img src="'+esc(asset(s.image))+'" alt="'+esc(s.name)+'" onerror="this.style.opacity=0"></span><b>'+esc(s.name)+'</b><small>'+count+' منتجات</small></a>';
      }).join("");
    }
    for(const g of ["games","cards","subscriptions","telecom"]){
      const target=$("products-"+g);if(target)target.innerHTML=products.filter(p=>groupOf(p)===g).slice(0,8).map(card).join("")||'<p class="empty-state">لا توجد منتجات في هذا القسم.</p>';
    }
    const search=$("serviceSearch"),results=$("searchResults");
    search?.addEventListener("input",()=>{
      const q=search.value.trim().toLowerCase();
      if(!results)return;
      if(!q){results.hidden=true;return;}
      const matches=products.filter(p=>groupOf(p)&&(p.name+" "+p.description+" "+p.game_key).toLowerCase().includes(q)).slice(0,8);
      results.innerHTML=matches.length?matches.map(p=>'<button class="search-result" data-details="'+esc(p.id)+'"><img src="'+esc(img(p))+'" alt=""><span>'+esc(p.name)+'<small>'+money(p.price)+'</small></span></button>').join(""):'<div class="empty-state">لا توجد نتائج مطابقة.</div>';
      results.hidden=false;
    });
    document.addEventListener("click",e=>{if(!e.target.closest(".search-wrap")){if(results)results.hidden=true;}});
    $("menuToggle")?.addEventListener("click",()=>$("sideMenu")?.classList.add("open"));
    $("menuClose")?.addEventListener("click",()=>$("sideMenu")?.classList.remove("open"));
    $("menuBackdrop")?.addEventListener("click",()=>$("sideMenu")?.classList.remove("open"));
  }
  function gamePackageCard(p){
    return '<article class="gem-package-card" role="button" tabindex="0" data-details="' + esc(p.id) + '"><span class="gem-package-name">' + esc(p.name) + '</span><span class="gem-package-price">' + money(p.price) + '</span></article>';
  }
  function renderService(){
    const params=new URLSearchParams(location.search),key=params.get("g"),group=params.get("group"),single=params.get("product");
    const s=service(key),heading=$("serviceTitle"),desc=$("serviceDescription"),grid=$("productsGrid");
    if(heading)heading.textContent=s?.name||groupName[group]||"متجر FUDAN SHOP";
    if(desc)desc.textContent=s?"اختر طريقة الشحن أولاً، ثم اختر الباقة المناسبة.":"تصفح المنتجات واختر ما يناسبك.";
    let active=s?s.group:(group||"all"),selected=s,mode="";
    const filters=$("serviceFilters");
    const groups=[["all","الكل"],["games","شحن الألعاب"],["cards","بطاقات الألعاب"],["subscriptions","الاشتراكات"],["telecom","خدمات أخرى"]];
    const draw=()=>{
      const groupButtons=selected?"":groups.map(([k,label])=>'<button class="'+(active===k?"active":"")+'" data-filter="'+k+'">'+label+'</button>').join("");
      const gameModes=selected&&selected.group==="games"&&!mode?'<div class="service-cover-grid"><button type="button" class="service-cover-card account-cover" data-mode="account"><img src="'+esc(asset(selected.image))+'" alt=""><span class="service-cover-shade"></span><b>الشحن عبر الحساب</b><small>اضغط لعرض الخدمات والباقات</small></button><button type="button" class="service-cover-card id-cover" data-mode="player_id"><img src="'+esc(asset(selected.image))+'" alt=""><span class="service-cover-shade"></span><b>الشحن عبر ID</b><small>اضغط لعرض الخدمات والباقات</small></button></div>':"";
      if(filters)filters.innerHTML=groupButtons+(selected&&selected.group==="games"&&mode?'<button type="button" class="service-mode-back" data-reset-mode>‹ العودة لاختيار طريقة الشحن</button>':"")+gameModes;
      let list=products.filter(p=>groupOf(p)&&(selected?p.game_key===selected.key:(active==="all"||groupOf(p)===active)));
      if(selected&&selected.group==="games"&&mode==="account")list=list.filter(p=>["account_only","account_credentials"].includes(p.delivery_method));
      if(selected&&selected.group==="games"&&mode==="player_id")list=list.filter(p=>p.delivery_method==="player_id");
      if(single)list=list.filter(p=>String(p.id)===single);
      if(grid){const empty='<div class="empty-state">'+(selected&&selected.group==="games"?(mode==="account"?"لا توجد باقات شحن عبر الحساب لهذه اللعبة حالياً.":"لا توجد باقات شحن عبر ID لهذه اللعبة حالياً."):"لا توجد باقات متاحة في هذا القسم حالياً.")+'</div>';grid.innerHTML=selected&&selected.group==="games"?(mode?(list.length?'<div class="gem-packages-heading">الباقات والأسعار</div>'+list.map(gamePackageCard).join(""):empty):'<div class="empty-state">اختر طريقة الشحن لعرض الباقات والأسعار.</div>'):(list.map(card).join("")||empty);}
    };
    filters?.addEventListener("click",e=>{
      if(e.target.closest("[data-reset-mode]")){mode="";draw();return;}
      const modeButton=e.target.closest("[data-mode]");
      if(modeButton){mode=modeButton.dataset.mode;draw();return;}
      const b=e.target.closest("[data-filter]");if(!b)return;
      active=b.dataset.filter;selected=null;mode="";draw();
    });
    draw();
    const search=$("serviceSearch"),results=$("searchResults");
    search?.addEventListener("input",()=>{
      const q=search.value.trim().toLowerCase();if(!results)return;
      if(!q){results.hidden=true;return;}
      const matches=products.filter(p=>groupOf(p)&&(p.name+" "+p.description+" "+p.game_key).toLowerCase().includes(q)).slice(0,8);
      results.innerHTML=matches.map(p=>'<button class="search-result" data-details="'+esc(p.id)+'"><img src="'+esc(img(p))+'" alt=""><span>'+esc(p.name)+'<small>'+money(p.price)+'</small></span></button>').join("")||'<div class="empty-state">لا توجد نتائج مطابقة.</div>';results.hidden=false;
    });
    if(single){const p=product(single);if(p)openProduct(p.id);}
  }
  function isAccountMethod(m){return ["account_only","account_credentials"].includes(m);}
  function openProduct(id){
    const p=product(id);if(!p)return;activeProduct=p;
    const modal=$("productModal");if(!modal){addToCart(id);return;}
    $("detailImage").src=img(p);$("detailName").textContent=p.name;$("detailDescription").textContent=p.description||"خدمة رقمية من FUDAN SHOP.";
    $("detailPrice").textContent=money(p.price);$("detailMethod").textContent=methodLabel(p.delivery_method);
    $("detailQuantity").value=1;$("detailNote").value="";
    const fields=$("detailDeliveryFields");
    if(fields){
      if(isAccountMethod(p.delivery_method)){
        fields.innerHTML='<div class="delivery-fields"><label>نوع الحساب</label><div class="platforms"><button type="button" class="platform-option active" data-platform="facebook">Facebook</button><button type="button" class="platform-option" data-platform="google">Google</button><button type="button" class="platform-option" data-platform="twitter">X / Twitter</button></div><label>البريد الإلكتروني أو رقم الهاتف<input id="accountEmail" type="text" autocomplete="username" placeholder="بيانات تسجيل الدخول"></label><label>كلمة مرور الحساب<input id="accountPassword" type="password" autocomplete="off" placeholder="أدخل كلمة المرور"></label><label>رقم هاتف للتواصل<input id="accountContact" type="tel" placeholder="رقم التواصل"></label></div>';
        fields.dataset.platform="facebook";
      }else if(p.delivery_method==="player_id"){
        fields.innerHTML='<div class="delivery-fields"><label>Player ID / UID<input id="playerIdInput" type="text" placeholder="أدخل معرف اللاعب"></label><label>رقم هاتف للتواصل<input id="accountContact" type="tel" placeholder="رقم التواصل"></label></div>';
      }else{
        fields.innerHTML='<label class="delivery-fields">'+esc(methodLabel(p.delivery_method))+'<input id="detailDelivery" placeholder="'+esc(methodLabel(p.delivery_method))+'"></label>';
      }
    }
    $("productModal").classList.add("open");
  }
  function methodLabel(m){return ({player_id:"معرّف اللاعب / Player ID",phone:"رقم الهاتف",email:"البريد الإلكتروني",redeem_code:"البريد الإلكتروني لاستلام الكود",account_only:"الشحن عبر الحساب",account_credentials:"الشحن عبر الحساب",auto:"تسليم تلقائي"}[m]||"بيانات التسليم");}
  function addToCart(id,qty=1,delivery="",note=""){
    const p=product(id);if(!p)return;
    const row=cart.find(x=>String(x.id)===String(id)&&x.delivery_data===delivery);
    if(row){row.quantity+=qty;}else cart.push({id:p.id,quantity:qty,delivery_data:delivery,customer_note:note});
    saveCart();
  }
  function renderCart(){
    const count=cart.reduce((n,x)=>n+x.quantity,0);
    document.querySelectorAll("[data-cart-count]").forEach(el=>el.textContent=count);
    const rows=$("cartRows"),total=$("cartTotal");if(!rows||!total)return;
    rows.innerHTML=cart.length?cart.map((x,i)=>{
      const p=product(x.id);if(!p)return"";
      let summary=x.delivery_data||"",account=isAccountMethod(p.delivery_method),structured=account||p.delivery_method==="player_id";
      if(account){try{const d=JSON.parse(summary);summary=[d.platform,d.email,d.contact_phone].filter(Boolean).join(" · ");}catch{}}
      const readonly=structured?' readonly aria-label="بيانات التسليم"':"";
      return '<div class="cart-line"><div class="cart-line-head"><img src="'+esc(img(p))+'" alt=""><div><b>'+esc(p.name)+'</b><strong>'+money(p.price*x.quantity)+'</strong></div><button data-remove="'+i+'" aria-label="حذف">×</button></div><div class="cart-qty"><button data-qty="-1" data-index="'+i+'">−</button><span>'+x.quantity+'</span><button data-qty="1" data-index="'+i+'">+</button></div><label>بيانات التسليم ('+esc(methodLabel(p.delivery_method))+')<input data-delivery="'+i+'" value="'+esc(summary)+'"'+readonly+' placeholder="أدخل البيانات المطلوبة"></label></div>';
    }).join(""):'<div class="empty-state">سلة المشتريات فارغة. ابدأ التسوق الآن.</div>';
    total.textContent=money(cart.reduce((n,x)=>n+(product(x.id)?.price||0)*x.quantity,0));
    rows.querySelectorAll("[data-qty]").forEach(b=>b.onclick=()=>{const i=Number(b.dataset.index);cart[i].quantity=Math.max(1,cart[i].quantity+Number(b.dataset.qty));saveCart();});
    rows.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.remove),1);saveCart();});
    rows.querySelectorAll("[data-delivery]").forEach(el=>{if(!el.readOnly)el.onchange=()=>{cart[Number(el.dataset.delivery)].delivery_data=el.value.trim();saveCart();};});
  }
  function setupModals(){
    document.querySelectorAll("[data-open-cart]").forEach(b=>b.addEventListener("click",()=>{$("cartModal")?.classList.add("open");refreshBalanceLabel();}));
    document.querySelectorAll("[data-close-modal]").forEach(b=>b.addEventListener("click",()=>{b.closest(".modal-backdrop")?.classList.remove("open");}));
    document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.remove("open");}));
    $("detailAddButton")?.addEventListener("click",()=>{
      const qty=Math.max(1,Math.min(99,Number($("detailQuantity").value)||1)),note=$("detailNote").value.trim();
      let data="";
      if(isAccountMethod(activeProduct.delivery_method)){
        const platform=$("detailDeliveryFields").dataset.platform||"";
        const email=$("accountEmail")?.value.trim()||"",password=$("accountPassword")?.value||"",contact=$("accountContact")?.value.trim()||"";
        if(!email||!password||!contact){setMsg($("detailMessage"),"أكمل نوع الحساب وبيانات الدخول ورقم التواصل.",true);return;}
        data=JSON.stringify({account_type:"account",platform,email,password,contact_phone:contact});
      }else if(activeProduct.delivery_method==="player_id"){
        const player_id=$("playerIdInput")?.value.trim()||"",contact_phone=$("accountContact")?.value.trim()||"";
        if(!player_id||!contact_phone){setMsg($("detailMessage"),"أدخل Player ID ورقم هاتف التواصل.",true);return;}
        data=JSON.stringify({account_type:"player_id",player_id,contact_phone});
      }else{
        data=$("detailDelivery")?.value.trim()||"";
        if(!data&&activeProduct.delivery_method!=="redeem_code"&&activeProduct.delivery_method!=="auto"){setMsg($("detailMessage"),"أدخل بيانات التسليم المطلوبة قبل الإضافة.",true);return;}
      }
      addToCart(activeProduct.id,qty,data,note);$("productModal").classList.remove("open");$("cartModal")?.classList.add("open");
    });
    document.addEventListener("click",e=>{const platform=e.target.closest("[data-platform]");if(platform){const fields=$("detailDeliveryFields");if(fields)fields.dataset.platform=platform.dataset.platform;document.querySelectorAll(".platform-option").forEach(x=>x.classList.toggle("active",x===platform));return;}const b=e.target.closest("[data-details]");if(b){e.preventDefault();openProduct(b.dataset.details);}});
    $("checkoutButton")?.addEventListener("click",checkout);
    if(location.hash==="#cart"){$("cartModal")?.classList.add("open");refreshBalanceLabel();}
  }
  async function refreshBalanceLabel(){
    const el=$("checkoutBalance");if(!el)return;
    try{const b=await getBalance();el.textContent=b===null?"سجّل الدخول للشراء":money(b);}catch(e){el.textContent="تعذر قراءة الرصيد";}
  }
  async function checkout(){
    const msg=$("checkoutMessage"),button=$("checkoutButton");
    if(!cart.length){setMsg(msg,"السلة فارغة.",true);return;}
    if(!$("checkoutTerms")?.checked){setMsg(msg,"يرجى الموافقة على شروط الطلب قبل المتابعة.",true);return;}
    const {data:{session}}=await supabase.auth.getSession();
    if(!session){location.href="login.html?next="+encodeURIComponent("index.html#cart");return;}
    try{
      const balance=await getBalance(),needed=cart.reduce((n,x)=>n+(product(x.id)?.price||0)*x.quantity,0);
      if(balance<needed){setMsg(msg,"رصيدك غير كافٍ. رصيدك "+money(balance)+" والمطلوب "+money(needed)+". اشحن محفظتك أولاً.",true);return;}
      for(const row of cart){const p=product(row.id);if(isAccountMethod(p?.delivery_method)){let d={};try{d=JSON.parse(row.delivery_data||"{}");}catch{}if(!d.password){const password=prompt("أدخل كلمة مرور الشحن للمنتج: "+p.name);if(password===null)return;if(!password.trim()){setMsg(msg,"كلمة المرور مطلوبة لإكمال الشحن عبر الحساب.",true);return;}d.password=password;row.delivery_data=JSON.stringify(d);}}}
      const missing=cart.find(x=>!x.delivery_data&& !["auto","redeem_code"].includes(product(x.id)?.delivery_method));
      if(missing){setMsg(msg,"أكمل بيانات التسليم لكل منتج في السلة.",true);return;}
      button.disabled=true;button.textContent="جارٍ تأكيد الطلب...";
      let done=0;
      for(const row of [...cart]){
        const p=product(row.id);
        const {error}=await supabase.rpc("create_order_and_charge",{
          p_product_id:p.id,p_quantity:row.quantity,
          p_delivery_data:{customer_input:row.delivery_data||"",game_key:p.game_key,delivery_method:p.delivery_method||"player_id"},
          p_customer_note:row.customer_note||""
        });
        if(error)throw new Error((done?"تم إنشاء "+done+" طلبات، وبقيت عناصر لم تُنفّذ: ":"")+error.message);
        cart=cart.filter(x=>x!==row);saveCart();done++;
      }
      cart=[];saveCart();setMsg(msg,"تم تسجيل طلباتك وخصم المبلغ من محفظتك بنجاح. يمكنك متابعة التنفيذ من حسابك.");
      await getBalance();setTimeout(()=>location.href="account.html",1600);
    }catch(e){setMsg(msg,"تعذر إكمال الشراء: "+e.message,true);}
    finally{button.disabled=false;button.textContent="تأكيد الشراء من المحفظة";}
  }
  function paymentProviderIcon(provider){
    const name=String(provider||"").toLowerCase().replace(/[ًٌٍَُِّْـ]/g,"").trim();
    if(/bankak|bank of khartoum|بنكك|بنك الخرطوم/.test(name))return "https://play-lh.googleusercontent.com/Mf7EtInCk8siRRlkB3S70LdHX4ZDL2sAiUKPnCYRqttnMma9qy3A_NciPESHo9yOlToKzhvZ2yQ-_ov9UivQm34=w240-h480";
    if(/my\s*cashi|mycashi|ماي\s*كاشي/.test(name))return "https://play-lh.googleusercontent.com/fj8RJJi5V3U1k03SXsyjD4OhDTXrS2Vyyof6tJ2GRWITVnWKsyrUdpVKn8lxj1X9ONyaaX46qvjQB98L5LhSUw=w240-h480";
    if(/fawry|فوري/.test(name))return "https://play-lh.googleusercontent.com/fTEE8i1ZJJvSGG7e6jotjozow34hZwDMhJHJFNFJYta19SUzDGSF04RmB3fRSpRCF7xAEp525Oc8GoZKnBaVEg=w240-h480";
    if(/cashi|كاشي|كاش/.test(name))return "https://play-lh.googleusercontent.com/kB__2Gmt2HzO5FknAbhgjc0alRx9_oyOTgWglyNBZMSS0WT_i0s0njD_Kf-v89UfeIlZ4NBPgz5sr0-dN69V=w240-h480";
    return "";
  }
  function paymentIconMarkup(provider){
    const src=paymentProviderIcon(provider);
    return src?'<img class="payment-provider-icon" src="'+src+'" alt="'+esc(provider||"وسيلة الدفع")+'" loading="eager" fetchpriority="high" decoding="async">':'<span class="payment-provider-icon payment-provider-icon-fallback" aria-hidden="true">▣</span>';
  }
  function renderPaymentMethods(accounts){
    const grid=$("paymentMethodsGrid");if(!grid)return;
    if(!accounts.length){grid.innerHTML='<div class="empty-state payment-empty">لا توجد وسائل دفع مفعّلة حالياً. يرجى التواصل مع الدعم الفني.</div>';return;}
    grid.innerHTML=accounts.map((a,i)=>'<button type="button" class="payment-method-card" data-select-payment="'+esc(a.id)+'" aria-expanded="false"><span class="payment-method-top"><span class="payment-provider-heading">'+paymentIconMarkup(a.provider)+'<span class="payment-provider">'+esc(a.provider||"وسيلة دفع")+'</span></span><span class="payment-method-mark">اختر</span></span></button>').join("");
  }
  function selectPaymentAccount(accountId){
    const account=window.FUDAN_PAYMENT_ACCOUNTS.find(a=>String(a.id)===String(accountId));
    if(!account)return;
    $("paymentAccount").value=account.id;
    document.querySelectorAll(".payment-method-card").forEach(card=>{
      const active=card.dataset.selectPayment===String(account.id);
      card.classList.toggle("selected",active);
      card.setAttribute("aria-expanded",active?"true":"false");
    });
    const details=$("paymentDetails");
    details.innerHTML='<div class="payment-selected-heading">'+paymentIconMarkup(account.provider)+'<b>'+esc(account.provider||"وسيلة الدفع")+'</b></div><div class="payment-account-row"><span>اسم الحساب</span><strong>'+esc(account.account_name||"غير مضاف")+'</strong></div><div class="payment-account-row"><span>رقم الحساب / المحفظة</span><strong class="payment-account-number" dir="ltr">'+esc(account.account_number||"غير مضاف")+'</strong></div>'+(account.account_number?'<button type="button" class="payment-copy-btn" data-copy-payment="'+esc(account.id)+'">نسخ الرقم</button>':"")+(account.instructions?'<p class="payment-instructions">'+esc(account.instructions)+'</p>':"")+(Number(account.fee_percent)>0?'<small class="payment-fee">رسوم الخدمة: '+esc(account.fee_percent)+'%</small>':"");
    details.hidden=false;
  }
  async function initTopup(){
    const form=$("topupForm");if(!form)return;
    // عرض أرقام الدفع متاح للجميع؛ تسجيل الدخول مطلوب فقط عند إرسال طلب الشحن.
    const grid=$("paymentMethodsGrid");
    if(grid)grid.innerHTML='<div class="empty-state">جارٍ تحميل وسائل الدفع الآن...</div>';
    const {data,error}=await supabase.from("payment_accounts").select("id,provider,account_name,account_number,instructions,fee_percent,active,sort_order").eq("active",true).order("sort_order",{ascending:true});
    if(error){
      window.FUDAN_PAYMENT_ACCOUNTS=[];
      if(grid)grid.innerHTML='<div class="empty-state payment-load-error"><b>لم نتمكن من تحميل أرقام الدفع.</b><p>غالباً صلاحية القراءة العامة غير مفعّلة في Supabase. شغّل ملف enable-public-payment-accounts.sql مرة واحدة من SQL Editor ثم أعد المحاولة.</p><small>'+esc(error.message)+'</small><button type="button" class="primary-button" data-retry-payments>إعادة تحميل طرق الدفع</button></div>';
      if(grid&&!grid.dataset.retryBound){grid.dataset.retryBound="1";grid.addEventListener("click",e=>{if(e.target.closest("[data-retry-payments]")){e.target.closest("button").disabled=true;e.target.closest("button").textContent="جارٍ إعادة التحميل...";initTopup();}});}
      return;
    }
    window.FUDAN_PAYMENT_ACCOUNTS=data||[];
    $("paymentAccount").innerHTML='<option value="">اختر وسيلة الدفع من البطاقات أعلاه</option>'+window.FUDAN_PAYMENT_ACCOUNTS.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.provider)+' — '+esc(a.account_name)+'</option>').join("");
    renderPaymentMethods(window.FUDAN_PAYMENT_ACCOUNTS);
    $("paymentMethodsGrid")?.addEventListener("click",async e=>{
      const copy=e.target.closest("[data-copy-payment]");
      if(copy){
        const a=window.FUDAN_PAYMENT_ACCOUNTS.find(x=>String(x.id)===copy.dataset.copyPayment);if(!a)return;
        try{await navigator.clipboard.writeText(String(a.account_number||""));copy.textContent="تم النسخ ✓";setTimeout(()=>copy.textContent="نسخ الرقم",1800);}
        catch{const temp=document.createElement("textarea");temp.value=String(a.account_number||"");document.body.appendChild(temp);temp.select();document.execCommand("copy");temp.remove();copy.textContent="تم النسخ ✓";setTimeout(()=>copy.textContent="نسخ الرقم",1800);}
        return;
      }
      const choice=e.target.closest("[data-select-payment]");
      if(choice)selectPaymentAccount(choice.dataset.selectPayment);
    });
    $("paymentAccount").addEventListener("change",()=>{if($("paymentAccount").value)selectPaymentAccount($("paymentAccount").value);else $("paymentDetails").hidden=true;});
    $("topupReceipt")?.addEventListener("change",()=>{
      const file=$("topupReceipt").files?.[0],preview=$("receiptPreview");
      if(!preview)return;
      if(!file){preview.hidden=true;preview.innerHTML="";return;}
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){$("topupReceipt").value="";preview.hidden=true;preview.innerHTML="";setMsg($("topupMessage"),"اختر صورة JPG أو PNG أو WEBP لا تتجاوز 5 ميجابايت.",true);return;}
      preview.innerHTML='<img src="'+URL.createObjectURL(file)+'" alt="معاينة إشعار التحويل">';
      preview.hidden=false;
    });
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const submit=$("topupSubmit"),account=window.FUDAN_PAYMENT_ACCOUNTS.find(a=>String(a.id)===$("paymentAccount").value);
      const amount=Number($("topupAmount").value),reference=$("paymentReference").value.trim(),receipt=$("topupReceipt").files?.[0];
      if(!account||amount<=0||!reference){setMsg($("topupMessage"),"اختر وسيلة الدفع وأدخل مبلغاً صحيحاً ورقم العملية.",true);return;}
      if(!$("topupTerms").checked){setMsg($("topupMessage"),"يجب الموافقة على الشروط والأحكام قبل إرسال الطلب.",true);return;}
      if(!receipt){setMsg($("topupMessage"),"ارفع صورة إشعار التحويل أولاً.",true);return;}
      if(!["image/jpeg","image/png","image/webp"].includes(receipt.type)||receipt.size>5*1024*1024){setMsg($("topupMessage"),"الصورة يجب أن تكون JPG أو PNG أو WEBP وألا يتجاوز حجمها 5 ميجابايت.",true);return;}
      submit.disabled=true;submit.textContent="جارٍ رفع الإشعار وإرسال الطلب...";
      let uploadedPath="";
      try{
        const {data:{session:current},error:authError}=await supabase.auth.getSession();if(authError)throw authError;
        if(!current){location.href="login.html?next=mobile-topup.html";return;}
        const ext=receipt.type==="image/png"?"png":receipt.type==="image/webp"?"webp":"jpg";
        uploadedPath=current.user.id+"/"+crypto.randomUUID()+"."+ext;
        const {error:uploadError}=await supabase.storage.from("topup-receipts").upload(uploadedPath,receipt,{contentType:receipt.type,upsert:false});
        if(uploadError)throw new Error("تعذر رفع الإشعار: "+uploadError.message);
        const fee=Number((amount*Number(account.fee_percent||0)/100).toFixed(2));
        const {error:insertError}=await supabase.from("topup_requests").insert({user_id:current.user.id,payment_account_id:account.id,provider:account.provider,amount,fee,reference_number:reference,customer_note:$("topupNote").value.trim(),receipt_path:uploadedPath,terms_accepted:true,terms_accepted_at:new Date().toISOString(),status:"pending"});
        if(insertError)throw insertError;
        form.reset();$("paymentAccount").value=account.id;selectPaymentAccount(account.id);$("receiptPreview").hidden=true;$("receiptPreview").innerHTML="";
        setMsg($("topupMessage"),"تم استلام طلب الشحن بنجاح. جارٍ تحويلك إلى صفحة طلباتك...");
        submit.disabled=true;
        submit.textContent="تم إرسال الطلب";
        window.location.replace(new URL("orders.html?topup=sent",window.location.href).href);

      }catch(err){
        if(uploadedPath)await supabase.storage.from("topup-receipts").remove([uploadedPath]).catch(()=>{});
        setMsg($("topupMessage"),"تعذر إرسال الطلب: "+err.message,true);
      }finally{submit.disabled=false;submit.textContent="إرسال طلب الشحن";}
    });
  }
  async function init(){
    const page=document.body.dataset.page;
    if(page==="home"||page==="service"){
      try{await loadProducts();}
      catch(e){
        console.error("FUDAN products load failed:",e);
        const el=page==="home"?$("featuredProducts"):$("productsGrid");
        if(el)el.innerHTML='<div class="empty-state load-error"><b>تعذر تحميل المنتجات حالياً.</b><p>تحقق من اتصال الإنترنت وصلاحية قراءة المنتجات في قاعدة البيانات.</p><small>'+esc(e.message)+'</small><button type="button" class="primary-button" onclick="location.reload()">إعادة تحميل المتجر</button></div>';
        setupModals();return;
      }
    }
    if(page==="home")renderHome();
    if(page==="service")renderService();
    if(page==="topup")await initTopup();
    setupModals();
  }
  init().catch(e=>{
    console.error(e);
    if(document.body.dataset.page==="topup"){
      const grid=$("paymentMethodsGrid");
      if(grid)grid.innerHTML='<div class="empty-state payment-load-error"><b>تعذر تحميل طرق الدفع.</b><p>'+esc(e.message)+'</p><button type="button" class="primary-button" onclick="location.reload()">إعادة المحاولة</button></div>';
      setMsg($("topupMessage"),e.message,true);
    }else{
      const el=$("productsGrid")||$("featuredProducts")||$("gameServices");
      if(el)el.innerHTML='<div class="empty-state load-error">تعذر تحميل بيانات المتجر: '+esc(e.message)+' <button type="button" class="primary-button" onclick="location.reload()">إعادة تحميل</button></div>';
    }
  });
})();