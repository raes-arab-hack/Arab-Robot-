const el = id => document.getElementById(id);
async function refresh(){
  try{
    const r=await fetch("/api/status"); const s=await r.json();
    el("connection").textContent=s.configured?"تنظیم شده":"تنظیم نشده";
    el("state").textContent=s.configured?"تنظیمات موجود است":"منتظر تنظیم رسمی";
    el("led").style.background=s.configured?"#20d99a":"#eab64e";
    el("received").textContent=s.received;
    el("sent").textContent=s.sent;
  }catch{
    el("connection").textContent="آفلاین";
    el("state").textContent="سرور در دسترس نیست";
    el("led").style.background="#f06464";
  }
}
el("sendForm").addEventListener("submit",async e=>{
  e.preventDefault(); const btn=el("sendBtn"); btn.disabled=true;
  el("result").textContent="در حال ارسال...";
  try{
    const r=await fetch("/api/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({to:el("to").value,message:el("message").value})});
    const d=await r.json(); el("result").textContent=d.ok?"پیام ارسال شد.":(d.error||"ارسال ناموفق بود.");
    if(d.ok)el("message").value="";
  }catch{el("result").textContent="سرور پاسخ نداد."}
  finally{btn.disabled=false;refresh()}
});
refresh();setInterval(refresh,7000);
