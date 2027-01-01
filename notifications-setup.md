# إعداد إشعارات الهاتف — FUDAN SHOP

1. شغّل ملف `notifications-setup.sql` كاملاً من Supabase SQL Editor.
2. من Supabase Dashboard افتح Edge Functions ثم Secrets وأضف:
   - `PUSH_VAPID_PUBLIC_KEY`
   - `PUSH_VAPID_PRIVATE_KEY`
   - `PUSH_VAPID_SUBJECT` (مثال: `mailto:your-email@example.com`)
   - `PUSH_WEBHOOK_SECRET`
3. اربط المشروع عبر Supabase CLI ثم انشر الدالة:
   `supabase functions deploy send-push --no-verify-jwt`
4. من Database → Webhooks أنشئ Webhook جديداً:
   - Table: `notification_events`
   - Event: INSERT
   - Method: POST
   - URL: `https://kymzqyeqligmkbpilwzm.supabase.co/functions/v1/send-push`
   - Header: `x-webhook-secret: (نفس قيمة PUSH_WEBHOOK_SECRET)`
5. سجّل الدخول إلى الموقع من هاتف Android، وافتح صفحة حسابي واضغط «تفعيل إشعارات الهاتف».

لا تضع مفتاح VAPID الخاص أو مفتاح الخدمة أو سر Webhook داخل ملفات GitHub.
