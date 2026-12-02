// Đổi domain giữ chỗ trong toàn bộ file SEO.
// Dùng: node scripts/set-domain.mjs https://ten-mien.vn
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLACEHOLDER = 'https://YOUR-DOMAIN.vn';
const arg = process.argv[2];

if (!arg || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(arg)) {
  console.error('Cần domain dạng https://ten-mien.vn (có https, không có dấu / ở cuối).');
  process.exit(1);
}

let changed = 0;
for (const file of ['index.html', 'robots.txt', 'sitemap.xml']) {
  const p = path.join(root, file);
  const before = fs.readFileSync(p, 'utf8');
  const after = before.split(PLACEHOLDER).join(arg);
  if (after !== before) {
    fs.writeFileSync(p, after);
    changed++;
    console.log('Đã cập nhật', file);
  }
}
console.log(changed ? `Xong (${changed} file).` : 'Không còn domain giữ chỗ nào để đổi.');
