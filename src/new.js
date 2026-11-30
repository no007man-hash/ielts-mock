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
const VOICES=['buttery','airy','rounded','glassy'];
let audioTok=0,uid=0;const pend={};
window.__ttsDone=(id,ok)=>{const f=pend[id];if(f){delete pend[id];f(ok)}};
function stopAudio(){audioTok++;try{NATIVE&&NATIVE.stop()}catch(e){}for(const k in pend){const f=pend[k];delete pend[k];f(false)}try{hasSynth()&&speechSynthesis.cancel()}catch(e){}}
async function nativeReady(){for(let i=0;i<30;i++){const s=NATIVE.status();if(s===1)return true;if(s===-1)return false;await sleep(200)}return false}
async function say(lines){
 const my=audioTok;
 if(NATIVE){if(!(await nativeReady()))return 'fail';
  for(const l of lines){if(my!==audioTok)return 'stopped';const id='u'+(++uid);const ok=await new Promise(res=>{pend[id]=res;try{NATIVE.speak(l.text,Math.max(0,VOICES.indexOf(l.voice)),id)}catch(e){res(false)}});if(my!==audioTok)return 'stopped';if(!ok)return 'fail'}
  return 'ok'}
 if(!hasSynth())return 'fail';
 return new Promise(res=>{try{speechSynthesis.cancel();const vs=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang));let started=false,done=false;const fin=v=>{if(!done){done=true;clearTimeout(to);res(v)}};const to=setTimeout(()=>{if(!started){speechSynthesis.cancel();fin('fail')}},5000);
  lines.forEach((l,i)=>{const u=new SpeechSynthesisUtterance(l.text);u.lang='en-GB';u.rate=.95;const k=Math.max(0,VOICES.indexOf(l.voice));if(vs.length)u.voice=vs[k%vs.length];u.pitch=[1,1.2,.85,1.05][k];u.onstart=()=>{started=true;clearTimeout(to)};if(i===lines.length-1)u.onend=()=>fin(my!==audioTok?'stopped':'ok');u.onerror=ev=>fin(ev.error==='interrupted'||ev.error==='canceled'||my!==audioTok?'stopped':'fail');speechSynthesis.speak(u)})}catch(e){res('fail')}});
}
function scriptLines(part){const ids=[...new Set(part.script.map(x=>x.sp))];return part.script.map(x=>({text:x.text,voice:VOICES[ids.indexOf(x.sp)%3]}))}
const NAR='glassy';
function awake(on){try{NATIVE&&NATIVE.keepAwake(on)}catch(e){}}
function openHelp(){return '<div class="warnbox"><b>শব্দ শুনতে পাচ্ছেন না?</b><ol><li>ফোনের সাইলেন্ট মোড বন্ধ করে মিডিয়া ভলিউম বাড়ান।</li><li>ফোনের Settings → Text-to-speech (টেক্সট টু স্পিচ) এ যান, ইঞ্জিন হিসেবে Google Speech Services বেছে নিন, আর English (UK বা US) ভয়েস ডাউনলোড করুন।</li><li>অ্যাপটা বন্ধ করে আবার খুলুন।</li></ol>'+(NATIVE?'<button class="btn ghost" id="tset" style="margin-top:8px">ভয়েস সেটিংস খুলুন</button>':'')+'</div>'}
function bindHelp(){const b=$('tset');if(b)b.onclick=()=>{try{NATIVE.openSettings()}catch(e){}}}
function stopDict(){}

