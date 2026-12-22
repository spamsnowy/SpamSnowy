import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const cfg = JSON.parse(fs.readFileSync('profile/config.json'));
const font = fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
const real = fs.existsSync('profile/data/github.json');
const data = real ? JSON.parse(fs.readFileSync('profile/data/github.json')) : {
  commits: 120, prs: 8, issues: 5, stars: 3, repos: 6, total: 180,
  languages: { HTML: 50, JavaScript: 30, CSS: 20 },
  days: Array.from({ length: 365 }, (_, i) => [new Date(Date.now() - (364 - i) * 864e5).toISOString().slice(0, 10), (i * 7) % 11 > 6 || (i > 200 && i < 214) ? 1 + i % 5 : 0])
};

const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// Purple and white only, the same in GitHub's light and dark modes.
const themesFor = A => {
  const W = t => mix('#FFFFFF', A, t);
  const t = { card: '#FFFFFF', line: W(.35), text: A, sub: W(.8), sq: [W(.12), W(.35), W(.65), A, A] };
  return { light: t, dark: t };
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const txt = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 6}" fill="${fill}" ${extra}/>`;
// Resting state is the finished card; the loop hides, builds, holds, clears.
const pop = (body, delay) => `<g class="a" style="animation-delay:${delay.toFixed(2)}s">${body}</g>`;
const sample = (w, t) => real ? '' : txt(w - 24, 34, 'Sample data', 14, t.sub, 'text-anchor="end"');

async function save(file, w, h, t, body) {
  const chars = [...new Set((body.replace(/<[^>]+>/g, '') + 'abc').replace(/&(amp|lt|gt|quot);/g, '&<>"'))].join('');
  const f = (await subsetFont(font, chars, { targetFormat: 'woff2' })).toString('base64');
  const css = `@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format('woff2')}text{font-family:J,monospace}
.a{animation:p 12s infinite backwards;transform-box:fill-box;transform-origin:center}
@keyframes p{0%{opacity:0;transform:scale(.3)}5%,88%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.3)}}
.w{animation:w 3s ease-in-out infinite}
@keyframes w{0%,30%,100%{transform:translateY(0)}15%{transform:translateY(-8px)}}
@media(prefers-reduced-motion:reduce){.a,.w{animation:none}}`;
  fs.writeFileSync(`profile/cards/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>${css}</style>${rect(1, 1, w - 2, h - 2, t.card, `stroke="${t.line}" style="rx:14px"`)}${body}</svg>`);
}

const glyphs = { A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11111915131111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F' };

async function photo(t, dark) {
  const file = 'profile/avatar.jpeg';
  if (!fs.existsSync(file)) return rect(50, 50, 320, 320, t.sq[0]) + txt(210, 215, 'add avatar.jpeg', 22, t.sub, 'text-anchor="middle"');
  const px = await sharp(file).rotate().resize(40, 40, { fit: 'cover', position: 'attention' }).grayscale().raw().toBuffer({ resolveWithObject: true });
  let out = '';
  for (let i = 0; i < 1600; i++) {
    const v = px.data[i * px.info.channels];
    // Near-white is background. Dark mode lights the bright skin; light mode inks the shadows.
    const level = v > 232 ? 0 : 1 + Math.min(3, Math.floor((dark ? v : 232 - v) / 58.1));
    out += pop(rect(50 + (i % 40) * 8, 50 + Math.floor(i / 40) * 8, 7, 7, t.sq[level]), (i % 40 + Math.floor(i / 40)) * .02);
  }
  return out;
}

async function header(t, dark) {
  const name = cfg.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12);
  const cols = name.length * 6 + 1, s = Math.min(22, Math.floor(800 / cols));
  let out = await photo(t, dark);
  for (let x = 0; x < cols; x++) for (let y = 0; y < 9; y++) {
    const c = x - 1, ch = glyphs[name[Math.floor(c / 6)]];
    const on = ch && c >= 0 && c % 6 < 5 && y > 0 && y < 8 && (parseInt(ch.substr((y - 1) * 2, 2), 16) >> (4 - c % 6)) & 1;
    const cell = [420 + x * s, 60 + y * s, s - 3, s - 3];
    out += rect(...cell, t.sq[0]);
    if (on) out += pop(rect(...cell, t.sq[3]), .6 + x * .05);
  }
  return out + txt(420, 320, cfg.role, 26, t.text) + txt(420, 356, cfg.location, 18, t.sub);
}

