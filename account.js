import { supabase } from "./supabase-config.js";
const $=id=>document.getElementById(id);
const status=$("accountStatus"),content=$("accountContent");
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
const safe=v=>String(v??"—");
async function rows(target,items,kind){
 if(!items?.length){target.textContent=kind==="orders"?"لا توجد طلبات حتى الآن.":"لا توجد طلبات شحن.";return;}
 const chunks=[];
 for(const x of items){
  const date=x.created_at?new Date(x.created_at).toLocaleString("ar",{dateStyle:"medium",timeStyle:"short"}):"";
  const label=x.status||"قيد المراجعة";
  const amount=money(kind==="orders"?(x.total??0):(x.amount??0));
  let codes="";
  if(kind==="orders"&&x.status==="completed"){
   const {data,error}=await supabase.rpc("get_my_order_codes",{p_order_id:x.id});
   if(!error&&data?.length)codes='<div class="notice">أكواد التسليم:<br>'+data.map(row=>'<code>'+safe(row.code)+'</code>').join("<br>")+'</div>';
  }
  chunks.push('<div class="account-card"><div class="account-row"><span>'+safe(date)+'<br><small>'+safe(label)+'</small></span><strong>'+amount+'</strong></div>'+codes+'</div>');
 }
 target.innerHTML=chunks.join("");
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
 await rows($("accountOrders"),orders,"orders");await rows($("accountTopups"),topups,"topups");
 status.hidden=true;content.hidden=false;
}
$("logoutButton").addEventListener("click",async()=>{const {error}=await supabase.auth.signOut();if(error){status.hidden=false;status.textContent=error.message;return;}location.href="login.html";});
load().catch(e=>{status.hidden=false;status.textContent="تعذر تحميل بيانات الحساب: "+e.message;});
