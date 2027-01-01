# إعداد إشعارات الهاتف — FUDAN SHOP

تم إعداد الملفات بحيث يتم نشر Edge Function تلقائياً من GitHub Actions، وإرسال أحداث قاعدة البيانات مباشرة عبر pg_net.

## 1) أسرار GitHub Actions

من GitHub افتح:
Settings → Secrets and variables → Actions → New repository secret

أضف الأسرار التالية (لا تضعها في ملفات المستودع):

- `SUPABASE_ACCESS_TOKEN`: رمز Access Token من Supabase Account → Access Tokens.
- `PUSH_VAPID_PUBLIC_KEY`: مفتاح VAPID العام الموجود في `push.js`.
- `PUSH_VAPID_PRIVATE_KEY`: المفتاح الخاص الذي تم توليده للمشروع.
- `PUSH_VAPID_SUBJECT`: بريد دعم حقيقي بصيغة `mailto:you@example.com`.
- `PUSH_WEBHOOK_SECRET`: سر مشترك قوي؛ استخدم نفس القيمة في SQL أدناه.

## 2) نشر الدالة وتعيين أسرار Supabase

من GitHub افتح Actions → Deploy FUDAN push notifications → Run workflow.
سيقوم الـ workflow بتعيين أسرار Edge Function ونشر `send-push`.

## 3) إنشاء موزّع أحداث قاعدة البيانات

افتح `notifications-webhook-setup.sql`. استبدل النص:
`REPLACE_WITH_PUSH_WEBHOOK_SECRET`
بنفس قيمة `PUSH_WEBHOOK_SECRET` التي أضفتها إلى GitHub Actions، ثم شغّل SQL في Supabase SQL Editor.

هذا يخزّن السر في Supabase Vault وينشئ trigger يستخدم pg_net لاستدعاء Edge Function. لا تحفظ النسخة المعدلة من SQL في GitHub ولا ترسل السر في المحادثة.

## 4) تفعيل الإشعارات على الهاتف

افتح الموقع من Chrome على Android، سجّل الدخول، ثم افتح صفحة حسابي واضغط «تفعيل إشعارات الهاتف» واسمح بالإشعارات.

## ملاحظات

- يجب أن يكون `notifications-setup.sql` قد نُفّذ مسبقاً.
- يجب أن يكون مشروع Supabase هو المشروع المرتبط بهذا المستودع.
- إشعارات الويب تحتاج HTTPS ومتصفحاً يدعم Push API.
- لا يمكن أن تصل الإشعارات إلى هاتف لم يفعّل الاشتراك أو منع إذن الإشعارات.
