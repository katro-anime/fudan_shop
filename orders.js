import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=s=>({pending:"قيد المراجعة",processing:"قيد التنفيذ",completed:"مكتمل",approved:"تم الاعتماد",rejected:"مرفوض",cancelled:"ملغي",admin_cancelled:"ملغي من الإدارة"}[s]||s||"—");
async function load(){
 const {data:{session},error:ae}=await supabase.auth.getSession();if(ae)throw ae;if(!session){location.href="login.html?next=orders.html";return;}
 const [ordersResult,topupsResult]=await Promise.all([
  supabase.from("orders").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100),
  supabase.from("topup_requests").select("id,provider,amount,fee,reference_number,status,created_at").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100)
 ]);
 if(ordersResult.error)throw ordersResult.error;if(topupsResult.error)throw topupsResult.error;
 const orders=ordersResult.data||[],topups=topupsResult.data||[];
 const ids=orders.map(o=>o.id);let items=[];
 if(ids.length){const r=await supabase.from("order_items").select("*").in("order_id",ids);if(r.error)throw r.error;items=r.data||[];}
 const productIds=[...new Set(items.map(x=>x.product_id).filter(Boolean))];let productNames=new Map();
 if(productIds.length){const p=await supabase.from("products").select("id,name").in("id",productIds);if(!p.error)productNames=new Map((p.data||[]).map(x=>[x.id,x.name]));}
 const records=[];
 for(const o of orders){
  const orderItems=items.filter(x=>x.order_id===o.id);
  const itemHtml=orderItems.map(x=>'<div class="order-item-line"><span>'+esc(productNames.get(x.product_id)||x.product_name||"منتج")+' × '+esc(x.quantity||1)+'</span><b>'+money(x.total_price??x.subtotal??x.price??x.unit_price??0)+'</b></div>').join("");
  let codes="";
  if(o.status==="completed"){const r=await supabase.rpc("get_my_order_codes",{p_order_id:o.id});if(!r.error&&r.data?.length)codes='<div class="order-codes"><b>أكواد التسليم</b>'+r.data.map(x=>'<code>'+esc(x.code)+'</code>').join("")+'</div>';}
  records.push({time:new Date(o.created_at||0).getTime(),html:'<article class="order-card"><div class="order-card-top"><div><small>طلب شراء · رقم الطلب</small><b>'+esc(o.order_number||String(o.id).slice(0,8))+'</b></div><span class="order-status">'+esc(label(o.status))+'</span></div>'+(itemHtml?'<div class="order-items-list">'+itemHtml+'</div>':'')+'<div class="order-card-bottom"><span>'+esc(o.created_at?new Date(o.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+'</span><strong>'+money(o.total)+'</strong></div>'+codes+'</article>'});
 }
 for(const t of topups){
  records.push({time:new Date(t.created_at||0).getTime(),html:'<article class="order-card topup-order-card"><div class="order-card-top"><div><small>طلب شحن المحفظة</small><b>'+esc(t.provider||"شحن المحفظة")+'</b></div><span class="order-status">'+esc(label(t.status))+'</span></div><div class="order-items-list"><div class="order-item-line"><span>مبلغ الشحن</span><b>'+money(t.amount)+'</b></div>'+(Number(t.fee)>0?'<div class="order-item-line"><span>رسوم الخدمة</span><b>'+money(t.fee)+'</b></div>':'')+'<div class="order-item-line"><span>رقم العملية</span><b dir="ltr">'+esc(t.reference_number||"—")+'</b></div></div><div class="order-card-bottom"><span>'+esc(t.created_at?new Date(t.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+'</span><strong>'+money(Number(t.amount)+Number(t.fee||0))+'</strong></div></article>'});
 }
 records.sort((a,b)=>b.time-a.time);
 if(!records.length){$("ordersList").innerHTML='<div class="empty-state">لا توجد طلبات شراء أو شحن محفظة بعد. <a href="game.html?group=all">ابدأ التسوق الآن</a> أو <a href="mobile-topup.html">اشحن محفظتك</a>.</div>';return;}
 $("ordersList").innerHTML=records.map(x=>x.html).join("");
}
load().catch(e=>{$("ordersList").textContent="تعذر تحميل الطلبات: "+e.message;});
