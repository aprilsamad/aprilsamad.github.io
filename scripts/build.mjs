import { readFile, readdir, mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs');
const site = JSON.parse(await readFile(path.join(root, 'content/site.json'), 'utf8'));
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const inline = value => esc(value)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
  .replace(/`([^`]+)`/g, '<code>$1</code>');
function markdown(value) {
  const result = [];
  let lines = [], kind = null, listStart = 1;
  const flush = () => {
    if (!lines.length) return;
    if (kind === 'list') result.push(`<ul>${lines.map(line => `<li>${inline(line)}</li>`).join('')}</ul>`);
    else if (kind === 'ordered') result.push(`<ol${listStart !== 1 ? ` start="${listStart}"` : ''}>${lines.map(line => `<li>${inline(line)}</li>`).join('')}</ol>`);
    else if (kind === 'quote') result.push(`<blockquote><p>${inline(lines.join(' '))}</p></blockquote>`);
    else result.push(`<p>${inline(lines.join(' '))}</p>`);
    lines = []; kind = null;
  };
  for (const line of value.trim().split(/\r?\n/)) {
    if (!line.trim()) { flush(); continue; }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { flush(); result.push('<hr>'); continue; }
    const heading = line.match(/^(#{2,3}) (.+)$/);
    if (heading) { flush(); result.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`); continue; }
    const ordered = line.match(/^\s*(\d+)\.\s+(.*)$/);
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const next = ordered ? 'ordered' : bullet ? 'list' : /^> ?/.test(line) ? 'quote' : 'paragraph';
    if (kind && kind !== next) flush();
    if (next === 'ordered' && !lines.length) listStart = Number(ordered[1]);
    kind = next;
    lines.push(ordered ? ordered[2] : bullet ? bullet[1] : next === 'quote' ? line.replace(/^> ?/,'') : line);
  }
  flush();
  return result.join('\n');
}
const posts = [];
for (const file of (await readdir(path.join(root, 'content/posts'))).filter(name => name.endsWith('.md'))) {
  const raw = await readFile(path.join(root, 'content/posts', file), 'utf8');
  const match = raw.match(/^---\s*\n([\s\S]+?)\n---\s*\n([\s\S]*)$/);
  if (!match) throw new Error(`Missing JSON frontmatter in ${file}`);
  const meta = JSON.parse(match[1]);
  if (!meta.title || !meta.description || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date) || !Array.isArray(meta.categories) || meta.categories.some(tag => !['Finance','AI'].includes(tag))) throw new Error(`Invalid metadata in ${file}`);
  const slug = file.replace(/\.md$/, '');
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Use a lowercase slug for ${file}`);
  const body = match[2];
  posts.push({...meta, slug, body, html:markdown(body), reading:Math.max(1, Math.ceil(body.split(/\s+/).length/220)), href:`/posts/${slug}/`});
}
posts.sort((a,b) => b.date.localeCompare(a.date) || Number(b.featured || false)-Number(a.featured || false) || a.title.localeCompare(b.title));
if (!posts.length) throw new Error('Add at least one post.');
const arrow = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const outward = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>';
const date = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const meta = post => `<div class="post-meta"><span>${post.categories.map(esc).join(' &amp; ')}</span><span class="meta-dot" aria-hidden="true"></span><span>${post.reading} min read</span>${post.starter ? '<span class="meta-dot" aria-hidden="true"></span><span class="starter-label">Starter essay</span>' : ''}</div>`;
function page({title,description=site.description,body,current='',url='/',article=null}) {
  const canonical = new URL(url,site.url).href;
  const structured = article ? { '@context':'https://schema.org', '@type':'BlogPosting', headline:article.title, description:article.description,datePublished:article.date,mainEntityOfPage:canonical,...(!article.starter ? {author:{'@type':'Person',name:site.name}} : {}) } : {'@context':'https://schema.org','@type':'WebSite',name:site.title,url:site.url,description:site.description};
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f8f7f2"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(canonical)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:site_name" content="${esc(site.title)}"><meta name="twitter:card" content="summary"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css"><link rel="alternate" type="application/rss+xml" title="${esc(site.title)}" href="/feed.xml"><script type="application/ld+json">${JSON.stringify(structured).replace(/</g,'\\u003c')}</script><script src="/assets/app.js" defer></script></head>
<body><a class="skip-link" href="#main">Skip to content</a><div class="wrap"><header class="site-header"><a class="brand" href="/" aria-label="${esc(site.name)} home"><span class="monogram" aria-hidden="true">a.</span><span class="brand-name">${esc(site.name)}</span></a><nav class="nav" aria-label="Main navigation"><a href="/#writing"${current==='writing'?' aria-current="page"':''}>Writing</a><a href="/about/"${current==='about'?' aria-current="page"':''}>About</a><a class="external github-nav" href="${esc(site.github)}">GitHub ${outward}</a></nav></header>${body}<footer class="site-footer"><span>© ${new Date().getUTCFullYear()} ${esc(site.name)}</span><p class="footer-note">A little less noise. A little more thought.</p><div class="footer-links"><a href="/feed.xml">RSS feed ↗</a><a href="${esc(site.github)}">GitHub ↗</a></div></footer></div></body></html>`;
}
const art = `<div class="featured-art" aria-hidden="true"><svg viewBox="0 0 320 230" fill="none"><g stroke="currentColor" stroke-opacity=".12"><path d="M25 35H295M25 80H295M25 125H295M25 170H295M25 215H295M25 35V215M79 35V215M133 35V215M187 35V215M241 35V215M295 35V215"/></g><path d="M25 198C75 193 113 182 151 160S231 106 295 37" stroke="currentColor" stroke-width="2.3"/><path d="M25 198C75 193 113 182 151 160S231 106 295 37V215H25Z" fill="currentColor" fill-opacity=".035"/><circle cx="151" cy="160" r="4" fill="#eceee4" stroke="currentColor" stroke-width="1.5"/><circle cx="295" cy="37" r="4" fill="currentColor"/><path d="M25 198 295 157" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 5"/><text x="211" y="83" fill="currentColor" font-size="18" font-family="Georgia,serif" font-style="italic">(1 + r)ⁿ</text></svg><span class="art-caption">An idea worth compounding</span></div>`;
const featured = posts.find(post=>post.featured) || posts[0];
const rows = posts.map((post,index) => `<article class="post-row" data-post data-categories="${esc(post.categories.join(','))}" data-search="${esc([post.title,post.description,...post.categories,post.body].join(' ').toLocaleLowerCase())}"><span class="post-index" aria-hidden="true">${String(index+1).padStart(2,'0')} /</span><div><h3><a href="${post.href}">${esc(post.title)}</a></h3><p>${esc(post.description)}</p>${meta(post)}</div><div class="post-tail"><span>${post.starter?'Sample':esc(new Date(`${post.date}T12:00:00Z`).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}))}</span><a href="${post.href}" aria-label="Read ${esc(post.title)}">${arrow}</a></div></article>`).join('\n');
const home = `<main id="main"><section class="hero" aria-labelledby="hero-title"><div><span class="eyebrow">An independent notebook · Finance &amp; AI</span><h1 id="hero-title">Where finance<br>meets <em>intelligence.</em></h1><p class="hero-copy">Exploring money, machines, and the ideas that connect them.<br>One thoughtful essay at a time.</p></div><aside class="hero-aside"><span class="eyebrow">A note from April</span><p>A space for curiosity.<br>And clearer thinking.</p><a class="small-link" href="/about/">More about this notebook ${arrow}</a></aside></section><section class="writing" id="writing" aria-labelledby="writing-title"><div class="section-top"><h2 id="writing-title">The notebook</h2><span class="edition">Finance · Artificial intelligence · Perspective</span></div><a class="featured" href="${featured.href}"><div class="featured-copy"><span class="eyebrow">Start here</span><h3>${esc(featured.title)}</h3><p>${esc(featured.description)}</p><div class="small-link">Read the essay ${arrow}<span class="starter-label">${featured.starter?'· Starter essay':''}</span></div></div>${art}</a><div class="toolbar" hidden><div class="filters" role="group" aria-label="Filter essays by topic"><button class="filter" data-filter="All" aria-pressed="true" type="button">All essays</button><button class="filter" data-filter="Finance" aria-pressed="false" type="button">Finance</button><button class="filter" data-filter="AI" aria-pressed="false" type="button">AI</button></div><label class="search" for="search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span class="sr-only">Search essays</span><input type="search" id="search" placeholder="Search essays…" autocomplete="off"></label></div><div data-post-list>${rows}</div><div class="empty" id="empty" hidden><p>No essays found. Try a different word or topic.</p><button class="filter" id="clear-filters" type="button">Clear search and filters ↗</button></div><p class="result-status" id="results" role="status" aria-live="polite" hidden></p></section><section class="about-strip" aria-labelledby="about-title"><h2 id="about-title">The idea</h2><div><p>Better questions. Clearer thinking.<br>A notebook at the intersection of finance and AI.</p><a class="small-link text-link" href="/about/">A little about this space ${arrow}</a></div></section></main>`;

