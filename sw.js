self.addEventListener("push",event=>{
 let data={title:"FUDAN SHOP",body:"لديك تحديث جديد",url:"account.html"};
 try{if(event.data)data={...data,...event.data.json()};}catch{}
 event.waitUntil(self.registration.showNotification(data.title||"FUDAN SHOP",{body:data.body||"لديك تحديث جديد",icon:"/fudan_shop/favicon.svg",badge:"/fudan_shop/favicon.svg",data:{url:data.url||"account.html"},dir:"rtl",lang:"ar",vibrate:[120,60,120]}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const url=new URL(event.notification.data?.url||"account.html",self.location.origin+"/fudan_shop/").href;
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(list=>{
  for(const client of list){if(client.url.startsWith(self.location.origin+"/fudan_shop/"))return client.focus().then(()=>client.navigate(url));}
  return clients.openWindow(url);
 }));
});
