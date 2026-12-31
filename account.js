import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=v=>new Intl.NumberFormat("en-US",{maximumFractionDigits:0}).format(Number(v||0))+" ج.س";
async function load(){
 const {data:{session},error}=await supabase.auth.getSession();if(error)throw error;
 if(!session){location.href="login.html?next=account.html";return;}
 const user=session.user;
 const [p,w]=await Promise.all([
  supabase.from("profiles").select("full_name,phone,wallet_number").eq("id",user.id).maybeSingle(),
  supabase.from("wallets").select("balance").eq("user_id",user.id).maybeSingle()
 ]);
 if(p.error)throw p.error;if(w.error)throw w.error;
 const name=p.data?.full_name||user.user_metadata?.full_name||"عميل FUDAN";
 const email=user.email||"—",phone=p.data?.phone||user.user_metadata?.phone||"—";
 const wallet=p.data?.wallet_number??"—";
 $("accountName").textContent="مرحباً، "+name;
 $("accountEmail").textContent=email;
 $("accountNameDetail").textContent=name;
 $("accountEmailDetail").textContent=email;
 $("accountPhone").textContent=phone;
 $("accountWalletNumber").textContent=wallet;
 $("accountBalance").textContent=money(w.data?.balance||0);
 $("accountStatus").hidden=true;$("accountContent").hidden=false;
}
$("logoutButton")?.addEventListener("click",async()=>{
 if(!confirm("هل تريد تسجيل الخروج من حسابك؟"))return;
 const b=$("logoutButton");b.disabled=true;b.textContent="جارٍ تسجيل الخروج...";
 const {error}=await supabase.auth.signOut();
 if(error){b.disabled=false;b.textContent="⇥　تسجيل الخروج";$("accountStatus").hidden=false;$("accountStatus").textContent="تعذر تسجيل الخروج: "+error.message;return;}
 location.replace("login.html");
});
load().catch(e=>{$("accountStatus").hidden=false;$("accountStatus").textContent="تعذر تحميل بيانات الحساب: "+e.message;});