import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=s=>({pending:"قيد الانتظار",processing:"قيد التنفيذ",completed:"مكتمل",rejected:"مرفوض",cancelled:"ملغي",admin_cancelled:"ملغي من الإدارة"}[s]||s||"—");
async function load(){
 const {data:{session},error:ae}=await supabase.auth.getSession();if(ae)throw ae;if(!session){location.href="login.html?next=orders.html";return;}
 const {data:orders,error}=await supabase.from("orders").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;
 if(!orders?.length){$("ordersList").innerHTML='<div class="empty-state">لم تقم بأي طلب بعد. <a href="game.html?group=all">ابدأ التسوق الآن</a></div>';return;}
 const ids=orders.map(o=>o.id);
 const {data:items}=await supabase.from("order_items").select("*").in("order_id",ids);
 const productIds=[...new Set((items||[]).map(x=>x.product_id).filter(Boolean))];
 let productNames=new Map();
 if(productIds.length){const p=await supabase.from("products").select("id,name").in("id",productIds);if(!p.error)productNames=new Map((p.data||[]).map(x=>[x.id,x.name]));}
 const html=[];
 for(const o of orders){
  const orderItems=(items||[]).filter(x=>x.order_id===o.id);
  const itemHtml=orderItems.map(x=>'<div class="order-item-line"><span>'+esc(productNames.get(x.product_id)||x.product_name||"منتج")+' × '+esc(x.quantity||1)+'</span><b>'+money(x.total_price??x.subtotal??x.price??x.unit_price??0)+'</b></div>').join("");
  let codes="";
  if(o.status==="completed"){const r=await supabase.rpc("get_my_order_codes",{p_order_id:o.id});if(!r.error&&r.data?.length)codes='<div class="order-codes"><b>أكواد التسليم</b>'+r.data.map(x=>'<code>'+esc(x.code)+'</code>').join("")+'</div>';}
  html.push('<article class="order-card"><div class="order-card-top"><div><small>رقم الطلب</small><b>'+esc(o.order_number||String(o.id).slice(0,8))+'</b></div><span class="order-status">'+esc(label(o.status))+'</span></div>'+(itemHtml?'<div class="order-items-list">'+itemHtml+'</div>':'')+'<div class="order-card-bottom"><span>'+esc(o.created_at?new Date(o.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+'</span><strong>'+money(o.total)+'</strong></div>'+codes+'</article>');
 }
 $("ordersList").innerHTML=html.join("");
}
load().catch(e=>{$("ordersList").textContent="تعذر تحميل الطلبات: "+e.message;});