const about = t => {
  const n = cfg.about.length;
  return txt(30, 38, 'about  git log --graph', 18, t.sub) + rect(44, 70, 3, (n - 1) * 36, t.sq[3]) +
    cfg.about.map(([msg, when], i) => {
      const y = 75 + i * 36, hash = crypto.createHash('sha1').update(msg).digest('hex').slice(0, 7);
      return pop(rect(39, y - 7, 13, 13, t.sq[3]) + txt(70, y + 5, `${hash}  ${i ? '' : '(HEAD -> main) '}${msg}`, 17, t.text) + txt(1250, y + 5, when, 15, t.sub, 'text-anchor="end"'), i * .5);
    }).join('');
};

const icon = (name, x, y, size, fill) => {
  const key = 'si' + ({ 'C++': 'cplusplus', Godot: 'godotengine', '.NET': 'dotnet' }[name] || name).toLowerCase().replace(/\./g, 'dot').replace(/[^a-z0-9]/g, '').replace(/^./, c => c.toUpperCase());
  const i = icons[key];
  return i ? `<path transform="translate(${x} ${y}) scale(${size / 24})" d="${i.path}" fill="${fill}"/>`
    : `<rect x="${x + 2}" y="${y + 2}" width="${size - 4}" height="${size - 4}" rx="4" fill="none" stroke="${fill}" stroke-width="3"/>`;
};
const stack = t => txt(30, 38, 'stack', 18, t.sub) + cfg.stack.slice(0, 16).map((name, i) => {
  const x = 30 + (i % 8) * 154, y = 60 + Math.floor(i / 8) * 130;
  return pop(rect(x, y, 140, 115, t.sq[0]) + icon(name, x + 48, y + 20, 44, t.sq[3]) + txt(x + 70, y + 97, name, 15, t.text, 'text-anchor="middle"'), i * .2);
}).join('');

const stats = t => txt(24, 34, 'stats', 18, t.sub) + sample(630, t) + ['commits', 'prs', 'issues', 'stars', 'repos'].map((k, i) => {
  const n = data[k], blocks = n ? Math.min(10, 1 + Math.round(Math.log2(n))) : 0, x = 50 + i * 115;
  let out = txt(x + 30, 345, k, 15, t.sub, 'text-anchor="middle"');
  for (let b = 0; b < blocks; b++) out += pop(rect(x, 297 - b * 23, 60, 20, t.sq[3]), i * .25 + b * .1);
  return out + txt(x + 30, 305 - blocks * 23, n, 20, t.text, 'text-anchor="middle"');
}).join('');

const langs = t => {
  const top = Object.entries(data.languages).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = Object.values(data.languages).reduce((a, b) => a + b, 0);
  const rest = sum - top.reduce((a, b) => a + b[1], 0);
  if (rest) top.push(['Other', rest]);
  const cells = top.flatMap(([, v], i) => Array(Math.round(v / sum * 100)).fill(i));
  const shade = [t.sq[3], t.sq[4], t.sq[2], t.sq[1], t.sub];
  let out = txt(24, 34, 'languages', 18, t.sub) + sample(630, t);
  for (let i = 0; i < 100; i++) out += pop(rect(30 + (i % 10) * 30, 55 + Math.floor(i / 10) * 30, 26, 26, sum ? shade[cells[i] ?? 0] : t.sq[0]), i * .03);
  return out + top.map(([n, v], i) => rect(360, 80 + i * 45, 18, 18, shade[i]) + txt(390, 95 + i * 45, `${n} ${Math.round(v / sum * 100)}%`, 17, t.text)).join('');
};

const streak = t => {
  let run = [], best = [];
  for (const d of data.days) { run = d[1] ? [...run, d] : []; if (run.length > best.length) best = run; }
  let i = data.days.length - 1, current = 0;
  if (!data.days[i][1]) i--; // today may not be over yet
  while (i >= 0 && data.days[i][1]) { current++; i--; }
  const inBest = new Map(best.map((d, k) => [d[0], k]));
  const offset = new Date(data.days[0][0]).getUTCDay();
  let out = txt(30, 38, 'streak', 18, t.sub) + sample(1280, t);
  data.days.forEach(([date, n], k) => {
    const x = 30 + Math.floor((k + offset) / 7) * 17, y = 62 + ((k + offset) % 7) * 17;
    let cell = rect(x, y, 14, 14, t.sq[n ? Math.min(2, Math.ceil(n / 3)) : 0]);
    if (inBest.has(date)) cell += pop(rect(x, y, 14, 14, t.sq[3]), .5 + inBest.get(date) * .2);
    out += `<g class="w" style="animation-delay:${(Math.floor((k + offset) / 7) * .04).toFixed(2)}s">${cell}</g>`;
  });
  const range = best.length ? `${best[0][0]} to ${best.at(-1)[0]}` : '';
  return out + [[`${data.total}`, 'contributions'], [`${current} days`, 'current streak'], [`${best.length} days`, 'longest streak']]
    .map(([v, l], k) => txt(970, 75 + k * 45, v, 24, t.text) + txt(1090, 75 + k * 45, l, 14, t.sub)).join('') + txt(970, 195, range, 14, t.sub);
};

