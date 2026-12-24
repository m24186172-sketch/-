// يبني barr/index.html (ملف واحد فيه كل شي) وsw.js. التشغيل: node barr/build.js
const fs=require("fs"),path=require("path"),crypto=require("crypto");
const D=__dirname,rd=f=>fs.readFileSync(path.join(D,f)),b64=f=>rd(f).toString("base64");
const {WHO_EXTRA,DOTS_EXTRA,SKIP,QURAN,SURAH,SAID_EXTRA,POET_HINT,SKIP_SAID}=require("./data.js");
const site=fs.readFileSync(path.join(D,"../site/index.html"),"utf8");
const arr=n=>{const m=site.match(new RegExp("const "+n+" = (\\[[\\s\\S]*?\\n\\]);"));if(!m)throw Error("ما لقيت "+n);return Function("return "+m[1])()};
const norm=t=>t.replace(/[ً-ْـ«»"'؟?!.,،:\s]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي");
const uniq=(a,k)=>{const s=new Set();return a.filter(x=>{const n=norm(k(x));if(s.has(n)){console.log("تكرار محذوف:",k(x));return false}s.add(n);return true})};
const who=uniq([...arr("WHO"),...WHO_EXTRA],x=>x.a);
const dots=uniq([...arr("QUOTES").map(q=>q.slice(0,3)),...arr("PHRASES"),...arr("PROVERBS").map(p=>["مثل",p[0]+" "+p[1],""]),...DOTS_EXTRA],x=>x[1]).filter(x=>!SKIP.some(s=>x[1].includes(s)));
const said=uniq([...QURAN.map(([t,w,n])=>["قرآن",t,w,"من سورة "+SURAH[n],"سورة "+SURAH[n]]),...arr("QUOTES"),...SAID_EXTRA,...DOTS_EXTRA.filter(d=>d[0]==="شعر"&&d[2]).map(d=>[...d,POET_HINT[d[2]],""])],x=>x[1]).filter(x=>!SKIP_SAID.some(s=>x[1].includes(s)));
for(const x of said)if(!x[2]||!x[3]||x[3].includes("undefined"))throw Error("ناقص قائل أو تلميح: "+x[1]);
for(const w of who)if(w.k.length!==4)throw Error("لازم 4 تلميحات: "+w.a);
const face=(fam,w,f,r)=>`@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${b64("fonts/"+f)}) format('woff2')${r?";unicode-range:"+r:""}}`;
const fonts=[face("Tajawal",400,"tajawal-arabic-400-normal.woff2"),face("Tajawal",700,"tajawal-arabic-700-normal.woff2"),face("Tajawal",700,"tajawal-latin-700-normal.woff2","U+0020-007E"),face("Reem Kufi",700,"reem-kufi-arabic-700-normal.woff2"),face("Amiri",700,"amiri-arabic-700-normal.woff2")].join("\n");
const put={FONTS:fonts,LOGO:"data:image/png;base64,"+b64("icons/logo.png"),WHO:JSON.stringify(who),DOTS:JSON.stringify(dots),SAID:JSON.stringify(said)};
const html=rd("src.html").toString().replace(/\/\*@(\w+)\*\/|@@(\w+)@@/g,(m,a,b)=>{if(!((a||b) in put))throw Error(m);return put[a||b]});
fs.writeFileSync(path.join(D,"index.html"),html);
const v=crypto.createHash("sha1").update(html).digest("hex").slice(0,10);
fs.writeFileSync(path.join(D,"sw.js"),`// يُولَّد من build.js
const C="barr-${v}",F=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("barr-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==="navigate"?c.match("index.html"):null)||fetch(e.request))))});
`);
console.log(`من أنا: ${who.length} · بدون نقاط: ${dots.length} · من القائل: ${said.length} · الحجم ${(html.length/1024)|0}KB · نسخة ${v}`);
