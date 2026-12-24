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
  const t = { card: mix('#0E0A16', A, .14), line: mix('#0E0A16', A, .5), text: '#FFFFFF', sub: W(.4), sq: [mix('#0E0A16', A, .27), mix('#0E0A16', A, .65), A, W(.55), '#FFFFFF'] };
  return { light: t, dark: t };
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const txt = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 6}" fill="${fill}" ${extra}/>`;
// Resting state is the finished card; the loop hides, builds, holds, clears.
const pop = (body, delay) => `<g class="a" style="animation-delay:${delay.toFixed(2)}s">${body}</g>`;
const sample = (w, t) => real ? '' : txt(w - 24, 34, 'Sample data', 14, t.sub, 'text-anchor="end"');

const orbit = (w, h, t) => [[8, .25], [3, 1]].map(([sw, op]) => `<rect class="o" x="2" y="2" width="${w - 4}" height="${h - 4}" rx="13" fill="none" stroke="${t.sq[3]}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round" pathLength="1000" stroke-dasharray="120 380"/>`).join('');

const snake = t => {
  const path = 'M40 70H1240V100H80V130H1240V160H40Z', len = 4900, dur = 16;
  const rows = [[70, 0, 1, 40], [100, 1230, -1, 1240], [130, 1260, 1, 80], [160, 2450, -1, 1240]];
  let out = txt(30, 38, 'snake.exe', 18, t.sub);
  for (const [y, start, dir, x0] of rows) for (let x = 120; x <= 1200; x += 60) {
    const f = ((start + (x - x0) * dir) / len).toFixed(4);
    out += `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${t.sq[4]}"><animate attributeName="opacity" values="1;0" keyTimes="0;${f}" calcMode="discrete" dur="${dur}s" repeatCount="indefinite"/></rect>`;
  }
  for (let i = 13; i >= 0; i--) out += `<rect class="m" x="-10" y="-10" width="20" height="20" rx="5" fill="${i ? t.sq[3] : '#FFFFFF'}"><animateMotion path="${path}" dur="${dur}s" begin="-${(dur - i * 22 / len * dur).toFixed(3)}s" repeatCount="indefinite"/></rect>`;
  return out;
};

const list = sec => t => txt(30, 38, sec.title, 18, t.sub) + sec.items.map(([label, tag], i) => {
  const y = 58 + i * 46;
  return pop(rect(30, y, 1220, 38, t.sq[0]) + rect(46, y + 12, 14, 14, t.sq[3]) + txt(78, y + 25, label, 18, t.text) + txt(1230, y + 25, tag, 15, t.sub, 'text-anchor="end"'), i * .3);
}).join('');

const player = t => {
  const level = 1 + Math.floor(Math.sqrt(data.total)), from = (level - 1) ** 2, to = level ** 2;
  const filled = Math.floor((data.total - from) / (to - from) * 40);
  return txt(30, 38, 'player stats', 18, t.sub) + sample(1280, t) + txt(30, 90, `LEVEL ${level}`, 34, t.text) + txt(1250, 90, `${data.total} / ${to} XP (contributions)`, 16, t.sub, 'text-anchor="end"') +
    Array.from({ length: 40 }, (_, i) => rect(30 + i * 30.5, 110, 26, 26, t.sq[0]) + (i < filled ? pop(rect(30 + i * 30.5, 110, 26, 26, t.sq[3]), i * .08) : '')).join('');
};

const wave = t => Array.from({ length: 61 }, (_, i) => `<g class="w" style="animation-delay:${(i * .05).toFixed(2)}s">${rect(30 + i * 20, 25, 14, 14, t.sq[2 + i % 3])}</g>`).join('');

const an = (attr, values, dur, extra = '') => `<animate attributeName="${attr}" values="${values}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
const title = (name, t) => txt(30, 38, name, 18, t.sub);
const bar = (x, y, w, h, fill, anim) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}">${anim}</rect>`;

