import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);
const show=(message,type="info")=>{const el=$("authMessage");if(!el)return;el.textContent=message;el.dataset.type=type;el.hidden=false;};
const nextPage=()=>{const p=new URLSearchParams(location.search).get("next")||"account.html";return /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(p)?p:"account.html";};
function friendly(error){
 const m=error?.message||"حدث خطأ غير متوقع.";
 if(/invalid login credentials/i.test(m))return"البريد الإلكتروني أو كلمة المرور غير صحيحة.";
 if(/already registered/i.test(m))return"هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.";
 if(/password.*6 characters/i.test(m))return"كلمة المرور يجب ألا تقل عن 6 أحرف.";
 if(/email not confirmed/i.test(m))return"أكد بريدك الإلكتروني أولاً ثم سجّل الدخول.";
 return m;
}
async function redirect(){const {data:{session}}=await supabase.auth.getSession();if(session)location.replace(nextPage());}
$("loginForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const b=$("loginButton");b.disabled=true;b.textContent="جارٍ تسجيل الدخول...";
 try{const {error}=await supabase.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});if(error)throw error;location.replace(nextPage());}
 catch(err){show(friendly(err),"error");}finally{b.disabled=false;b.textContent="تسجيل الدخول";}
});
$("signupForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const b=$("signupButton"),password=$("signupPassword").value;
 if(password!==$("signupPasswordConfirm").value){show("كلمتا المرور غير متطابقتين.","error");return;}
 if(password.length<6){show("استخدم كلمة مرور من 6 أحرف على الأقل.","error");return;}
 b.disabled=true;b.textContent="جارٍ إنشاء الحساب...";
 try{
  const {data,error}=await supabase.auth.signUp({email:$("signupEmail").value.trim(),password,options:{data:{full_name:$("signupName").value.trim(),phone:$("signupPhone").value.trim()},emailRedirectTo:location.origin+location.pathname.replace(/[^/]*$/,"account.html")}});
  if(error)throw error;
  if(data.session)location.replace(nextPage());else show("تم إنشاء الحساب. افتح بريدك الإلكتروني وأكد التسجيل، ثم ارجع لتسجيل الدخول.","success");
 }catch(err){show(friendly(err),"error");}finally{b.disabled=false;b.textContent="إنشاء حساب";}
});
$("showSignup")?.addEventListener("click",()=>{$("loginPanel").hidden=true;$("signupPanel").hidden=false;$("authMessage").hidden=true;});
$("showLogin")?.addEventListener("click",()=>{$("signupPanel").hidden=true;$("loginPanel").hidden=false;$("authMessage").hidden=true;});
redirect();