await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
await cp(path.join(root,'assets'),path.join(out,'assets'),{recursive:true});
await writeFile(path.join(out,'index.html'),page({title:site.title,body:home,current:'writing'}));
for (const [index, post] of posts.entries()) {
  const next = posts[(index+1)%posts.length];
  const body = `<main id="main" class="article-main"><a class="back-link" href="/#writing">← Back to the notebook</a><article><header class="article-head">${meta(post)}<h1>${esc(post.title)}</h1><p class="article-description">${esc(post.description)}</p><div class="article-byline"><span>${post.starter?'Starter essay for this notebook':esc(site.name)}</span><span aria-hidden="true">·</span><time datetime="${post.date}">${date(post.date)}</time></div></header>${post.starter?'<div class="sample-notice">This is an illustrative starter essay, included to introduce the notebook. Original posts will appear here as they are added.</div>':''}<div class="article-body">${post.html}</div><div class="article-end">${post.categories.includes('Finance')?'Educational writing, not personalized financial advice.':''}<p><a class="text-link" href="/#writing">← Explore all essays</a></p></div></article>${next.slug!==post.slug?`<a class="next-post" href="${next.href}"><span>Keep reading →</span><h2>${esc(next.title)}</h2></a>`:''}</main>`;
  await mkdir(path.join(out,'posts',post.slug),{recursive:true});
  await writeFile(path.join(out,'posts',post.slug,'index.html'),page({title:`${post.title} — ${site.name}`,description:post.description,body,url:post.href,article:post,current:'writing'}));
}
const about = `<main class="article-main about-page" id="main"><a class="back-link" href="/">← Back to the notebook</a><span class="eyebrow">About this space</span><h1>A notebook for<br><em>better questions.</em></h1><p class="lead">${esc(site.description)}</p><p>This is ${esc(site.name)}’s space for exploring finance and artificial intelligence: what makes an idea useful, where its limits are, and how to think about it more clearly.</p><h2>What you’ll find here</h2><ul class="topic-list"><li><strong>Finance.</strong> Money, markets, risk, and the habits behind thoughtful decisions.</li><li><strong>Artificial intelligence.</strong> Useful tools, careful experiments, and questions about how to work with them.</li><li><strong>The intersection.</strong> Ways to use AI to understand financial information while keeping evidence and judgment in view.</li></ul><h2>Room to think</h2><p>The aim is a small, readable collection of ideas. No market ticker to watch. Just essays to return to, questions to consider, and room to form your own view.</p><p>Some entries are clearly marked starter essays. They demonstrate the format while this notebook grows.</p><p><a class="text-link" href="${esc(site.github)}">Find ${esc(site.name)} on GitHub ↗</a></p><p><a class="text-link" href="/feed.xml">Follow new writing with RSS ↗</a></p></main>`;
await mkdir(path.join(out,'about'),{recursive:true});
await writeFile(path.join(out,'about/index.html'),page({title:`About — ${site.name}`,body:about,current:'about',url:'/about/'}));
await writeFile(path.join(out,'404.html'),page({title:`Page not found — ${site.name}`,body:'<main class="not-found" id="main"><span class="eyebrow">404 · A page out of place</span><h1>Let’s turn back a page.</h1><p>This address doesn’t lead to an essay.</p><a class="text-link" href="/">Return to the notebook →</a></main>',url:'/404.html'}));
const rss = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(site.title)}</title><link>${site.url}/</link><description>${esc(site.description)}</description><language>en</language><atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>${posts.map(post=>`<item><title>${esc(post.title)}${post.starter?' (Starter essay)':''}</title><link>${site.url}${post.href}</link><guid>${site.url}${post.href}</guid><pubDate>${new Date(post.date+'T12:00:00Z').toUTCString()}</pubDate><description>${esc(post.description)}</description>${post.categories.map(tag=>`<category>${esc(tag)}</category>`).join('')}</item>`).join('')}</channel></rss>`;
await writeFile(path.join(out,'feed.xml'),rss);
await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/','/about/',...posts.map(post=>post.href)].map(url=>`<url><loc>${site.url}${url}</loc></url>`).join('')}</urlset>`);
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
await writeFile(path.join(out,'.nojekyll'),'');
console.log(`Built ${posts.length} essays, homepage, about page, RSS, sitemap, and 404 page in docs/.`);