const pong = t => title('paddle_rally.exe', t) +
  bar(50, 60, 16, 70, t.sq[3], an('y', '60;140;60;140;60', 8)) + bar(1214, 140, 16, 70, t.sq[3], an('y', '140;60;140;60;140', 8)) +
  bar(70, 85, 20, 20, t.text, an('x', '70;1190;70', 4) + an('y', '85;165;85;165;85', 8));

const bricks = t => {
  let out = title('brick_breaker.exe', t);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 20; i++)
    out += bar(35 + i * 61, 55 + r * 24, 55, 18, t.sq[2 + (r + i) % 3], an('opacity', '1;0', 12, `calcMode="discrete" keyTimes="0;${(.05 + ((i * 7 + r * 13) % 80) / 90).toFixed(3)}"`));
  return out + bar(580, 225, 120, 14, t.sq[3], an('x', '100;1060;300;900;100', 8)) + bar(150, 205, 16, 16, t.text, an('x', '150;1110;350;950;150', 8) + an('y', '205;150;205', 2));
};

const shooter = t => {
  let out = title('space_shooter.exe', t), fleet = '';
  for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) {
    const x = 120 + i * 80, y = 55 + r * 34;
    fleet += `<path d="M${x} ${y + 6}h6v-6h18v6h6v12h-6v6h-6v-6h-6v6h-6v-6h-6z" fill="${t.sq[2 + r % 3]}">${an('opacity', '1;0', 10, `calcMode="discrete" keyTimes="0;${(.1 + ((i * 5 + r * 11) % 36) / 42).toFixed(3)}"`)}</path>`;
  }
  out += `<g>${fleet}<animateTransform attributeName="transform" type="translate" values="0 0;100 0;0 0" dur="5s" repeatCount="indefinite"/></g>`;
  for (let i = 0; i < 3; i++) out += bar(637, 205, 6, 18, t.text, an('y', '205;50', .9, `begin="-${i * .3}s"`) + an('x', '137;1137;137', 9));
  return out + `<path d="M610 245h60v-14h-22v-14h-16v14h-22z" fill="${t.sq[3]}"><animateTransform attributeName="transform" type="translate" values="-500 0;500 0;-500 0" dur="9s" repeatCount="indefinite"/></path>`;
};

const runner = t => {
  let out = title('block_jumper.exe', t) + bar(30, 190, 1220, 6, t.sq[3], '');
  for (let i = 0; i < 3; i++) out += bar(1230, 160, 20, 30, t.sq[2], an('x', '1220;30', 4.5, `begin="-${i * 1.5}s"`));
  return out + bar(200, 160, 30, 30, t.text, an('y', '160;160;100;160;160', 1.5, `keyTimes="0;.2;.45;.7;1" begin="-${((1220 - 215) / 1190 * 4.5 % 1.5 - .68).toFixed(2)}s"`));
};

const focus = t => cfg.focus.map(([label, value], i) => pop(rect(24 + i * 416, 24, 400, 102, t.sq[0]) + txt(48 + i * 416, 62, label, 16, t.sub) + txt(48 + i * 416, 100, value, 24, t.text), i * .4)).join('');

const activity = t => {
  const days = data.days.slice(-30), max = Math.max(1, ...days.map(d => d[1]));
  const pts = days.map(([, n], i) => [40 + i * (1200 / (days.length - 1)), 210 - n / max * 140]);
  const line = pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  return txt(30, 38, 'activity, last 30 days', 18, t.sub) + sample(1280, t) +
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="40" x2="1240" y1="0" y2="0"><stop offset="0" stop-color="#A78BFA"/><stop offset="1" stop-color="${cfg.graphColor}"/></linearGradient><linearGradient id="f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${cfg.graphColor}" stop-opacity=".35"/><stop offset="1" stop-color="#A78BFA" stop-opacity="0"/></linearGradient></defs><path d="M40 210L${line}L1240 210Z" fill="url(#f)"/><path d="M${line}" fill="none" stroke="url(#g)" stroke-width="9" opacity=".25" stroke-linejoin="round"/><path d="M${line}" fill="none" stroke="url(#g)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` +
    pts.map(([x, y], i) => `<g class="w" style="animation-delay:${(i * .08).toFixed(2)}s">${rect(x - 5, y - 5, 10, 10, t.text)}</g>`).join('') +
    txt(40, 236, days[0][0], 14, t.sub) + txt(1240, 236, days.at(-1)[0], 14, t.sub, 'text-anchor="end"');
};

