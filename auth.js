import {supabase} from "./supabase-config.js";

const $=id=>document.getElementById(id);
let signupEmail="";
const show=(message,type="info")=>{
  const el=$("authMessage"); if(!el)return;
  el.textContent=message; el.dataset.type=type; el.hidden=false;
};
const clearMessage=()=>{if($("authMessage"))$("authMessage").hidden=true;};
const nextPage=()=>{
  const p=new URLSearchParams(location.search).get("next")||"account.html";
  return /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(p)?p:"account.html";
};
const emailValue=id=>$(id).value.trim().toLowerCase();
function friendly(error){
  const m=error?.message||"حدث خطأ غير متوقع.";
  if(/already registered|already been registered|user already exists/i.test(m))return"هذا البريد مسجل بالفعل. سجّل الدخول أو استخدم «نسيت كلمة المرور».";
  if(/invalid login credentials/i.test(m))return"البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if(/email not confirmed/i.test(m))return"بريدك غير مؤكد بعد. افتح رسالة التأكيد التي وصلتك إلى بريدك الإلكتروني.";
  if(/token.*(invalid|expired)|otp.*(invalid|expired)/i.test(m))return"رمز التأكيد غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.";
  if(/password.*(at least|short|characters)/i.test(m))return"كلمة المرور قصيرة. استخدم 8 أحرف على الأقل.";
  if(/rate limit|too many requests/i.test(m))return"طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.";
  return m;
}
function busy(button,on,label){
  if(on){button.dataset.oldText=button.textContent;button.disabled=true;button.textContent=label;}
  else{button.disabled=false;button.textContent=button.dataset.oldText||button.textContent;}
}
function showPanel(name){
  ["loginPanel","signupPanel","signupOtpPanel","newPasswordPanel"].forEach(id=>{if($(id))$(id).hidden=id!==name;});
  clearMessage();
}
async function redirectIfLoggedIn(){
  const {data:{session}}=await supabase.auth.getSession();
  const recovery=new URLSearchParams(location.search).get("mode")==="recovery";
  if(session&&!recovery)location.replace(nextPage());
}
async function socialLogin(provider,button){
  busy(button,true,"جارٍ التحويل...");
  try{
    const {error}=await supabase.auth.signInWithOAuth({
      provider,
      options:{redirectTo:new URL("login.html",location.href).href}
    });
    if(error)throw error;
  }catch(error){busy(button,false);show(friendly(error),"error");}
}
document.querySelectorAll("[data-oauth-provider]").forEach(button=>{
  button.addEventListener("click",()=>socialLogin(button.dataset.oauthProvider,button));
});
$("loginForm")?.addEventListener("submit",async e=>{
  e.preventDefault();const button=$("loginButton");busy(button,true,"جارٍ تسجيل الدخول...");
  try{
    const {error}=await supabase.auth.signInWithPassword({email:emailValue("loginEmail"),password:$("loginPassword").value});
    if(error)throw error;location.replace(nextPage());
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("signupForm")?.addEventListener("submit",async e=>{
  e.preventDefault();const button=$("signupButton");
  const password=$("signupPassword").value;
  if(password.length<8){show("اجعل كلمة المرور 8 أحرف على الأقل.","error");return;}
  if(password!==$("signupPasswordConfirm").value){show("كلمتا المرور غير متطابقتين.","error");return;}
  busy(button,true,"جارٍ إنشاء الحساب...");
  try{
    signupEmail=emailValue("signupEmail");
    const {data,error}=await supabase.auth.signUp({
      email:signupEmail,password,
      options:{data:{full_name:$("signupName").value.trim(),phone:$("signupPhone").value.trim()}}
    });
    if(error)throw error;
    if(data.session){
      await supabase.auth.signOut({scope:"local"});
      show("تم إنشاء الحساب، لكن تأكيد البريد غير مفعّل في Supabase. راجع إعداد Confirm email.","error");
      return;
    }
    $("signupOtpEmail").textContent=signupEmail;
    $("signupOtpCode").value="";
    showPanel("signupOtpPanel");
    show("تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. اتبع طريقة التأكيد الموجودة في الرسالة لإكمال التسجيل.","success");
    $("signupOtpCode").focus();
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("signupOtpForm")?.addEventListener("submit",async e=>{
  e.preventDefault();const button=$("verifySignupOtp");
  const token=$("signupOtpCode").value.replace(/\s/g,"");
  if(!/^\d{6}$/.test(token)){show("أدخل رمز التأكيد المكوّن من 6 أرقام.","error");return;}
  busy(button,true,"جارٍ تأكيد البريد...");
  try{
    const {error}=await supabase.auth.verifyOtp({email:signupEmail,token,type:"signup"});
    if(error)throw error;
    await supabase.auth.signOut({scope:"local"});
    $("loginEmail").value=signupEmail;
    $("loginPassword").value="";
    showPanel("loginPanel");
    show("تم تأكيد بريدك وإنشاء الحساب بنجاح. سجّل الدخول الآن ببريدك وكلمة المرور.","success");
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("resendSignupOtp")?.addEventListener("click",async()=>{
  if(!signupEmail){show("ارجع إلى التسجيل وأدخل بريدك الإلكتروني.","error");return;}
  const button=$("resendSignupOtp");busy(button,true,"جارٍ إعادة الإرسال...");
  try{
    const {error}=await supabase.auth.resend({type:"signup",email:signupEmail});
    if(error)throw error;show("تم إرسال رسالة تأكيد جديدة إلى بريدك الإلكتروني.","success");
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("backToSignup")?.addEventListener("click",()=>showPanel("signupPanel"));
$("forgotPassword")?.addEventListener("click",async()=>{
  const email=emailValue("loginEmail");
  if(!email){show("اكتب بريدك الإلكتروني أولاً، ثم اضغط نسيت كلمة المرور.","error");return;}
  try{
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:new URL("login.html?mode=recovery",location.href).href});
    if(error)throw error;show("أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.","success");
  }catch(error){show(friendly(error),"error");}
});
$("newPasswordForm")?.addEventListener("submit",async e=>{
  e.preventDefault();const password=$("newPassword").value;
  if(password.length<8){show("اجعل كلمة المرور 8 أحرف على الأقل.","error");return;}
  if(password!==$("newPasswordConfirm").value){show("كلمتا المرور غير متطابقتين.","error");return;}
  const button=$("saveNewPassword");busy(button,true,"جارٍ حفظ كلمة المرور...");
  try{
    const {error}=await supabase.auth.updateUser({password});
    if(error)throw error;showPanel("loginPanel");show("تم تحديث كلمة المرور. يمكنك الآن تسجيل الدخول.","success");
  }catch(error){show(friendly(error),"error");}
  finally{busy(button,false);}
});
$("showSignup")?.addEventListener("click",()=>showPanel("signupPanel"));
$("showLogin")?.addEventListener("click",()=>showPanel("loginPanel"));
$("backToLogin")?.addEventListener("click",()=>showPanel("loginPanel"));
supabase.auth.onAuthStateChange(event=>{if(event==="PASSWORD_RECOVERY")showPanel("newPasswordPanel");});
if(new URLSearchParams(location.search).get("mode")==="recovery")showPanel("newPasswordPanel");
redirectIfLoggedIn();
