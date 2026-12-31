import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const label=s=>({pending:"قيد الانتظار",processing:"قيد التنفيذ",completed:"مكتمل",rejected:"مرفوض",cancelled:"ملغي",admin_cancelled:"ملغي من الإدارة"}[s]||s||"—");
async function load(){
 const {data:{session},error:ae}=await supabase.auth.getSession();if(ae)throw ae;if(!session){location.href="login.html?next=orders.html";return;}
 const {data:orders,error}=await supabase.from("orders").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(100);if(error)throw error;
 if(!orders?.length){$("ordersList").innerHTML='<div class="empty-state">لم تقم بأي طلب بعد. <a href="game.html?group=all">ابدأ التسوق الآن</a></div>';return;}
 const html=[];
 for(const o of orders){
  let codes="";
  if(o.status==="completed"){const r=await supabase.rpc("get_my_order_codes",{p_order_id:o.id});if(!r.error&&r.data?.length)codes='<div class="order-codes"><b>أكواد التسليم</b>'+r.data.map(x=>'<code>'+esc(x.code)+'</code>').join("")+'</div>';}
  html.push('<article class="order-card"><div class="order-card-top"><div><small>رقم الطلب</small><b>'+esc(o.order_number||String(o.id).slice(0,8))+'</b></div><span class="order-status">'+esc(label(o.status))+'</span></div><div class="order-card-bottom"><span>'+esc(o.created_at?new Date(o.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+'</span><strong>'+money(o.total)+'</strong></div>'+codes+'</article>');
 }
 $("ordersList").innerHTML=html.join("");
}
load().catch(e=>{$("ordersList").textContent="تعذر تحميل الطلبات: "+e.message;});