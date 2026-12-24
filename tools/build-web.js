// يبني نسخة خفيفة للتطبيق (Cloudflare) في مجلد web من site/index.html:
// يطلّع صور «صادق ولا كذاب؟» المضمّنة base64 إلى ملفات web/img/*.jpg عشان الصفحة تفتح بسرعة.
// شغّله بعد أي تعديل على site/index.html:  node tools/build-web.js
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, ".."), src = path.join(root, "site"), out = path.join(root, "web");
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "img"), { recursive: true });
for (const f of fs.readdirSync(src)) if (f !== "index.html") fs.copyFileSync(path.join(src, f), path.join(out, f));
let html = fs.readFileSync(path.join(src, "index.html"), "utf8"), n = 0, bytes = 0;
html = html.replace(/"img":\s*"data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"/g, (m, b64) => {
  const buf = Buffer.from(b64, "base64"), name = "img/w-" + crypto.createHash("md5").update(buf).digest("hex").slice(0, 10) + ".jpg";
  fs.writeFileSync(path.join(out, name), buf); n++; bytes += buf.length; return `"img":"${name}"`;
});
fs.writeFileSync(path.join(out, "index.html"), html);
console.log(`web/: ${n} صورة (${(bytes / 1e6).toFixed(1)}MB) طلعت لملفات، والصفحة صارت ${(Buffer.byteLength(html) / 1e6).toFixed(2)}MB`);
