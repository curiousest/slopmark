const A=require('assert'),lib=require('./slopmark.js'),EX={best:'JUN 2027',generated:'DEC 2026',models:'Claude Opus 5.5, Kling 4.5'},C={...lib,merge:(s,o)=>lib.merge(s,{...EX,...o})};const M='[AI SLOP, BEST BEFORE JUN 2027]',D='[Generated DEC 2026, Claude Opus 5.5, Kling 4.5]';
const srt='1\n00:00:04,000 --> 00:00:07,000\nThe tide is coming in.\n\n2\n00:00:07,200 --> 00:00:12,000\nIt covers the rocks twice a day,\nthen goes back out.\n\n3\n00:00:16,000 --> 00:00:19,000\n<i>By evening</i> the beach is clear.\n';
const at=(r,t)=>r.cues.filter(c=>c.start<=t&&t<c.end);
const check=(r,len,mode)=>{for(let i=1;i<r.cues.length;i++)A(r.cues[i].start>=r.cues[i-1].end-1e-9,'overlap');
 if(mode==='always')for(let t=0;t<len;t+=.05){const c=at(r,t);A.equal(c.length,1,'t='+t);A.equal(c[0].text.split(M).length,2)}};
let r=C.merge(srt,{length:20});check(r,20,'always');A.equal(at(r,1)[0].text,M+'\n'+D);A.equal(at(r,5)[0].text,M+'\nThe tide is coming in.');A.equal(at(r,14)[0].text,M);A.equal(at(r,7.1)[0].text,M+'\nThe tide is coming in.');
A(C.toSRT(r).includes('<i>By evening</i>'));
// round trip both formats, CRLF + BOM
for(const f of ['toSRT','toVTT'])A.deepEqual(C.parse(C[f](r)).cues.map(c=>[c.start,c.end,c.text]),r.cues.map(c=>[c.start,c.end,c.text]));
A.deepEqual(C.merge('\uFEFF'+srt.replace(/\n/g,'\r\n'),{length:20}),r);
// gaps mode never touches speech; start mode only opens
let g=C.merge(srt,{length:20,mode:'gaps'});check(g,20);A.equal(at(g,5)[0].text,'The tide is coming in.');A.equal(at(g,14)[0].text,M);
let s=C.merge(srt,{length:20,mode:'start'});A.equal(at(s,1)[0].text,M+'\n'+D);A.equal(at(s,14).length,0);A.equal(at(s,5)[0].text,'The tide is coming in.');
// speech from 0, no silence: every fact still appears
let z=C.merge('1\n00:00:00,000 --> 00:00:03,000\nHi\n\n2\n00:00:03,000 --> 00:00:06,000\nBye\n');check(z,6,'always');A.equal(z.cues[0].text,M+'\n'+D+'\nHi');A.equal(z.cues[1].text,M+'\nBye');
for(const mode of ['gaps','start'])A.equal(C.merge('1\n00:00:00,000 --> 00:00:03,000\nHi\n',{mode}).cues[0].text,M+'\n'+D+'\nHi');
// VTT: settings, STYLE, NOTE, ids, short times, overlapping speakers
let v=C.merge('WEBVTT\n\nSTYLE\n::cue{color:red}\n\nNOTE hi\n\nid1\n00:02.500 --> 00:05.000 line:0 align:start\nA\n\n00:04.000 --> 00:06.000\nB\n',{length:9});check(v,9,'always');A.equal(at(v,4.5)[0].text,M+'\nA\nB');A.equal(at(v,5.5)[0].text,M+'\nB');A(C.toVTT(v).includes('::cue{color:red}'));A(C.toVTT(v).includes('line:0 align:start'));A(!C.toSRT(v).includes('line:0'));
// label only, long times, errors
let l=C.merge('',{length:3700});check(l,30,'always');A(C.toSRT(l).includes('01:01:40,000'));
A.throws(()=>C.merge(''));A.throws(()=>C.merge('hello'));A(isNaN(C.secs('abc')));
// random files
let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647;
for(let n=0;n<300;n++){let t=0,b='',N=1+R()*12|0,said=[];for(let i=0;i<N;i++){t+=R()*4-(R()<.2?1:0);t=Math.max(0,Math.round(t*1000)/1000);const e=t+.3+R()*4;const f=x=>{const m=Math.round(x*1000);return '00:'+String(m/60000|0).padStart(2,'0')+':'+String((m/1000|0)%60).padStart(2,'0')+','+String(m%1000).padStart(3,'0')};b+=`${i+1}\n${f(t)} --> ${f(e)}\nline${i}.\n\n`;said.push([(t+e)/2,'line'+i+'.']);t=e}
 const q=C.merge(b,{length:t+3});check(q,t+3,'always');for(const [m,x] of said)A(at(q,m)[0].text.includes(x))}
