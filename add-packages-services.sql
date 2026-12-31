-- FUDAN SHOP — إضافة باقات الألعاب والبطاقات والاشتراكات وخدمات الاتصالات
-- راجع الأسعار بالجنيه السوداني وعدّلها قبل الضغط على Run إذا كانت مختلفة عن أسعارك.
-- يمكن تشغيل الملف أكثر من مرة؛ لن يكرر المنتج إذا كان الاسم و game_key موجودين.

insert into public.products
  (name, description, category, game_key, image_url, price, active, delivery_method)
select v.name, v.description, v.category, v.game_key, v.image_url, v.price, true, v.delivery_method
from (values
  -- PUBG Mobile
  ('PUBG Mobile - 60 UC','شحن 60 UC للعبة PUBG Mobile.','games','pubg','assets/pubg_mobile.png',4500::numeric,'player_id'),
  ('PUBG Mobile - 325 UC','شحن 325 UC للعبة PUBG Mobile.','games','pubg','assets/pubg_mobile.png',19000::numeric,'player_id'),
  ('PUBG Mobile - 660 UC','شحن 660 UC للعبة PUBG Mobile.','games','pubg','assets/pubg_mobile.png',37000::numeric,'player_id'),

  -- Free Fire
  ('Free Fire - 110 Diamonds','باقة 110 ألماسة في Free Fire.','games','freefire','assets/free_fire.png',3500::numeric,'player_id'),
  ('Free Fire - 231 Diamonds','باقة 231 ألماسة في Free Fire.','games','freefire','assets/free_fire.png',7000::numeric,'player_id'),
  ('Free Fire - 583 Diamonds','باقة 583 ألماسة في Free Fire.','games','freefire','assets/free_fire.png',16000::numeric,'player_id'),

  -- Call of Duty Mobile
  ('Call of Duty Mobile - 80 CP','باقة 80 CP للعبة Call of Duty Mobile.','games','codm','assets/call_of_duty.png',5000::numeric,'player_id'),

  -- eFootball
  ('eFootball - 130 Coins','باقة 130 كوينز للعبة eFootball.','games','efootball','assets/efootball.png',6500::numeric,'player_id'),

  -- Mobile Legends
  ('Mobile Legends - Diamonds','شحن ألماس Mobile Legends.','games','mobilelegends','assets/mobileleg.jpg',7000::numeric,'player_id'),

  -- Clash of Clans
  ('Clash of Clans - Gems','شحن جواهر Clash of Clans.','games','clash','assets/klash.jpg',8000::numeric,'player_id'),

  -- البطاقات الرقمية
  ('Google Play - $10','بطاقة Google Play بقيمة 10 دولارات.','cards','googleplay','assets/googleplay.jpg',19000::numeric,'redeem_code'),
  ('Apple Gift Card - $10','بطاقة Apple / iTunes بقيمة 10 دولارات.','cards','itunes','assets/itunes.png',19500::numeric,'redeem_code'),
  ('Xbox Gift Card - $25','بطاقة Xbox بقيمة 25 دولاراً.','cards','xbox','assets/xbox.png',47000::numeric,'redeem_code'),
  ('Razer Gold - $10','بطاقة Razer Gold بقيمة 10 دولارات.','cards','razergold','assets/razergold.jpg',19000::numeric,'redeem_code'),

  -- الاشتراكات والخدمات الرقمية
  ('Netflix Premium - شهر','اشتراك Netflix لمدة شهر.','subscriptions','netflix','assets/netflix.png',14000::numeric,'email'),
  ('TikTok Coins - باقة','شحن عملات TikTok.','subscriptions','tiktok','assets/tiktok.png',10000::numeric,'player_id'),

  -- خدمات الاتصالات
  ('شحن رصيد زين - 1,000','شحن رصيد زين بقيمة 1,000 جنيه.','telecom','zain','assets/zain.jpg',1000::numeric,'phone'),
  ('شحن رصيد MTN - 1,000','شحن رصيد MTN بقيمة 1,000 جنيه.','telecom','mtn','assets/mtn.jpg',1000::numeric,'phone'),
  ('شحن رصيد سوداني - 1,000','شحن رصيد سوداني بقيمة 1,000 جنيه.','telecom','sudani','assets/sudani.jpg',1000::numeric,'phone'),
  ('خدمة Cashi الرقمية','خدمة Cashi الرقمية.','telecom','cashi','assets/cashi.jpg',5000::numeric,'phone'),
  ('خدمات Starlink','خدمات واشتراكات Starlink.','telecom','starlink','assets/starlink.png',25000::numeric,'phone')
) as v(name,description,category,game_key,image_url,price,delivery_method)
where not exists (
  select 1 from public.products p
  where p.game_key = v.game_key and p.name = v.name
);

-- تحقق من المنتجات التي أُضيفت:
select name, game_key, category, price, delivery_method, active
from public.products
order by category, game_key, name;