const project = p => t => pop(rect(24, 30, 16, 16, t.sq[3]), 0) + txt(52, 45, p.name, 24, t.text) + txt(24, 90, p.text, 15, t.sub) +
  rect(24, 128, 12, 12, t.sq[3]) + txt(44, 139, p.language, 15, t.text) + txt(606, 139, p.tags.map(x => '#' + x).join(' '), 15, t.sub, 'text-anchor="end"');

fs.rmSync('profile/cards', { recursive: true, force: true });
fs.mkdirSync('profile/cards', { recursive: true });
async function card(id, w, h, alt, draw) {
  for (const [mode, t] of Object.entries(themesFor(cfg.colors?.[id] || cfg.accent))) await save(`${id}-${mode}`, w, h, t, await draw(t, false));
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img src="profile/cards/${id}-light.svg" alt="${esc(alt)}" width="${w > 700 ? '100%' : w > 400 ? '49%' : '23%'}"></picture>`;
}
const md = [];
md.push(await card('header', 1280, 420, `${cfg.name}, ${cfg.role}`, header));
md.push(await card('about', 1280, 60 + cfg.about.length * 36, cfg.about.map(a => a[0]).join('. '), about));
md.push(await card('stack', 1280, 60 + Math.ceil(cfg.stack.length / 8) * 130, 'Tools: ' + cfg.stack.join(', '), stack));
md.push(await card('stats', 630, 370, `${real ? '' : 'Sample data. '}Commits ${data.commits}, repos ${data.repos}`, stats) + '\n' + await card('languages', 630, 370, 'Languages used', langs));
md.push(await card('streak', 1280, 220, 'Contribution streak', streak));
md.push(await card('projects', 1280, 60, 'Projects', t => txt(30, 38, 'projects', 18, t.sub)));
const pr = [];
for (const [i, p] of cfg.projects.entries()) pr.push(`<a href="https://github.com/${cfg.username}/${p.name}">${await card('project' + i, 630, 165, `${p.name}: ${p.text}`, project(p))}</a>`);
md.push(pr.join('\n'));
const links = [];
for (const [name, url] of Object.entries(cfg.links)) if (url) {
  const href = name === 'Email' && !url.startsWith('mailto:') ? 'mailto:' + url : url;
  links.push(`<a href="${esc(href)}">${await card(name.toLowerCase(), 290, 80, name, t => icon(name === 'Email' ? 'gmail' : name, 50, 25, 30, t.sq[3]) + txt(100, 47, name, 20, t.text))}</a>`);
}
md.push(links.join('\n'));
md.push(await card('footer', 1280, 130, 'git push origin main: Everything up-to-date', t => txt(30, 40, '$ git push origin main', 18, t.text) +
  Array.from({ length: 60 }, (_, i) => pop(rect(30 + i * 20, 60, 16, 16, t.sq[3]), i * .05)).join('') + pop(txt(30, 108, 'Everything up-to-date', 18, t.sub), 3.2)));
fs.writeFileSync('README.md', md.map(x => `<p align="center">\n${x}\n</p>`).join('\n') + '\n');

const page = mode => `<div style="background:${mode === 'dark' ? '#0d1117' : '#fff'};padding:16px;max-width:850px;margin:auto">${md.join('<br>').replace(/<source[^>]*>/g, '').replace(/-light\.svg/g, `-${mode}.svg`).replace(/profile\//g, '')}</div>`;
fs.writeFileSync('profile/preview.html', `<!doctype html><meta charset="utf-8"><title>Preview</title>${page('dark')}${page('light')}`);
console.log('Done', real ? '(real data)' : '(sample data)');
