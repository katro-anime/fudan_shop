import { supabase } from "./supabase-config.js";

const status = document.getElementById("accountStatus");
const content = document.getElementById("accountContent");
const money = value => new Intl.NumberFormat("en-US", {maximumFractionDigits:0}).format(Number(value || 0)) + " ج.س";

async function loadAccount() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    location.href = "login.html";
    return;
  }
  const user = sessionData.session.user;
  const { data: profile, error: profileError } = await supabase
    .from("profiles").select("full_name, phone, wallet_number, role").eq("id", user.id).maybeSingle();
  if (profileError) throw profileError;
  const { data: wallet, error: walletError } = await supabase
    .from("wallets").select("balance").eq("user_id", user.id).maybeSingle();
  if (walletError) throw walletError;

  document.getElementById("accountName").textContent = profile?.full_name || user.user_metadata?.full_name || "عميل FUDAN";
  document.getElementById("accountEmail").textContent = user.email || "";
  document.getElementById("accountPhone").textContent = profile?.phone || user.user_metadata?.phone || "—";
  document.getElementById("accountWalletNumber").textContent = profile?.wallet_number || "—";
  document.getElementById("accountBalance").textContent = money(wallet?.balance);
  status.hidden = true;
  content.hidden = false;
}

document.getElementById("logoutButton").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    status.hidden = false;
    status.textContent = "تعذر تسجيل الخروج: " + error.message;
    return;
  }
  location.href = "login.html";
});

loadAccount().catch(error => {
  status.hidden = false;
  status.textContent = "تعذر تحميل بيانات الحساب: " + error.message;
});