/* ---------- home & module pages ---------- */
const IC={L:'<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',R:'<path d="M2 5h7a3 3 0 013 3v12a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v12a2 2 0 012-2h8z"/>',W:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',S:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0014 0M12 17v4"/>'};
const svgI=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+IC[k]+'</svg>';
const INFO={L:'৪ পার্ট · ৪০ প্রশ্ন · প্রায় ৩০ মিনিট',R:'৩ প্যাসেজ · ৪০ প্রশ্ন · ৬০ মিনিট',W:'Task 1 + Task 2 · ৬০ মিনিট',S:'৩ পার্ট · ১১–১৪ মিনিট'};
const cnt=m=>Object.keys(TESTS[m]||{}).length;
let view='home';
function home(){
 resetShell();setMod('');view='home';
 const h=store.get('ielts-hist',[]);
 app.innerHTML='<div class="wrap home"><h1 class="bn">IELTS মক টেস্ট</h1><p class="lead">Cambridge IELTS-এর ফরম্যাটে পূর্ণ মক টেস্ট। আসল কম্পিউটার-ভিত্তিক পরীক্ষার মতো টাইমার, প্রশ্ন নেভিগেটর আর অটো মার্কিং। ইন্টারনেট ছাড়াই চলে।</p><div class="cards">'+
 'LRWS'.split('').map(k=>'<button class="card" data-m="'+k+'"><div class="ic">'+svgI(k)+'</div><h3>'+MODN[k]+'</h3><span>'+INFO[k]+'</span><b class="go">'+cnt(k)+'টি টেস্ট →</b></button>').join('')+
 '</div><h2 class="bn">আপনার আগের ফলাফল</h2><div class="hist">'+(h.length?h.slice(0,15).map(x=>'<div class="row"><div><b>'+esc(MODN[x.m]||x.m)+' · Test '+esc(x.n)+'</b> <span class="note">'+esc(x.detail||'')+'</span></div><div class="d note">'+esc(new Date(x.d).toLocaleString('bn-BD',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}))+'</div><div class="band">'+esc(x.band==null?'–':fx(x.band))+'</div></div>').join(''):'<div class="empty">এখনো কোনো টেস্ট দেননি। প্রথম টেস্টের পর ব্যান্ড এখানে জমা থাকবে।</div>')+
 '</div><div class="rules"><b>মনে রাখুন</b><ul><li>প্রশ্নগুলো Cambridge-এর ফরম্যাট আর কঠিনতা মেনে লেখা নতুন টেস্ট, বইয়ের প্রশ্ন নয়।</li><li>Listening ও Reading-এর ব্যান্ড ৪০ প্রশ্নের প্রচলিত রূপান্তর তালিকা থেকে আনুমানিক।</li><li>Writing ও Speaking-এ নমুনা উত্তর আর নিজে যাচাই করার চেকলিস্ট পাবেন।</li></ul></div></div>';
 app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>modPage(b.dataset.m));
}
function modPage(m){
 resetShell();setMod(MODN[m]);$('exit').hidden=true;view='mod';
 const best=store.get('ielts-best',{});
 app.innerHTML='<div class="wrap"><div class="crumb"><button class="btn ghost" id="bk">← সব মডিউল</button></div><h1>IELTS '+MODN[m]+'</h1><p class="lead">'+INFO[m]+'। একটা টেস্ট বেছে নিন।</p><div class="tiles">'+Array.from({length:30},(_,i)=>{const n=i+1,k=m+'-'+n,r=available(m,n);return '<button class="tile'+(r?' ready':'')+'" data-n="'+n+'"'+(r?'':' disabled style="opacity:.45;cursor:default"')+'><b>Test '+n+'</b>'+(best[k]!=null?'<span class="bd">'+fx(best[k])+'</span>':'')+'<span>'+(r?(best[k]!=null?'দেওয়া হয়েছে':'শুরু করুন'):'শীঘ্রই আসছে')+'</span></button>'}).join('')+'</div></div>';
 $('bk').onclick=home;app.querySelectorAll('.tile:not([disabled])').forEach(b=>b.onclick=()=>intro(m,+b.dataset.n));
}
const RULES={L:['আসল পরীক্ষার মতো ৪টি পার্ট, প্রতিটায় ১০টি প্রশ্ন। প্রতিটা পার্টের আগে প্রশ্ন পড়ার সময় পাবেন।','অডিও একবারই বাজবে। শুনতে শুনতে উত্তর লিখুন। হেডফোন ব্যবহার করুন।','বানান ভুল হলে উত্তর ভুল ধরা হবে। শব্দসীমা (ONE WORD / A NUMBER) মানুন।','শেষে উত্তর মেলাতে ২ মিনিট পাবেন, তারপর নিজে থেকে জমা হবে।'],R:['৩টি প্যাসেজ, ৪০টি প্রশ্ন, ৬০ মিনিট, ঠিক আসল পরীক্ষার মতো।','উপরের Passage 1, 2, 3 বাটন বা নিচের নম্বর দিয়ে যেকোনো জায়গায় যান।','"প্যাসেজ" আর "প্রশ্ন" ট্যাব দিয়ে বদলান।','সময় শেষ হলে নিজে থেকে জমা হবে।'],W:['Task 1-এ ২০ মিনিট (কমপক্ষে ১৫০ শব্দ), Task 2-এ ৪০ মিনিট (কমপক্ষে ২৫০ শব্দ)।','নিচে Task 1 / Task 2 বাটন দিয়ে বদলান। লেখা নিজে থেকে সেভ হয়।','জমা দিলে Band 8 মানের নমুনা উত্তর আর নিজে যাচাই করার চেকলিস্ট পাবেন।'],S:['পরীক্ষক প্রশ্ন বলবেন। উত্তর জোরে জোরে বলুন, আসল পরীক্ষার মতো।','চাইলে উত্তরের মূল কথা টাইপ করে রাখতে পারেন, অথবা কিবোর্ডের মাইক দিয়ে বলে লিখে নিতে পারেন।','Part 2-এ ১ মিনিট প্রস্তুতি, তারপর ২ মিনিট বলা। শেষে নমুনা উত্তর আর দরকারি শব্দ পাবেন।']};
function intro(m,n){
 resetShell();cur.mod=m;setMod(MODN[m]+' · Test '+n);view='intro';
 app.innerHTML='<div class="wrap intro"><div class="crumb"><button class="btn ghost" id="bk">← সব টেস্ট</button></div><h1>'+MODN[m]+' · Test '+n+'</h1><div class="meta"><span>'+INFO[m]+'</span></div><h3 class="bn">নির্দেশনা</h3><ol>'+RULES[m].map(x=>'<li>'+x+'</li>').join('')+'</ol><div id="chk"></div><div class="actions" id="acts"><button class="btn" id="go">টেস্ট শুরু করুন</button></div></div>';
 $('bk').onclick=()=>modPage(m);$('go').onclick=()=>{cur.lmode=cur.lmode||'audio';const lm=cur.lmode;start(m,n);cur.lmode=lm};
 if(m==='L'||m==='S'){
  const c=$('chk');
  if(!audioPossible()){c.innerHTML=openHelp();bindHelp();if(m==='L'){cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন'}return}
  c.innerHTML='<div class="okbox"><b>সাউন্ড টেস্ট</b> (আসল পরীক্ষার মতো)। হেডফোন লাগিয়ে বাটনটা চাপুন।<div class="actions" style="margin-top:10px"><button class="btn yel" id="snd">সাউন্ড টেস্ট চালান</button></div><div id="sndq"></div></div>';
  $('snd').onclick=async()=>{$('snd').disabled=true;$('sndq').textContent='বাজছে…';const r=await say([{text:'This is a sound check. You should hear this voice clearly. If you can, you are ready to begin the test.',voice:NAR}]);$('snd').disabled=false;
   if(r!=='ok'){$('sndq').innerHTML=openHelp()+(m==='L'?'<button class="btn ghost" id="rd">পড়ে প্র্যাকটিস মোড</button>':'');bindHelp();if($('rd'))$('rd').onclick=()=>{cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন';$('rd').disabled=true};return}
   $('sndq').innerHTML='<p style="margin-top:10px">শুনতে পেয়েছেন?</p><div class="actions" style="margin-top:4px"><button class="btn" id="sy">হ্যাঁ, শুনেছি</button><button class="btn ghost" id="sn">না, শুনিনি</button></div>';
   $('sy').onclick=()=>{cur.lmode='audio';$('sndq').innerHTML='<p style="margin-top:10px;color:var(--ok);font-weight:600">ঠিক আছে, এখন টেস্ট শুরু করুন।</p>'};
   $('sn').onclick=()=>{$('sndq').innerHTML=openHelp()+(m==='L'?'<button class="btn ghost" id="rd">পড়ে প্র্যাকটিস মোড</button>':'');bindHelp();if($('rd'))$('rd').onclick=()=>{cur.lmode='read';$('go').textContent='পড়ে প্র্যাকটিস শুরু করুন';$('rd').disabled=true}}};
 }
}
window.__back=()=>{if(view==='home')return 'exit';if(view==='mod'){home();return 'ok'}if(view==='intro'||view==='result'){modPage(cur.mod||'L');return 'ok'}$('exit').click();return 'ok'};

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
   let r=await say([{text:'Part '+(i+1)+'. First, you have some time to look at questions '+a+' to '+b+'.',voice:NAR}]);
   if(r==='stopped'||my!==audioTok)return;if(r==='fail')return audioFail(fin);
   aud.classList.remove('playing');await wait(30,'প্রশ্ন '+a+'–'+b+' পড়ে নিন');if(my!==audioTok||!cur.submit)return;
   aud.classList.add('playing');await say([{text:'Now listen carefully and answer questions '+a+' to '+b+'.',voice:NAR}]);
   $('ast').textContent='Part '+(i+1)+' বাজছে…';
   r=await say(scriptLines(parts[i]));if(r==='stopped'||my!==audioTok)return;if(r==='fail')return audioFail(fin);
   await say([{text:'That is the end of Part '+(i+1)+'.',voice:NAR}]);aud.classList.remove('playing');
   if(i<3)await wait(10,'পরের পার্ট আসছে');
  }
  if(my!==audioTok||!cur.submit)return;
  await say([{text:'That is the end of the listening test. You now have two minutes to check your answers.',voice:NAR}]);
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
 '<h3 class="bn">Task 1: নিজে যাচাই করুন</h3>'+checklist(CK1,'ck1-'+n)+'<details open><summary>Task 1-এর নমুনা উত্তর (Band 8)</summary><div class="tr">'+para(T.task1.model)+'</div></details>'+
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
 const A=SP.map(()=>''),N={notes:''};let i=0;
 navNums(SP.map((_,k)=>String(k+1)),()=>{});$('submit').hidden=true;awake(true);
 const step=()=>{
  stopTimer();stopAudio();const s=SP[i];
  [...$('nums').children].forEach((b,k)=>{b.classList.toggle('cur',k===i);b.classList.toggle('done',A[k].trim()!=='')});
  const cue=s.p===2&&s.pts;
  let html='<div class="sp"><p class="note">Part '+s.p+' · প্রশ্ন '+(i+1)+'/'+SP.length+'</p><div class="exam"><div class="av"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg></div><div><div class="pl">পরীক্ষক</div><div class="qt">'+esc(cue?'Here is your topic.':s.q)+'</div></div></div>';
  if(cue)html+='<div class="cue"><b>'+esc(s.q)+'</b><p style="margin:6px 0 0">You should say:</p><ul>'+s.pts.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p style="margin:0">'+esc(s.end)+'</p></div><div id="ph" class="phase">প্রস্তুতির সময়: ১ মিনিট। নোট লিখুন।</div><textarea id="notes" rows="3" style="margin-top:10px" placeholder="নোট (ঐচ্ছিক)"></textarea>';
  html+='<div class="tools"><button class="btn ghost" id="rep">প্রশ্ন আবার শুনুন</button></div><textarea id="ans" rows="'+(cue?6:3)+'" placeholder="জোরে উত্তর বলুন। চাইলে মূল কথা এখানে লিখে রাখুন (English)"></textarea><div class="wc"><span>কিবোর্ডের মাইক দিয়েও লিখতে পারেন</span><span>শব্দ: <b id="wn">0</b></span></div><div class="actions"><button class="btn" id="nx">'+(i<SP.length-1?'পরের প্রশ্ন':'পরীক্ষা শেষ করুন')+'</button></div></div>';
  app.innerHTML=html;app.scrollTop=0;
  const ta=$('ans');ta.value=A[i];$('wn').textContent=wcount(ta.value);
  ta.addEventListener('input',()=>{A[i]=ta.value;$('wn').textContent=wcount(ta.value);$('nums').children[i].classList.toggle('done',ta.value.trim()!=='')});
  if($('notes')){$('notes').value=N.notes;$('notes').oninput=e=>N.notes=e.target.value}
  const qline=cue?s.q+'. You should say: '+s.pts.join('; ')+'; '+s.end:s.q;
  const lines=[];if(s.intro)lines.push({text:s.intro,voice:'airy'});lines.push({text:qline,voice:'airy'});
  $('rep').onclick=()=>{stopAudio();say([{text:qline,voice:'airy'}])};
  $('nx').onclick=()=>{A[i]=ta.value;stopAudio();if(i<SP.length-1){i++;step()}else finishS(T,SP,A,n)};
  const me=i;
  if(cue){const talk=()=>{if(i!==me)return;$('ph').textContent='এখন বলুন: ১ থেকে ২ মিনিট';say([{text:'All right? Remember, you have one to two minutes for this, so don\'t worry if I stop you. Please start speaking now.',voice:'airy'}]);startTimer(120,()=>{if(i!==me)return;$('ph').textContent='সময় শেষ। পরের প্রশ্নে যান।';say([{text:'Thank you.',voice:'airy'}])},30)};
   say(lines).then(()=>{if(i===me)startTimer(60,talk,15)})}
  else say(lines);
 };
 step();
}
const CKS=['প্রতিটা Part 1 উত্তরে ২–৪টা বাক্য বলেছি, শুধু Yes/No নয়।','Part 2-এ পুরো ২ মিনিট থামা ছাড়া বলেছি এবং cue card-এর সব পয়েন্ট ধরেছি।','Part 3-এ কারণ আর উদাহরণ দিয়ে উত্তর বড় করেছি।','একই শব্দ বারবার না বলে প্রতিশব্দ ব্যবহার করেছি।','অতীত, বর্তমান, ভবিষ্যৎ, সব কালেই ঠিক ক্রিয়া ব্যবহার করেছি।'];
function finishS(T,SP,A,n){
 stopTimer();stopAudio();awake(false);$('submit').hidden=false;cur={mod:'S'};setMod('Speaking · Test '+n);$('exit').hidden=true;$('nav').hidden=true;view='result';
 addHist('S',n,null,'অনুশীলন সম্পন্ন');
 const para=s=>String(s||'').split(/\n+/).map(p=>'<p>'+esc(p)+'</p>').join('');
 app.innerHTML='<div class="res"><h2>Speaking শেষ</h2><p class="lead">এবার নিজের উত্তর যাচাই করুন আর নমুনা উত্তরের সাথে মিলিয়ে দেখুন।</p><h3 class="bn">নিজে যাচাই করুন</h3>'+checklist(CKS,'cks-'+n)+
 '<details open><summary>Part 2-এর নমুনা উত্তর (Band 8)</summary><div class="tr">'+para(T.part2.model)+'</div></details>'+
 (T.part3model&&T.part3model.length?'<details><summary>Part 3-এর নমুনা উত্তর</summary><div class="tr">'+T.part3model.map((x,k)=>'<p><b>'+esc(T.part3[k]||'')+'</b></p><p>'+esc(x)+'</p>').join('')+'</div></details>':'')+
 (T.vocab&&T.vocab.length?'<h3 class="bn" style="margin-top:22px">এই টপিকের দরকারি শব্দ</h3><div class="optlist">'+T.vocab.map(v=>'<div>'+esc(v)+'</div>').join('')+'</div>':'')+
 '<details><summary>আপনার নোট</summary><div class="tr" style="white-space:pre-wrap">'+esc(SP.map((s,k)=>s.q+'\n→ '+(A[k].trim()||'—')).join('\n\n'))+'</div></details><div class="actions"><button class="btn" id="ag">আবার দিন</button><button class="btn ghost" id="all">সব টেস্ট</button></div></div>';
 bindChecks();$('all').onclick=()=>modPage('S');$('ag').onclick=()=>intro('S',n);app.scrollTop=0;
}
home();
