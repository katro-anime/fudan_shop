import { supabase } from "./supabase-config.js";
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const status=(m,bad=false)=>{const n=$("adminStatus");n.textContent=m;n.style.color=bad?"#b42318":"#17633a";};
let products=[],orders=[],topups=[],paymentAccounts=[],stocks=[],codes=[],customers=[],wallets=[];
const services=window.FUDAN_CATALOG.services;
async function guard(){
 const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
 if(!session){location.href="login.html";return false;}
 const {data:profile,error:pe}=await supabase.from("profiles").select("role").eq("id",session.user.id).maybeSingle();
 if(pe)throw pe;if(profile?.role!=="admin"){status("هذا الحساب ليس لديه صلاحية مدير. لوحة الإدارة محمية.",true);return false;}
 $("adminContent").hidden=false;return true;
}
function fillSelects(){
 $("productService").innerHTML=services.map(s=>'<option value="'+esc(s.key)+'">'+esc(s.name)+'</option>').join("");
 const opts=products.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");
 $("stockProduct").innerHTML=opts;$("codeProduct").innerHTML=opts;
}
async function load(){
 const [p,o,t,a,s,c,u,w]=await Promise.all([
  supabase.from("products").select("*").order("name"),
  supabase.from("orders").select("*").order("created_at",{ascending:false}).limit(100),
  supabase.from("topup_requests").select("*").order("created_at",{ascending:false}).limit(100),
  supabase.from("payment_accounts").select("*").order("sort_order"),
  supabase.from("inventory_stock").select("*"),
  supabase.from("inventory_codes").select("*").order("id",{ascending:false}).limit(300),
  supabase.from("profiles").select("id,full_name,phone,wallet_number,role,created_at").order("created_at",{ascending:false}).limit(500),
  supabase.from("wallets").select("user_id,balance")
 ]);
 for(const x of [p,o,t,a,s,c,u,w])if(x.error)throw x.error;
 products=p.data||[];orders=o.data||[];topups=t.data||[];paymentAccounts=a.data||[];stocks=s.data||[];codes=c.data||[];customers=u.data||[];wallets=w.data||[];
 $("statProducts").textContent=products.length;$("statOrders").textContent=orders.length;$("statTopups").textContent=topups.filter(x=>x.status==="pending").length;$("statUsers").textContent=customers.length;$("statWallets").textContent=money(wallets.reduce((n,x)=>n+Number(x.balance||0),0));
 fillSelects();renderProducts();renderOrders();await renderTopups();renderPayments();renderStock();renderCodes();renderCustomers();
}
function renderCustomers(){
 const balances=new Map(wallets.map(w=>[w.user_id,Number(w.balance||0)]));
 $("adminCustomers").innerHTML=customers.map(c=>'<tr><td>'+esc(c.full_name||c.id)+'</td><td>'+esc(c.phone||"—")+'</td><td>'+esc(c.wallet_number||"—")+'</td><td>'+money(balances.get(c.id)||0)+'</td><td>'+esc(c.role||"customer")+'</td></tr>').join("")||'<tr><td colspan="5">لا يوجد عملاء بعد.</td></tr>';
}
function productCategoryLabel(p){
 const service=services.find(s=>s.key===p.game_key)||services.find(s=>s.key===p.category);
 const groups={games:"الألعاب",cards:"البطاقات",subscriptions:"الاشتراكات",telecom:"الاتصالات"};
 const group=groups[p.category]||p.category||"غير مصنف";
 return service?group+" — "+service.name:group;
}
function renderProducts(){
 $("adminProducts").innerHTML=products.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong><br><small style="color:#168bff;font-weight:800">'+esc(productCategoryLabel(p))+'</small></td><td>'+money(p.price)+'</td><td>'+(p.active?"نشط":"مخفي")+'</td><td><div class="admin-row-actions"><button data-edit-product="'+esc(p.id)+'">تعديل</button><button data-toggle-product="'+esc(p.id)+'">'+(p.active?"إخفاء":"تفعيل")+'</button></div></td></tr>').join("")||'<tr><td colspan="4">لا توجد منتجات.</td></tr>';
}
function renderOrders(){
 $("adminOrders").innerHTML=orders.map(o=>'<tr><td>'+esc(o.order_number||String(o.id).slice(0,8))+'</td><td>'+esc(customers.find(c=>c.id===o.user_id)?.full_name||o.user_id)+'</td><td>'+money(o.total)+'</td><td>'+esc(o.status)+'</td><td><div class="admin-row-actions">'+(o.status!=="completed"?'<button data-complete-order="'+esc(o.id)+'">إكمال</button>':'')+(!["cancelled","admin_cancelled","completed"].includes(o.status)?'<button data-cancel-order="'+esc(o.id)+'">إلغاء</button>':'')+'</div></td></tr>').join("")||'<tr><td colspan="5">لا توجد طلبات.</td></tr>';
}
async function renderTopups(){
 const rows=await Promise.all(topups.map(async t=>{
  let receiptLink="—";
  if(t.receipt_path){
   const {data,error}=await supabase.storage.from("topup-receipts").createSignedUrl(t.receipt_path,3600);
   if(!error&&data?.signedUrl)receiptLink='<a href="'+esc(data.signedUrl)+'" target="_blank" rel="noopener">عرض الإشعار</a>';
   else receiptLink='<span title="'+esc(error?.message||"تعذر إنشاء الرابط")+'">تعذر عرض الصورة</span>';
  }
  return '<tr><td>'+esc(t.user_id)+'</td><td>'+money(t.amount)+'</td><td>'+esc(t.provider)+'</td><td>'+esc(t.reference_number)+'</td><td>'+receiptLink+'</td><td>'+esc(t.status)+'</td><td><div class="admin-row-actions">'+(t.status==="pending"?'<button data-approve-topup="'+esc(t.id)+'">اعتماد</button><button data-reject-topup="'+esc(t.id)+'">رفض</button>':'—')+'</div></td></tr>';
 }));
 $("adminTopups").innerHTML=rows.join("")||'<tr><td colspan="7">لا توجد طلبات شحن.</td></tr>';
}
function renderPayments(){
 $("paymentAccounts").innerHTML=paymentAccounts.map(a=>'<tr><td>'+esc(a.provider)+'</td><td>'+esc(a.account_name)+'<br>'+esc(a.account_number)+'</td><td>'+esc(a.fee_percent)+'%</td><td>'+(a.active?"نشط":"مخفي")+'</td><td><div class="admin-row-actions"><button data-edit-payment="'+esc(a.id)+'">تعديل</button><button data-toggle-payment="'+esc(a.id)+'">'+(a.active?"إخفاء":"تفعيل")+'</button></div></td></tr>').join("")||'<tr><td colspan="5">لا توجد حسابات دفع.</td></tr>';
}
function renderStock(){
 $("stockRows").innerHTML=stocks.map(s=>{const p=products.find(x=>x.id===s.product_id);return '<tr><td>'+esc(p?.name||s.product_id)+'</td><td>'+esc(s.quantity_available)+'</td><td>'+esc(s.quantity_reserved)+'</td><td>'+esc(s.quantity_delivered)+'</td></tr>';}).join("")||'<tr><td colspan="4">لا توجد سجلات مخزون.</td></tr>';
}
function renderCodes(){
 $("codeRows").innerHTML=codes.map(c=>{const p=products.find(x=>x.id===c.product_id);return '<tr><td>'+esc(p?.name||c.product_id)+'</td><td>'+esc(c.code)+'</td><td>'+esc(c.status)+'</td><td>'+(c.status==="available"?'<button data-delete-code="'+esc(c.id)+'">حذف</button>':"—")+'</td></tr>';}).join("")||'<tr><td colspan="4">لا توجد أكواد بالمخزن.</td></tr>';
}
function resetProduct(){$("productForm").reset();$("productId").value="";}
function resetPayment(){$("paymentAccountForm").reset();$("paymentAccountId").value="";}
$("productReset").addEventListener("click",resetProduct);
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();const id=$("productId").value,s=services.find(x=>x.key===$("productService").value);
 const data={name:$("productName").value.trim(),category:s.group,game_key:s.key,price:Number($("productPrice").value),image_url:$("productImage").value.trim()||s.image,description:$("productDescription").value.trim(),delivery_method:$("deliveryMethod").value,active:true};
 const q=id?supabase.from("products").update(data).eq("id",id):supabase.from("products").insert(data);
 const {error}=await q;if(error){status("تعذر حفظ المنتج: "+error.message,true);return;}resetProduct();await load();status("تم حفظ المنتج.");
});
$("paymentReset").addEventListener("click",resetPayment);
$("paymentAccountForm").addEventListener("submit",async e=>{
 e.preventDefault();const id=$("paymentAccountId").value;
 const data={provider:$("paymentProvider").value.trim(),account_name:$("paymentName").value.trim(),account_number:$("paymentNumber").value.trim(),fee_percent:Number($("paymentFee").value||0),instructions:$("paymentInstructions").value.trim(),active:true};
 const q=id?supabase.from("payment_accounts").update(data).eq("id",id):supabase.from("payment_accounts").insert(data);
 const {error}=await q;if(error){status("تعذر حفظ حساب الدفع: "+error.message,true);return;}resetPayment();await load();status("تم حفظ حساب الدفع.");
});
$("stockForm").addEventListener("submit",async e=>{
 e.preventDefault();const product_id=$("stockProduct").value,quantity_available=Number($("stockQuantity").value);
 const {data:existing,error:findError}=await supabase.from("inventory_stock").select("id").eq("product_id",product_id).maybeSingle();
 if(findError)throw findError;
 const result=existing?await supabase.from("inventory_stock").update({quantity_available}).eq("product_id",product_id):await supabase.from("inventory_stock").insert({product_id,quantity_available});
 if(result.error){status("تعذر تحديث المخزون: "+result.error.message,true);return;}await load();status("تم تحديث الكمية دون تغيير المحجوز أو المسلّم.");
});
$("codeForm").addEventListener("submit",async e=>{
 e.preventDefault();const {error}=await supabase.from("inventory_codes").insert({product_id:$("codeProduct").value,code:$("inventoryCode").value.trim(),status:"available"});
 if(error){status("تعذر إضافة الكود: "+error.message,true);return;}$("inventoryCode").value="";await load();status("تمت إضافة الكود.");
});
document.addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 try{
  if(b.dataset.editProduct){const p=products.find(x=>x.id===b.dataset.editProduct);if(!p)return;$("productId").value=p.id;$("productName").value=p.name;$("productService").value=p.game_key;$("productPrice").value=p.price;$("productImage").value=p.image_url||"";$("productDescription").value=p.description||"";$("deliveryMethod").value=p.delivery_method||"player_id";$("productForm").scrollIntoView({behavior:"smooth"});}
  if(b.dataset.toggleProduct){const p=products.find(x=>x.id===b.dataset.toggleProduct);const {error}=await supabase.from("products").update({active:!p.active}).eq("id",p.id);if(error)throw error;await load();}
  if(b.dataset.editPayment){const a=paymentAccounts.find(x=>x.id===b.dataset.editPayment);if(!a)return;$("paymentAccountId").value=a.id;$("paymentProvider").value=a.provider;$("paymentName").value=a.account_name;$("paymentNumber").value=a.account_number;$("paymentFee").value=a.fee_percent;$("paymentInstructions").value=a.instructions||"";$("paymentAccountForm").scrollIntoView({behavior:"smooth"});}
  if(b.dataset.togglePayment){const a=paymentAccounts.find(x=>x.id===b.dataset.togglePayment);const {error}=await supabase.from("payment_accounts").update({active:!a.active}).eq("id",a.id);if(error)throw error;await load();}
  if(b.dataset.deleteCode){const {error}=await supabase.from("inventory_codes").delete().eq("id",b.dataset.deleteCode).eq("status","available");if(error)throw error;await load();}
  if(b.dataset.completeOrder){const {error}=await supabase.rpc("admin_complete_order",{p_order_id:b.dataset.completeOrder,p_admin_note:"تم التنفيذ بواسطة الإدارة"});if(error)throw error;await load();}
  if(b.dataset.cancelOrder){const {error}=await supabase.rpc("admin_cancel_order",{p_order_id:b.dataset.cancelOrder,p_admin_note:"إلغاء بواسطة الإدارة"});if(error)throw error;await load();}
  if(b.dataset.approveTopup){const {error}=await supabase.rpc("approve_topup_request",{p_request_id:b.dataset.approveTopup,p_admin_note:"تمت مراجعة التحويل واعتماده"});if(error)throw error;await load();}
  if(b.dataset.rejectTopup){const {error}=await supabase.rpc("reject_topup_request",{p_request_id:b.dataset.rejectTopup,p_admin_note:"تعذر تأكيد التحويل"});if(error)throw error;await load();}
 }catch(err){status("تعذر تنفيذ العملية: "+err.message,true);}
});
$("adminLogout").addEventListener("click",async()=>{await supabase.auth.signOut();location.href="login.html";});
(async()=>{try{if(await guard()){await load();status("تم التحقق من صلاحية المدير وتحميل بيانات المتجر.");}}catch(e){status("تعذر تحميل لوحة الإدارة: "+e.message,true);}})();
