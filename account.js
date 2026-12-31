import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const statusLabel=s=>({pending:"قيد المراجعة",processing:"قيد التنفيذ",completed:"مكتمل",rejected:"مرفوض",cancelled:"ملغي",admin_cancelled:"ملغي من الإدارة",approved:"تم الاعتماد"}[s]||s||"—");
function renderRows(el,items,kind){
 if(!items?.length){el.innerHTML='<div class="empty-state">'+(kind==="orders"?"لا توجد طلبات حتى الآن.":"لا توجد طلبات شحن.")+'</div>';return;}
 el.innerHTML=items.map(x=>'<div class="wallet-history-row"><div><b>'+esc(kind==="orders"?(x.order_number||"طلب متجر"):(x.provider||"طلب شحن"))+'</b><small>'+esc(x.created_at?new Date(x.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+' · '+esc(statusLabel(x.status))+'</small></div><strong>'+money(kind==="orders"?x.total:x.amount)+'</strong></div>').join("");
}
async function load(){
 const {data:{session},error:ae}=await supabase.auth.getSession();if(ae)throw ae;if(!session){location.href="login.html?next=account.html";return;}
 const user=session.user;
 const [p,w,o,t]=await Promise.all([
  supabase.from("profiles").select("full_name,phone,wallet_number").eq("id",user.id).maybeSingle(),
  supabase.from("wallets").select("balance").eq("user_id",user.id).maybeSingle(),
  supabase.from("orders").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(5),
  supabase.from("topup_requests").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(5)
 ]);
 for(const r of [p,w,o,t])if(r.error)throw r.error;
 $("accountName").textContent=p.data?.full_name||user.user_metadata?.full_name||"عميل FUDAN";
 $("accountEmail").textContent=user.email||"";
 $("accountPhone").textContent=p.data?.phone||user.user_metadata?.phone||"—";
 $("accountWalletNumber").textContent=p.data?.wallet_number||"—";
 $("accountBalance").textContent=money(w.data?.balance||0);
 renderRows($("accountOrders"),o.data,"orders");renderRows($("accountTopups"),t.data,"topups");
 $("accountStatus").hidden=true;$("accountContent").hidden=false;
}
$("logoutButton")?.addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error){$("accountStatus").hidden=false;$("accountStatus").textContent=error.message;return;}location.href="login.html";});
load().catch(e=>{$("accountStatus").hidden=false;$("accountStatus").textContent="تعذر تحميل بيانات الحساب: "+e.message;});