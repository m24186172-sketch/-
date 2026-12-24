// يطابق أقوال القرآن في data.js مع نص المصحف في فرع gh-pages: node barr/check-quran.js
const {execFileSync}=require("child_process"),{QURAN}=require("./data.js"),T={};
for(let i=1;i<=31;i++){const j=JSON.parse(execFileSync("git",["show",`origin/gh-pages:mushaf/data/c${String(i).padStart(2,"0")}.json`],{cwd:__dirname,maxBuffer:1e8}));
 for(const p of j.pages)for(const l of p.l)for(const w of l)if(typeof w[4]==="string"){const k=w[2]+":"+w[3];(T[k]=T[k]||[]).push(w[4])}}
// الهيكل: يشيل التشكيل وفروق الرسم (الهمزات وحروف المد والمسافات) ويقارن باقي الحروف بالترتيب
const n=t=>t.replace(/[^\u0621-\u064A]/g,"").replace(/[ءأإآٱائؤىيو]/g,"");let bad=0;
for(const [t,w,s] of QURAN){const k=Object.keys(T).find(k=>k.startsWith(s+":")&&n(T[k].join("")).includes(n(t)));
 if(k)console.log("✓",k,t,"←",w);else{bad++;console.log("✗",s,t)}}
console.log(bad?"✗ ما تطابق: "+bad:"✓ تطابقت كل الأقوال: "+QURAN.length);
process.exit(bad?1:0);
