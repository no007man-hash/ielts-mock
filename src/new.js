/* ---------- offline app: bundled tests + phone voice ---------- */
const TESTS=window.TESTS||{L:{},R:{},W:{},S:{}};
const NATIVE=window.AndroidTTS||null;
let genToken=0;const capsP=Promise.resolve();
const hasSynth=()=>('speechSynthesis' in window)&&!!window.SpeechSynthesisUtterance;
const audioPossible=()=>!!NATIVE||hasSynth();
const MODN={L:'Listening',R:'Reading',W:'Writing',S:'Speaking'};
const RR=[[1,13],[14,26],[27,40]];
function available(m,n){return !!(TESTS[m]&&TESTS[m][n])}
function loadTest(m,n){const t=TESTS[m][n];if(!t)return null;const arr=Array.isArray(t)?t:[t];try{return arr.map((x,i)=>VAL[m](JSON.parse(JSON.stringify(x)),i+1))}catch(e){alertBox('এই টেস্টে একটা সমস্যা আছে ('+e+')।');return null}}
function alertBox(t){app.innerHTML='<div class="wrap"><div class="warnbox"></div><button class="btn ghost" id="bk">ফিরে যান</button></div>';app.querySelector('.warnbox').textContent=t;$('bk').onclick=home}
function start(m,n){const t=loadTest(m,n);if(!t)return;({L:listenExam,R:readExam,W:writeExam,S:speakExam})[m](t,n)}

/* ---------- audio ---------- */
const LEG={buttery:'f0',airy:'f1',rounded:'m0',glassy:'m2'};const vkey=v=>LEG[v]||v||'f0';
let audioTok=0,uid=0;const pend={};
window.__ttsDone=(id,ok)=>{const f=pend[id];if(f){delete pend[id];f(ok)}};
const AUDIO_BASE=/^https?:/.test(location.protocol)?'audio/':'https://no007man-hash.github.io/ielts-mock/audio/';
let player=null,clipsOff=false,clipDone=null;
function playClip(url){const my=audioTok;if(!player){player=new Audio();player.preload='auto'}
 return new Promise(res=>{let started=false;const fin=v=>{if(clipDone!==fin)return;clipDone=null;clearTimeout(to);player.onended=player.onerror=player.onplaying=null;res(my!==audioTok?'stopped':v)};clipDone=fin;
  const to=setTimeout(()=>{if(!started){try{player.pause()}catch(e){}fin('fail')}},20000);
  player.onplaying=()=>{started=true;clearTimeout(to)};player.onended=()=>fin('ok');player.onerror=()=>fin('fail');
  try{player.src=url;player.playbackRate=1;const p=player.play();if(p&&p.catch)p.catch(()=>fin('fail'))}catch(e){fin('fail')}})}
