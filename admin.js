import { supabase } from "./supabase-config.js";
const $=id=>document.getElementById(id),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const status=(m,bad=false)=>{const n=$("adminStatus");n.textContent=m;n.style.color=bad?"#b42318":"#17633a";};
let user=null,products=[],orders=[],topups=[];
const serviceOptions=window.FUDAN_CATALOG.services;
async function guard(){
 const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
 if(!session){location.href="login.html";return false;}user=session.user;
 const {data:profile,error:pe}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
 if(pe)throw pe;if(profile?.role!=="admin"){status("هذا الحساب ليس لديه صلاحية مدير. لن يتم عرض لوحة الإدارة.",true);return false;}
 $("adminContent").hidden=false;return true;
}
function fillServices(){$("productService").innerHTML=serviceOptions.map(s=>'<option value="'+esc(s.key)+'">'+esc(s.name)+'</option>').join("");}
async function load(){
 const [p,o,t]=await Promise.all([
  supabase.from("products").select("*").order("name"),
  supabase.from("orders").select("*").order("created_at",{ascending:false}).limit(100),
  supabase.from("topup_requests").select("*").order("created_at",{ascending:false}).limit(100)
 ]);
 if(p.error)throw p.error;if(o.error)throw o.error;if(t.error)throw t.error;
 products=p.data||[];orders=o.data||[];topups=t.data||[];
 $("statProducts").textContent=products.length;$("statOrders").textContent=orders.length;$("statTopups").textContent=topups.filter(x=>x.status==="pending").length;
 renderProducts();renderOrders();renderTopups();
}
function renderProducts(){
 $("adminProducts").innerHTML=products.map(p=>'<tr><td>'+esc(p.name)+'<br><small>'+esc(p.game_key||p.category)+'</small></td><td>'+money(p.price)+'</td><td>'+ (p.active?"نشط":"مخفي")+'</td><td><div class="admin-row-actions"><button data-edit-product="'+esc(p.id)+'">تعديل</button><button data-toggle-product="'+esc(p.id)+'">'+(p.active?"إخفاء":"تفعيل")+'</button></div></td></tr>').join("")||'<tr><td colspan="4">لا توجد منتجات. أضف أول منتج.</td></tr>';
}
function renderOrders(){
 $("adminOrders").innerHTML=orders.map(o=>'<tr><td>'+esc(String(o.id).slice(0,8))+'</td><td>'+esc(o.user_id)+'</td><td>'+money(o.total_amount??o.total??o.amount)+'</td><td>'+esc(o.status)+'</td><td><div class="admin-row-actions">'+(o.status!=="completed"?'<button data-complete-order="'+esc(o.id)+'">إكمال</button>':'')+(["cancelled","admin_cancelled","completed"].includes(o.status)?"":'<button data-cancel-order="'+esc(o.id)+'">إلغاء</button>')+'</div></td></tr>').join("")||'<tr><td colspan="5">لا توجد طلبات.</td></tr>';
}
function renderTopups(){
 $("adminTopups").innerHTML=topups.map(t=>'<tr><td>'+esc(t.user_id)+'</td><td>'+money(t.amount)+'</td><td>'+esc(t.payment_method)+'</td><td>'+esc(t.reference)+'</td><td>'+esc(t.status)+'</td><td><div class="admin-row-actions">'+(t.status==="pending"?'<button data-approve-topup="'+esc(t.id)+'">اعتماد</button><button data-reject-topup="'+esc(t.id)+'">رفض</button>':"—")+'</div></td></tr>').join("")||'<tr><td colspan="6">لا توجد طلبات شحن.</td></tr>';
}
function resetForm(){$("productForm").reset();$("productId").value="";}
$("productReset").addEventListener("click",resetForm);
$("productForm").addEventListener("submit",async e=>{
 e.preventDefault();const id=$("productId").value,service=serviceOptions.find(s=>s.key===$("productService").value);
 const data={name:$("productName").value.trim(),category:service.group,game_key:service.key,price:Number($("productPrice").value),image_url:$("productImage").value.trim()||service.image,description:$("productDescription").value.trim(),delivery_method:$("deliveryMethod").value,active:true};
 const q=id?supabase.from("products").update(data).eq("id",id):supabase.from("products").insert(data);
 const {error}=await q;if(error){$("productMessage").hidden=false;$("productMessage").textContent="تعذر الحفظ: "+error.message;return;}
 $("productMessage").hidden=false;$("productMessage").textContent="تم حفظ المنتج في قاعدة البيانات.";
 resetForm();await load();
});
document.addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 try{
  if(b.dataset.editProduct){const p=products.find(x=>x.id===b.dataset.editProduct);if(!p)return;$("productId").value=p.id;$("productName").value=p.name;$("productService").value=p.game_key;$("productPrice").value=p.price;$("productImage").value=p.image_url||"";$("productDescription").value=p.description||"";$("deliveryMethod").value=p.delivery_method||"player_id";$("productForm").scrollIntoView({behavior:"smooth"});}
  if(b.dataset.toggleProduct){const p=products.find(x=>x.id===b.dataset.toggleProduct);const {error}=await supabase.from("products").update({active:!p.active}).eq("id",p.id);if(error)throw error;await load();}
  if(b.dataset.completeOrder){const {error}=await supabase.rpc("admin_complete_order",{p_order_id:b.dataset.completeOrder,p_admin_note:"تم التنفيذ بواسطة الإدارة"});if(error)throw error;await load();}
  if(b.dataset.cancelOrder){const {error}=await supabase.rpc("admin_cancel_order",{p_order_id:b.dataset.cancelOrder,p_admin_note:"إلغاء بواسطة الإدارة"});if(error)throw error;await load();}
  if(b.dataset.approveTopup){const {error}=await supabase.rpc("approve_topup_request",{p_request_id:b.dataset.approveTopup,p_admin_note:"تمت مراجعة التحويل واعتماده"});if(error)throw error;await load();}
  if(b.dataset.rejectTopup){const {error}=await supabase.rpc("reject_topup_request",{p_request_id:b.dataset.rejectTopup,p_admin_note:"تعذر تأكيد التحويل"});if(error)throw error;await load();}
 }catch(err){status("تعذر تنفيذ العملية: "+err.message,true);}
});
$("adminLogout").addEventListener("click",async()=>{await supabase.auth.signOut();location.href="login.html";});
(async()=>{try{if(await guard()){fillServices();await load();status("تم التحقق من صلاحية المدير وتحميل بيانات المتجر.");}}catch(e){status("تعذر تحميل لوحة الإدارة: "+e.message,true);}})();
