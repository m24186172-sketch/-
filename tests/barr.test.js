// اختبار نسخة البر: يفتحها من سيرفر، يطفي السيرفر والنت، ويلعب. node tests/barr.test.js
const http=require("http"),fs=require("fs"),path=require("path"),assert=require("assert"),{chromium}=require("playwright");
const ROOT=path.join(__dirname,".."),SH=path.join(__dirname,"shots");fs.mkdirSync(SH,{recursive:true});
const MT={".html":"text/html",".js":"text/javascript",".png":"image/png",".webmanifest":"application/manifest+json"};
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,q.url.split("?")[0]);if(f.endsWith("/"))f+="index.html";
 fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{"content-type":MT[path.extname(f)]||"text/plain"});r.end(d||"")})});
(async()=>{
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));
 const url=`http://127.0.0.1:${srv.address().port}/barr/`,errs=[];
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844}});
 let pg=await c.newPage();await pg.goto(url);await pg.waitForSelector("#off.ok");
 srv.closeAllConnections();await new Promise(r=>srv.close(r));await c.setOffline(true);await pg.close();
 pg=await c.newPage();pg.on("pageerror",e=>errs.push(String(e)));await pg.goto(url);await pg.evaluate(()=>document.fonts.ready.then(()=>1));
 console.log("✓ فتحت بدون نت");
 const shot=n=>pg.screenshot({path:`${SH}/barr-${n}.png`,fullPage:true}),score=()=>pg.evaluate("T.map(t=>t.s)"),
  is=async(...s)=>assert.deepStrictEqual(await score(),s),team=i=>pg.locator(".give button").nth(i).click(),tap=t=>pg.locator("button:visible",{hasText:t}).first().click();
 const ans=()=>pg.locator(".ans").count(),reveal=async()=>{assert.equal(await ans(),0);await tap("شوف الجواب");assert.equal(await ans(),1,"الجواب ما طلع");await tap("خبّ الجواب");assert.equal(await ans(),0);await tap("شوف الجواب");assert.equal(await ans(),1)};
 await pg.locator('[aria-label="زد نقطة"]').first().click();await is(1,0,0);await pg.locator('[aria-label="نقّص نقطة"]').first().click();await is(0,0,0);
 await tap("من أنا؟");await reveal();await tap("محد جاوب");assert.equal(await ans(),0);await tap("تخطّى");await tap("رجوع");
 await pg.locator('[aria-label="زد نقطة"]').last().click();await tap("صفّر النقاط");await is(0,0,1);await tap("متأكد؟");await is(0,0,0);
 await pg.locator(".team input").first().fill("أهل البر");
 await shot("home");await tap("من أنا؟");await shot("who1");
 await tap("التلميح التالي");await tap("التلميح التالي");await team(1);await is(0,2,0);await shot("who-won");
 await tap("تراجع");await is(0,0,0);await team(1);await tap("التالي");await team(0);await is(4,2,0);
 await tap("رجوع");await tap("بدون نقاط");await shot("dots");
 await tap("تلميح");await reveal();await shot("dots-open");await team(2);await is(4,2,1);
 await tap("النتيجة");await shot("result");await tap("كمّل اللعب");
 await pg.reload();await is(4,2,1);assert.equal(await pg.evaluate("T[0].n"),"أهل البر");
 await tap("من القائل؟");await tap("تلميح");await reveal();await shot("said");
 for(const g of["who","dots","said"]){const n=await pg.evaluate(g=>{start(g);const s=new Set();while(q){const i=GAMES[cur].id(q);if(s.has(i))return "تكرار "+i;s.add(i);step=GAMES[cur].max;open=true;draw();if(document.documentElement.scrollWidth>innerWidth)return "عرض زايد "+i;next()}return s.size},g);
  assert(n>50,g+": "+n);console.log(`✓ ${g}: ${n} بدون تكرار`)}
 assert((await pg.innerText("#game")).includes("خلصت"));
 await tap("رجّعها من جديد");assert.equal(await pg.evaluate("left('said').length"),await pg.evaluate("SAID.length-1"));
 await tap("النتيجة");await tap("لعبة جديدة");await is(0,0,0);assert(await pg.locator("#home").isVisible());
 await b.close();assert.deepStrictEqual(errs,[]);console.log("✓ لا أخطاء");
})().catch(e=>{console.error(e);process.exit(1)});
