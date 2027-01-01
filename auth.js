import {supabase} from "./supabase-config.js";

const $=id=>document.getElementById(id);
const show=(message,type="info")=>{
  const el=$("authMessage");
  if(!el)return;
  el.textContent=message;
  el.dataset.type=type;
  el.hidden=false;
};
const clearMessage=()=>{const el=$("authMessage");if(el)el.hidden=true;};
const nextPage=()=>{
  const p=new URLSearchParams(location.search).get("next")||"account.html";
  return /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(p)?p:"account.html";
};
const emailValue=id=>$(id).value.trim().toLowerCase();
function friendly(error){
  const m=error?.message||"حدث خطأ غير متوقع.";
  if(/already registered|already been registered|user already exists/i.test(m))return"هذا البريد مسجل بالفعل. سجّل الدخول أو استخدم «نسيت كلمة المرور».";
  if(/invalid login credentials/i.test(m))return"البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if(/email not confirmed/i.test(m))return"يجب تأكيد بريدك الإلكتروني أولاً. افتح رسالة التأكيد التي وصلتك.";
  if(/password.*(at least|short|characters)/i.test(m))return"كلمة المرور قصيرة. استخدم كلمة مرور أطول.";
  if(/rate limit|too many requests/i.test(m))return"تم إرسال طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.";
  return m;
}
function busy(button,on,label){
  if(on){button.dataset.oldText=button.textContent;button.disabled=true;button.textContent=label;}
  else{button.disabled=false;button.textContent=button.dataset.oldText||button.textContent;}
}
function showPanel(name){
  ["loginPanel","signupPanel","resetRequestPanel","newPasswordPanel"].forEach(id=>$(id).hidden=id!==name);
  clearMessage();
}
async function redirectIfLoggedIn(){
  const {data:{session}}=await supabase.auth.getSession();
  const recovery=new URLSearchParams(location.search).get("mode")==="recovery";
  if(session&&!recovery)location.replace(nextPage());
}
$("loginForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const button=$("loginButton");busy(button,true,"جارٍ تسجيل الدخول...");
  try{
    const {error}=await supabase.auth.signInWithPassword({email:emailValue("loginEmail"),password:$("loginPassword").value});
    if(error)throw error;
    location.replace(nextPage());
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("signupForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const button=$("signupButton");
  const password=$("signupPassword").value;
  if(password.length<8){show("اجعل كلمة المرور 8 أحرف على الأقل.","error");return;}
  if(password!==$("signupPasswordConfirm").value){show("كلمتا المرور غير متطابقتين.","error");return;}
  busy(button,true,"جارٍ إنشاء الحساب...");
  try{
    const email=emailValue("signupEmail");
    const {data,error}=await supabase.auth.signUp({
      email,password,
      options:{
        data:{full_name:$("signupName").value.trim(),phone:$("signupPhone").value.trim()},
        emailRedirectTo:new URL("login.html",location.href).href
      }
    });
    if(error)throw error;
    if(data.session)location.replace(nextPage());
    else{
      show("تم إنشاء الحساب. أرسلنا رسالة تأكيد إلى بريدك الإلكتروني. افتح الرسالة واضغط رابط التأكيد، ثم ارجع لتسجيل الدخول بكلمة المرور.","success");
      $("loginEmail").value=email;
      showPanel("loginPanel");
      show("تم إنشاء الحساب. أرسلنا رسالة تأكيد إلى بريدك الإلكتروني. افتح الرسالة واضغط رابط التأكيد، ثم سجّل الدخول بكلمة المرور.","success");
    }
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("forgotPassword")?.addEventListener("click",async()=>{
  const email=emailValue("loginEmail");
  if(!email){show("اكتب بريدك الإلكتروني أولاً، ثم اضغط نسيت كلمة المرور.","error");return;}
  try{
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:new URL("login.html?mode=recovery",location.href).href});
    if(error)throw error;
    show("أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.","success");
  }catch(error){show(friendly(error),"error");}
});
$("newPasswordForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const password=$("newPassword").value;
  if(password.length<8){show("اجعل كلمة المرور 8 أحرف على الأقل.","error");return;}
  if(password!==$("newPasswordConfirm").value){show("كلمتا المرور غير متطابقتين.","error");return;}
  const button=$("saveNewPassword");busy(button,true,"جارٍ حفظ كلمة المرور...");
  try{
    const {error}=await supabase.auth.updateUser({password});
    if(error)throw error;
    show("تم تحديث كلمة المرور. يمكنك الآن تسجيل الدخول.","success");
    $("loginEmail").value=new URLSearchParams(location.search).get("email")||$("loginEmail").value;
    showPanel("loginPanel");
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("showSignup")?.addEventListener("click",()=>showPanel("signupPanel"));
$("showLogin")?.addEventListener("click",()=>showPanel("loginPanel"));
$("backToLogin")?.addEventListener("click",()=>showPanel("loginPanel"));
supabase.auth.onAuthStateChange((event)=>{
  if(event==="PASSWORD_RECOVERY")showPanel("newPasswordPanel");
});
if(new URLSearchParams(location.search).get("mode")==="recovery")showPanel("newPasswordPanel");
redirectIfLoggedIn();