async function speak2(name,lines){if(!clipsOff){const r=await playClip(AUDIO_BASE+name+'.mp3');if(r!=='fail')return r;if(/^nar\//.test(name))clipsOff=true}return say(lines)}
function stopAudio(){audioTok++;try{if(player)player.pause()}catch(e){}if(clipDone)clipDone('stopped');try{NATIVE&&NATIVE.stop()}catch(e){}for(const k in pend){const f=pend[k];delete pend[k];f(false)}try{hasSynth()&&speechSynthesis.cancel()}catch(e){}}
async function nativeReady(){for(let i=0;i<30;i++){const s=NATIVE.status();if(s===1)return true;if(s===-1)return false;await sleep(200)}return false}
const FEM=/^(mrs|ms|miss|nadia|priya|lucy|leila|hana|sophie|olivia|mia|maya|lily|lena|hannah|grace|fatima|ellie|ella|chloe|anna|amira|aisha|fiona|kirsty|judith|ruth|joanna|carol|helen|kate|sarah|emma|jane|mary|ruth|claire|lisa|julia|laura|rachel|jessica|amy|zara|nina|rosa|sara|emily|alice|lucy|isabel|maria|linda|susan|karen|helen|diana|jenny|sophia|nora|tara|layla|yasmin|farah|rina|mei|yuki|priyanka|joanne|carla|nicola|eva|ava|zoe|holly|megan|beth|kim)$/i;
const MAL=/^(mr|tom|sam|ben|ravi|daniel|raj|oscar|omar|michael|martin|mark|marcus|leo|kenji|josh|jake|jack|dev|ali|leon|david|james|john|peter|paul|chris|adam|alex|max|ryan|harry|george|henry|luke|matt|matthew|nick|simon|steve|tim|tony|will|william|robert|richard|andrew|ahmed|hassan|rahul|arjun|carlos|diego|liam|noah|ethan|owen|dan|rob|joe|ian|greg|kevin|brian|gary|frank|edward|charlie|felix|hugo|kai|ken|ross|scott|sean|neil|colin|patrick|tariq|imran|karim|yusuf|hiro|wei|jamal)$/i;
function gOf(name,lines){const w=String(name||'').replace(/[^A-Za-z ]/g,' ').trim().split(/\s+/);if(/^dr$|^professor$/i.test(w[0])&&w[1])w.shift();
 if(FEM.test(w[0]))return 'f';if(MAL.test(w[0]))return 'm';
 for(const t of lines){const m=t.match(/(?:[Mm]y name(?:'s| is)|I'm|I am|[Tt]his is|[Ii]t's)\s+(?:Dr\.?\s+|Professor\s+)?([A-Z][a-z]+)/);if(m){if(FEM.test(m[1]))return 'f';if(MAL.test(m[1]))return 'm'}}return ''}
function scriptLines(part){const sps=part.speakers||[];const ids=[...new Set(part.script.map(x=>x.sp))];const used={f:0,m:0};const map={};
 ids.forEach((id,i)=>{const sp=sps.find(z=>z.id===id)||{};let g=gOf(sp.name,part.script.filter(x=>x.sp===id).map(x=>x.text));if(!g){const prev=ids.slice(0,i).map(j=>map[j]&&map[j][0]);g=prev.length&&prev[prev.length-1]==='f'?'m':(prev.length?'f':'f')}map[id]=g+(used[g]++%2)});
 return part.script.map(x=>({text:x.text,voice:map[x.sp]}))}
const NAR='m2';
/* best natural voice on this device, by gender */
let VP=null;
function voicePool(){if(VP&&VP.n===speechSynthesis.getVoices().length)return VP;const all=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));
 const bad=/compact|eloquence|novelty|bells|bad news|whisper|zarvox|trinoids|albert|jester|organ|bubbles|boing|cellos|wobble|superstar|ralph|fred|junior|kathy|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy|good news|hysterical|pipe|princess/i;
 const F=/female|serena|kate|martha|libby|sonia|susan|samantha|karen|moira|tessa|fiona|zira|hazel|catherine|aria|jenny|emma|maisie|stephanie|ava|allison|nicky|victoria|amy|olivia|natasha|clara|mia|sienna|ada|emily|nova|shelly/i,M=/(^|\W)male|daniel|arthur|oliver|george|ryan|thomas|guy|david|mark|james|rishi|aaron|gordon|lee|brian|christopher|eric|william|alfie|elliot|ethan|noah|liam|ollie|tom|evan|andrew|steffan|roger/i;
 const sc=v=>{const n=v.name;let s=0;if(bad.test(n))s-=1000;if(/natural|neural|online|premium|enhanced|wavenet/i.test(n))s+=60;if(/google/i.test(n))s+=25;if(/microsoft/i.test(n)&&!/online|natural/i.test(n))s-=10;if(/GB/i.test(v.lang))s+=20;else if(/US/i.test(v.lang))s+=8;if(v.localService===false)s+=5;return s};
 const sorted=all.filter(v=>!bad.test(v.name)).sort((a,b)=>sc(b)-sc(a));
 const f=sorted.filter(v=>F.test(v.name)&&!M.test(v.name.replace(/female/i,''))),m=sorted.filter(v=>M.test(v.name)&&!/female/i.test(v.name));
 const rest=sorted.filter(v=>!f.includes(v)&&!m.includes(v));
 VP={n:speechSynthesis.getVoices().length,f:f.length?f:rest.length?rest:sorted,m:m.length?m:rest.length?rest:sorted};return VP}
function pickVoice(key){const P=voicePool();const g=key[0]==='m'?'m':'f',k=+key[1]||0;const L=P[g];if(!L||!L.length)return {v:null,p:1};
 const v=L[k%L.length];const same=L.length<=k;return {v,p:same?(g==='m'?.9:1.1):1}}
function chunks(t){const out=[];let cur='';for(const s of t.match(/[^.!?]+[.!?]*["')]*\s*/g)||[t]){if((cur+s).length>180&&cur){out.push(cur.trim());cur=s}else cur+=s}if(cur.trim())out.push(cur.trim());return out}
let vTried=false;async function voicesReady(){if(vTried)return;vTried=true;for(let i=0;i<10&&!speechSynthesis.getVoices().length;i++)await sleep(100)}
function sayOne(text,key,my){return new Promise(res=>{const u=new SpeechSynthesisUtterance(text);const pv=pickVoice(key);if(pv.v){u.voice=pv.v;u.lang=pv.v.lang}else u.lang='en-GB';
 u.rate=/iPhone|iPad|Macintosh/.test(navigator.userAgent)?.9:.88;u.pitch=pv.p;u.volume=1;let started=false;const to=setTimeout(()=>{if(!started){speechSynthesis.cancel();res('fail')}},6000);
 const est=setTimeout(()=>res(my!==audioTok?'stopped':'ok'),Math.max(8000,text.length*120));
 u.onstart=()=>{started=true;clearTimeout(to)};u.onend=()=>{clearTimeout(to);clearTimeout(est);res(my!==audioTok?'stopped':'ok')};u.onerror=ev=>{clearTimeout(to);clearTimeout(est);res(ev.error==='interrupted'||ev.error==='canceled'||my!==audioTok?'stopped':'fail')};speechSynthesis.speak(u)})}
async function say(lines){
 const my=audioTok;let prev=null;
 if(NATIVE){if(!(await nativeReady()))return 'fail';
  for(const l of lines){if(my!==audioTok)return 'stopped';const key=vkey(l.voice);if(prev!==null)await sleep(prev===key?250:550);prev=key;
   const code=(key[0]==='m'?10:0)+(+key[1]||0);const id='u'+(++uid);const ok=await new Promise(res=>{pend[id]=res;try{NATIVE.speak(l.text,code,id)}catch(e){res(false)}});if(my!==audioTok)return 'stopped';if(!ok)return 'fail'}
  return 'ok'}
 if(!hasSynth())return 'fail';
 try{speechSynthesis.cancel()}catch(e){}await voicesReady();
 for(const l of lines){const key=vkey(l.voice);if(prev!==null)await sleep(prev===key?250:550);prev=key;
  for(const c of chunks(l.text)){if(my!==audioTok)return 'stopped';const r=await sayOne(c,key,my);if(r!=='ok')return r}}
 return my!==audioTok?'stopped':'ok';
}
function awake(on){try{NATIVE&&NATIVE.keepAwake(on)}catch(e){}}
function openHelp(){return NATIVE?'<div class="warnbox"><b>শব্দ শুনতে পাচ্ছেন না?</b><ol><li>ফোনের সাইলেন্ট মোড বন্ধ করে মিডিয়া ভলিউম বাড়ান।</li><li>ফোনের Settings → Text-to-speech (টেক্সট টু স্পিচ) এ যান, ইঞ্জিন হিসেবে Google Speech Services বেছে নিন, আর English (UK বা US) ভয়েস ডাউনলোড করুন।</li><li>অ্যাপটা বন্ধ করে আবার খুলুন।</li></ol>'+'<button class="btn ghost" id="tset" style="margin-top:8px">ভয়েস সেটিংস খুলুন</button></div>':'<div class="warnbox"><b>শব্দ শুনতে পাচ্ছেন না?</b><ol><li>iPhone-এর পাশের সাইলেন্ট সুইচ বন্ধ করে ভলিউম বাড়ান।</li><li>Chrome, Edge বা Safari ব্যবহার করুন।</li><li>iPhone-এ Settings → Accessibility → Spoken Content → Voices থেকে একটা English ভয়েস ডাউনলোড করুন।</li><li>পেজটা আবার লোড করুন।</li></ol></div>'}
function bindHelp(){const b=$('tset');if(b)b.onclick=()=>{try{NATIVE.openSettings()}catch(e){}}}
/* ---------- speech to text (phone) ---------- */
/* phone app: native recogniser; browser (Chrome, Edge, Safari): Web Speech API */
const WSR=window.SpeechRecognition||window.webkitSpeechRecognition||null;
let wsr=null,wsrWant=false;
const STT=(NATIVE&&NATIVE.sttAvailable)?NATIVE:(WSR?{
 sttAvailable:()=>true,
 sttStart(){wsrWant=true;const go=()=>{try{wsr=new WSR();wsr.lang=sttLang();wsr.continuous=true;wsr.interimResults=true;
  wsr.onstart=()=>window.__sttState('listening','');
  let lastInter='';wsr.onresult=e=>{let inter='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal){window.__sttFinal(r[0].transcript.trim());lastInter=''}else inter+=r[0].transcript}lastInter=inter;if(inter)window.__sttPartial(inter)};
  wsr.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){wsrWant=false;window.__sttState('idle','denied')}else if(e.error==='network'){wsrWant=false;window.__sttState('idle','network')}};
  wsr.onend=()=>{if(lastInter.trim()){window.__sttFinal(lastInter.trim());lastInter=''}if(wsrWant)setTimeout(go,250);else window.__sttState('idle','stopped')};
  wsr.start()}catch(err){wsrWant=false;window.__sttState('idle','unavailable')}};go()},
 sttStop(){wsrWant=false;try{wsr&&wsr.stop()}catch(e){}}}:null);
const sttLang=()=>store.get('ielts-sttlang','en-IN');
const sMode=()=>store.get('ielts-smode','text');
const RECOK=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
let rec=null,recOn=false,recIdx=-1,RECS=[];
function startRec(idx){if(!RECOK||recOn)return;stopAudio();recIdx=idx;
 navigator.mediaDevices.getUserMedia({audio:true}).then(st=>{let chunks=[];try{rec=new MediaRecorder(st)}catch(e){st.getTracks().forEach(t=>t.stop());return}
  rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  rec.onstop=()=>{st.getTracks().forEach(t=>t.stop());const dur=Date.now()-rec._t0;if(chunks.length){const b=new Blob(chunks,{type:rec.mimeType||'audio/webm'});(RECS[recIdx]=RECS[recIdx]||[]).push({url:URL.createObjectURL(b),dur})}recOn=false;micUI();showRecs()};
  rec._t0=Date.now();rec.start();recOn=true;micUI()}).catch(()=>{recOn=false;micUI();const p=$('partial');if(p)p.textContent=NATIVE?'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ফোনের Settings → Apps → IELTS Mock → Permissions থেকে Microphone চালু করুন।':'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজারের ঠিকানার পাশের আইকন থেকে Microphone চালু করুন।'})}
function stopRec(){if(rec&&recOn){try{rec.stop()}catch(e){}}}
function showRecs(){const box=$('recs');if(!box)return;const L=RECS[recIdx]||[];box.innerHTML=L.map((r,k)=>'<div class="recrow"><span>রেকর্ড '+(k+1)+' · '+Math.round(r.dur/1000)+' সেকেন্ড</span><audio controls preload="metadata" src="'+r.url+'"></audio></div>').join('')}
function capture(ta,idx){if(sMode()==='rec'&&RECOK)startRec(idx);else sttStart(ta,idx)}
let sttOn=false,sttTA=null,sttT0=0,sttDur=null,sttIdx=-1;
const sttOK=()=>{try{return !!STT&&STT.sttAvailable()}catch(e){return false}};
function micUI(){const r=sMode()==='rec'&&RECOK,on=r?recOn:sttOn,m=$('mic');if(m){m.classList.toggle('on',on);m.textContent=on?(r?'রেকর্ড থামান':'থামান'):(r?'🎙 রেকর্ড শুরু করুন':'বলা শুরু করুন')}const st=$('micst');if(st)st.textContent=on?(r?'রেকর্ড হচ্ছে… ইংরেজিতে বলুন':'শুনছি… ইংরেজিতে বলুন'):''}
window.__sttPartial=t=>{const p=$('partial');if(p)p.textContent=t};
window.__sttFinal=t=>{if(sttTA&&t){sttTA.value=(sttTA.value.trim()+' '+t).trim();sttTA.dispatchEvent(new Event('input'))}const p=$('partial');if(p)p.textContent=''};
window.__sttState=(st,why)=>{const was=sttOn;sttOn=st==='listening';if(sttOn&&!was)sttT0=Date.now();if(!sttOn&&was&&sttDur&&sttIdx>=0)sttDur[sttIdx]+=Date.now()-sttT0;micUI();
 const p=$('partial');if(!sttOn&&p){p.textContent=why==='denied'?(NATIVE?'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ফোনের Settings → Apps → IELTS Mock → Permissions থেকে Microphone চালু করুন।':'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজারের ঠিকানার পাশের তালা আইকন থেকে Microphone চালু করুন।'):why==='network'?'কথা চিনতে ইন্টারনেট লাগছে। ইন্টারনেট চালু করে আবার চেষ্টা করুন।':why==='unavailable'?'এখানে কথা চেনার ব্যবস্থা নেই, টাইপ করুন।':''}};
function sttStart(ta,idx){if(!sttOK())return;sttTA=ta;sttIdx=idx;stopAudio();try{if(NATIVE&&NATIVE.sttSetLang)NATIVE.sttSetLang(sttLang())}catch(e){}try{STT.sttStart()}catch(e){}}
function stopDict(){stopRec();if(STT&&sttOn){try{STT.sttStop()}catch(e){}}else if(STT&&!NATIVE){wsrWant=false;try{wsr&&wsr.stop()}catch(e){}}}

/* ---------- home & module pages ---------- */
const IC={L:'<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',R:'<path d="M2 5h7a3 3 0 013 3v12a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v12a2 2 0 012-2h8z"/>',W:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',S:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0014 0M12 17v4"/>'};
const svgI=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+IC[k]+'</svg>';
const INFO={L:'৪ পার্ট · ৪০ প্রশ্ন · প্রায় ৩০ মিনিট',R:'৩ প্যাসেজ · ৪০ প্রশ্ন · ৬০ মিনিট',W:'Task 1 + Task 2 · ৬০ মিনিট',S:'৩ পার্ট · ১১–১৪ মিনিট'};
const cnt=m=>Object.keys(TESTS[m]||{}).length;
let view='home';
function appVer(){try{return NATIVE&&NATIVE.appVersionCode?NATIVE.appVersionCode():0}catch(e){return 0}}
const APK_URL='https://github.com/no007man-hash/ielts-mock/releases/latest/download/IELTS-Mock.apk';
function updBanner(){if(!NATIVE||typeof NATIVE.checkUpdate!=='function')return;const cur=appVer();if(!cur)return;
 const u=store.get('ielts-upd',{});
 if(u.code>cur&&view==='home'&&!$('updbar')){const d=document.createElement('div');d.id='updbar';d.className='updbar';d.innerHTML='<div><b>নতুন ভার্সন এসেছে ('+esc(u.tag||'')+')</b><span>আগের রেজাল্ট মুছবে না।</span>'+((u.notes||'').trim()?'<b class="updnew">কী কী নতুন</b><ul>'+u.notes.split(/\r?\n/).map(l=>l.replace(/^[-*•]\s*/,'').trim()).filter(Boolean).slice(0,8).map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>':'')+'</div><button class="btn" id="upddl">ডাউনলোড</button>';const w=app.querySelector('.wrap');if(w)w.insertBefore(d,w.firstChild);$('upddl').onclick=()=>NATIVE.openUrl(APK_URL)}
 if(!u.t||Date.now()-u.t>6*3600e3){store.set('ielts-upd',Object.assign({},u,{t:Date.now()}));try{NATIVE.checkUpdate()}catch(e){}}}
window.__update=(code,tag,notes)=>{store.set('ielts-upd',{code,tag,notes:notes||'',t:Date.now()});const b=$('updbar');if(b)b.remove();if(view==='home')updBanner()};
const NOTICE_URL='https://raw.githubusercontent.com/no007man-hash/ielts-mock/main/notice.json';
function showNotice(){const old=$('notice');if(old)old.remove();if(view!=='home')return;const n=store.get('ielts-notice',null);
 if(!n||!n.id||!(n.text||n.title))return;if(store.get('ielts-notice-hide','')===n.id)return;if(n.until&&new Date(n.until+'T23:59:59')<new Date())return;
 const d=document.createElement('div');d.id='notice';d.className='notice';
 d.innerHTML='<button class="nx" id="ntx" aria-label="বন্ধ করুন">✕</button>'+(n.title?'<b>'+esc(n.title)+'</b>':'')+(n.text?'<p>'+esc(n.text).replace(/\n/g,'<br>')+'</p>':'')+(n.link&&/^https:\/\//.test(n.link)?'<button class="btn ghost" id="ntl">'+esc(n.linkText||'বিস্তারিত')+'</button>':'');
 const w=app.querySelector('.wrap');if(!w)return;const u=$('updbar');w.insertBefore(d,u?u.nextSibling:w.firstChild);
 $('ntx').onclick=()=>{store.set('ielts-notice-hide',n.id);d.remove()};
 const l=$('ntl');if(l)l.onclick=()=>{if(NATIVE&&NATIVE.openUrl)NATIVE.openUrl(n.link);else window.open(n.link,'_blank')}}
window.__notice=txt=>{try{const n=JSON.parse(txt);store.set('ielts-notice',n&&n.id?n:null)}catch(e){return}showNotice()};
function noticeBox(){showNotice();const last=store.get('ielts-notice-t',0);if(Date.now()-last<20*60e3)return;store.set('ielts-notice-t',Date.now());
 if(NATIVE&&typeof NATIVE.fetchNotice==='function'){try{NATIVE.fetchNotice()}catch(e){}}
 else if(WEB)fetch(NOTICE_URL+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():null).then(t=>{if(t)window.__notice(t)}).catch(()=>{})}
/* ---------- question kinds, mistakes, stats ---------- */
function qKind(g){const t=g.type,ins=String(g.instruction||'');
 if(t==='gap')return 'শূন্যস্থান পূরণ (Gap fill)';if(t==='mcq')return 'Multiple choice';if(t==='tfng')return 'True / False / Not Given';if(t==='ynng')return 'Yes / No / Not Given';
 if(/heading/i.test(ins))return 'Matching headings';if(/map|plan|label/i.test(ins))return 'Map / plan labelling';if(/which paragraph|paragraph contains/i.test(ins))return 'Matching information';
 if(/ending/i.test(ins))return 'Sentence endings';if(/summary/i.test(ins))return 'Summary (word list)';if(/researcher|statement/i.test(ins))return 'Matching features';return 'Matching'}
const KTIP={'True / False / Not Given':'লেখায় উল্টো কথা থাকলে FALSE, কিছুই না থাকলে NOT GIVEN। নিজের জ্ঞান দিয়ে উত্তর দেবেন না, শুধু প্যাসেজ দেখুন।',
 'Yes / No / Not Given':'এখানে তথ্য নয়, লেখকের মতামত খুঁজুন। "In my view", "I believe" ধরনের বাক্যের কাছে উত্তর থাকে।',
 'Matching headings':'প্রতিটি অনুচ্ছেদের প্রথম ও শেষ বাক্যে মূল ভাব থাকে। একই শব্দ দেখে heading বাছবেন না, পুরো অনুচ্ছেদের ভাব মেলান।',
 'শূন্যস্থান পূরণ (Gap fill)':'শব্দসীমা (ONE WORD / TWO WORDS) আর বানান খেয়াল করুন। Listening-এ বক্তা প্রথমে ভুল বলে পরে শুধরে নিতে পারে।',
 'Multiple choice':'সব অপশনই সাধারণত কোথাও উল্লেখ থাকে। প্রশ্নের সাথে ঠিক যেটা মেলে সেটাই বাছুন, শুধু শব্দ মিল দেখে নয়।',
 'Map / plan labelling':'শুরুর বিন্দু আর দিক নির্দেশক শব্দ (left, opposite, beyond, next to) মন দিয়ে শুনুন।',
 'Matching information':'প্রশ্নগুলো ক্রম অনুযায়ী থাকে না। আগে প্রশ্নের মূল শব্দ বুঝে নিন, তারপর প্রতিটি অনুচ্ছেদ দ্রুত দেখুন।',
 'Sentence endings':'ব্যাকরণ আর অর্থ দুটোই মিলতে হবে। প্রতিটি শুরুর অংশের জন্য প্যাসেজের নির্দিষ্ট জায়গা খুঁজে নিন।',
 'Summary (word list)':'শূন্যস্থানের আগে-পরের শব্দ দেখে বুঝুন কোন ধরনের শব্দ লাগবে (noun, adjective…)।',
 'Matching features':'নামগুলো প্যাসেজে আগে চিহ্নিত করুন, তারপর প্রতিটি মন্তব্য মেলান।','Matching':'অপশনগুলো আগে পড়ে নিন, তারপর মেলান।'};
function recordLR(m,n,parts,K){
 const st=store.get('ielts-tstat',{});st[m]=st[m]||{};let mist=store.get('ielts-mist',[]);
 parts.forEach((p,pi)=>p.groups.forEach(g=>{const kind=qKind(g);g.items.forEach(it=>{const k=K[it.n];if(!k)return;const v=ans(it.n),ok=isRight(k,v);
  const s=st[m][kind]||[0,0];s[0]+=ok?1:0;s[1]++;st[m][kind]=s;const id=m+'-'+n+'-'+it.n;mist=mist.filter(x=>x.id!==id);
  if(!ok){const opts=it.options?it.options.map((o,i)=>'ABCD'[i]+'. '+o):(g.options?g.options.map(o=>o.k+'. '+o.t):null);
   mist.unshift({id,m,n,q:it.n,kind,ctx:p.title||'',ins:g.instruction||'',text:it.text,opts,your:String(v||''),correct:Array.isArray(it.answer)?it.answer.join(' / '):String(it.answer),why:it.why_bn||'',d:Date.now()})}})}));
 store.set('ielts-tstat',st);store.set('ielts-mist',mist.slice(0,400))}
function progLinks(){const w=app.querySelector('.home .cards');if(!w)return;const k=store.get('ielts-mist',[]).length;const d=document.createElement('div');d.className='quick';
 d.innerHTML='<button class="qbtn" id="gprog"><b>📈 আমার অগ্রগতি</b><span>ব্যান্ডের গ্রাফ ও দুর্বল জায়গা</span></button><button class="qbtn" id="gmist"><b>📕 ভুলের খাতা'+(k?' ('+k+')':'')+'</b><span>ভুল প্রশ্নগুলো আবার অনুশীলন</span></button>';
 w.parentNode.insertBefore(d,w);$('gprog').onclick=progress;$('gmist').onclick=()=>mistakes('all')}
function bandChart(pts){if(pts.length<1)return '<p class="note">এখনো Listening বা Reading টেস্ট দেননি। টেস্ট দিলে এখানে গ্রাফ দেখাবে।</p>';
 const W=640,H=230,L=34,R=12,T=14,B=28,ser={L:[],R:[]};pts.forEach((p,i)=>ser[p.m].push([i,p.band]));
 const x=i=>L+(pts.length<2?(W-L-R)/2:i*(W-L-R)/(pts.length-1)),y=b=>T+(9-b)*(H-T-B)/6;let s='<svg viewBox="0 0 '+W+' '+H+'" class="bchart" role="img" aria-label="ব্যান্ডের গ্রাফ">';
 for(let b=3;b<=9;b++)s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(b)+'" y2="'+y(b)+'" stroke="currentColor" opacity=".12"/><text x="'+(L-8)+'" y="'+(y(b)+4)+'" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">'+b+'</text>';
 const col={L:'#2f7bf5',R:'#7a1630'};['L','R'].forEach(m=>{const a=ser[m];if(!a.length)return;s+='<polyline fill="none" stroke="'+col[m]+'" stroke-width="2.5" points="'+a.map(p=>x(p[0])+','+y(Math.max(3,p[1]))).join(' ')+'"/>';a.forEach(p=>s+='<circle cx="'+x(p[0])+'" cy="'+y(Math.max(3,p[1]))+'" r="4" fill="'+col[m]+'"><title>'+MODN[m]+' '+fx(p[1])+'</title></circle>')});
 return s+'</svg><div class="legend"><span><i style="background:#2f7bf5"></i>Listening</span><span><i style="background:#7a1630"></i>Reading</span></div>'}
function progress(){resetShell();setMod('আমার অগ্রগতি');$('exit').hidden=true;view='progress';window.scrollTo(0,0);
 const h=store.get('ielts-hist',[]).slice().reverse(),pts=h.filter(x=>(x.m==='L'||x.m==='R')&&x.band!=null).slice(-24),st=store.get('ielts-tstat',{});
 const sum=m=>{const a=h.filter(x=>x.m===m&&x.band!=null).map(x=>x.band);if(!a.length)return '<div><b>'+MODN[m]+'</b><span>এখনো দেননি</span></div>';const last=a.slice(-3),avg=last.reduce((p,c)=>p+c,0)/last.length,first=a.slice(0,Math.min(3,a.length)),f=first.reduce((p,c)=>p+c,0)/first.length;
  const diff=a.length>=4?avg-f:0;return '<div><b>'+MODN[m]+'</b><span>'+a.length+'টি টেস্ট · সাম্প্রতিক গড় '+fx(Math.round(avg*2)/2)+(diff>=.5?' · ▲ উন্নতি':diff<=-.5?' · ▼ কমেছে':'')+'</span></div>'};
 const typeTable=m=>{const o=st[m]||{},rows=Object.entries(o).filter(e=>e[1][1]>0).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);if(!rows.length)return '';
  return '<h3 class="bn">'+MODN[m]+': প্রশ্নের ধরন অনুযায়ী</h3><div class="ktab">'+rows.map(([k,v])=>{const p=Math.round(100*v[0]/v[1]);return '<div class="krow"><div class="kn">'+esc(k)+'<span>'+v[0]+'/'+v[1]+'</span></div><div class="kbar"><i style="width:'+p+'%;background:'+(p<50?'#c0392b':p<70?'#e0a100':'#127a3e')+'"></i></div><b>'+p+'%</b></div>'}).join('')+'</div>'};
 let weak=null;['L','R'].forEach(m=>Object.entries(st[m]||{}).forEach(([k,v])=>{if(v[1]>=5){const p=v[0]/v[1];if(!weak||p<weak.p)weak={m,k,p}}}));
 app.innerHTML='<div class="wrap home prog"><h1 class="bn">আমার অগ্রগতি</h1><div class="psum">'+'LRWS'.split('').map(sum).join('')+'</div><h3 class="bn">Listening ও Reading ব্যান্ড</h3>'+bandChart(pts)+
 (weak&&weak.p<.75?'<div class="rules weak"><b>সবচেয়ে দুর্বল জায়গা: '+esc(weak.k)+' ('+MODN[weak.m]+', '+Math.round(weak.p*100)+'% সঠিক)</b><p>'+esc(KTIP[weak.k]||'')+'</p></div>':'')+
 typeTable('L')+typeTable('R')+'<div class="actions"><button class="btn" id="pm">📕 ভুলের খাতা দেখুন</button><button class="btn ghost" id="ph">← হোম</button></div></div>';
 $('pm').onclick=()=>mistakes('all');$('ph').onclick=home}
function mistakes(f){resetShell();setMod('ভুলের খাতা');$('exit').hidden=true;view='mist';window.scrollTo(0,0);const all=store.get('ielts-mist',[]),list=all.filter(x=>f==='all'||x.m===f);
 const chip=(k,t)=>'<button class="chip'+(f===k?' on':'')+'" data-f="'+k+'">'+t+'</button>';
 app.innerHTML='<div class="wrap home mist"><h1 class="bn">ভুলের খাতা</h1><p class="lead">Listening ও Reading-এ যে প্রশ্নগুলো ভুল হয়েছে সেগুলো এখানে জমা থাকে। আগে নিজে উত্তর ভাবুন, তারপর "উত্তর দেখুন" চাপুন। পরের বার একই প্রশ্ন ঠিক করলে নিজে থেকেই এখান থেকে সরে যাবে।</p><div class="chips">'+chip('all','সব ('+all.length+')')+chip('L','Listening')+chip('R','Reading')+'</div>'+
 (list.length?list.slice(0,80).map((x,i)=>'<div class="mcard"><div class="mh">'+esc(MODN[x.m])+' · Test '+esc(x.n)+' · প্রশ্ন '+esc(x.q)+' <span>'+esc(x.kind)+'</span></div>'+(x.ctx?'<div class="note">'+esc(x.ctx)+'</div>':'')+'<p class="mq">'+esc(x.text)+'</p>'+
  (x.opts?'<div class="mo">'+x.opts.slice(0,9).map(o=>'<div>'+esc(o)+'</div>').join('')+'</div>':'')+
  '<details><summary>উত্তর দেখুন</summary><div class="ma"><div>আপনার উত্তর: <b class="n">'+(esc(x.your)||'খালি')+'</b></div><div>সঠিক উত্তর: <b class="y">'+esc(x.correct)+'</b></div>'+(x.why?'<div class="why">'+esc(x.why)+'</div>':'')+'<button class="btn ghost" data-del="'+esc(x.id)+'">✓ শিখে ফেলেছি</button></div></details></div>').join(''):'<div class="empty">'+(all.length?'এই ভাগে কোনো ভুল নেই।':'এখনো কোনো ভুল জমা নেই। Listening বা Reading টেস্ট দিলে ভুল প্রশ্নগুলো এখানে আসবে।')+'</div>')+
 '<div class="actions"><button class="btn ghost" id="mh">← হোম</button></div></div>';
 app.querySelectorAll('.chip').forEach(b=>b.onclick=()=>mistakes(b.dataset.f));
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{store.set('ielts-mist',store.get('ielts-mist',[]).filter(x=>x.id!==b.dataset.del));const c=b.closest('.mcard');if(c)c.remove()});$('mh').onclick=home}
/* ---------- Writing automatic feedback ---------- */
const LINK=['however','moreover','furthermore','in addition','additionally','therefore','consequently','as a result','on the other hand','in contrast','whereas','while','although','even though','despite','nevertheless','for example','for instance','such as','in conclusion','to conclude','overall','firstly','secondly','finally','similarly','likewise','in particular','because','since','thus','hence','meanwhile','by contrast','not only','this means'];
const WSTOP=new Set('the a an and or but of to in on at for with by from as is are was were be been being this that these those it its they them their there here which who whom whose what when where why how than then so such can could would should may might will shall do does did has have had not no more most less many much very also into over under about between during after before while because if some any each other one two three people'.split(' '));
const INF=[["a lot of","many / a large number of / a great deal of"],["lots of","many / numerous"],["stuff","things → materials / items"],["kids","children"],["gonna","going to"],["wanna","want to"],["okay","acceptable"],["really","very / extremely (বা বাদ দিন)"],["pretty","fairly / quite"],["get better","improve"],["big problem","serious / significant problem"]];
function wfb(t,task){t=String(t||'');const words=(t.toLowerCase().match(/[a-z']+/g)||[]),wc=words.length;if(wc<20)return '<p class="note">বিশ্লেষণের জন্য লেখা খুব ছোট।</p>';
 const L=[],good=x=>L.push('<li class="ok">✓ '+x+'</li>'),bad=x=>L.push('<li class="warn">⚠ '+x+'</li>'),low=' '+t.toLowerCase().replace(/\s+/g,' ')+' ';
 const min=task===1?150:250;wc>=min?good('শব্দসংখ্যা '+wc+', যথেষ্ট (কমপক্ষে '+min+')।'):bad('শব্দসংখ্যা '+wc+'। কমপক্ষে '+min+' শব্দ লাগবে, নইলে ব্যান্ড কাটা যায়।');
 if(task===1&&wc>230)bad('Task 1-এ '+wc+' শব্দ একটু বেশি। ১৭০-২০০ শব্দই যথেষ্ট; বাড়তি লিখলে Task 2-এর সময় কমে যায়।');
 const paras=t.split(/\n/).filter(p=>(p.match(/[a-z]+/gi)||[]).length>=5).length;paras>=(task===1?3:4)?good(paras+'টি অনুচ্ছেদ, গঠন পরিষ্কার।'):bad('মাত্র '+paras+'টি অনুচ্ছেদ। '+(task===1?'ভূমিকা, overview আর ১-২টি বিস্তারিত অনুচ্ছেদ':'ভূমিকা, ২টি মূল অনুচ্ছেদ আর উপসংহার')+' আলাদা করে লিখুন (Enter দিয়ে)।');
 const sents=t.split(/[.!?]+/).map(s=>(s.match(/[a-z']+/gi)||[]).length).filter(x=>x>=3),avg=sents.length?wc/sents.length:0,long=sents.filter(x=>x>40).length;
 if(long)bad(long+'টি বাক্য ৪০ শব্দের বেশি লম্বা। এগুলো ভেঙে দুটো বাক্য করলে পড়তে সহজ হবে।');else if(avg&&avg<9)bad('বাক্যগুলো খুব ছোট (গড়ে '+Math.round(avg)+' শব্দ)। কিছু বাক্য because, which, although দিয়ে জুড়ে জটিল বাক্য লিখুন।');else good('বাক্যের দৈর্ঘ্য ভালো (গড়ে '+Math.round(avg)+' শব্দ)।');
 const lk=LINK.filter(w=>low.includes(' '+w+' ')||low.includes(' '+w+','));lk.length>=(task===1?4:6)?good('সংযোজক শব্দ ব্যবহার ভালো: '+lk.slice(0,6).join(', ')+'।'):bad('সংযোজক শব্দ কম ('+(lk.join(', ')||'নেই')+')। However, In addition, For example, As a result ধরনের শব্দ যোগ করুন।');
 const f={};words.filter(w=>w.length>=4&&!WSTOP.has(w)).forEach(w=>f[w]=(f[w]||0)+1);const lim=Math.max(4,Math.round(wc/55)),rep=Object.entries(f).filter(e=>e[1]>=lim).sort((a,b)=>b[1]-a[1]).slice(0,4);
 rep.length?bad('কিছু শব্দ বারবার এসেছে: '+rep.map(e=>'"'+e[0]+'" ('+e[1]+' বার)').join(', ')+'। প্রতিশব্দ ব্যবহার করুন।'):good('একই শব্দ বেশি বার ব্যবহার হয়নি।');
 const cont=(t.match(/\b\w+'(t|re|ll|ve|m|d)\b/gi)||[]).length;if(cont)bad(cont+'টি সংক্ষিপ্ত রূপ (যেমন don\'t, it\'s)। একাডেমিক লেখায় পুরো রূপ লিখুন: do not, it is।');
 const inf=INF.filter(([w])=>new RegExp('\\b'+w+'\\b').test(low));if(inf.length)bad('অনানুষ্ঠানিক শব্দ: '+inf.map(([w,r])=>'"'+w+'" → '+r).join('; ')+'।');
 if(task===1){/(overall|in general|it is clear|it can be seen|generally)/.test(low)?good('Overview আছে (Overall / In general)।'):bad('Overview পাওয়া যায়নি। "Overall, …" দিয়ে প্রধান প্রবণতা লিখুন, এটা Task 1-এ খুব জরুরি।');
  const nums=(t.match(/\d/g)||[]).length;nums>=6?good('তথ্য ও সংখ্যা ব্যবহার করেছেন।'):bad('সংখ্যা খুব কম। চার্ট থেকে নির্দিষ্ট সংখ্যা উল্লেখ করুন।');
  /(higher|lower|more than|less than|whereas|while|compared|than|the largest|the highest|the lowest|by contrast|similarly)/.test(low)?good('তুলনা করেছেন।'):bad('তুলনা কম। higher than, whereas, compared with ব্যবহার করে তুলনা করুন।');
  if(/(i think|in my opinion|i believe|i feel)/.test(low))bad('Task 1-এ নিজের মতামত দেবেন না, শুধু তথ্য বর্ণনা করুন।')}
 else{/(i (strongly |completely |partly )?(agree|disagree|believe|think)|in my (opinion|view)|i would argue|personally)/.test(low)?good('আপনার অবস্থান পরিষ্কার।'):bad('আপনার অবস্থান পরিষ্কার নয়। ভূমিকা ও উপসংহারে "In my opinion…" বা "I strongly agree…" লিখুন।');
  /(in conclusion|to conclude|to sum up|overall)/.test(low)?good('উপসংহার আছে।'):bad('উপসংহার পাওয়া যায়নি। "In conclusion, …" দিয়ে শেষ অনুচ্ছেদ লিখুন।');
  /(for example|for instance|such as|in bangladesh|in my country)/.test(low)?good('উদাহরণ দিয়েছেন।'):bad('উদাহরণ নেই। "For example, …" দিয়ে অন্তত একটি বাস্তব উদাহরণ দিন।')}
 const uniq=new Set(words.filter(w=>w.length>=4)).size/Math.max(1,words.filter(w=>w.length>=4).length);uniq>=.55?good('শব্দভান্ডারে বৈচিত্র্য ভালো।'):bad('শব্দভান্ডারে বৈচিত্র্য কম। একই ভাব ভিন্ন শব্দে প্রকাশের চেষ্টা করুন।');
 return '<ul class="wfb">'+L.join('')+'</ul>'}

function about(){
 resetShell();setMod('');view='about';window.scrollTo(0,0);
 app.innerHTML='<div class="wrap home about"><h1 class="bn">অ্যাপ সম্পর্কে</h1>'+
 '<div class="rules"><b>IELTS মক টেস্ট</b><ul><li>ডেভেলপার: <b>Md. Al Noman</b></li><li>টেস্ট: Listening, Reading, Writing ও Speaking, প্রতিটিতে '+cnt('L')+'টি</li>'+(appVer()?'<li>অ্যাপ ভার্সন: '+esc(NATIVE.appVersionName?NATIVE.appVersionName():'')+'</li>':'')+'<li>সর্বশেষ আপডেট: __BUILD__</li></ul></div>'+
 '<div class="rules"><b>কপিরাইট</b><p>© 2026 Md. Al Noman। সর্বস্বত্ব সংরক্ষিত। এই অ্যাপের প্রশ্ন, প্যাসেজ, অডিও ও অন্যান্য কনটেন্ট অনুমতি ছাড়া কপি করে বিক্রি বা অন্য কোথাও প্রকাশ করা যাবে না। ব্যক্তিগত প্র্যাকটিসের জন্য বিনামূল্যে ব্যবহার ও শেয়ার করা যাবে।</p></div>'+
 '<div class="rules"><b>দাবিত্যাগ (Disclaimer)</b><p>এটি একটি স্বাধীন প্র্যাকটিস অ্যাপ। IELTS, British Council, IDP বা Cambridge University Press &amp; Assessment-এর সাথে এর কোনো সম্পর্ক নেই এবং এটি তাদের দ্বারা অনুমোদিত নয়। IELTS নামটি এই প্রতিষ্ঠানগুলোর নিবন্ধিত ট্রেডমার্ক। সব প্রশ্ন নতুন করে লেখা; আসল পরীক্ষা বা Cambridge বইয়ের প্রশ্ন নয়। ব্যান্ড স্কোর আনুমানিক।</p></div>'+
 '<div class="rules"><b>কৃতজ্ঞতা</b><p>Listening-এর ভয়েস তৈরি হয়েছে Kokoro TTS দিয়ে (Apache 2.0 লাইসেন্স)।</p></div>'+
 '<div class="rules"><b>গোপনীয়তা</b><p>অ্যাপের উন্নতির জন্য শুধু ব্যবহারের মোট সংখ্যা গোনা হয় (যেমন কতবার অ্যাপ খোলা বা কোন টেস্ট দেওয়া হয়েছে)। কোনো ব্যক্তিগত তথ্য, নাম, ফোন নম্বর বা আপনার উত্তর সংগ্রহ করা হয় না।</p></div>'+
 '<p style="text-align:center;margin-top:22px"><button class="btn" id="aback">← হোমে ফিরুন</button></p></div>';
 $('aback').onclick=home;
}
function home(){
 resetShell();setMod('');view='home';
 const h=store.get('ielts-hist',[]);
 app.innerHTML='<div class="wrap home"><h1 class="bn">IELTS মক টেস্ট</h1><p class="lead">Cambridge IELTS-এর ফরম্যাটে পূর্ণ মক টেস্ট। আসল কম্পিউটার-ভিত্তিক পরীক্ষার মতো টাইমার, প্রশ্ন নেভিগেটর আর অটো মার্কিং। ইন্টারনেট ছাড়াও চলে। Listening-এর রেকর্ড করা অডিও অফলাইনে শুনতে Listening পেজ থেকে একবার ডাউনলোড করে নিন।</p><div class="cards">'+
 'LRWS'.split('').map(k=>'<button class="card" data-m="'+k+'"><div class="ic">'+svgI(k)+'</div><h3>'+MODN[k]+'</h3><span>'+INFO[k]+'</span><b class="go">'+cnt(k)+'টি টেস্ট →</b></button>').join('')+
 '</div><h2 class="bn">আপনার আগের ফলাফল</h2><div class="hist">'+(h.length?h.slice(0,15).map(x=>'<div class="row"><div><b>'+esc(MODN[x.m]||x.m)+' · Test '+esc(x.n)+'</b> <span class="note">'+esc(x.detail||'')+'</span></div><div class="d note">'+esc(new Date(x.d).toLocaleString('bn-BD',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+'</div><div class="band">'+esc(x.band==null?'–':fx(x.band))+'</div></div>').join(''):'<div class="empty">এখনো কোনো টেস্ট দেননি। প্রথম টেস্টের পর ব্যান্ড এখানে জমা থাকবে।</div>')+
 '</div><div class="rules"><b>মনে রাখুন</b><ul><li>প্রশ্নগুলো Cambridge-এর ফরম্যাট আর কঠিনতা মেনে লেখা নতুন টেস্ট, বইয়ের প্রশ্ন নয়।</li><li>Listening ও Reading-এর ব্যান্ড ৪০ প্রশ্নের প্রচলিত রূপান্তর তালিকা থেকে আনুমানিক।</li><li>Writing ও Speaking-এ নমুনা উত্তর আর নিজে যাচাই করার চেকলিস্ট পাবেন।</li></ul></div><footer class="credit">© 2026 Md. Al Noman · সর্বস্বত্ব সংরক্ষিত<br><button class="linkbtn" id="about">অ্যাপ সম্পর্কে</button></footer></div>';
 $('about').onclick=about;progLinks();updBanner();noticeBox();
 app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>modPage(b.dataset.m));
}
const WEB=/^https?:/.test(location.protocol),AUDC='__AUDCACHE__';
if(WEB&&('serviceWorker' in navigator)){navigator.serviceWorker.register('sw.js').catch(()=>{});try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}
function audioList(){const L=[];['check','final'].concat([1,2,3,4].flatMap(i=>['intro'+i,'now'+i,'end'+i])).forEach(k=>L.push('nar/'+k));for(let n=1;n<=30;n++)if(available('L',n))for(let i=1;i<=4;i++)L.push('L'+n+'p'+i);return L.map(x=>AUDIO_BASE+x+'.mp3')}
function nativeOfflineBox(){const box=document.createElement('div');box.className='rules';box.id='offbox';box.innerHTML='<b>অফলাইনে Listening-এর ভয়েস</b><p id="offst"></p><button class="btn ghost" id="offdl">সব অডিও ডাউনলোড করুন</button>';app.querySelector('.wrap').appendChild(box);
 const rel=audioList().map(u=>u.slice(AUDIO_BASE.length)),J=JSON.stringify(rel);
 const show=k=>{if(!$('offst'))return;$('offst').textContent=k>=rel.length?'✓ সব Listening অডিও এই ফোনে আছে। ইন্টারনেট ছাড়াও মানুষের মতো ভয়েসে Listening চলবে।':'ইন্টারনেট না থাকলে Listening ফোনের নিজস্ব ভয়েসে বাজে। মানুষের মতো ভয়েস অফলাইনে পেতে একবার ডাউনলোড করে রাখুন (প্রায় ১০০ MB, Wi-Fi-তে করুন)। ডাউনলোড হয়েছে: '+k+'/'+rel.length;$('offdl').hidden=k>=rel.length};
 show(NATIVE.audioCount(J));
 window.__dlProg=(d,t,f,end)=>{if(!$('offst'))return;if(!end){$('offst').textContent='ডাউনলোড হচ্ছে… '+d+'/'+t;return}$('offdl').disabled=false;show(NATIVE.audioCount(J));if(f&&$('offst'))$('offst').textContent+=' ('+f+'টি হয়নি, ইন্টারনেট চেক করে আবার চাপুন)'};
 $('offdl').onclick=()=>{$('offdl').disabled=true;$('offst').textContent='ডাউনলোড শুরু হচ্ছে…';NATIVE.audioDownload(J)};
}
async function offlineBox(){const box=document.createElement('div');box.className='rules';box.id='offbox';box.innerHTML='<b>অফলাইনে ব্যবহার</b><p id="offst">অডিও খোঁজা হচ্ছে…</p><button class="btn ghost" id="offdl">সব অডিও ডাউনলোড করুন</button>';app.querySelector('.wrap').appendChild(box);
 const L=audioList();let c;try{c=await caches.open(AUDC)}catch(e){box.remove();return}
 const has=async()=>{let k=0;for(const u of L)if(await c.match(new URL(u,location.href).href))k++;return k};
 const show=k=>{$('offst').textContent=k>=L.length?'✓ সব Listening অডিও এই ফোনে আছে। ইন্টারনেট ছাড়াই টেস্ট দিতে পারবেন।':'অ্যাপটা অফলাইনেও খোলে। Listening-এর রেকর্ড করা অডিও ইন্টারনেট ছাড়া শুনতে চাইলে একবার ডাউনলোড করে রাখুন (প্রায় ১০০ MB, Wi-Fi-তে করুন)। ডাউনলোড হয়েছে: '+k+'/'+L.length;$('offdl').hidden=k>=L.length};
 show(await has());
 $('offdl').onclick=async()=>{const b=$('offdl');b.disabled=true;let k=0,fail=0;for(const u of L){const url=new URL(u,location.href).href;if(!(await c.match(url))){try{const r=await fetch(url,{cache:'no-store'});if(r.ok)await c.put(url,r);else fail++}catch(e){fail++}}k++;if($('offst'))$('offst').textContent='ডাউনলোড হচ্ছে… '+k+'/'+L.length;else return}
  b.disabled=false;show(await has());if(fail&&$('offst'))$('offst').textContent+=' ('+fail+'টি হয়নি, ইন্টারনেট চেক করে আবার চাপুন)'};
}
function modPage(m){
 resetShell();setMod(MODN[m]);$('exit').hidden=true;view='mod';
 const best=store.get('ielts-best',{});
 app.innerHTML='<div class="wrap"><div class="crumb"><button class="btn ghost" id="bk">← সব মডিউল</button></div><h1>IELTS '+MODN[m]+'</h1><p class="lead">'+INFO[m]+'। একটা টেস্ট বেছে নিন।</p><div class="tiles">'+Array.from({length:30},(_,i)=>{const n=i+1,k=m+'-'+n,r=available(m,n);return '<button class="tile'+(r?' ready':'')+'" data-n="'+n+'"'+(r?'':' disabled style="opacity:.45;cursor:default"')+'><b>Test '+n+'</b>'+(best[k]!=null?'<span class="bd">'+fx(best[k])+'</span>':'')+'<span>'+(r?(best[k]!=null?'দেওয়া হয়েছে':'শুরু করুন'):'শীঘ্রই আসছে')+'</span></button>'}).join('')+'</div></div>';
 $('bk').onclick=home;app.querySelectorAll('.tile:not([disabled])').forEach(b=>b.onclick=()=>intro(m,+b.dataset.n));
 if(m==='L'&&WEB&&('caches' in window))offlineBox();
 else if(m==='L'&&NATIVE&&typeof NATIVE.audioDownload==='function')nativeOfflineBox();
}
const RULES={L:['আসল পরীক্ষার মতো ৪টি পার্ট, প্রতিটায় ১০টি প্রশ্ন। প্রতিটা পার্টের আগে প্রশ্ন পড়ার সময় পাবেন।','অডিও একবারই বাজবে। শুনতে শুনতে উত্তর লিখুন। হেডফোন ব্যবহার করুন।','বানান ভুল হলে উত্তর ভুল ধরা হবে। শব্দসীমা (ONE WORD / A NUMBER) মানুন।','শেষে উত্তর মেলাতে ২ মিনিট পাবেন, তারপর নিজে থেকে জমা হবে।'],R:['৩টি প্যাসেজ, ৪০টি প্রশ্ন, ৬০ মিনিট, ঠিক আসল পরীক্ষার মতো।','উপরের Passage 1, 2, 3 বাটন বা নিচের নম্বর দিয়ে যেকোনো জায়গায় যান।','"প্যাসেজ" আর "প্রশ্ন" ট্যাব দিয়ে বদলান।','সময় শেষ হলে নিজে থেকে জমা হবে।'],W:['Task 1-এ ২০ মিনিট (কমপক্ষে ১৫০ শব্দ), Task 2-এ ৪০ মিনিট (কমপক্ষে ২৫০ শব্দ)।','নিচে Task 1 / Task 2 বাটন দিয়ে বদলান। লেখা নিজে থেকে সেভ হয়।','জমা দিলে Band 8 মানের নমুনা উত্তর আর নিজে যাচাই করার চেকলিস্ট পাবেন।'],S:['পরীক্ষক প্রশ্ন বলবেন। প্রশ্ন শেষ হলে অ্যাপ নিজে থেকে শুনতে শুরু করবে, আপনি ইংরেজিতে উত্তর বলবেন।','আপনার কথা লেখা হয়ে যাবে। বলা শেষ হলে "পরের প্রশ্ন" চাপুন। প্রথমবার মাইক্রোফোনের অনুমতি চাইলে Allow দিন।','Part 2-এ ১ মিনিট প্রস্তুতি, তারপর ২ মিনিট বলা।','শেষে আপনার উত্তরের বিশ্লেষণ, নমুনা উত্তর আর দরকারি শব্দ পাবেন। কথা চেনার জন্য ইন্টারনেট চালু রাখুন।']};
function track(path,title){try{if(navigator.onLine===false)return;const i=new Image();i.src='https://alnoman-ielts.goatcounter.com/count?p='+encodeURIComponent((NATIVE?'/android':'/web')+path)+'&t='+encodeURIComponent(title||path)+'&rnd='+Math.random().toString(36).slice(2)}catch(e){}}
function intro(m,n){
 track('/'+m+'/'+n,({L:'Listening',R:'Reading',W:'Writing',S:'Speaking'}[m]||m)+' Test '+n);
 resetShell();cur.mod=m;setMod(MODN[m]+' · Test '+n);view='intro';
 app.innerHTML='<div class="wrap intro"><div class="crumb"><button class="btn ghost" id="bk">← সব টেস্ট</button></div><h1>'+MODN[m]+' · Test '+n+'</h1><div class="meta"><span>'+INFO[m]+'</span></div><h3 class="bn">নির্দেশনা</h3><ol>'+RULES[m].map(x=>'<li>'+x+'</li>').join('')+'</ol><div id="chk"></div><div class="actions" id="acts"><button class="btn" id="go">টেস্ট শুরু করুন</button></div></div>';
 $('bk').onclick=()=>modPage(m);$('go').onclick=()=>{cur.lmode=cur.lmode||'audio';const lm=cur.lmode;start(m,n);cur.lmode=lm};
 if(m==='L'||m==='S'){
  const c=$('chk');
  if(!audioPossible()){c.innerHTML=openHelp();bindHelp();if(m==='L'){cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন'}return}
  c.innerHTML='<div class="okbox"><b>সাউন্ড টেস্ট</b> (আসল পরীক্ষার মতো)। হেডফোন লাগিয়ে বাটনটা চাপুন।<div class="actions" style="margin-top:10px"><button class="btn yel" id="snd">সাউন্ড টেস্ট চালান</button></div><div id="sndq"></div></div>';
  $('snd').onclick=async()=>{$('snd').disabled=true;$('sndq').textContent='বাজছে…';const r=await speak2('nar/check',[{text:'This is a sound check. You should hear this voice clearly. If you can, you are ready to begin the test.',voice:NAR}]);$('snd').disabled=false;
   if(r!=='ok'){$('sndq').innerHTML=openHelp()+(m==='L'?'<button class="btn ghost" id="rd">পড়ে প্র্যাকটিস মোড</button>':'');bindHelp();if($('rd'))$('rd').onclick=()=>{cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন';$('rd').disabled=true};return}
   $('sndq').innerHTML='<p style="margin-top:10px">শুনতে পেয়েছেন?</p><div class="actions" style="margin-top:4px"><button class="btn" id="sy">হ্যাঁ, শুনেছি</button><button class="btn ghost" id="sn">না, শুনিনি</button></div>';
   $('sy').onclick=()=>{cur.lmode='audio';$('sndq').innerHTML='<p style="margin-top:10px;color:var(--ok);font-weight:600">ঠিক আছে, এখন টেস্ট শুরু করুন।</p>'};
   $('sn').onclick=()=>{$('sndq').innerHTML=openHelp()+(m==='L'?'<button class="btn ghost" id="rd">পড়ে প্র্যাকটিস মোড</button>':'');bindHelp();if($('rd'))$('rd').onclick=()=>{cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন';$('rd').disabled=true}}};
 }
}
window.__back=()=>{if(view==='home')return 'exit';if(view==='about'||view==='progress'||view==='mist'){home();return 'ok'}if(view==='mod'){home();return 'ok'}if(view==='intro'||view==='result'){modPage(cur.mod||'L');return 'ok'}$('exit').click();return 'ok'};

/* ---------- listening ---------- */
let curParts=[];
function listenExam(parts,n){
 const mode=cur.lmode==='read'?'read':'audio';resetShell();cur.mod='L';setMod('Listening · Test '+n);view='exam';curParts=parts;
 const K=keyMap(parts);
 app.innerHTML='<div class="paper"><div class="audio" id="aud">'+(mode==='audio'?'<button class="btn yel" id="play">অডিও শুরু করুন</button><div class="wave"><i></i><i></i><i></i><i></i></div>':'')+'<div class="st" id="ast">'+(mode==='audio'?'প্রস্তুত হলে অডিও শুরু করুন। শুরু হলে থামানো যাবে না।':'পড়ে প্র্যাকটিস মোড: প্রতিটা পার্টের স্ক্রিপ্ট পড়ে উত্তর দিন। সময় ৩০ মিনিট।')+'</div><span class="cd" id="acd"></span></div>'+
 parts.map((p,i)=>'<div class="part" id="part'+(i+1)+'"><h3>Part '+(i+1)+' · Questions '+(i*10+1)+'–'+(i*10+10)+'</h3>'+(mode==='read'?'<details><summary>Part '+(i+1)+'-এর স্ক্রিপ্ট</summary><div class="tr">'+tScript(p)+'</div></details>':'')+renderGroups(p.groups)+'</div>').join('')+'</div>';
 navNums(Array.from({length:40},(_,i)=>String(i+1)),x=>{const el=$('qb'+x);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})});
 const fin=()=>{awake(false);finishLR('L',n,parts,K)};cur.submit=fin;
 if(mode==='read'){startTimer(1800,fin);return}
 const wait=async(sec,label)=>{$('ast').textContent=label;const sk=document.createElement('button');sk.className='btn ghost';sk.textContent='প্রস্তুত';sk.style.minHeight='38px';$('aud').appendChild(sk);let left=sec;await new Promise(r=>{let iv=null;const done=()=>{clearInterval(iv);r()};sk.onclick=done;iv=setInterval(()=>{left--;const c=$('acd');if(!c||!cur.submit){done();return}c.textContent=left>0?left+'s':'';if(left<=0)done()},1000);$('acd').textContent=left+'s'});sk.remove();const c=$('acd');if(c)c.textContent=''};
 $('play').onclick=async()=>{
  $('play').remove();const aud=$('aud');stopAudio();const my=audioTok;awake(true);
  for(let i=0;i<4;i++){
   if(my!==audioTok||!cur.submit)return;const a=i*10+1,b=a+9;
   document.querySelectorAll('.part').forEach((el,k)=>el.classList.toggle('now',k===i));$('part'+(i+1)).scrollIntoView({block:'start',behavior:'smooth'});
   aud.classList.add('playing');$('ast').textContent='Part '+(i+1)+' · নির্দেশনা';
   let r=await speak2('nar/intro'+(i+1),[{text:'Part '+(i+1)+'. First, you have some time to look at questions '+a+' to '+b+'.',voice:NAR}]);
   if(r==='stopped'||my!==audioTok)return;if(r==='fail')return audioFail(fin);
   aud.classList.remove('playing');await wait(30,'প্রশ্ন '+a+'–'+b+' পড়ে নিন');if(my!==audioTok||!cur.submit)return;
   aud.classList.add('playing');await speak2('nar/now'+(i+1),[{text:'Now listen carefully and answer questions '+a+' to '+b+'.',voice:NAR}]);
   $('ast').textContent='Part '+(i+1)+' বাজছে…';
   r=await speak2('L'+n+'p'+(i+1),scriptLines(parts[i]));if(r==='stopped'||my!==audioTok)return;if(r==='fail')return audioFail(fin);
   await speak2('nar/end'+(i+1),[{text:'That is the end of Part '+(i+1)+'.',voice:NAR}]);aud.classList.remove('playing');
   if(i<3)await wait(10,'পরের পার্ট আসছে');
  }
  if(my!==audioTok||!cur.submit)return;
  await speak2('nar/final',[{text:'That is the end of the listening test. You now have two minutes to check your answers.',voice:NAR}]);
  document.querySelectorAll('.part').forEach(el=>el.classList.remove('now'));
  $('ast').textContent='অডিও শেষ। উত্তর মিলিয়ে নিতে ২ মিনিট।';startTimer(120,fin,60);
 };
}
function audioFail(fin){const a=$('aud');a.classList.remove('playing');$('ast').textContent='অডিও চলা বন্ধ হয়ে গেছে।';const d=document.createElement('div');d.innerHTML=openHelp();app.querySelector('.paper').insertBefore(d,app.querySelector('.part'));bindHelp();document.querySelectorAll('.part').forEach((el,i)=>{const dd=document.createElement('details');dd.innerHTML='<summary>Part '+(i+1)+'-এর স্ক্রিপ্ট</summary><div class="tr">'+tScript(curParts[i])+'</div>';el.insertBefore(dd,el.children[1])});startTimer(1800,fin)}
function tScript(p){const ids=[...new Set(p.script.map(x=>x.sp))];const nm=id=>{const s=(p.speakers||[]).find(x=>x.id===id);return s&&s.name?s.name:'Speaker '+id};return p.script.map(x=>'<p>'+(ids.length>1?'<b>'+esc(nm(x.sp))+':</b> ':'')+esc(x.text)+'</p>').join('')}

/* ---------- writing ---------- */
function writeExam(t,n){
 const T=t[0];resetShell();cur.mod='W';setMod('Writing · Test '+n);app.className='fixed';view='exam';
 const dk='ielts-wd-'+n;const d=store.get(dk,{t1:'',t2:''});
 app.innerHTML='<div class="tabs"><button class="on" data-t="l">প্রশ্ন</button><button data-t="r">উত্তর লিখুন</button></div><div class="split"><div class="pane l" id="pl"></div><div class="pane r" id="pr"><textarea id="wt" rows="18" spellcheck="false" aria-label="Your answer"></textarea><div class="wc" id="wc"></div></div></div>';
 let task=1;const txt={1:d.t1||'',2:d.t2||''};const tabs=app.querySelector('.tabs');const mob=()=>matchMedia('(max-width:800px)').matches;
 const show=x=>{tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===x));$('pl').classList.toggle('hide',mob()&&x!=='l');$('pr').classList.toggle('hide',mob()&&x!=='r')};
 tabs.onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.t)};
 const wcUpd=()=>{const c=wcount($('wt').value),min=task===1?150:250;$('wc').className='wc'+(c<min?' low':'');$('wc').innerHTML='<span>Task '+task+' · কমপক্ষে '+min+' শব্দ</span><span>শব্দ: <b>'+c+'</b></span>'};
 const load=x=>{txt[task]=$('wt').value;task=x;$('pl').innerHTML=taskHTML(T,x);if(x===1)drawChart(T.task1.chart);$('wt').value=txt[x];wcUpd();for(const b of $('nums').children)b.classList.toggle('cur',b.dataset.n==='Task '+x);if(mob())show('l')};
 $('wt').addEventListener('input',()=>{txt[task]=$('wt').value;wcUpd();store.set(dk,{t1:txt[1],t2:txt[2]})});
 navNums(['Task 1','Task 2'],x=>load(x==='Task 1'?1:2));
 $('wt').value=txt[1];load(1);
 const fin=()=>{txt[task]=$('wt').value;finishW(T,n,txt[1],txt[2])};cur.submit=fin;startTimer(3600,fin,600);
}
function taskHTML(T,x){const P=x===1?T.task1.prompt:T.task2.prompt;return '<h3>Writing Task '+x+'</h3><p class="note">'+(x===1?'প্রস্তাবিত সময় ২০ মিনিট · কমপক্ষে ১৫০ শব্দ':'প্রস্তাবিত সময় ৪০ মিনিট · কমপক্ষে ২৫০ শব্দ')+'</p>'+String(P).split(/\n+/).map(p=>'<p style="font-size:16px">'+esc(p)+'</p>').join('')+(x===1?'<p style="text-align:center;font-weight:600;font-size:15px">'+esc(T.task1.chart.title)+'</p>'+chartBlock(T.task1.chart)+'<p style="font-size:16px">Write at least 150 words.</p>':'<p style="font-size:16px">Write at least 250 words.</p>')}
const CK1=['শুরুতে প্রশ্নটা নিজের ভাষায় লিখেছেন (paraphrase), হুবহু কপি করেননি।','একটা স্পষ্ট overview আছে: সবচেয়ে বড় প্রবণতা বা তুলনা দুই লাইনে।','মূল সংখ্যা আর তুলনা দিয়েছেন, সব সংখ্যা লেখেননি।','নিজের মতামত দেননি (Task 1-এ মতামত দেওয়া নিষেধ)।','১৫০ শব্দের বেশি, আর সংখ্যা চার্টের সাথে মেলে।'];
const CK2=['প্রশ্নের প্রতিটা অংশের উত্তর দিয়েছেন (যেমন both views + your opinion)।','ভূমিকাতেই আপনার অবস্থান স্পষ্ট।','প্রতিটা body paragraph-এ একটা মূল ধারণা, তার ব্যাখ্যা আর উদাহরণ আছে।','However, In addition, As a result এর মতো linking words সঠিকভাবে ব্যবহার করেছেন, বেশি নয়।','উপসংহারে মতামত আবার বলেছেন, নতুন যুক্তি আনেননি।','২৫০ শব্দের বেশি লিখেছেন।'];
function checklist(items,key){const saved=store.get(key,{});return '<div class="optlist">'+items.map((t,i)=>'<label class="opt"><input type="checkbox" data-ck="'+key+'" data-i="'+i+'"'+(saved[i]?' checked':'')+'><span class="bn">'+t+'</span></label>').join('')+'</div>'}
function bindChecks(){app.querySelectorAll('[data-ck]').forEach(c=>c.onchange=()=>{const k=c.dataset.ck;const s=store.get(k,{});s[c.dataset.i]=c.checked;store.set(k,s)})}
function finishW(T,n,t1,t2){
 stopTimer();cur={mod:'W'};app.className='';setMod('Writing · Test '+n);$('exit').hidden=true;$('nav').hidden=true;view='result';if(cro)cro.disconnect();
 const n1=wcount(t1),n2=wcount(t2);addHist('W',n,null,'Task 1: '+n1+' শব্দ, Task 2: '+n2+' শব্দ');
 const para=s=>String(s||'').split(/\n+/).map(p=>'<p>'+esc(p)+'</p>').join('');
 app.innerHTML='<div class="res"><h2>Writing জমা হয়েছে</h2><p class="lead">Task 1: '+n1+' শব্দ'+(n1<150?' (১৫০-এর কম, ব্যান্ড কাটা যাবে)':'')+' · Task 2: '+n2+' শব্দ'+(n2<250?' (২৫০-এর কম, ব্যান্ড কাটা যাবে)':'')+'</p>'+
 '<div class="rules"><b>স্বয়ংক্রিয় বিশ্লেষণ</b><p class="note">এটি গঠন, শব্দসংখ্যা, সংযোজক শব্দ আর শব্দের পুনরাবৃত্তি দেখে পরামর্শ দেয়। ব্যাকরণ বা যুক্তির মান বিচার করতে পারে না, তাই নিচের চেকলিস্ট আর নমুনা উত্তরের সাথেও মিলিয়ে নিন।</p><h4>Task 1</h4>'+wfb(t1,1)+'<h4>Task 2</h4>'+wfb(t2,2)+'</div>'+'<h3 class="bn">Task 1: নিজে যাচাই করুন</h3>'+checklist(CK1,'ck1-'+n)+'<details open><summary>Task 1-এর নমুনা উত্তর (Band 8)</summary><div class="tr">'+para(T.task1.model)+'</div></details>'+
 '<h3 class="bn" style="margin-top:24px">Task 2: নিজে যাচাই করুন</h3>'+checklist(CK2,'ck2-'+n)+'<details open><summary>Task 2-এর নমুনা উত্তর (Band 8)</summary><div class="tr">'+para(T.task2.model)+'</div></details>'+
 (T.vocab&&T.vocab.length?'<h3 class="bn" style="margin-top:24px">দরকারি শব্দ ও বাক্যাংশ</h3><div class="optlist">'+T.vocab.map(v=>'<div>'+esc(v)+'</div>').join('')+'</div>':'')+
 '<details><summary>আপনার লেখা</summary><div class="tr"><p><b>Task 1</b></p><p style="white-space:pre-wrap">'+esc(t1)+'</p><p><b>Task 2</b></p><p style="white-space:pre-wrap">'+esc(t2)+'</p></div></details>'+
 '<p class="note" style="margin-top:14px">আপনার লেখা থেকে ব্যান্ড জানতে চাইলে কপি করে কোনো শিক্ষক বা Claude-কে দেখাতে পারেন।</p><div class="actions"><button class="btn ghost" id="cp">লেখা কপি করুন</button><button class="btn ghost" id="nw">নতুন করে লিখুন</button><button class="btn ghost" id="all">সব টেস্ট</button></div></div>';
 bindChecks();$('all').onclick=()=>modPage('W');$('nw').onclick=()=>{store.set('ielts-wd-'+n,{t1:'',t2:''});intro('W',n)};
 $('cp').onclick=()=>{const t='Task 1:\n'+t1+'\n\nTask 2:\n'+t2;const ok=()=>$('cp').textContent='কপি হয়েছে';try{navigator.clipboard.writeText(t).then(ok).catch(()=>fallbackCopy(t,ok))}catch(e){fallbackCopy(t,ok)}};app.scrollTop=0;
}
function fallbackCopy(t,ok){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}a.remove()}

/* ---------- speaking ---------- */
function speakExam(t,n){
 const T=t[0];resetShell();cur.mod='S';setMod('Speaking · Test '+n);view='exam';
 const SP=[];T.part1.forEach((tp,k)=>(tp.qs||[]).forEach((q,j)=>SP.push({p:1,q:String(q),intro:j===0?(k===0?"Good morning. My name is Emma and I'll be your examiner today. In this first part, I'd like to ask you some questions about yourself. Let's talk about "+tp.topic+'.':"Now let's talk about "+tp.topic+'.'):''})));
 SP.push({p:2,q:String(T.part2.cue),pts:(T.part2.points||[]).map(String),end:String(T.part2.end||''),intro:"Now, I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you're going to say. You can make some notes if you wish."});
 if(T.part2.followup)SP.push({p:2,q:String(T.part2.followup),intro:''});
 T.part3.forEach((q,j)=>SP.push({p:3,q:String(q),intro:j===0?"We've been talking about "+String(T.part2.cue).replace(/^Describe\s*/i,'').replace(/\.$/,'')+". I'd like to discuss with you one or two more general questions related to this.":''}));
 const A=SP.map(()=>''),N={notes:''};let i=0;sttDur=SP.map(()=>0);RECS=[];
 navNums(SP.map((_,k)=>String(k+1)),()=>{});$('submit').hidden=true;awake(true);
 const step=()=>{
  stopTimer();stopAudio();const s=SP[i];
  [...$('nums').children].forEach((b,k)=>{b.classList.toggle('cur',k===i);b.classList.toggle('done',A[k].trim()!=='')});
  const cue=s.p===2&&s.pts;
  let html='<div class="sp"><p class="note">Part '+s.p+' · প্রশ্ন '+(i+1)+'/'+SP.length+'</p><div class="exam"><div class="av"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg></div><div><div class="pl">পরীক্ষক</div><div class="qt">'+esc(cue?'Here is your topic.':s.q)+'</div></div></div>';
  if(cue)html+='<div class="cue"><b>'+esc(s.q)+'</b><p style="margin:6px 0 0">You should say:</p><ul>'+s.pts.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p style="margin:0">'+esc(s.end)+'</p></div><div id="ph" class="phase">প্রস্তুতির সময়: ১ মিনিট। নোট লিখুন।</div><textarea id="notes" rows="3" style="margin-top:10px" placeholder="নোট (ঐচ্ছিক)"></textarea>';
  const recM=sMode()==='rec'&&RECOK,canMic=recM||sttOK();
  html+='<div class="smode">'+(RECOK&&sttOK()?'<div class="seg"><button data-sm="text" class="'+(recM?'':'on')+'">✍ কথা থেকে লেখা</button><button data-sm="rec" class="'+(recM?'on':'')+'">🎙 রেকর্ড করে শুনুন</button></div>':'')+(!recM&&sttOK()?'<label class="acc">উচ্চারণ <select id="acc"><option value="en-IN">দক্ষিণ এশীয় (বাংলাদেশ/ভারত)</option><option value="en-GB">ব্রিটিশ</option><option value="en-US">আমেরিকান</option></select></label>':'')+'</div>'+
  (recM?'<p class="note smh">এই মোডে আপনার কণ্ঠ রেকর্ড হবে, লেখা হবে না। রেকর্ড থামিয়ে শুনে নিজের উচ্চারণ ও সাবলীলতা যাচাই করুন। চাইলে নিচে উত্তর টাইপ করতে পারেন।</p>':(sttOK()?'<p class="note smh">ফোন কথা শুনে লিখবে। <b>কোনো শব্দ ভুল লিখলে নিচের বক্সে চাপ দিয়ে নিজে ঠিক করে দিন</b>, মূল্যায়ন এই লেখা দেখেই হবে। ভালো ফল পেতে ফোন মুখের কাছে রেখে শান্ত জায়গায় একটু ধীরে বলুন। এরপরও ভুল বেশি হলে বক্সে চাপ দিয়ে কীবোর্ডের 🎤 মাইক বাটনে বলুন, ওটা সাধারণত আরও ভালো লেখে।</p>':''));
  html+='<div class="tools">'+(canMic?'<button class="btn mic" id="mic">'+(recM?'🎙 রেকর্ড শুরু করুন':'বলা শুরু করুন')+'</button>':'')+'<button class="btn ghost" id="rep">প্রশ্ন আবার শুনুন</button></div><div class="partial" id="partial"></div><div id="recs" class="recs"></div><textarea id="ans" rows="'+(cue?7:4)+'" placeholder="'+(recM?'(ঐচ্ছিক) উত্তর টাইপ করুন':sttOK()?'আপনি যা বলবেন তা এখানে লেখা হবে। ভুল হলে চাপ দিয়ে ঠিক করুন।':'উত্তর জোরে বলুন এবং এখানে লিখুন (English)')+'"></textarea><div class="wc"><span id="micst">'+(sttOK()?'':'কিবোর্ডের মাইক দিয়েও লিখতে পারেন')+'</span><span>শব্দ: <b id="wn">0</b></span></div><div class="actions"><button class="btn" id="nx">'+(i<SP.length-1?'পরের প্রশ্ন':'পরীক্ষা শেষ করুন')+'</button>'+(i<SP.length-1?'<button class="btn ghost" id="endS">এখানেই শেষ করুন</button>':'')+'</div></div>';
  app.innerHTML=html;app.scrollTop=0;
  const ta=$('ans');ta.value=A[i];$('wn').textContent=wcount(ta.value);
  ta.addEventListener('input',()=>{A[i]=ta.value;$('wn').textContent=wcount(ta.value);$('nums').children[i].classList.toggle('done',ta.value.trim()!=='')});
  if($('notes')){$('notes').value=N.notes;$('notes').oninput=e=>N.notes=e.target.value}
  const qline=cue?s.q+'. You should say: '+s.pts.join('; ')+'; '+s.end:s.q;
  const lines=[];if(s.intro)lines.push({text:s.intro,voice:'airy'});lines.push({text:qline,voice:'airy'});
  $('rep').onclick=()=>{stopDict();stopAudio();say([{text:qline,voice:'airy'}])};
  if($('mic'))$('mic').onclick=()=>{if(sttOn||recOn)stopDict();else capture(ta,i)};
  recIdx=i;showRecs();
  app.querySelectorAll('[data-sm]').forEach(b=>b.onclick=()=>{stopDict();store.set('ielts-smode',b.dataset.sm);A[i]=ta.value;step()});
  if($('acc')){$('acc').value=sttLang();$('acc').onchange=e=>{store.set('ielts-sttlang',e.target.value);if(sttOn){stopDict();setTimeout(()=>sttStart(ta,i),500)}}}
  const endNow=()=>{A[i]=ta.value;stopAudio();stopDict();setTimeout(()=>{A[i]=ta.value;finishS(T,SP,A,n,sttDur.slice())},sttOn?700:0)};
  const twoTap=(btn,lbl)=>()=>{if(!btn.dataset.c){btn.dataset.c=1;btn.textContent='নিশ্চিত? আবার চাপুন';setTimeout(()=>{if(btn.isConnected){delete btn.dataset.c;btn.textContent=lbl}},4000);return}delete btn.dataset.c;btn.textContent=lbl;endNow()};
  const es=$('endS');if(es)es.onclick=twoTap(es,'এখানেই শেষ করুন');
  const sb=$('submit');if(sb){sb.hidden=false;sb.textContent='জমা দিন';delete sb.dataset.c;cur.submit=twoTap(sb,'জমা দিন')}
  $('nx').onclick=()=>{A[i]=ta.value;stopAudio();stopDict();setTimeout(()=>{A[i]=ta.value;if(i<SP.length-1){i++;step()}else finishS(T,SP,A,n,sttDur.slice())},sttOn?700:0)};
  const me=i;
  if(cue){const talk=()=>{if(i!==me)return;$('ph').textContent='এখন বলুন: ১ থেকে ২ মিনিট';say([{text:'All right? Remember, you have one to two minutes for this, so don\'t worry if I stop you. Please start speaking now.',voice:'airy'}]).then(()=>{if(i===me)capture(ta,me)});startTimer(120,()=>{if(i!==me)return;stopDict();$('ph').textContent='সময় শেষ। পরের প্রশ্নে যান।';say([{text:'Thank you.',voice:'airy'}])},30)};
   say(lines).then(()=>{if(i===me)startTimer(60,talk,15)})}
  else say(lines).then(r=>{if(i===me&&r!=='stopped')capture(ta,me)});
 };
 step();
}
const CKS=['প্রতিটা Part 1 উত্তরে ২–৪টা বাক্য বলেছি, শুধু Yes/No নয়।','Part 2-এ পুরো ২ মিনিট থামা ছাড়া বলেছি এবং cue card-এর সব পয়েন্ট ধরেছি।','Part 3-এ কারণ আর উদাহরণ দিয়ে উত্তর বড় করেছি।','একই শব্দ বারবার না বলে প্রতিশব্দ ব্যবহার করেছি।','অতীত, বর্তমান, ভবিষ্যৎ, সব কালেই ঠিক ক্রিয়া ব্যবহার করেছি।'];
const LINKS=['however','although','though','moreover','furthermore','in addition','also','for example','for instance','such as','on the other hand','whereas','while','because','since','so','therefore','as a result','that is why','first','firstly','secondly','finally','in my opinion','personally','i think','i believe','to be honest','actually','overall','in general','especially','apart from','unless','even though','instead','what i mean is','in other words'];
const FILL=['um','uh','erm','er','hmm','umm','uhh'];
const STOP=new Set('i me my we our you your he she it they them their a an the and or but so to of in on at for with is am are was were be been being have has had do does did not no yes this that these those there here very really just like can could would will shall should may might also about from as by if then than when what which who how because think know get got go going one some lot lots thing things people well quite much more most many make made want good'.split(' '));
const words=t=>(String(t).toLowerCase().match(/[a-z']+/g)||[]);
function analyse(SP,A,D){
 const all=A.join(' ');const w=words(all);const total=w.length;
 const fill=w.filter(x=>FILL.includes(x)).length;
 const low=' '+all.toLowerCase().replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ')+' ';
 const usedL=LINKS.filter(l=>low.includes(' '+l+' '));
 const uniq=new Set(w.filter(x=>!STOP.has(x)));
 const longW=[...new Set(w.filter(x=>x.length>=8))];
 const cnt={};w.filter(x=>!STOP.has(x)&&x.length>3).forEach(x=>cnt[x]=(cnt[x]||0)+1);
 const rep=Object.entries(cnt).filter(e=>e[1]>=4).sort((a,b)=>b[1]-a[1]).slice(0,4);
 const p2=SP.findIndex(x=>x.pts);const p2w=p2>=0?words(A[p2]).length:0;const p2s=p2>=0?Math.round((D[p2]||0)/1000):0;
 let sw=0,sm=0;A.forEach((a,k)=>{if((D[k]||0)>8000){sw+=words(a).length;sm+=D[k]}});const wpm=sm>0?Math.round(sw/(sm/60000)):null;
 const short1=SP.map((x,k)=>x.p===1&&words(A[k]).length<20?k:-1).filter(k=>k>=0).length;
 const short3=SP.map((x,k)=>x.p===3&&words(A[k]).length<35?k:-1).filter(k=>k>=0).length;
 const n1=SP.filter(x=>x.p===1).length,n3=SP.filter(x=>x.p===3).length;
 const tips=[];
 if(total<30)tips.push('খুব কম কথা রেকর্ড হয়েছে। মাইক চালু ছিল কিনা দেখুন, আর প্রতিটা প্রশ্নে কয়েক বাক্য বলুন।');
 if(short1>n1/2)tips.push('Part 1-এর বেশিরভাগ উত্তর ছোট। উত্তর + কারণ + একটা উদাহরণ, এই তিন ধাপে ২–৪ বাক্য বলুন।');
 if(p2>=0&&(p2w<150||(p2s&&p2s<90)))tips.push('Part 2 ছোট হয়েছে ('+p2w+' শব্দ'+(p2s?', প্রায় '+p2s+' সেকেন্ড':'')+')। ১ মিনিটের প্রস্তুতিতে প্রতিটা পয়েন্টে দুটো করে কথা লিখে নিন, যাতে পুরো ২ মিনিট বলতে পারেন (প্রায় ২০০–২৮০ শব্দ)।');
 if(short3>n3/2)tips.push('Part 3-এর উত্তর আরও বিস্তারিত হওয়া দরকার। মতামত দিন, কারণ ব্যাখ্যা করুন, তারপর একটা উদাহরণ বা উল্টো দিক বলুন।');
 if(wpm&&wpm<100)tips.push('কথার গতি একটু ধীর (মিনিটে প্রায় '+wpm+' শব্দ)। স্বাভাবিক সাবলীল গতি সাধারণত মিনিটে ১২০–১৬০ শব্দ। প্রতিদিন জোরে পড়ার অনুশীলন করুন।');
 if(wpm&&wpm>190)tips.push('আপনি খুব দ্রুত বলছেন (মিনিটে প্রায় '+wpm+' শব্দ)। একটু ধীরে বললে উচ্চারণ পরিষ্কার হবে।');
 if(usedL.length<5&&total>60)tips.push('linking words কম ব্যবহার হয়েছে। However, For example, On the other hand, That\'s why-এর মতো শব্দ যোগ করলে Coherence-এ নম্বর বাড়ে।');
 if(rep.length)tips.push('কিছু শব্দ বারবার এসেছে: '+rep.map(e=>e[0]+' ('+e[1]+' বার)').join(', ')+'। প্রতিশব্দ ব্যবহারের চেষ্টা করুন।');
 if(fill>4)tips.push('"um / uh" অনেকবার এসেছে ('+fill+' বার)। ভাবার সময় "Well, let me think…" বা "That\'s an interesting question" বলুন।');
 if(longW.length<8&&total>100)tips.push('শব্দভান্ডার আরও বৈচিত্র্যময় করুন। টপিক অনুযায়ী নিচের দরকারি শব্দগুলো অনুশীলন করুন।');
 if(!tips.length)tips.push('ভালো হয়েছে! উত্তরের দৈর্ঘ্য, গতি আর linking words ঠিক আছে। এখন নমুনা উত্তরের সাথে মিলিয়ে আরও সমৃদ্ধ শব্দ যোগ করুন।');
 const box=(l,v)=>'<div>'+l+'<b>'+v+'</b></div>';
 return '<div class="crit">'+box('মোট শব্দ',total)+box('Part 2 শব্দ',p2w)+(p2s?box('Part 2 সময়',Math.floor(p2s/60)+':'+String(p2s%60).padStart(2,'0')):'')+(wpm?box('গতি (শব্দ/মিনিট)',wpm):'')+box('linking words',usedL.length)+box('ভিন্ন শব্দ',uniq.size)+'</div>'+
  (usedL.length?'<p class="note">যে linking words বলেছেন: '+usedL.map(esc).join(', ')+'</p>':'')+
  (longW.length?'<p class="note">লম্বা/উন্নত শব্দ: '+longW.slice(0,15).map(esc).join(', ')+'</p>':'')+
  '<h3 class="bn">কী উন্নত করবেন</h3><ul class="fb">'+tips.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><p class="note">এই মূল্যায়ন অ্যাপ নিজে করে, শুধু দৈর্ঘ্য, গতি আর শব্দ দেখে। উচ্চারণ বা ব্যাকরণের নির্ভুলতা এটা যাচাই করতে পারে না। ফোনের কথা-থেকে-লেখা মাঝে মাঝে শব্দ ভুল শোনে; লেখায় ভুল দেখলে সেটা সবসময় আপনার ভুল নয়।</p>';
}
function sBand(SP,A,D){
 const all=A.join(' '),w=words(all),total=w.length;if(total<20)return null;
 const low=' '+all.toLowerCase().replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ')+' ',has=x=>low.split(' '+x+' ').length-1;
 const avg=p=>{const k=SP.map((x,i)=>x.p===p?words(A[i]).length:-1).filter(v=>v>=0);return k.length?k.reduce((a,b)=>a+b,0)/k.length:0};
 const p1=avg(1),p3=avg(3),p2i=SP.findIndex(x=>x.pts),p2=p2i>=0?words(A[p2i]).length:0;
 const lk=LINKS.filter(l=>low.includes(' '+l+' ')).length,fr=w.filter(x=>FILL.includes(x)).length/total;
 let sw=0,sm=0;A.forEach((a,k)=>{if((D[k]||0)>8000){sw+=words(a).length;sm+=D[k]}});const wpm=sm>0?sw/(sm/60000):null;
 let fc=4+(p1>=35?1:p1>=20?.5:0)+(p3>=60?1:p3>=35?.5:0)+(p2>=200?1:p2>=130?.5:0)+(lk>=10?1.5:lk>=6?1:lk>=3?.5:0)-(fr>.05?1:fr>.02?.5:0);
 if(wpm){if(wpm<80)fc-=1;else if(wpm<100)fc-=.5;else if(wpm<=175&&fc>=7.5)fc+=.5}
 const cw=w.filter(x=>!STOP.has(x)),U=new Set(cw).size,LW=new Set(w.filter(x=>x.length>=8)).size;
 const cnt={};cw.filter(x=>x.length>3).forEach(x=>cnt[x]=(cnt[x]||0)+1);const rp=Object.values(cnt).filter(v=>v>=Math.max(4,total/80)).length;
 let lr=4+(U>=220?2:U>=140?1.5:U>=80?1:U>=40?.5:0)+(LW>=30?1.5:LW>=18?1:LW>=8?.5:0)+(cw.length>150&&U/cw.length>.55?.5:0)-(rp>=3?.5:0);
 const cm=['because','although','though','which','who','whose','whom','if','unless','when','while','whereas','since','whether','where','even though','so that','in order to'].filter(x=>has(x)).length;
 const tv=[/ (was|were|did|had) |\b[a-z]{3,}ed /.test(low),/ (will|'ll|going to) /.test(low),/ (have|has|had|'ve) (been|[a-z]+ed|[a-z]+en|done|made|seen|gone|got) /.test(low),/ (would|could|might) /.test(low),/ (is|are|was|were|been|be) [a-z]+(ed|en) /.test(low)].filter(Boolean).length;
 let gr=4.5+(cm>=8?2:cm>=6?1.5:cm>=4?1:cm>=2?.5:0)+tv*.4+(total>350?.5:0);
 const c=x=>Math.max(3,Math.min(9,Math.round(x)));fc=c(fc);lr=c(lr);gr=Math.min(8,c(gr));
 let pr=c((fc+lr+gr)/3);const cap=total<60?3:total<150?5:9;fc=Math.min(fc,cap);lr=Math.min(lr,cap);gr=Math.min(gr,cap);pr=Math.min(pr,cap);
 const m=(fc+lr+gr+pr)/4,f=Math.floor(m),r=m-f,ov=r<.25?f:r<.75?f+.5:f+1;
 return{ov,fc,lr,gr,pr,total};
}
function sBandHtml(b){
 if(!b)return '<div class="sband none"><b>ব্যান্ড দেওয়া যায়নি</b><p>খুব কম লেখা পাওয়া গেছে। ব্যান্ড পেতে "কথা থেকে লেখা" মোডে উত্তর দিন, অথবা রেকর্ড মোডে থাকলে নিচের বক্সে উত্তর টাইপ করুন।</p></div>';
 const r=(l,v)=>'<div><span>'+l+'</span><b>'+v+'</b></div>';
 return '<div class="sband"><div class="big"><span>আনুমানিক ব্যান্ড</span><b>'+b.ov.toFixed(1)+'</b></div><div class="parts">'+r('Fluency & Coherence',b.fc)+r('Lexical Resource',b.lr)+r('Grammar',b.gr)+r('Pronunciation*',b.pr)+'</div><p class="note">এটা অ্যাপের আনুমানিক হিসাব: উত্তরের দৈর্ঘ্য, linking words, শব্দভান্ডার আর বাক্যের গঠন দেখে। *উচ্চারণ অ্যাপ মাপতে পারে না, তাই বাকি তিনটার গড় ধরা হয়েছে। আসল পরীক্ষায় ±১ ব্যান্ড কম-বেশি হতে পারে।</p></div>';
}
function finishS(T,SP,A,n,D){
 D=D||SP.map(()=>0);stopTimer();stopAudio();stopDict();awake(false);$('submit').hidden=false;cur={mod:'S'};setMod('Speaking · Test '+n);$('exit').hidden=true;$('nav').hidden=true;view='result';
 const SB=sBand(SP,A,D);addHist('S',n,SB?SB.ov:null,words(A.join(' ')).length+' শব্দ বলেছেন');
 const para=s=>String(s||'').split(/\n+/).map(p=>'<p>'+esc(p)+'</p>').join('');
 app.innerHTML='<div class="res"><h2>Speaking শেষ</h2><p class="lead">আপনার উত্তরের বিশ্লেষণ, তারপর নমুনা উত্তর।</p>'+(A.filter(a=>a.trim()).length<SP.length?'<p class="note">'+SP.length+'টা প্রশ্নের মধ্যে '+A.filter(a=>a.trim()).length+'টার উত্তর দিয়েছেন। বাকিগুলো ফাঁকা ধরে ব্যান্ড হিসাব হয়েছে, তাই পুরো পরীক্ষা দিলে ব্যান্ড বেশি আসতে পারে।</p>':'')+sBandHtml(SB)+analyse(SP,A,D)+
 '<h3 class="bn" style="margin-top:22px">নিজে যাচাই করুন</h3>'+checklist(CKS,'cks-'+n)+
 '<details open><summary>Part 2-এর নমুনা উত্তর (Band 8)</summary><div class="tr">'+para(T.part2.model)+'</div></details>'+
 (T.part3model&&T.part3model.length?'<details><summary>Part 3-এর নমুনা উত্তর</summary><div class="tr">'+T.part3model.map((x,k)=>'<p><b>'+esc(T.part3[k]||'')+'</b></p><p>'+esc(x)+'</p>').join('')+'</div></details>':'')+
 (T.vocab&&T.vocab.length?'<h3 class="bn" style="margin-top:22px">এই টপিকের দরকারি শব্দ</h3><div class="optlist">'+T.vocab.map(v=>'<div>'+esc(v)+'</div>').join('')+'</div>':'')+
 (RECS.some(x=>x&&x.length)?'<h3 class="bn" style="margin-top:22px">আপনার রেকর্ডিং</h3><p class="note">নিজের উত্তর শুনে দেখুন: উচ্চারণ পরিষ্কার কিনা, বেশি থামছেন কিনা, "um/uh" কতবার বলছেন। রেকর্ডিং অ্যাপ বন্ধ করলে মুছে যাবে।</p>'+SP.map((s,k)=>(RECS[k]||[]).length?'<div class="recq"><b>'+esc(s.q)+'</b>'+RECS[k].map(r=>'<audio controls preload="metadata" src="'+r.url+'"></audio>').join('')+'</div>':'').join(''):'')+
 '<details><summary>আপনার উত্তরগুলো</summary><div class="tr" style="white-space:pre-wrap">'+esc(SP.map((s,k)=>s.q+'\n→ '+(A[k].trim()||'—')).join('\n\n'))+'</div></details><div class="actions"><button class="btn" id="ag">আবার দিন</button><button class="btn ghost" id="cp">উত্তর কপি করুন</button><button class="btn ghost" id="all">সব টেস্ট</button></div></div>';
 bindChecks();$('all').onclick=()=>modPage('S');$('ag').onclick=()=>intro('S',n);
 $('cp').onclick=()=>{const t=SP.map((s,k)=>'Q: '+s.q+'\nA: '+(A[k].trim()||'-')).join('\n\n');const ok=()=>$('cp').textContent='কপি হয়েছে';try{navigator.clipboard.writeText(t).then(ok).catch(()=>fallbackCopy(t,ok))}catch(e){fallbackCopy(t,ok)}};app.scrollTop=0;
}
home();
track('/open','App open');
