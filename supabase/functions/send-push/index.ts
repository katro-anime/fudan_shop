import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-webhook-secret"};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.headers.get("x-webhook-secret")!==Deno.env.get("PUSH_WEBHOOK_SECRET"))return new Response("Unauthorized",{status:401,headers});
 try{
  const payload=await req.json(),event=payload.record||payload;
  if(!event?.user_id)return new Response("Missing user_id",{status:400,headers});
  const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:subs,error}=await db.from("push_subscriptions").select("id,subscription").eq("user_id",event.user_id);
  if(error)throw error;
  webpush.setVapidDetails(Deno.env.get("PUSH_VAPID_SUBJECT")||"mailto:support@fudan.shop",Deno.env.get("PUSH_VAPID_PUBLIC_KEY")!,Deno.env.get("PUSH_VAPID_PRIVATE_KEY")!);
  const body=JSON.stringify({title:event.title,body:event.body,url:event.target_url||"account.html"});
  const results=await Promise.all((subs||[]).map(async s=>{
   try{await webpush.sendNotification(s.subscription,body);return true;}
   catch(e){if(e?.statusCode===404||e?.statusCode===410)await db.from("push_subscriptions").delete().eq("id",s.id);return false;}
  }));
  return new Response(JSON.stringify({ok:true,sent:results.filter(Boolean).length}),{headers:{...headers,"Content-Type":"application/json"}});
 }catch(e){return new Response(JSON.stringify({error:e.message||String(e)}),{status:500,headers:{...headers,"Content-Type":"application/json"}});}
});