async function save(file, w, h, t, body) {
  const chars = [...new Set((body.replace(/<[^>]+>/g, '') + 'abc').replace(/&(amp|lt|gt|quot);/g, '&<>"'))].join('');
  const f = (await subsetFont(font, chars, { targetFormat: 'woff2' })).toString('base64');
  const css = `@font-face{font-family:J;src:url(data:font/woff2;base64,${f}) format('woff2')}text{font-family:J,monospace}
.a{animation:p 12s infinite backwards;transform-box:fill-box;transform-origin:center}
@keyframes p{0%{opacity:0;transform:scale(.3)}5%,88%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.3)}}
.w{animation:w 3s ease-in-out infinite}
@keyframes w{0%,30%,100%{transform:translateY(0)}15%{transform:translateY(-8px)}}
.o{animation:o 6s linear infinite}@keyframes o{to{stroke-dashoffset:-1000}}
@media(prefers-reduced-motion:reduce){.a,.w,.o{animation:none}.m{display:none}}`;
  fs.writeFileSync(`profile/cards/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>${css}</style>${rect(1, 1, w - 2, h - 2, t.card, `stroke="${t.line}" style="rx:14px"`)}${body}</svg>`);
}

const glyphs = { A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11111915131111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F' };

async function photo(t) {
  const file = 'profile/avatar.jpg';
  if (!fs.existsSync(file)) return rect(30, 30, 360, 360, t.sq[0]) + txt(210, 215, 'add avatar.jpg', 22, t.sub, 'text-anchor="middle"');
  const n = 72, s = 360 / n;
  const px = await sharp(file).rotate().resize(n, n, { fit: 'cover' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  let out = '';
  for (let x = 0; x < n; x++) {
    let col = '';
    for (let y = 0; y < n; y++) {
      const i = (y * n + x) * 3;
      col += `<path fill="#${px.subarray(i, i + 3).toString('hex')}" d="M${30 + x * s} ${30 + y * s}h${s - .4}v${s - .4}h-${s - .4}z"/>`;
    }
    out += `<g class="w" style="animation-delay:${(x * .03).toFixed(2)}s">${col}</g>`;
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
  return out + txt(420, 290, cfg.role, 26, t.text) + (cfg.bio || []).map((l, i) => txt(420, 326 + i * 28, l, 18, t.sub)).join('') + txt(420, 388, cfg.location, 16, t.sub);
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
md.push(await card('focus', 1280, 150, cfg.focus.map(f => f.join(': ')).join('. '), focus));
md.push(await card('stack', 1280, 60 + Math.ceil(cfg.stack.length / 8) * 130, 'Tools: ' + cfg.stack.join(', '), stack));
md.push(await card('stats', 630, 370, `${real ? '' : 'Sample data. '}Commits ${data.commits}, repos ${data.repos}`, stats) + '\n' + await card('languages', 630, 370, 'Languages used', langs));
md.push(await card('activity', 1280, 252, 'Contributions over the last 30 days', activity));
md.push(await card('streak', 1280, 220, 'Contribution streak', streak));
for (const [i, sec] of (cfg.sections || []).entries()) md.push(await card('section' + i, 1280, 70 + sec.items.length * 46, `${sec.title}: ${sec.items.map(x => x[0]).join(', ')}`, list(sec)));
const small = x => x.replace('width="100%"', 'width="49%"');
md.push(small(await card('snake', 1280, 260, 'Animated snake game', snake)) + '\n' + small(await card('shooter', 1280, 260, 'Animated space shooter game', shooter)));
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
