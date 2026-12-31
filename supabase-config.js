import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://kymzqyeqligmkbpilwzm.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_DeE9Ri0zo7gcBd4zx1Jadg_aliVWgBX";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
