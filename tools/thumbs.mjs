// 카드·지도 핀용 작은 사진: assets/photos/<경로>.jpg → assets/thumbs/<경로>.webp (240×240, 가운데 맞춤)
// 카드·핀은 76~96px 정사각형이라 원본(720~900px)을 그대로 쓰면 받는 양과 풀어 둔 메모리가 열 배 넘게 커진다.
// 배포 때 .github/workflows/pages.yml이 돌린다. 로컬에서 볼 때는 없어도 원본으로 대신 보이고,
// 만들려면 npm i --no-save sharp && node tools/thumbs.mjs (없는 것·원본보다 오래된 것만 만든다).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'assets/photos';
const OUT = 'assets/thumbs';
const SIZE = 240;

const walk = d => fs.readdirSync(d, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

let made = 0, kept = 0;
for (const src of walk(SRC).filter(f => /\.(jpe?g|png|webp)$/i.test(f))) {
  const out = path.join(OUT, path.relative(SRC, src)).replace(/\.\w+$/, '.webp');
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) { kept++; continue; }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp(src).rotate().resize(SIZE, SIZE, { fit: 'cover', position: 'centre' })
    .webp({ quality: 74, effort: 6 }).toFile(out);
  made++;
}
console.log(`thumbs: ${made} made, ${kept} up to date`);
