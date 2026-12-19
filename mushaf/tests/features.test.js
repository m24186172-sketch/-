// اختبار مميزات «ترتيل»: الأخطاء وسجلها، الوضع الصارم، الإنجاز، العلامات، النظرة السريعة، الاستماع
// التشغيل: (cd mushaf && python3 -m http.server 8765) ثم  QCF_FONTS=<مجلد fonts-woff2> node mushaf/tests/features.test.js
const {chromium}=require('playwright');
const FD=process.env.QCF_FONTS;
const URL=process.env.URL||'http://localhost:8765/';
let fail=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fail++};
async function open(b,init){
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(init=>{
    if(!sessionStorage.getItem('init')){sessionStorage.setItem('init',1);localStorage.clear();for(const k in init)localStorage.setItem(k,init[k])}
    window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){window.__sr=this}start(){setTimeout(()=>this.onstart&&this.onstart(),0)}stop(){this.onend&&this.onend()}};
    let n=0;window.__say=(text)=>{const i=n++;const res=[];res[i]=Object.assign([{transcript:text}],{isFinal:true});const results=Object.assign([],res);results.length=i+1;window.__sr.onresult({resultIndex:i,results})};
    // مشغّل صوت وهمي: يسجل الروابط وينهي كل مقطع بعد ٣٠ms
    window.__srcs=[];
    window.Audio=class{constructor(){this.paused=true;this.playbackRate=1}set src(v){this._s=v;window.__srcs.push(v)}get src(){return this._s}
      play(){this.paused=false;clearTimeout(this._t);this._t=setTimeout(()=>{this.paused=true;this.onended&&this.onended()},30);return Promise.resolve()}
      pause(){this.paused=true;clearTimeout(this._t)}};
  },init);
  const pg=await ctx.newPage();
  pg.on('pageerror',e=>{console.log('PAGEERR',e.message);fail++});
  if(FD)await pg.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:FD+'/'+r.request().url().split('/').pop(),contentType:'font/woff2'}));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await pg.goto(URL);await pg.waitForTimeout(1300);
  return pg;
}
const LS=(pg,k)=>pg.evaluate(k=>JSON.parse(localStorage.getItem('msh_'+k)||'null'),k);
(async()=>{
  const b=await chromium.launch();
  // ١) الأخطاء: كلمة غلط مرتين، وكلمة منسية
  let pg=await open(b,{msh_page:'1',msh_mode:'"hide"'});
  await pg.click('#hiGo');await pg.waitForTimeout(100);
  await pg.evaluate(()=>__say('بسم الله الرحمن الرحيم الحمد لله'));
  await pg.evaluate(()=>__say('قلم دفتر'));               // غلط عند «رب»
  await pg.evaluate(()=>__say('رب العالمين الرحمن مالك يوم الدين')); // نسي «الرحيم»
  await pg.waitForTimeout(600);
  let m=await LS(pg,'mist');
  ok(m&&m['1:6']&&m['1:9'],'انحفظ خطأ «رب» (غلط) و«الرحيم» (منسية): '+JSON.stringify(Object.keys(m||{})));
  ok(await pg.evaluate(()=>document.querySelector('.w[data-k="6"]').classList.contains('err')),'«رب» انكشفت بالأحمر');
  ok(await pg.evaluate(()=>document.querySelector('.w[data-k="9"]').classList.contains('skip')),'«الرحيم» المنسية بالبرتقالي');
  await pg.evaluate(()=>__say('اياك نعبد واياك نستعين اهدنا الصراط المستقيم صراط الذين انعمت عليهم غير المغضوب عليهم ولا الضالين'));
  await pg.waitForTimeout(600);
  ok(/أخطاء/.test(await pg.textContent('#st')),'ملخص الصفحة فيه عدد الأخطاء: '+(await pg.textContent('#st')));
  const done=await LS(pg,'done');ok(done&&done['1'],'الفاتحة انحسبت مسمّعة');
  await pg.waitForTimeout(2000);
  // الإنجاز
  await pg.click('#menuB');await pg.waitForTimeout(150);
  ok((await pg.textContent('#qStreak'))==='١','الأيام المتتالية ١ في الفهرس');
  await pg.click('#qStats');await pg.waitForTimeout(150);
  const st=await pg.textContent('#statsP');
  ok(/سمّعت ١ صفحة/.test(st),'إنجازي: سمّعت ١ صفحة');
  ok(/سورة الفاتحة · الآية ٢/.test(st),'إنجازي: الآية اللي غلطت فيها بالقائمة');
  await pg.click('#statsP [data-g="4"]');ok((await LS(pg,'set')).goal===4,'تغيير الهدف اليومي');
  await pg.click('#statsP .mlist .it');await pg.waitForTimeout(700);
  ok((await pg.textContent('#pf'))==='١','الضغط على الآية يوديك لصفحتها');
  // علامة الخطأ السابق في وضع القراءة
  await pg.click('#mRead');await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>document.querySelector('.w[data-k="6"]').classList.contains('pm')),'خط تحت الكلمة اللي غلطت فيها قبل');
  // العلامات
  await pg.click('#menuB');await pg.click('#qBm');await pg.click('#tbB');
  ok(/سورة الفاتحة/.test(await pg.textContent('#list')),'العلامة ظهرت في تبويب العلامات');
  await pg.click('#ovX');
  // الإعدادات: أول كلمة من الآية
  await pg.click('#menuB');await pg.click('#qSet');await pg.click('[data-t="firstWord"]');await pg.waitForTimeout(700);
  await pg.click('#ovC [data-close]');await pg.click('#mHide');await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>document.querySelectorAll('.w.h.fw').length===7),'أول كلمة من كل آية ظاهرة خفيفة (٧ آيات)');
  // النظرة السريعة
  const box=await pg.locator('#lines').boundingBox();
  await pg.mouse.move(box.x+100,box.y+100);await pg.mouse.down();await pg.waitForTimeout(600);
  ok(await pg.evaluate(()=>document.getElementById('lines').classList.contains('peek')),'الضغط المطوّل يكشف الكلمات خفيفة');
  await pg.mouse.up();await pg.waitForTimeout(50);
  ok(await pg.evaluate(()=>!document.getElementById('lines').classList.contains('peek')),'ترجع تختفي لما تشيل إصبعك');
  await pg.context().close();

  // ٢) الوضع الصارم: الكلمة المنسية ما تنتجاوز
  pg=await open(b,{msh_page:'1',msh_mode:'"hide"',msh_set:'{"strict":true}'});
  await pg.click('#hiGo');await pg.waitForTimeout(100);
  await pg.evaluate(()=>__say('بسم الله الرحمن الرحيم الحمد لله رب العالمين مالك'));
  await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>document.querySelectorAll('.w[data-k]:not(.h)').length===8),'الصارم: وقف عند «الرحمن» لين تقولها');
  await pg.evaluate(()=>__say('الرحمن الرحيم مالك'));await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>document.querySelectorAll('.w[data-k]:not(.h)').length===11),'الصارم: كمّل بعد ما قالها صح');
  await pg.context().close();

  // ٣) الاستماع: الفاتحة كاملة ثم البسملة وأول البقرة، والتكرار
  pg=await open(b,{msh_page:'1',msh_mode:'"read"',msh_set:'{"rep":2,"rec":"hus"}'});
  await pg.click('#hiRead');await pg.click('#playB');await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>document.querySelectorAll('.w.play').length>0),'الآية اللي تنقرأ متظللة');
  await pg.waitForTimeout(1800);
  const srcs=await pg.evaluate(()=>__srcs.map(s=>s.split('/').slice(-2).join('/')));
  ok(srcs[0]==='Husary_128kbps/001001.mp3'&&srcs[1]==='Husary_128kbps/001001.mp3'&&srcs[2]==='Husary_128kbps/001002.mp3','التكرار مرتين: '+srcs.slice(0,3).join(' '));
  const i=srcs.indexOf('Husary_128kbps/001007.mp3');
  ok(i>0&&srcs[i+2]==='Husary_128kbps/001001.mp3'&&srcs[i+3]==='Husary_128kbps/002001.mp3','بعد الفاتحة ينتقل للبقرة ويبدأ بالبسملة: '+srcs.slice(i,i+5).join(' '));
  ok((await pg.textContent('#pf'))!=='١','الصفحة انقلبت مع التلاوة');
  await pg.click('#playB');const n=await pg.evaluate(()=>__srcs.length);await pg.waitForTimeout(200);
  ok(await pg.evaluate(n=>__srcs.length===n,n),'زر الإيقاف وقّف التلاوة');
  await b.close();
  console.log(fail?fail+' فشل':'كل الاختبارات نجحت');process.exit(fail?1:0);
})();
