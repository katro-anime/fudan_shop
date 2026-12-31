import { supabase } from "./supabase-config.js";

const $ = (id) => document.getElementById(id);
const showMessage = (message, type = "info") => {
  const box = $("authMessage");
  if (!box) return;
  box.textContent = message;
  box.dataset.type = type;
  box.hidden = false;
};
const friendlyError = (error) => {
  const message = error?.message || "حدث خطأ غير متوقع.";
  if (/invalid login credentials/i.test(message)) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (/already registered/i.test(message)) return "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.";
  if (/password.*6 characters/i.test(message)) return "كلمة المرور يجب ألا تقل عن 6 أحرف.";
  return message;
};

async function redirectIfSignedIn() {
  const { data } = await supabase.auth.getSession();
  if (data.session) location.href = "account.html";
}

$("loginForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("loginButton");
  button.disabled = true;
  button.textContent = "جارٍ تسجيل الدخول...";
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("loginEmail").value.trim(),
      password: $("loginPassword").value
    });
    if (error) throw error;
    location.href = "account.html";
  } catch (error) {
    showMessage(friendlyError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "تسجيل الدخول";
  }
});

$("signupForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("signupButton");
  const password = $("signupPassword").value;
  if (password !== $("signupPasswordConfirm").value) {
    showMessage("كلمتا المرور غير متطابقتين.", "error");
    return;
  }
  button.disabled = true;
  button.textContent = "جارٍ إنشاء الحساب...";
  try {
    const { data, error } = await supabase.auth.signUp({
      email: $("signupEmail").value.trim(),
      password,
      options: {
        data: {
          full_name: $("signupName").value.trim(),
          phone: $("signupPhone").value.trim()
        },
        emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "account.html")
      }
    });
    if (error) throw error;
    if (data.session) location.href = "account.html";
    else showMessage("تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيد التسجيل، ثم سجّل الدخول.", "success");
  } catch (error) {
    showMessage(friendlyError(error), "error");
  } finally {
    button.disabled = false;
    button.textContent = "إنشاء حساب";
  }
});

$("showSignup")?.addEventListener("click", () => {
  $("loginPanel").hidden = true;
  $("signupPanel").hidden = false;
  $("authMessage").hidden = true;
});
$("showLogin")?.addEventListener("click", () => {
  $("signupPanel").hidden = true;
  $("loginPanel").hidden = false;
  $("authMessage").hidden = true;
});

redirectIfSignedIn();
