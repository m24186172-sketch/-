# مصحف التسميع

مشروع مستقل عن «ثقافي السلطان». مصحف المدينة النبوية (خط مجمع الملك فهد، 604 صفحة بنفس السطور) مع التفسير الميسر، ووضع تسميع تختفي فيه الكلمات وتظهر كلمة كلمة لما تقرأ على المايك.

- الرابط (Artifact): https://claude.ai/artifact/EULyo6PkxSFAXrMHGFRumv
- slug: `6d18326e-a9c7-4cf4-95de-314f7a263b7d`
- **النشر على claude.ai: ملف واحد بدون قدرات وبعقد 0.0.0.** نسخة الملفات المتعددة مع `dictation` (عقد 0.2.111) طلعت على آيفون المستخدم (iOS 18) «This browser isn't supported, update to iOS 26.2». لا ترجع لها.
  ابنِ الملف الواحد: `python3 mushaf/tools/build-single.py` ← `mushaf/dist/index.html`، وانشره كـ`index.html` بـpublish_files مع `contract: "0.0.0"`.
- **GitHub Pages شغّال**: https://m24186172-sketch.github.io/-/mushaf/ ، ويُنشر من فرع `gh-pages` (نسخة من فرع العمل). أي تعديل: ارفع فرع العمل على `gh-pages` (يحتاج إذن المستخدم).
- GitHub Pages يستعمل `mushaf/index.html` + `data/` مباشرة (المايك هناك يشتغل بـSpeechRecognition في سفاري وكروم).

## الملفات
```
index.html            ← الواجهة والمنطق كامل
data/cNN.json         ← كل ملف 20 صفحة (رموز الخط لكل كلمة + نص الكلمة للمطابقة) + تفسير آياتها
data/meta.json        ← السور (الاسم، عدد الآيات، صفحة البداية، مكية) وبدايات الأجزاء
tools/build-data.py   ← يبني data/ من حزمة quran-qcf4 والتفسير الميسر
tests/recite.test.js  ← يحاكي المايك ويختبر الكشف والتلميح والانتقال والحروف المقطعة
tests/full.test.js    ← يقرأ نص كل صفحة على المحاكي ويتأكد إن كل كلماتها تنكشف
```

## المصادر
- صفحات المصحف: حزمة npm `quran-qcf4@1.1.0` (بيانات MIT). الخطوط (QCF4، مجمع الملك فهد) **ما تُنسخ**؛ الصفحة تحمّلها وقت العرض من `cdn.jsdelivr.net/npm/quran-qcf4@1.1.0/fonts-woff2/`.
- التفسير الميسر (مجمع الملك فهد): `fawazahmed0/quran-api` إصدار `ara-kingfahadquranc`.

## المايك
- داخل claude.ai: قدرة `dictation` (تشتغل في كروم/إيدج على الكمبيوتر والأندرويد، ولأعضاء نفس المنظمة). ما تشتغل في سفاري ولا تطبيق Claude للجوال.
- خارج claude.ai (لو انرفعت الصفحة على استضافة عادية مثل GitHub Pages): تستعمل `SpeechRecognition` الأصلية للمتصفح (`ar-SA`)، وهذي تشتغل في سفاري الآيفون وكروم.
- المطابقة: تشيل التشكيل، توحّد الألف/الهمزات/التاء المربوطة وتحذف الألف، وتسمح بفرق حرف أو حرفين، وتتجاوز لين كلمتين لو التعرف فوّت كلمة (تتلوّن بالأصفر). التلميح يكشف كلمة بالأحمر.

## الفحص
```
(cd mushaf && python3 -m http.server 8765) &
QCF_FONTS=<مجلد fonts-woff2 من الحزمة> node mushaf/tests/recite.test.js
QCF_FONTS=... PAGES=1-604 node mushaf/tests/full.test.js
```

## التوافق مع الأجهزة القديمة
الصفحة مكتوبة عشان تشتغل من **iOS 11** فما فوق (والقراءة والتفسير كذلك). التسميع بالمايك يحتاج **iOS 14.5** فما فوق، لأن أبل ما أضافت التعرف على الصوت في سفاري قبلها.
لا تستعمل: `light-dark()` و`color-mix()` و`inset` و`gap` في flex و`?.` و`??` و`overflow:clip`. وحط `-webkit-backdrop-filter` جنب `backdrop-filter`. `ResizeObserver` موجود مع بديل.
