import {supabase} from "./supabase-config.js";

const $=id=>document.getElementById(id);
let pendingEmail="";
let pendingMode="login";
let pendingSignupData={};

const show=(message,type="info")=>{
  const el=$("authMessage");
  if(!el)return;
  el.textContent=message;
  el.dataset.type=type;
  el.hidden=false;
};
const nextPage=()=>{
  const p=new URLSearchParams(location.search).get("next")||"account.html";
  return /^[a-z0-9_-]+\.html(?:#[a-z0-9_-]+)?$/i.test(p)?p:"account.html";
};
function friendly(error){
  const m=error?.message||"حدث خطأ غير متوقع.";
  if(/already registered|already been registered|user already exists/i.test(m))return"هذا البريد مسجل بالفعل. انتقل إلى تسجيل الدخول.";
  if(/rate limit|too many requests/i.test(m))return"تم إرسال طلبات كثيرة. انتظر قليلاً ثم حاول مجدداً.";
  if(/invalid.*otp|token has expired|otp.*expired/i.test(m))return"رمز التحقق غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.";
  if(/email not confirmed/i.test(m))return"أكمل تأكيد بريدك الإلكتروني باستخدام الرمز المرسل.";
  return m;
}
async function redirect(){
  const {data:{session}}=await supabase.auth.getSession();
  if(session)location.replace(nextPage());
}
function showOtp(){
  $("loginPanel").hidden=true;
  $("signupPanel").hidden=true;
  $("otpPanel").hidden=false;
  $("otpEmail").textContent=pendingEmail;
  $("otpCode").value="";
  $("otpCode").focus();
}
async function sendCode(mode){
  const button=$(mode==="signup"?"signupButton":"loginButton");
  pendingMode=mode;
  pendingEmail=$(mode==="signup"? "signupEmail":"loginEmail").value.trim().toLowerCase();
  if(!pendingEmail){show("أدخل البريد الإلكتروني أولاً.","error");return;}
  if(mode==="signup"){
    pendingSignupData={
      full_name:$("signupName").value.trim(),
      phone:$("signupPhone").value.trim()
    };
    if(!pendingSignupData.full_name||!pendingSignupData.phone){
      show("أكمل الاسم الكامل ورقم الهاتف.","error");return;
    }
  }
  button.disabled=true;
  const old=button.textContent;
  button.textContent="جارٍ إرسال رمز التحقق...";
  try{
    const {error}=await supabase.auth.signInWithOtp({
      email:pendingEmail,
      options:{
        shouldCreateUser:mode==="signup",
        ...(mode==="signup"?{data:pendingSignupData}:{})
      }
    });
    if(error)throw error;
    show("أرسلنا رمز تحقق إلى بريدك الإلكتروني. أدخل الرمز المكوّن من 6 أرقام لإكمال العملية.","success");
    showOtp();
  }catch(error){show(friendly(error),"error");}
  finally{button.disabled=false;button.textContent=old;}
}
$("loginForm")?.addEventListener("submit",e=>{e.preventDefault();sendCode("login");});
$("signupForm")?.addEventListener("submit",e=>{e.preventDefault();sendCode("signup");});
$("otpForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  const button=$("verifyOtpButton");
  const token=$("otpCode").value.replace(/\s/g,"");
  if(!/^\d{6}$/.test(token)){show("أدخل رمز التحقق المكوّن من 6 أرقام.","error");return;}
  button.disabled=true;button.textContent="جارٍ التحقق...";
  try{
    const {data,error}=await supabase.auth.verifyOtp({email:pendingEmail,token,type:"email"});
    if(error)throw error;
    if(!data.session)throw new Error("تم التحقق، لكن لم يتم إنشاء جلسة دخول. حاول تسجيل الدخول مرة أخرى.");
    location.replace(nextPage());
  }catch(error){show(friendly(error),"error");}
  finally{button.disabled=false;button.textContent="تأكيد الرمز وتسجيل الدخول";}
});
$("resendOtp")?.addEventListener("click",()=>sendCode(pendingMode));
$("backToAuth")?.addEventListener("click",()=>{
  $("otpPanel").hidden=true;
  $(pendingMode==="signup"?"signupPanel":"loginPanel").hidden=false;
  $("authMessage").hidden=true;
});
$("showSignup")?.addEventListener("click",()=>{
  $("loginPanel").hidden=true;$("signupPanel").hidden=false;$("authMessage").hidden=true;
});
$("showLogin")?.addEventListener("click",()=>{
  $("signupPanel").hidden=true;$("loginPanel").hidden=false;$("authMessage").hidden=true;
});
redirect();
