import {supabase} from "./supabase-config.js";
const VAPID_PUBLIC_KEY="BASQg6li1Bo4S-TmN44wf9FtHp_nrXw3irWVMH07Gl8MPPrtPH7LfyISOjUVz_3JONNRTkrPq_Mwy-GP2c1-zTs";
const button=document.getElementById("enablePushButton"),status=document.getElementById("pushStatus");
const say=m=>{if(status)status.textContent=m;};
function decodeKey(v){const p="=".repeat((4-v.length%4)%4);return Uint8Array.from(atob((v+p).replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));}
async function enablePush(){
 if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window)){say("هذا المتصفح لا يدعم إشعارات الويب.");return;}
 const {data:{session}}=await supabase.auth.getSession();if(!session){say("سجّل الدخول أولاً لتفعيل الإشعارات.");return;}
 const permission=await Notification.requestPermission();if(permission!=="granted"){say("لم تسمح بالإشعارات. فعّلها من إعدادات المتصفح ثم أعد المحاولة.");return;}
 const registration=await navigator.serviceWorker.register("./sw.js",{scope:"./"});
 let sub=await registration.pushManager.getSubscription();
 if(!sub)sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(VAPID_PUBLIC_KEY)});
 const json=sub.toJSON();
 const {error}=await supabase.from("push_subscriptions").upsert({user_id:session.user.id,endpoint:json.endpoint,subscription:json,updated_at:new Date().toISOString()},{onConflict:"endpoint"});
 if(error)throw error;
 say("تم تفعيل إشعارات الهاتف لهذا الحساب.");button.textContent="الإشعارات مفعّلة";button.disabled=true;
}
button?.addEventListener("click",async()=>{button.disabled=true;say("جارٍ تفعيل الإشعارات...");try{await enablePush();}catch(e){say("تعذر تفعيل الإشعارات: "+(e.message||"خطأ غير معروف"));button.disabled=false;}});
