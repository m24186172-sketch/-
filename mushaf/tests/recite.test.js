// اختبار التسميع: يحاكي التعرف على الصوت (SpeechRecognition) ويتأكد إن الكلمات تنكشف بالترتيب
// التشغيل: (cd mushaf && python3 -m http.server 8765) ثم  QCF_FONTS=<مجلد fonts-woff2> node mushaf/tests/recite.test.js
const {chromium}=require('playwright');
const FD=process.env.QCF_FONTS;
const URL=process.env.URL||'http://localhost:8765/';
let fail=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fail++};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.addInitScript(()=>{
    localStorage.setItem('msh_page','1');localStorage.setItem('msh_mode','"hide"');
    window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){window.__sr=this}start(){setTimeout(()=>this.onstart&&this.onstart(),0)}stop(){this.onend&&this.onend()}};
    window.__say=(i,text,fin)=>{const res=[];res[i]=Object.assign([{transcript:text}],{isFinal:fin});const results=Object.assign([],res);results.length=i+1;window.__sr.onresult({resultIndex:i,results})};
  });
  const pg=await ctx.newPage();
  pg.on('pageerror',e=>{console.log('PAGEERR',e.message);fail++});
  if(FD)await pg.route(/cdn\.jsdelivr\.net/,r=>r.fulfill({path:FD+'/'+r.request().url().split('/').pop(),contentType:'font/woff2'}));
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await pg.goto(URL);await pg.waitForTimeout(1500);
  const hidden=()=>pg.evaluate(()=>document.querySelectorAll('.w.h').length);
  const total=await hidden();
  ok(total===29,'الفاتحة: كل الكلمات مخفية ('+total+')');
  ok(await pg.isVisible('#hi'),'شاشة البداية ظاهرة');await pg.click('#hiGo');await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>document.getElementById('micB').classList.contains('on')),'المايك اشتغل');
  await pg.evaluate(()=>__say(0,'بسم الله الرحمن',false));
  ok(await hidden()===total-3,'جزئي: انكشف «بسم الله الرحمن»');
  await pg.evaluate(()=>__say(0,'بسم الله الرحمن الرحيم',true));
  ok(await hidden()===total-4,'نهائي: انكشفت البسملة');
  await pg.evaluate(()=>__say(1,'الحمد لله رب العالمين الرحمان الرحيم',true));
  ok(await hidden()===total-10,'تهجئة مختلفة (الرحمان) تنقبل');
  await pg.evaluate(()=>__say(2,'كلام غلط ما له علاقة',true));
  ok(await hidden()===total-10,'كلام خارج الآية ما يكشف شي');
  await pg.evaluate(()=>__say(3,'مالك الدين',true));
  ok(await hidden()===total-13,'نسي «يوم»: انكشفت وتلوّنت');
  ok(await pg.evaluate(()=>document.querySelectorAll('.w.skip').length===1),'الكلمة المنسية ملوّنة');
  await pg.click('#hintB');
  ok(await hidden()===total-14&&await pg.evaluate(()=>document.querySelectorAll('.w.hint').length===1),'التلميح يكشف كلمة وحدة بالأحمر');
  await pg.evaluate(()=>__say(4,'نستعين اهدنا الصراط المستقيم صراط الذين انعمت عليهم غير المغضوب عليهم ولا الضالين',true));
  ok(await hidden()===0,'خلصت الصفحة');
  await pg.waitForTimeout(2200);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٢'),'انتقل تلقائياً للصفحة ٢');
  ok(await pg.evaluate(()=>document.querySelectorAll('.w.h').length>0),'الصفحة الجديدة مخفية');
  await pg.evaluate(()=>__say(5,'الف لام',false));await pg.evaluate(()=>__say(5,'الف لام ميم ذلك الكتاب لا ريب فيه',true));
  ok(await pg.evaluate(()=>document.querySelectorAll('.w[data-k]:not(.h)').length===6),'الصفحة ٢: «الم ذلك الكتاب لا ريب فيه»');
  const tp=await pg.evaluate(()=>document.getElementById('tT').textContent);ok(/الآية ٢/.test(tp),'التفسير يتبع الآية: '+tp);
  // لخبطة في البقرة («أولئك هم المؤمنون حقا» تشبه الأنفال): يبقى في البقرة ويعلّمها غلط
  await pg.evaluate(()=>__say(20,'هدى للمتقين الذين يؤمنون بالغيب ويقيمون الصلاة ومما رزقناهم ينفقون والذين يؤمنون بما انزل اليك وما انزل من قبلك وبالاخرة هم يوقنون',true));
  await pg.evaluate(()=>__say(21,'اولئك على هدى من ربهم واولئك هم المؤمنون حقا',true));
  await pg.waitForTimeout(800);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٢'),'لخبطة في البقرة ما تنقلك للأنفال');
  // يعرف وين تقرأ: من الفاتحة إلى الناس
  await pg.click('#nextB');await pg.waitForTimeout(300);
  await pg.evaluate(()=>{localStorage.setItem('msh_page','1')});await pg.reload();await pg.waitForTimeout(1500);
  await pg.click('#hiGo');await pg.waitForTimeout(800);
  await pg.evaluate(()=>__say(0,'اعوذ بالله من الشيطان الرجيم بسم الله الرحمن الرحيم',true));
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='١'),'الاستعاذة والبسملة ما تنقل لمكان ثاني');
  await pg.evaluate(()=>__say(1,'قل اعوذ برب الناس ملك الناس',true));
  await pg.waitForTimeout(1200);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٦٠٤'),'«قل أعوذ برب الناس» نقلت لصفحة ٦٠٤');
  const nas=await pg.evaluate(()=>[...document.querySelectorAll('.w[data-k]:not(.h)')].map(e=>e.dataset.s+':'+e.dataset.a).join(' '));
  ok(/114:1 114:1 114:1 114:1 114:2 114:2$/.test(nas)&&!/114:3/.test(nas),'انكشف «قل أعوذ برب الناس ملك الناس» بس: '+nas.slice(-60));
  await pg.evaluate(()=>__say(2,'اله الناس',true));
  const after=await pg.evaluate(()=>[...document.querySelectorAll('.w[data-k]:not(.h)')].map(e=>e.dataset.s+':'+e.dataset.a).join(' '));ok(/114:3 114:3$/.test(after),'يكمل بعد الانتقال: '+after.slice(-50));
  // داخل نفس السورة البعيدة: المائدة
  // في نص التسميع: كلام يشبه آية بعيدة ما ينقلك (لخبطة)
  await pg.evaluate(()=>__say(3,'يا ايها الذين امنوا اوفوا',true));
  await pg.waitForTimeout(600);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٦٠٤'),'في نص التسميع ما ينقلك لمكان بعيد بكم كلمة');
  // تبدأ سورة جديدة بالبسملة: ينقلك
  await pg.evaluate(()=>__say(30,'بسم الله الرحمن الرحيم يا ايها الذين امنوا اوفوا بالعقود',true));
  await pg.waitForTimeout(1200);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='١٠٦'),'«يا أيها الذين آمنوا أوفوا بالعقود» نقلت للمائدة ص ١٠٦');
  // المايك يسمع غلط: «عم يتساءلون عن النبأ» تنكتب «حملت النبي»
  await pg.evaluate(()=>__say(4,'بسم الله الرحمن الرحيم حملت النبي العظيم الذي',true));
  await pg.waitForTimeout(1200);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٥٨٢'),'«حملت النبي العظيم الذي» نقلت للنبأ ص ٥٨٢ بعد ٤ كلمات');
  // يكمل في نفس الصفحة ولو فيه كلمة غلط، وما ينقل لمكان ثاني
  await pg.evaluate(()=>__say(5,'هم فيه مختلفون كلا سيعلمون ثم قلنا سيعلمون الم نجعل الارض مهادا',true));
  await pg.waitForTimeout(800);
  ok(await pg.evaluate(()=>document.getElementById('pf').textContent==='٥٨٢'),'يكمل في النبأ بدون انتقال غلط');
  ok(await pg.evaluate(()=>document.querySelectorAll('.w[data-k]:not(.h)').length>=15),'انكشفت الآيات بعد الانتقال');
  await pg.click('#mHide');
  // ابدأ من كلمة
  await pg.click('#mRead');await pg.click('#mHide');
  await pg.locator('.w[data-k="10"]').click();
  ok(await pg.evaluate(()=>document.querySelectorAll('.w.h').length===document.querySelectorAll('.w[data-k]').length-10),'الضغط على كلمة يبدأ منها');
  await b.close();
  console.log(fail?fail+' فشل':'كل الاختبارات نجحت');process.exit(fail?1:0);
})();
