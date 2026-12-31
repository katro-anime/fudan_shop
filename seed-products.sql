-- FUDAN SHOP: seed the initial public catalog.
-- Safe to run more than once: existing products with the same game_key + name are skipped.
insert into public.products (name, description, category, game_key, image_url, price, active, delivery_method, sort_order)
select v.name, v.description, v.category, v.game_key, v.image_url, v.price, true, v.delivery_method, v.sort_order
from (values
('PUBG Mobile - 60 UC','شحن UC للعبة PUBG Mobile.','games','pubg','assets/pubg-uc.jpg',4500::numeric,'player_id',10),
('PUBG Mobile - 325 UC','شحن UC للعبة PUBG Mobile.','games','pubg','assets/pubg-uc.jpg',19000::numeric,'player_id',20),
('PUBG Mobile - 660 UC','شحن UC للعبة PUBG Mobile.','games','pubg','assets/pubg-uc.jpg',37000::numeric,'player_id',30),
('Free Fire - 110 Diamonds','باقة ألماس Free Fire.','games','freefire','assets/freefire.jpg',3500::numeric,'player_id',40),
('Free Fire - 231 Diamonds','باقة ألماس Free Fire.','games','freefire','assets/freefire-weekly.jpg',7000::numeric,'player_id',50),
('Free Fire - 583 Diamonds','باقة ألماس Free Fire.','games','freefire','assets/freefire-monthly.jpg',16000::numeric,'player_id',60),
('Call of Duty Mobile - 80 CP','نقاط COD Mobile.','games','codm','assets/collofduty.jpg',5000::numeric,'player_id',70),
('eFootball - 130 Coins','كوينز eFootball.','games','efootball','assets/efootball-coins.jpg',6500::numeric,'player_id',80),
('Mobile Legends - Diamonds','اشحن حساب Mobile Legends.','games','mobilelegends','assets/mobileleg.jpg',7000::numeric,'player_id',90),
('Clash of Clans - Gems','جواهر Clash of Clans.','games','clash','assets/klash.jpg',8000::numeric,'player_id',100),
('Google Play - $10','بطاقة Google Play رقمية.','cards','googleplay','assets/googleplay.jpg',19000::numeric,'redeem_code',110),
('Apple Gift Card - $10','بطاقة Apple رقمية.','cards','itunes','assets/itunes.png',19500::numeric,'redeem_code',120),
('Xbox Gift Card - $25','بطاقة Xbox رقمية.','cards','xbox','assets/xbox.png',47000::numeric,'redeem_code',130),
('Razer Gold - $10','بطاقة Razer Gold.','cards','razergold','assets/razergold.jpg',19000::numeric,'redeem_code',140),
('Netflix Premium - شهر','اشتراك Netflix لمدة شهر.','subscriptions','netflix','assets/netflix.png',14000::numeric,'email',150),
('TikTok Coins - باقة','شحن عملات TikTok.','subscriptions','tiktok','assets/tiktok.png',10000::numeric,'player_id',160),
('شحن رصيد زين - 1,000','اشحن رصيد رقم زين.','telecom','zain','assets/zain.jpg',1000::numeric,'phone',170),
('شحن رصيد MTN - 1,000','اشحن رصيد رقم MTN.','telecom','mtn','assets/mtn.jpg',1000::numeric,'phone',180),
('شحن رصيد سوداني - 1,000','اشحن رصيد رقم سوداني.','telecom','sudani','assets/sudani.jpg',1000::numeric,'phone',190),
('خدمة Cashi الرقمية','اطلب خدمة Cashi الرقمية.','telecom','cashi','assets/cashi.jpg',5000::numeric,'phone',200),
('خدمات Starlink','خدمات Starlink.','telecom','starlink','assets/starlink.png',25000::numeric,'phone',210)
) as v(name,description,category,game_key,image_url,price,delivery_method,sort_order)
where not exists (
 select 1 from public.products p where p.game_key=v.game_key and p.name=v.name
);