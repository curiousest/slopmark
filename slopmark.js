/* slopmark: a best before date for AI video, carried in its captions. See README.md. */
(function (root) {
  const TINY = 1;    // a silence shorter than this is closed up, so the label doesn't flicker
  const INTRO = 4;    // seconds the generated date and models are shown
  const LIFE = 6;     // months from generated to best before, when no date is given
  const MIN = 2;      // shortest silence that can hold them

  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  // The protocol: two fixed lines of plain text. Read them ignoring case, line breaks and styling tags.
  const MAIN = /\[\s*AI\s+SLOP,\s*BEST\s+BEFORE\s+([A-Z]{3})\s+(\d{4})\s*\]/i;
  const MORE = /\[\s*GENERATED\s+([A-Z]{3})\s+(\d{4})((?:\s*,[^,\[\]]+)+)\]/i;

  const month = (name, v) => {
    const m = String(v).trim().toUpperCase().match(/^([A-Z]{3})\s+(\d{4})$/);
    if (!m || !MONTHS.includes(m[1])) throw new Error(`Write the ${name} date like JUN 2027.`);
    return m[1] + ' ' + m[2];
  };
  const iso = (m, y) => MONTHS.includes(m.toUpperCase()) ? y + '-' + String(MONTHS.indexOf(m.toUpperCase()) + 1).padStart(2, '0') : null;

  const secs = s => {
    const p = String(s).trim().replace(',', '.').split(':').map(Number);
    if (!p.length || p.length > 3 || p.some(n => !isFinite(n) || n < 0)) return NaN;
    return p.reduce((a, n) => a * 60 + n, 0);
  };
  const stamp = (t, sep) => {
    const ms = Math.round(t * 1000), z = (n, w) => String(n).padStart(w, '0');
    return z(Math.floor(ms / 3600000), 2) + ':' + z(Math.floor(ms / 60000) % 60, 2) + ':' + z(Math.floor(ms / 1000) % 60, 2) + sep + z(ms % 1000, 3);
  };

  function parse(src) {
    const text = String(src || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const cues = [], keep = [];
    if (!text) return { cues, keep };
    const re = /^((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})[ \t]+-->[ \t]+((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})(.*)$/;
    for (const block of text.split(/\n[ \t]*\n+/)) {
      const lines = block.split('\n'), i = lines.findIndex(l => re.test(l.trim()));
      if (i < 0 || i > 1) { if (/^(STYLE|REGION)\b/.test(lines[0])) keep.push(block); continue; }
      const m = lines[i].trim().match(re), start = secs(m[1]), end = secs(m[2]), body = lines.slice(i + 1).join('\n').trim();
      if (end > start && body) cues.push({ start, end, text: body, set: m[3].trim() });
    }
    if (!cues.length) throw new Error('No captions found. This needs an .srt or .vtt file.');
    cues.sort((a, b) => a.start - b.start || a.end - b.end);
    return { cues, keep };
  }

  // Two captions at once become one two-part caption, so nothing overlaps and any player can stack it.
  function flatten(cues) {
    const out = [];
    for (let i = 0; i < cues.length;) {
      let j = i + 1, end = cues[i].end;
      while (j < cues.length && cues[j].start < end) end = Math.max(end, cues[j++].end);
      const g = cues.slice(i, j); i = j;
      if (g.length === 1) { out.push({ ...g[0] }); continue; }
      const cuts = [...new Set(g.flatMap(c => [c.start, c.end]))].sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const on = g.filter(c => c.start <= cuts[k] && c.end >= cuts[k + 1]);
        if (on.length) out.push({ start: cuts[k], end: cuts[k + 1], text: on.map(c => c.text).join('\n'), set: on[0].set });
      }
    }
    return out;
  }

  function label(o) {
    const now = new Date(), gen = month('generated', o.generated ?? MONTHS[now.getMonth()] + ' ' + now.getFullYear());
    const later = +gen.slice(4) * 12 + MONTHS.indexOf(gen.slice(0, 3)) + LIFE;
    const best = month('best before', o.best ?? MONTHS[later % 12] + ' ' + Math.floor(later / 12));
    const models = (Array.isArray(o.models) ? o.models : String(o.models ?? '').split(',')).map(m => m.trim()).filter(Boolean);
    if (!models.length || models.some(m => /[\[\],\n]/.test(m))) throw new Error('Name at least one model, separated by commas, without square brackets.');
    return { main: `[AI SLOP, BEST BEFORE ${best}]`, more: `[Generated ${gen}, ${models.join(', ')}]` };
  }

  // Finds the label in any caption file. Returns null when there is none.
  function read(src, now = new Date()) {
    const text = parse(src).cues.map(c => c.text.replace(/<[^>]*>/g, '')).join('\n'), a = text.match(MAIN), b = text.match(MORE);
    const best = a && iso(a[1], a[2]);
    if (!best) return null;
    return {
      bestBefore: best, generated: b ? iso(b[1], b[2]) : null,
      models: b ? b[3].split(',').map(m => m.replace(/\s+/g, ' ').trim()).filter(Boolean) : [],
      expired: now.getFullYear() * 12 + now.getMonth() > best.slice(0, 4) * 12 + +best.slice(5) - 1, // good until the month ends, as on food
    };
  }

  // Takes an existing label out, so relabelling a file replaces the old one.
  function strip(cues) {
    const all = re => new RegExp(re.source, 'gi');
    return cues.map(c => ({ ...c, text: c.text.replace(all(MAIN), '').replace(all(MORE), '').split('\n').map(l => l.trimEnd()).filter(l => l.trim()).join('\n') })).filter(c => c.text);
  }

  function merge(src, o = {}) {
    const { cues, keep } = parse(src), { main, more } = label(o), mode = o.mode || 'always';
    const was = cues.reduce((m, c) => Math.max(m, c.end), 0);
    const talk = flatten(strip(cues)), length = Math.max(o.length || 0, was);
    if (!length) throw new Error('With no captions to add to, give the video length.');
    for (let i = 0; i + 1 < talk.length; i++) if (talk[i + 1].start - talk[i].end < TINY) talk[i].end = talk[i + 1].start;
    const gaps = []; let t = 0;
    for (const c of talk) { if (c.start > t) gaps.push([t, c.start]); t = c.end; }
    if (length > t) gaps.push([t, length]);
    let intro = gaps.find(g => g[1] - g[0] >= MIN);
    if (mode === 'start' && intro && intro[0] !== 0) intro = null;
    const out = [], add = (start, end, text) => end > start && out.push({ start, end, text, set: '' });
    for (const g of gaps) {
      if (g === intro) {
        let cut = Math.min(g[0] + INTRO, g[1]); if (g[1] - cut < TINY) cut = g[1];
        add(g[0], cut, main + '\n' + more); if (mode !== 'start') add(cut, g[1], main);
      } else if (mode !== 'start') add(g[0], g[1], main);
    }
    talk.forEach((c, i) => {
      const first = i === 0 && !intro;
      const lead = mode === 'always' || first ? (first ? main + '\n' + more : main) + '\n' : '';
      out.push({ ...c, text: lead + c.text });
    });
    out.sort((a, b) => a.start - b.start);
    return { cues: out, keep };
  }

  const toSRT = r => r.cues.map((c, i) => `${i + 1}\n${stamp(c.start, ',')} --> ${stamp(c.end, ',')}\n${c.text}\n`).join('\n');
  const toVTT = r => 'WEBVTT\n\n' + r.keep.map(k => k + '\n\n').join('') + r.cues.map(c => `${stamp(c.start, '.')} --> ${stamp(c.end, '.')}${c.set ? ' ' + c.set : ''}\n${c.text}\n`).join('\n');
  const api = { secs, parse, merge, read, toSRT, toVTT, label };

  // Everything below is the command line. Video needs ffmpeg.
  const VIDEO = { mp4: 'mov_text', m4v: 'mov_text', mov: 'mov_text', mkv: 'srt', webm: 'webvtt' };
  const PICTURES = ['hdmv_pgs_subtitle', 'dvd_subtitle', 'dvb_subtitle', 'xsub'];
  const kind = f => VIDEO[f.split('.').pop().toLowerCase()];

  function run(cmd, args) {
    const r = require('child_process').spawnSync(cmd, ['-v', 'error', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.error) throw new Error(r.error.code === 'ENOENT' ? 'Video files need ffmpeg installed.' : r.error.message);
    if (r.status) throw new Error(r.stderr.trim() || cmd + ' failed.');
    return r.stdout;
  }

  // A video's length and its caption tracks, as SRT text.
  function open(file) {
    const info = JSON.parse(run('ffprobe', ['-show_format', '-show_streams', '-of', 'json', file]));
    const subs = info.streams.filter(s => s.codec_type === 'subtitle');
    if (subs.some(s => PICTURES.includes(s.codec_name))) throw new Error('This video has captions stored as pictures, which can\'t be labelled.');
    return { length: +info.format.duration || 0, tracks: subs.map(s => ({ lang: s.tags?.language, srt: run('ffmpeg', ['-i', file, '-map', '0:' + s.index, '-f', 'srt', '-']) })) };
  }

  // Copies picture and sound untouched and labels every caption track, or adds one.
  function labelVideo(input, output, o) {
    const fs = require('fs'), path = require('path'), v = open(input);
    if (fs.existsSync(output) && fs.realpathSync(input) === fs.realpathSync(output)) throw new Error('Write to a different file.');
    const tracks = v.tracks.length ? v.tracks : [{ srt: '' }], dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'slopmark-'));
    try {
      const files = tracks.map((t, i) => {
        const f = path.join(dir, i + '.srt');
        fs.writeFileSync(f, toSRT(merge(t.srt, { ...o, length: o.length || v.length })));
        return f;
      });
      run('ffmpeg', ['-y', '-i', input, ...files.flatMap(f => ['-i', f]), '-map', '0:v', '-map', '0:a?', ...files.flatMap((f, i) => ['-map', i + 1 + ':s']),
        '-c', 'copy', '-c:s', kind(output), ...tracks.flatMap((t, i) => ['-metadata:s:s:' + i, 'language=' + (t.lang || 'eng')]), '-disposition:s:0', 'default', output]);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    if (!open(output).tracks.every(t => read(t.srt))) throw new Error('The label did not survive in ' + output);
    return tracks.length;
  }

  function cli(a) {
    const fs = require('fs'), o = {}, files = [];
    for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? o[a[i].slice(2)] = a[++i] : files.push(a[i]);
    const text = f => f === '-' ? '' : kind(f) ? open(f).tracks[0]?.srt : fs.readFileSync(f, 'utf8');
    if ('read' in o) {
      if (!o.read) throw new Error('Usage: node slopmark.js --read file');
      const found = (kind(o.read) ? open(o.read).tracks.map(t => t.srt) : [text(o.read)]).map(t => read(t)).find(Boolean);
      return console.log(found ? JSON.stringify(found, null, 2) : 'No label');
    }
    if (files.length !== 2) throw new Error('Usage: node slopmark.js in.mp4 out.mp4 --models "Model 1, Model 2" [--best "JUN 2027"] [--generated "DEC 2026"] [--mode always|gaps|start] [--length 1:30]');
    if (o.length) { o.length = secs(o.length); if (!o.length) throw new Error('Write the length like 1:30.'); }
    if (o.mode && !['always', 'gaps', 'start'].includes(o.mode)) throw new Error('Mode is always, gaps or start.');
    const [input, output] = files;
    if (kind(output)) {
      if (!kind(input)) throw new Error('To write a video, start from a video.');
      const n = labelVideo(input, output, o);
      return console.log(`Wrote ${output}: ${n} caption track${n > 1 ? 's' : ''}`);
    }
    if (kind(input) && !o.length) o.length = open(input).length;
    const r = merge(text(input), o);
    fs.writeFileSync(output, /\.vtt$/i.test(output) ? toVTT(r) : toSRT(r));
    console.log(`Wrote ${output}: ${r.cues.length} captions`);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    if (require.main === module) {
      try { cli(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
    }
  } else root.captionLabel = api;
})(typeof self !== 'undefined' ? self : this);
