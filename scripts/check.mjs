import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs');
async function filesIn(directory) {
  const entries = await readdir(directory, {withFileTypes:true});
  const groups = await Promise.all(entries.map(entry => entry.isDirectory() ? filesIn(path.join(directory,entry.name)) : [path.join(directory,entry.name)]));
  return groups.flat();
}
const files = await filesIn(out);
const htmlFiles = files.filter(file => file.endsWith('.html'));
for (const file of htmlFiles) {
  const html = await readFile(file,'utf8');
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1,`${file} needs exactly one h1`);
  assert.match(html,/<html lang="en">/);
  assert.match(html,/<title>[^<]+<\/title>/);
  assert.match(html,/<meta name="description" content="[^"]+">/);
  assert.match(html,/<main[^>]*id="main"/);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(ids.length,new Set(ids).size,`${file} has duplicate ids`);
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = match[1];
    if (/^https?:|^data:/.test(url)) continue;
    const [location,anchor] = url.split('#');
    let target = location ? path.join(out,location) : file;
    if ((await stat(target)).isDirectory()) target = path.join(target,'index.html');
    await stat(target);
    if (anchor) assert.match(await readFile(target,'utf8'),new RegExp(`id="${anchor}"`),`Broken anchor ${url} in ${file}`);
  }
}
new Script(await readFile(path.join(out,'assets/app.js'),'utf8'));
assert.ok(files.includes(path.join(out,'.nojekyll')));
for (const file of ['feed.xml','sitemap.xml','robots.txt']) assert.ok((await readFile(path.join(out,file),'utf8')).length > 0);
console.log(`Checked ${htmlFiles.length} HTML pages: metadata, headings, IDs, internal links, assets, and JavaScript syntax.`);
