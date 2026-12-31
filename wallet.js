import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const money=value=>new Intl.NumberFormat("en-US",{minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(value)||0)+" ج.س";
const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const statuses={pending:"قيد المراجعة",approved:"تم الاعتماد",rejected:"مرفوض",completed:"مكتمل",cancelled:"ملغي",admin_cancelled:"ملغي من الإدارة"};
const date=value=>value?new Intl.DateTimeFormat("ar-SD",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value)):"—";
function showMessage(message,isError=false){
 const el=$("walletPageMessage");if(!el)return;
 el.textContent=message;el.hidden=false;el.classList.toggle("is-error",isError);
}
function renderRows(element,items,type){
 if(!items?.length){element.innerHTML='<div class="wallet-empty"><span>⌁</span><b>لا توجد عمليات حتى الآن</b><small>ستظهر هنا تفاصيل حركاتك عند استخدام المحفظة.</small></div>';return;}
 element.innerHTML=items.map(item=>{
  const amount=Number(item.amount)||0,positive=amount>0;
  const title=type==="topup"?(item.provider||"طلب شحن المحفظة"):(item.description||item.type||item.transaction_type||"حركة محفظة");
  const status=type==="topup"?(statuses[item.status]||item.status||"—"):"عملية مسجلة";
  return '<article class="wallet-history-item"><span class="wallet-history-symbol '+(positive?"is-positive":"is-negative")+'">'+(positive?"＋":"−")+'</span><div class="wallet-history-info"><b>'+esc(title)+'</b><small>'+esc(date(item.created_at))+' · '+esc(status)+'</small>'+(item.reference_number?'<small>رقم العملية: <span dir="ltr">'+esc(item.reference_number)+'</span></small>':"")+'</div><strong class="wallet-amount '+(positive?"is-positive":"is-negative")+'" dir="ltr">'+(positive?"+":"")+money(amount)+'</strong></article>';
 }).join("");
}
async function loadWallet(){
 const {data:{session},error:sessionError}=await supabase.auth.getSession();
 if(sessionError)throw sessionError;
 if(!session){location.href="login.html?next=wallet.html";return;}
 const [wallet,profile,topups,transactions]=await Promise.all([
  supabase.from("wallets").select("balance").eq("user_id",session.user.id).maybeSingle(),
  supabase.from("profiles").select("wallet_number").eq("id",session.user.id).maybeSingle(),
  supabase.from("topup_requests").select("id,provider,amount,fee,reference_number,status,created_at").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(30),
  supabase.from("wallet_transactions").select("*").eq("user_id",session.user.id).order("created_at",{ascending:false}).limit(50)
 ]);
 for(const result of [wallet,profile,topups,transactions])if(result.error)throw result.error;
 $("walletBalance").textContent=money(wallet.data?.balance||0);
 const walletNumber=profile.data?.wallet_number;
 const numberEl=$("walletNumber"),copyBtn=$("copyWalletNumber"),hint=$("walletNumberHint");
 if(numberEl)numberEl.textContent=walletNumber!==null&&walletNumber!==undefined&&String(walletNumber).trim()!==""?String(walletNumber):"لم يُعيّن رقم المحفظة بعد";
 if(copyBtn){copyBtn.disabled=walletNumber===null||walletNumber===undefined||String(walletNumber).trim()==="";copyBtn.onclick=async()=>{try{await navigator.clipboard.writeText(String(walletNumber));copyBtn.textContent="تم النسخ ✓";setTimeout(()=>copyBtn.textContent="نسخ الرقم",1600);}catch{if(hint)hint.textContent="تعذر النسخ تلقائياً، يمكنك تحديد الرقم ونسخه.";}};}
 if(hint&&copyBtn.disabled)hint.textContent="لم يضف حسابك رقم محفظة بعد. تواصل مع الدعم لتحديث بيانات الحساب.";
 renderRows($("walletTransactions"),transactions.data||[],"transaction");
 renderRows($("walletTopups"),topups.data||[],"topup");
}
loadWallet().catch(error=>{
 console.error("FUDAN wallet:",error);
 $("walletBalance").textContent="تعذر تحميل الرصيد";
 $("walletTransactions").innerHTML='<div class="wallet-empty"><b>تعذر تحميل حركات المحفظة</b><small>حدّث الصفحة، وإذا استمرت المشكلة تواصل مع الدعم.</small></div>';
 $("walletTopups").innerHTML='<div class="wallet-empty"><b>تعذر تحميل طلبات الشحن</b><small>يرجى المحاولة مرة أخرى لاحقاً.</small></div>';
 showMessage("حدث خطأ أثناء تحميل بيانات المحفظة. لم يتم إجراء أي تغيير على رصيدك.",true);
});