import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const statusText=s=>({pending:"قيد المراجعة",approved:"تم الاعتماد",rejected:"مرفوض",completed:"مكتمل",cancelled:"ملغي"}[s]||s||"—");
function list(el,items,kind){
 if(!items?.length){el.innerHTML='<div class="empty-state">لا توجد عمليات حتى الآن.</div>';return;}
 el.innerHTML=items.map(x=>'<div class="wallet-history-row"><div><b>'+esc(kind==="topup"?(x.provider||"طلب شحن"):((x.description||x.type||x.transaction_type||"حركة محفظة")) )+'</b><small>'+esc(x.created_at?new Date(x.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"")+' · '+esc(statusText(x.status))+'</small></div><strong class="'+(Number(x.amount)<0?"negative":"")+'">'+money(x.amount)+'</strong></div>').join("");
}
async function load(){
 const {data:{session},error:authError}=await supabase.auth.getSession();if(authError)throw authError;
 if(!session){location.href="login.html?next=wallet.html";return;}
 const [w,t,tx]=await Promise.all([
  supabase.from("wallets").select("balance").eq("user_id",session.user.id).maybeSingle(),
  supabase.from("topup_requests").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(30),
  supabase.from("wallet_transactions").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(50)
 ]);
 for(const r of [w,t,tx])if(r.error)throw r.error;
 $("walletBalance").textContent=money(w.data?.balance||0);
 list($("walletTransactions"),tx.data,"transaction");list($("walletTopups"),t.data,"topup");
}
load().catch(e=>{$("walletBalance").textContent="تعذر تحميل المحفظة";$("walletTransactions").textContent=e.message;});