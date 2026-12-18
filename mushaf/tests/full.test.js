// يقرأ نص كل صفحة (بالإملاء العادي) على محاكي المايك ويتأكد إن كل كلماتها تنكشف
// PAGES="1-604" أو "3,50,282"  (الافتراضي عيّنة)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const FD=process.env.QCF_FONTS;const URL=process.env.URL||'http://localhost:8765/';
const D=path.join(__dirname,'..','data');
const txt={};for(let c=1;c<=31;c++){const d=JSON.parse(fs.readFileSync(path.join(D,'c'+String(c).padStart(2,'0')+'.json')));for(const p of d.pages)txt[p.p]=p.l.flat().filter(t=>t[0]===0).map(t=>t[4]).join(' ')}
let pages=[];const spec=process.env.PAGES||'1,2,3,50,77,106,151,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,440,446,453,458,467,477,483,489,496,499,502,507,515,520,526,531,537,542,553,562,564,568,572,577,582,587,591,596,600,604';
for(const part of spec.split(',')){const [a,b]=part.split('-').map(Number);for(let i=a;i<=(b||a);i++)pages.push(i)}
(async()=>{
  const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(()=>{localStorage.setItem('msh_mode','"hide"');
    window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){window.__sr=this}start(){setTimeout(()=>this.onstart&&this.onstart(),0)}stop(){}};
    let n=0;window.__say=(text)=>{const i=n++;const results=[];results[i]=Object.assign([{transcript:text}],{isFinal:true});window.__sr.onresult({resultIndex:i,results})};});
  const pg=await ctx.newPage();pg.on('pageerror',e=>console.log('PAGEERR',e.message));
  if(FD)await pg.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:FD+'/'+r.request().url().split('/').pop(),contentType:'font/woff2'}));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await pg.goto(URL);await pg.waitForTimeout(1200);await pg.click('#micB');
  let bad=0;
  for(const p of pages){
    await pg.evaluate(p=>{localStorage.setItem('msh_page',p)},p);
    await pg.reload();await pg.waitForFunction(()=>document.querySelector('#ld').style.display==='none');
    await pg.click('#micB');
    await pg.evaluate(t=>__say(t),txt[p]);
    const left=await pg.evaluate(()=>[...document.querySelectorAll('.w.h')].length);
    const skip=await pg.evaluate(()=>document.querySelectorAll('.w.skip').length);
    if(left||skip){bad++;console.log('✗ صفحة',p,'باقي',left,'تخطّى',skip)}
  }
  console.log(pages.length+' صفحة، '+bad+' فيها مشكلة');await b.close();process.exit(bad?1:0);
})();