// protocol: length, reading back, damage, relabelling
A(M.length<=32,'label must fit one 32-character TV caption row');console.log('label is',M.length,'characters');
const facts={bestBefore:'2027-06',generated:'2026-12',models:['Claude Opus 5.5','Kling 4.5']},now=new Date(2026,11,31);
for(const mode of ['always','gaps','start'])for(const src of [srt,'1\n00:00:00,000 --> 00:00:03,000\nHi\n'])for(const f of ['toSRT','toVTT'])A.deepEqual(C.read(C[f](C.merge(src,{mode})),now),{...facts,expired:false});
A.equal(C.read(srt),null);A.equal(C.read(C.toSRT(r),new Date(2027,5,30)).expired,false);A.equal(C.read(C.toSRT(r),new Date(2027,6,1)).expired,true);
A.equal(C.read(C.toSRT(r).toUpperCase(),now).bestBefore,'2027-06');A.deepEqual(C.read(C.toSRT(r).toUpperCase(),now).models,['CLAUDE OPUS 5.5','KLING 4.5']);
A.deepEqual(C.read('1\n00:00:00,000 --> 00:00:03,000\n<i>[AI SLOP, BEST\nBEFORE JUN 2027]</i>\n[Generated DEC 2026,\nClaude Opus 5.5, Kling 4.5]',now),{...facts,expired:false});
for(const mode of ['always','gaps','start'])A.deepEqual(C.merge(C.toSRT(C.merge(srt,{length:20,mode})),{length:20,mode}).cues,C.merge(srt,{length:20,mode}).cues);
let n2=C.toSRT(C.merge(C.toSRT(r),{best:'jan 2030',models:'X 1'}));A(!n2.includes('JUN 2027'));A.deepEqual(C.read(n2,now),{bestBefore:'2030-01',generated:'2026-12',models:['X 1'],expired:false});
A.throws(()=>C.merge(srt,{best:'June 2027'}));A.throws(()=>C.merge(srt,{best:'ABC 2027'}));A.throws(()=>C.merge(srt,{models:' '}));
// no silent claims: models are required, dates default to now and six months on
A.throws(()=>lib.merge(srt,{}),/model/);
A(lib.label({generated:'DEC 2026',models:'X'}).main.includes('JUN 2027'));A(lib.label({generated:'JUN 2026',models:'X'}).main.includes('DEC 2026'));A(lib.label({generated:'JUL 2026',models:'X'}).main.includes('JAN 2027'));
// video, when ffmpeg is here
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
if(spawnSync('ffmpeg',['-version']).error)console.log('no ffmpeg: video tests skipped');
else{
 const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'slopmark-test-')),p=f=>path.join(dir,f),W=['--models','Claude Opus 5.5, Kling 4.5','--generated','DEC 2026'];
 const ff=(...x)=>{const q=spawnSync('ffmpeg',['-v','error','-y',...x],{encoding:'utf8'});A.equal(q.status,0,q.stderr);return q.stdout};
 const js=(...x)=>spawnSync('node',[path.join(__dirname,'slopmark.js'),...x],{encoding:'utf8'}),ok=(...x)=>{const q=js(...x);A.equal(q.status,0,q.stderr);return q.stdout};
 const got=f=>{const {expired,...q}=JSON.parse(ok('--read',p(f)));return q},hash=(f,s)=>ff('-i',p(f),'-map','0:'+s,'-c','copy','-f','md5','-');
 const streams=f=>JSON.parse(spawnSync('ffprobe',['-v','error','-select_streams','s','-show_streams','-of','json',p(f)],{encoding:'utf8'}).stdout).streams;
 const words=(f,n=0)=>ff('-i',p(f),'-map','0:s:'+n,'-f','srt','-');
 try{
  fs.writeFileSync(p('s.srt'),srt);
  const pic=['-f','lavfi','-i','testsrc=s=160x90:r=10:d=20'],tone=['-f','lavfi','-i','sine=d=20'];
  ff(...pic,...tone,'-c:v','mpeg4','-c:a','aac',p('plain.mp4'));
  ff(...pic,'-c:v','mpeg4',p('silent.mov'));
  ff(...pic,...tone,'-i',p('s.srt'),'-map','0','-map','1','-map','2','-map','2','-c:v','mpeg4','-c:a','aac','-c:s','mov_text','-metadata:s:s:0','language=fra','-metadata:s:s:1','language=deu',p('two.mp4'));
  A.equal(ok('--read',p('plain.mp4')).trim(),'No label');
  for(const [i,o] of [['plain.mp4','a.mp4'],['silent.mov','b.mov'],['plain.mp4','c.mkv'],['two.mp4','d.mp4'],['a.mp4','e.mp4']]){ok(p(i),p(o),...W);A.deepEqual(got(o),facts);A.equal(streams(o)[0].disposition.default,1)}
  for(const s of ['v','a'])A.equal(hash('plain.mp4',s),hash('a.mp4',s),'picture and sound must not change');
  A.deepEqual(streams('d.mp4').map(s=>s.tags.language),['fra','deu']);
  for(const n of [0,1]){A(words('d.mp4',n).includes(M+'\nThe tide is coming in.'));A(words('d.mp4',n).includes('then goes back out.'))}
  A.equal(words('a.mp4').split(M).length,words('e.mp4').split(M).length,'relabelling must not double up');
  ok(p('plain.mp4'),p('g.mp4'),...W,'--mode','start');A.equal(words('g.mp4').split(M).length,2);A.deepEqual(got('g.mp4'),facts);
  ok(p('two.mp4'),p('out.srt'),...W);A.deepEqual(got('out.srt'),facts);A(fs.readFileSync(p('out.srt'),'utf8').includes('then goes back out.'));
  ok(p('plain.mp4'),p('only.vtt'),...W);A(Math.abs(C.parse(fs.readFileSync(p('only.vtt'),'utf8')).cues.at(-1).end-20)<.1);
  const before=fs.readFileSync(p('plain.mp4'));
  for(const x of [[p('plain.mp4'),p('plain.mp4'),...W],[p('plain.mp4'),p('x.mp4')],[p('s.srt'),p('x.mp4'),...W],['-',p('x.mp4'),...W],[p('none.mp4'),p('x.mp4'),...W],['--read']]){const q=js(...x);A.equal(q.status,1);A(!/at .*slopmark/.test(q.stderr),q.stderr);console.log('  refused:',q.stderr.trim().replaceAll(dir,'').slice(0,90))}
  A.deepEqual(fs.readFileSync(p('plain.mp4')),before);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
console.log('all passed');
