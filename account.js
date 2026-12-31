import { supabase } from "./supabase-config.js";
const $=id=>document.getElementById(id);
const status=$("accountStatus"),content=$("accountContent");
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const safe=v=>String(v??"—");
function rows(target,items,kind){
 if(!items?.length){target.textContent=kind==="orders"?"لا توجد طلبات حتى الآن.":"لا توجد طلبات شحن.";return;}
 target.innerHTML=items.map(x=>{
  const date=x.created_at?new Date(x.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"";
  const label=kind==="orders"?(x.status||"قيد المراجعة"):(x.status||"قيد المراجعة");
  const amount=money(x.total_amount??x.amount??0);
  return '<div class="account-row"><span>'+safe(date)+'<br><small>'+safe(label)+'</small></span><strong>'+amount+'</strong></div>';
 }).join("");
}
async function load(){
 const {data:{session},error:se}=await supabase.auth.getSession();
 if(se)throw se;if(!session){location.href="login.html";return;}
 const user=session.user;
 const [{data:profile,error:pe},{data:wallet,error:we},{data:orders,error:oe},{data:topups,error:te}]=await Promise.all([
  supabase.from("profiles").select("full_name,phone,wallet_number,role").eq("id",user.id).maybeSingle(),
  supabase.from("wallets").select("balance").eq("user_id",user.id).maybeSingle(),
  supabase.from("orders").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(30),
  supabase.from("topup_requests").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(30)
 ]);
 if(pe)throw pe;if(we)throw we;if(oe)throw oe;if(te)throw te;
 $("accountName").textContent=profile?.full_name||user.user_metadata?.full_name||"عميل FUDAN";
 $("accountEmail").textContent=user.email||"";
 $("accountPhone").textContent=profile?.phone||user.user_metadata?.phone||"—";
 $("accountWalletNumber").textContent=profile?.wallet_number||"—";
 $("accountBalance").textContent=money(wallet?.balance);
 rows($("accountOrders"),orders,"orders");rows($("accountTopups"),topups,"topups");
 status.hidden=true;content.hidden=false;
}
$("logoutButton").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error){status.hidden=false;status.textContent=error.message;return;}location.href="login.html";});
load().catch(e=>{status.hidden=false;status.textContent="تعذر تحميل بيانات الحساب: "+e.message;});
