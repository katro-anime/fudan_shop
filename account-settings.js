import {supabase} from "./supabase-config.js";
const $=id=>document.getElementById(id);let user=null;
function msg(id,text,bad=false){const e=$(id);e.textContent=text;e.className="settings-message show "+(bad?"error":"success");}
async function init(){
 const {data:{session},error}=await supabase.auth.getSession();
 if(error)throw error;
 if(!session){location.href="login.html?next=account-settings.html";return;}
 user=session.user;
 const {data,error:e}=await supabase.from("profiles").select("full_name,phone,wallet_number").eq("id",user.id).maybeSingle();
 if(e)throw e;
 $("fullName").value=data?.full_name||user.user_metadata?.full_name||"";
 $("phone").value=data?.phone||user.user_metadata?.phone||"";
 $("walletNumber").value=data?.wallet_number??"";
}
$("profileForm").addEventListener("submit",async e=>{
 e.preventDefault();const b=$("profileSave");b.disabled=true;b.textContent="جارٍ الحفظ...";
 try{
  const payload={full_name:$("fullName").value.trim(),phone:$("phone").value.trim(),wallet_number:$("walletNumber").value.trim()||null};
  const {data,error}=await supabase.from("profiles").update(payload).eq("id",user.id).select("id").maybeSingle();
  if(error)throw error;
  if(!data)throw new Error("لم يتم العثور على سجل ملفك الشخصي أو أن سياسة RLS لا تسمح بتعديله. أرسل لي نتيجة سياسات جدول profiles لنضبطها بأمان.");
  const {error:metaError}=await supabase.auth.updateUser({data:{full_name:payload.full_name,phone:payload.phone}});
  if(metaError)console.warn("Profile saved; auth metadata sync failed",metaError);
  msg("profileMessage","تم حفظ بياناتك وتحديثها بنجاح.");
 }catch(x){msg("profileMessage","تعذر تحديث البيانات: "+x.message,true);}
 finally{b.disabled=false;b.textContent="حفظ وتحديث البيانات";}
});
$("passwordForm").addEventListener("submit",async e=>{
 e.preventDefault();const p=$("newPassword").value,c=$("confirmPassword").value,b=$("passwordSave");
 if(p.length<6)return msg("passwordMessage","كلمة المرور يجب ألا تقل عن 6 أحرف.",true);
 if(p!==c)return msg("passwordMessage","كلمتا المرور غير متطابقتين.",true);
 b.disabled=true;b.textContent="جارٍ التحديث...";
 try{const {error}=await supabase.auth.updateUser({password:p});if(error)throw error;msg("passwordMessage","تم تحديث كلمة المرور بنجاح.");$("passwordForm").reset();}
 catch(x){msg("passwordMessage","تعذر تحديث كلمة المرور: "+x.message,true);}
 finally{b.disabled=false;b.textContent="تحديث كلمة المرور";}
});
init().catch(e=>msg("profileMessage","تعذر تحميل الحساب: "+e.message,true));