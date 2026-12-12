(function(){
'use strict';
var S = window.SUBJECTS, CFG = window.CONFIG || {};
var $app = document.getElementById('app');
var store = {
  get:function(k,d){try{var v=localStorage.getItem('c11_'+k);return v?JSON.parse(v):d}catch(e){return d}},
  set:function(k,v){try{localStorage.setItem('c11_'+k,JSON.stringify(v))}catch(e){}}
};
var user = store.get('name','');
var prog = store.get('prog',{});
var wrong = store.get('wrong',[]);
var tab = 'home', ctab = 'notes';
var view = {name:'home'};
var Q = null;

// ---------- icons ----------
var P = {
 maths:'<path d="M5 7h6M8 4v6M14 7h6M5 17h6M14 15l6 4M20 15l-6 4"/>',
 chem:'<path d="M9 3h6M10 3v6L5 19a1 1 0 0 0 .9 1.5h12.2A1 1 0 0 0 19 19l-5-10V3"/><path d="M7.5 15h9"/>',
 eng:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
 phy:'<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
 cs:'<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
 home:'<path d="M3 11l9-8 9 8v10H3z"/><path d="M9 21v-7h6v7"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',
 chev:'<path d="M9 5l7 7-7 7"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
 alert:'<path d="M12 4l10 17H2z"/><path d="M12 10v5M12 18v.01"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
 play:'<path d="M7 4l13 8-13 8z"/>',
 clip:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>'
};
function ic(n){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>'}

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function subj(id){return S.find(function(s){return s.id===id})}
function chap(s,id){return s.chapters.find(function(c){return c.id===id})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function daysTo(d){var t=new Date(d+'T08:40:00+05:30');return Math.ceil((t-new Date())/864e5)}
function fmtDate(d){var x=new Date(d+'T12:00:00');return x.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})}

// ---------- theme ----------
var theme = store.get('theme', (window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light');
function applyTheme(){document.documentElement.setAttribute('data-theme',theme);var m=document.querySelector('meta[name=theme-color]');if(m)m.content=theme==='dark'?'#0d1120':'#f5f4fb'}
function toggleTheme(){theme=theme==='dark'?'light':'dark';store.set('theme',theme);applyTheme();render()}
applyTheme();

// ---------- navigation (works with phone back button) ----------
function go(v,t){view=v;if(t)tab=t;history.pushState({v:view,t:tab},'');render()}
window.addEventListener('popstate',function(e){
  Q=null;
  if(e.state){view=e.state.v;tab=e.state.t}else{view={name:'home'};tab='home'}
  render();
});
function back(){history.back()}

function nav(){return '<nav class="nav" aria-label="Main">'+[['home','home','Home'],['mistakes','target','Mistakes'],['dates','cal','Date sheet']].map(function(x){return '<button class="'+(tab===x[0]?'on':'')+'" aria-label="'+x[2]+'"'+(tab===x[0]?' aria-current="page"':'')+' onclick="App.tab(\''+x[0]+'\')">'+ic(x[1])+x[2]+'</button>'}).join('')+'</nav>'}
function top(title,withBack){return '<div class="top">'+(withBack?'<button class="ibtn" aria-label="Back" onclick="App.back()">'+ic('back')+'</button>':'')+'<div class="ttl">'+esc(title)+'</div></div>'}

// ---------- name gate ----------
function logName(n){
  if(!CFG.logUrl||!CFG.logKey) return;
  try{fetch(CFG.logUrl+'/rest/v1/'+(CFG.table||'study_users'),{method:'POST',headers:{'apikey':CFG.logKey,'Authorization':'Bearer '+CFG.logKey,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify({name:n,ua:navigator.userAgent.slice(0,120)})}).catch(function(){})}catch(e){}
}
function gate(){
  $app.innerHTML='<div class="welcome"><div class="logo">11</div><h1>Class 11 Exam Prep</h1><p class="mut" style="margin:8px 0 18px">Maths, Physics, Chemistry, English and Computer Science.<br>Notes, formulas, MCQs and case studies.</p><label for="nm" class="mut" style="display:block;text-align:left;font-size:14px;font-weight:600">Your name</label><input type="text" id="nm" placeholder="e.g. Aman Khan" maxlength="40" autocomplete="name"><button class="btn" onclick="App.start()">Start studying</button><p class="mut" style="font-size:13px">We only ask for your name.</p></div>';
}
function start(){var v=(document.getElementById('nm').value||'').trim();if(v.length<2){document.getElementById('nm').focus();return}
  user=v;store.set('name',v);logName(v);history.replaceState({v:view,t:tab},'');render()}

// ---------- home ----------
function subjDone(s){return s.chapters.filter(function(c){return prog[c.id]&&prog[c.id].done}).length}
function home(){
  var first=user.split(' ')[0];
  var h='<div class="hdr"><div><h1>Hi, '+esc(first)+'</h1><div class="sub">What are we revising today?</div></div><button class="ibtn" aria-label="Switch theme" onclick="App.theme()">'+ic(theme==='dark'?'sun':'moon')+'</button></div>';
  var next=S.map(function(s){return {s:s,d:daysTo(s.exam)}}).filter(function(x){return x.d>=0}).sort(function(a,b){return a.d-b.d})[0];
  if(next) h+='<div class="hero"><div class="k">NEXT EXAM</div><div class="n">'+next.s.name+'</div><div class="d">'+(next.d===0?'Today. All the best.':next.d+(next.d>1?' days':' day')+' left · '+fmtDate(next.s.exam))+'</div></div>';
  h+='<div class="grid">'+S.map(function(s){
    var tot=s.chapters.length,done=subjDone(s);
    return '<button class="subj" style="--c:'+s.color+'" onclick="App.subj(\''+s.id+'\')"><span class="ic">'+ic(s.id)+'</span><span><b>'+s.name+'</b><small>'+done+' of '+tot+' revised</small><div class="pbar"><i style="width:'+(tot?done/tot*100:0)+'%"></i></div></span></button>'}).join('')+'</div>';
  h+='<p class="mut center" style="margin-top:20px;font-size:14px">Read the notes, then take the chapter quiz. Questions you miss are saved under Mistakes.</p>';
  return h;
}

// ---------- subject ----------
function subjectView(id){
  var s=subj(id);var d=daysTo(s.exam);
  var h=top(s.name,true);
  h+='<div class="card" style="border-left:5px solid '+s.color+'"><b>Exam: '+fmtDate(s.exam)+'</b><div class="mut" style="font-size:14px">'+(d>=0?(d===0?'Today':d+(d>1?' days':' day')+' to go'):'Finished')+' · '+s.chapters.length+' chapters</div></div>';
  h+='<button class="btn" onclick="App.paper(\''+id+'\')">'+ic('clip')+'CBSE-style paper · 20 MCQs + case study</button><button class="btn sec" onclick="App.mock(\''+id+'\')">Mock test · 30 mixed questions</button>';
  h+='<h3>Chapters</h3>';
  h+=s.chapters.map(function(c,i){var p=prog[c.id]||{};
    return '<button class="row" style="--c:'+s.color+'" onclick="App.chap(\''+id+'\',\''+c.id+'\')"><span class="num">'+(i+1)+'</span><span class="grow"><b>'+esc(c.title.replace(/^(Ch(apter)?\s*\d+\s*:\s*|\d+\.\s*)/i,''))+'</b><div class="sub">'+c.mcqs.length+' MCQs · '+c.cases.length+' case stud'+(c.cases.length>1?'ies':'y')+' · '+c.short.length+' Q&amp;A</div></span>'+(p.best!=null?'<span class="pill">Best '+p.best+'%</span>':'')+(p.done?'<span class="pill g">Revised</span>':'')+'<span class="mut">'+ic('chev')+'</span></button>'}).join('');
  return h;
}

// ---------- chapter ----------
function chapterView(sid,cid){
  var s=subj(sid),c=chap(s,cid);var h=top(c.title.replace(/^(Ch(apter)?\s*\d+\s*:\s*|\d+\.\s*)/i,''),true);
  var tabs=[['notes','Notes'],['formulas','Formulas'],['quiz','MCQ quiz'],['case','Case study'],['qa','Q &amp; A']];
  h+='<div class="tabs" role="tablist">'+tabs.map(function(t){return '<button role="tab" aria-selected="'+(ctab===t[0])+'" class="'+(ctab===t[0]?'on':'')+'" onclick="App.ct(\''+t[0]+'\')">'+t[1]+'</button>'}).join('')+'</div>';
  if(ctab==='notes'){
    h+='<div class="card"><ul class="n">'+c.notes.map(function(n){return '<li>'+esc(n)+'</li>'}).join('')+'</ul></div>';
    if(c.mistakes&&c.mistakes.length) h+='<h3>Common mistakes</h3>'+c.mistakes.map(function(m){return '<div class="warn">'+ic('alert')+'<span>'+esc(m)+'</span></div>'}).join('');
    h+='<button class="btn sec" onclick="App.markDone(\''+cid+'\')">'+(prog[cid]&&prog[cid].done?ic('check')+'Revised. Tap to undo':'Mark as revised')+'</button>';
  } else if(ctab==='formulas'){
    h+=c.formulas.length?c.formulas.map(function(f){return '<div class="fm"><div class="fn">'+esc(f.n)+'</div><div class="ff">'+esc(f.f)+'</div></div>'}).join(''):'<div class="card mut">No formulas in this chapter. The notes cover everything.</div>';
  } else if(ctab==='quiz'){
    h+='<div class="card"><b>'+c.mcqs.length+' questions</b><div class="mut" style="font-size:14px">Tap an answer. You see the right one straight away, with a short explanation.</div></div><button class="btn" onclick="App.quiz(\''+sid+'\',\''+cid+'\',\'all\')">'+ic('play')+'Start full quiz</button><button class="btn sec" onclick="App.quiz(\''+sid+'\',\''+cid+'\',\'10\')">Quick 10</button>';
  } else if(ctab==='case'){
    h+=c.cases.map(function(k,i){return '<div class="card"><b>Case study '+(i+1)+'</b><div class="case">'+esc(k.t)+'</div><button class="btn" onclick="App.caseq(\''+sid+'\',\''+cid+'\','+i+')">Answer '+k.qs.length+' questions</button></div>'}).join('');
  } else {
    h+=c.short.map(function(q){return '<details class="sh"><summary>'+esc(q.q)+'</summary><div class="ans">'+esc(q.a)+'</div></details>'}).join('');
  }
  return h;
}
function markDone(cid){prog[cid]=prog[cid]||{};prog[cid].done=!prog[cid].done;store.set('prog',prog);render()}

// ---------- quiz engine ----------
function runQuiz(title,items,cid){
  Q={title:title,items:items,i:0,score:0,answered:false,cid:cid};
  history.pushState({v:view,t:tab,q:1},'');renderQuiz();
}
function renderQuiz(){
  var it=Q.items[Q.i];
  var h=top(Q.title,true);
  h+='<div class="qmeta"><span>Question '+(Q.i+1)+' of '+Q.items.length+'</span><span>Score '+Q.score+'</span></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+Q.items.length+'" aria-valuenow="'+Q.i+'"><i style="width:'+(Q.i/Q.items.length*100)+'%"></i></div>';
  if(it.ctx) h+='<details class="sh" open><summary>Passage</summary><div class="ans">'+esc(it.ctx)+'</div></details>';
  h+='<div class="q">'+esc(it.q)+'</div>';
  h+=it.o.map(function(o,j){return '<button class="opt" id="o'+j+'" onclick="App.pick('+j+')"><span class="l">'+'ABCD'[j]+'</span><span>'+esc(o)+'</span></button>'}).join('');
  h+='<div id="fb" aria-live="polite"></div>';
  $app.innerHTML=h;window.scrollTo(0,0);Q.answered=false;
}
function pick(j){
  if(Q.answered)return;Q.answered=true;var it=Q.items[Q.i];var ok=j===it.a;
  if(ok)Q.score++;
  for(var k=0;k<4;k++){var b=document.getElementById('o'+k);if(k===it.a)b.classList.add('ok');else if(k===j)b.classList.add('bad');b.disabled=true}
  if(it.ref){wrong=wrong.filter(function(w){return w.k!==it.ref.k});if(!ok)wrong.push(it.ref);store.set('wrong',wrong)}
  var last=Q.i===Q.items.length-1;
  document.getElementById('fb').innerHTML='<div class="exp"><b class="'+(ok?'ok':'bad')+'">'+(ok?'Correct':'Not quite. The answer is '+'ABCD'[it.a])+'</b><br>'+esc(it.e)+'</div><button class="btn" id="nx" onclick="App.next()">'+(last?'See result':'Next question')+'</button>';
  document.getElementById('nx').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function next(){Q.i++;if(Q.i>=Q.items.length)return result();renderQuiz()}
function result(){
  var pc=Math.round(Q.score/Q.items.length*100);
  if(Q.cid){prog[Q.cid]=prog[Q.cid]||{};if(prog[Q.cid].best==null||pc>prog[Q.cid].best)prog[Q.cid].best=pc;store.set('prog',prog)}
  var msg=pc>=90?'Excellent. You know this chapter.':pc>=70?'Good score. A quick look at the mistakes will make it solid.':pc>=50?'Decent start. Read the notes once more and retry.':'Go back to the notes, then try again. It gets easier.';
  $app.innerHTML=top('Result',true)+'<div class="card center"><div class="big">'+Q.score+' / '+Q.items.length+'</div><div style="font-size:20px;font-weight:700">'+pc+'%</div><p class="mut">'+msg+'</p></div><button class="btn" onclick="App.again()">Try again</button><button class="btn sec" onclick="App.back()">Back</button>';
}
function again(){var t=Q.title,c=Q.cid;Q.items=shuffle(Q.items).map(shuf);Q.i=0;Q.score=0;renderQuiz()}
function shuf(m){
  var idx=shuffle([0,1,2,3]);var o=idx.map(function(i){return m.o[i]});
  return {q:m.q,o:o,a:idx.indexOf(m.a),e:m.e,ref:m.ref,ctx:m.ctx};
}
function mk(s,c,m,i,ctx){return {q:m.q,o:m.o,a:m.a,e:m.e,ctx:ctx,ref:{k:c.id+':'+(ctx?'c':'m')+i+':'+(m.q.slice(0,30)),s:s.id,c:c.id,i:i,t:ctx?'case':'mcq'}}}
function quiz(sid,cid,mode){
  var s=subj(sid),c=chap(s,cid);var items=shuffle(c.mcqs.map(function(m,i){return mk(s,c,m,i)}));
  if(mode==='10')items=items.slice(0,10);
  runQuiz(c.title.replace(/^(Ch(apter)?\s*\d+\s*:\s*|\d+\.\s*)/i,''),items.map(shuf),cid);
}
function caseq(sid,cid,ci){
  var s=subj(sid),c=chap(s,cid),k=c.cases[ci];
  runQuiz('Case study',k.qs.map(function(m,i){return mk(s,c,m,ci*10+i,k.t)}).map(shuf),null);
}
function mock(sid){
  var s=subj(sid),items=[];
  s.chapters.forEach(function(c){c.mcqs.forEach(function(m,i){items.push(mk(s,c,m,i))})});
  runQuiz(s.name+' mock test',shuffle(items).slice(0,30).map(shuf),null);
}

function paper(sid){
  var s=subj(sid),pools=s.chapters.map(function(c){return shuffle(c.mcqs.map(function(m,i){return mk(s,c,m,i)}))});
  var items=[],r=0;while(items.length<20){var any=false;for(var k=0;k<pools.length&&items.length<20;k++){if(pools[k][r]){items.push(pools[k][r]);any=true}}if(!any)break;r++}
  var c=s.chapters[Math.floor(Math.random()*s.chapters.length)],ci=Math.floor(Math.random()*c.cases.length),kc=c.cases[ci];
  var cs=kc.qs.map(function(m,i){return mk(s,c,m,ci*10+i,kc.t)});
  runQuiz(s.name+' paper',shuffle(items).concat(cs).map(shuf),null);
}

// ---------- mistakes ----------
function mistakesView(){
  var h='<div class="hdr"><h1>Mistakes</h1></div>';
  if(!wrong.length) return h+'<div class="card center"><p><b>Nothing here yet.</b></p><p class="mut">Questions you get wrong in any quiz are saved here so you can redo them.</p></div>';
  return h+'<div class="card"><b>'+wrong.length+' question'+(wrong.length>1?'s':'')+' to redo</b><div class="mut" style="font-size:14px">Answer one correctly and it leaves this list.</div></div><button class="btn" onclick="App.redo()">'+ic('play')+'Practise my mistakes</button>';
}
function redo(){
  var items=[];wrong.forEach(function(r){var s=subj(r.s),c=s&&chap(s,r.c);if(!c)return;
    var m,ctx;if(r.t==='case'){var ci=Math.floor(r.i/10),qi=r.i%10;var k=c.cases[ci];if(!k)return;m=k.qs[qi];ctx=k.t}else{m=c.mcqs[r.i]}
    if(m)items.push(mk(s,c,m,r.i,ctx))});
  if(!items.length){wrong=[];store.set('wrong',wrong);return render()}
  runQuiz('My mistakes',shuffle(items).map(shuf),null);
}

// ---------- date sheet ----------
function datesView(){
  var h='<div class="hdr"><h1>Date sheet</h1></div><div class="card"><b>Periodic Assessment-II · Class XI-A</b><div class="mut" style="font-size:14px">Brownwood Public School · 8:40 to 10:45 AM · School uniform compulsory</div></div><div class="card">';
  h+=S.slice().sort(function(a,b){return a.exam<b.exam?-1:1}).map(function(s){var d=daysTo(s.exam);return '<div class="dt" style="--c:'+s.color+'"><span class="nm"><span class="ic">'+ic(s.id)+'</span><span><b>'+s.name+'</b><small>'+fmtDate(s.exam)+'</small></span></span><span class="pill'+(d<0?' g':'')+'">'+(d<0?'Done':d===0?'Today':d+' day'+(d>1?'s':''))+'</span></div>'}).join('');
  h+='</div><p class="mut" style="font-size:13px">Regular classes start on Tuesday, 22 Dec 2026. Check the school notice for any change.</p>';
  return h;
}

// ---------- router ----------
function render(){
  if(!user){gate();return}
  var h='';
  if(view.name==='home'){h=(tab==='home'?home():tab==='mistakes'?mistakesView():datesView())+nav()}
  else if(view.name==='subj'){h=subjectView(view.s)}
  else if(view.name==='chap'){h=chapterView(view.s,view.c)}
  $app.innerHTML=h;window.scrollTo(0,0);
}
window.App={
  start:start,back:back,theme:toggleTheme,
  tab:function(t){if(view.name==='home'&&tab===t)return;go({name:'home'},t)},
  subj:function(id){go({name:'subj',s:id})},
  chap:function(s,c){ctab='notes';go({name:'chap',s:s,c:c})},
  ct:function(t){ctab=t;render()},
  quiz:quiz,caseq:caseq,mock:mock,paper:paper,pick:pick,next:next,again:again,redo:redo,markDone:markDone
};
history.replaceState({v:view,t:tab},'');
render();
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(function(){});
})();
