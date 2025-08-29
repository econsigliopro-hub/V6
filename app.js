
/* Les Vrais Noobs — PRO V6 (full single-file app) */
const $ = (sel, el=document)=>el.querySelector(sel);
const $$ = (sel, el=document)=>Array.from(el.querySelectorAll(sel));
const SND = new Map();
for(const [k,src] of Object.entries(window.NOOBS_SOUNDS||{})){ SND.set(k,new Audio(src)); }
const play = k => { const a=SND.get(k); if(!a) return; a.currentTime=0; a.play().catch(()=>{}); };

const Store = {
  load(key, fallback){ try{ return JSON.parse(localStorage.getItem(key)) ?? fallback }catch{ return fallback } },
  save(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
};

const State = {
  theme: Store.load('theme','neon'),
  players: Store.load('players',[]),
  emojis: ['😀','😎','🔥','😈','🥳','🤪','🫠','👑','🍻','💋','🦄','🐯','🧠'],
  mode: Store.load('mode','soft'),
  games: Store.load('games',['truthdare','purple','who','rps','bottle','quiz']),
  scores: Store.load('scores',{}),
  deck: [],
  route: '#splash'
};

const THEMES = {
  neon: {primary:'#ff4db8', accent:'#ffcc33'},
  tropical: {primary:'#2ad5a5', accent:'#ffe86a'},
  gold: {primary:'#ffd166', accent:'#ffe8a3'}
};

function applyTheme(name){
  const t = THEMES[name] || THEMES.neon;
  document.documentElement.style.setProperty('--primary', t.primary);
  document.documentElement.style.setProperty('--accent', t.accent);
  State.theme = name;
  Store.save('theme', name);
}

function confettiBurst(){
  const wrap = document.body.appendChild(Object.assign(document.createElement('div'),{className:'confetti'}));
  const n = 120;
  for(let i=0;i<n;i++){
    const p = document.createElement('div');
    p.style.position='absolute';
    p.style.left = Math.random()*100+'%';
    p.style.top = '-4%';
    p.style.width='8px'; p.style.height='14px';
    p.style.background = `hsl(${Math.random()*360},80%,60%)`;
    p.style.opacity=.9;
    p.style.transform=`rotate(${Math.random()*360}deg)`;
    p.style.transition=`transform 1.2s ease, top 1.2s ease, opacity 1.2s ease`;
    wrap.appendChild(p);
    requestAnimationFrame(()=>{
      p.style.top = '96%';
      p.style.transform += ` translateY(${(60+Math.random()*40)}vh) rotate(${360+Math.random()*360}deg)`;
      p.style.opacity=.2;
    });
  }
  setTimeout(()=>wrap.remove(),1300);
}

function toast(msg, ms=1600){
  let t = $('.toast');
  if(!t){ t = document.body.appendChild(Object.assign(document.createElement('div'),{className:'toast'})); }
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(()=>t.classList.add('hidden'), ms);
}

function router(hash){
  State.route = hash || '#players';
  const app = $('#app');
  app.innerHTML = '';
  app.appendChild(topbar());

  if(State.route==='#splash'){ return app.appendChild(viewSplash()); }
  if(State.route==='#players'){ return app.appendChild(viewPlayers()); }
  if(State.route==='#modes'){ return app.appendChild(viewModes()); }
  if(State.route==='#games'){ return app.appendChild(viewGames()); }
  if(State.route.startsWith('#play-')){
    const g = State.route.replace('#play-','');
    return app.appendChild(viewPlay(g));
  }
  // default
  location.hash = '#players';
}

function topbar(){
  const bar = Object.assign(document.createElement('div'),{className:'topbar'});
  const left = Object.assign(document.createElement('div'),{className:'logoWrap'});
  const logo = Object.assign(document.createElement('img'),{src:'logo.png',alt:'logo'});
  const title = Object.assign(document.createElement('div'),{innerHTML:'<strong>Les Vrais Noobs</strong><div class="small">La soirée parfaite</div>'});
  left.append(logo,title);

  const right = document.createElement('div');
  const themeSel = Object.assign(document.createElement('select'),{className:'badge'});
  for(const k of Object.keys(THEMES)){
    const o = Object.assign(document.createElement('option'),{value:k, textContent:k[0].toUpperCase()+k.slice(1)});
    if(k===State.theme) o.selected = true;
    themeSel.appendChild(o);
  }
  themeSel.onchange = e => { applyTheme(themeSel.value); play('click'); };
  const installBtn = Object.assign(document.createElement('button'),{className:'btn-ghost',textContent:'Installer'});
  installBtn.onclick = ()=>{ if(window.deferredPrompt){ window.deferredPrompt.prompt(); } else toast('Ajoute à l\'écran d\'accueil via le menu •••'); };
  right.append(themeSel,installBtn);
  bar.append(left,right);
  return bar;
}

// Splash
function viewSplash(){
  const wrap = Object.assign(document.createElement('div'),{className:'splash'});
  const inner = Object.assign(document.createElement('div'),{className:'brand'});
  inner.innerHTML = `<img src="logo.png" alt="logo"/><h1>Les Vrais Noobs</h1><div class="loader"></div><button class="btn-ghost" id="enterBtn">Entrer</button>`;
  wrap.appendChild(inner);
  setTimeout(()=>{ location.hash = '#players'; }, 2500);
  inner.querySelector('#enterBtn').onclick = ()=>{ play('click'); location.hash = '#players'; };
  return wrap;
}

// Players view
function viewPlayers(){
  const c = Object.assign(document.createElement('div'),{className:'container'});
  const card = Object.assign(document.createElement('div'),{className:'card'});
  card.innerHTML = `
    <h2 class="sectionTitle">1/4 • Joueurs</h2>
    <div class="row">
      <div class="col">
        <input id="name" class="input" placeholder="Prénom"/>
      </div>
      <div class="col">
        <select id="avatar" class="input">${State.emojis.map(e=>`<option>${e}</option>`).join('')}</select>
      </div>
      <div class="col" style="flex:0 0 160px">
        <button id="add" class="btn-wide">+ Ajouter</button>
      </div>
    </div>
    <div id="chips" style="margin-top:10px"></div>
  `;
  c.appendChild(card);
  const chips = $('#chips', card);
  function renderChips(){
    chips.innerHTML = State.players.map((p,i)=>`<span class="playerChip">${p.emoji} ${p.name} <span class="kbd" data-i="${i}">×</span></span>`).join('');
    $$('#chips .kbd', card).forEach(x=>x.onclick=()=>{ State.players.splice(+x.dataset.i,1); Store.save('players',State.players); renderChips(); });
  }
  renderChips();
  $('#add', card).onclick = ()=>{
    const name = $('#name', card).value.trim();
    const emoji = $('#avatar', card).value;
    if(!name) return toast('Entre un prénom');
    State.players.push({name,emoji,score:0});
    Store.save('players', State.players);
    $('#name', card).value=''; renderChips(); play('success');
  };

  const nav = footerNav('#modes','Suivant →');
  c.appendChild(nav);
  return c;
}

// Modes
function viewModes(){
  const c = Object.assign(document.createElement('div'),{className:'container'});
  const card = Object.assign(document.createElement('div'),{className:'card'});
  card.innerHTML = `
    <h2 class="sectionTitle">2/4 • Choisis l'intensité</h2>
    <div class="row">
      ${['soft','hot','ultra'].map(m=>`<button class="modeBtn ${State.mode===m?'selected':''}" data-m="${m}">${{soft:'Soft 🍹',hot:'Hot 🔥',ultra:'Ultra Spicy 💀'}[m]}</button>`).join('')}
    </div>
    <p class="small" style="margin-top:10px">Le contenu s'adapte au niveau choisi.</p>
  `;
  c.appendChild(card);
  $$('.modeBtn', card).forEach(b=>b.onclick=()=>{ $$('.modeBtn',card).forEach(x=>x.classList.remove('selected')); b.classList.add('selected'); State.mode=b.dataset.m; Store.save('mode',State.mode); play('click'); });
  c.appendChild(footerNav('#games','Suivant →', '#players'));
  return c;
}

// Games select
const GAME_META = {
  truthdare: {title:'Action ou Vérité', emoji:'🎭', desc:'Cartes fun', accent:'#ff7bd7'},
  purple: {title:'Purple', emoji:'🂠', desc:'Rouge/Noir + flip', accent:'#a78bfa'},
  rps: {title:'Pierre-Feuille-Ciseaux', emoji:'✊✋✌️', desc:'Duel rapide', accent:'#4ade80'},
  who: {title:'Qui pourrait…', emoji:'🤔', desc:'Vote', accent:'#60a5fa'},
  bottle: {title:'Bouteille', emoji:'🍾', desc:'Spin animé', accent:'#f59e0b'},
  quiz: {title:'Quiz Équipe', emoji:'🧠', desc:'Culture G.', accent:'#ef4444'}
};

function viewGames(){
  const c = Object.assign(document.createElement('div'),{className:'container'});
  const card = Object.assign(document.createElement('div'),{className:'card'});
  card.innerHTML = `<h2 class="sectionTitle">3/4 • Choisis vos jeux</h2>
    <div class="grid" id="grid"></div>`;
  c.appendChild(card);
  const grid = $('#grid', card);
  for(const key of Object.keys(GAME_META)){
    const g = GAME_META[key];
    const el = Object.assign(document.createElement('div'),{className:'gameCard'+(State.games.includes(key)?' selected':''), tabIndex:0});
    el.innerHTML = `<div>
      <div class="badge" style="background:${g.accent}22;border-color:${g.accent}55">${g.emoji} ${g.title}</div>
      <div class="small" style="margin-top:6px">${g.desc}</div>
    </div>`;
    el.onclick = ()=>{
      const i = State.games.indexOf(key);
      if(i>=0){ State.games.splice(i,1); el.classList.remove('selected'); }
      else{ State.games.push(key); el.classList.add('selected'); }
      Store.save('games', State.games);
      play('click');
    };
    grid.appendChild(el);
  }
  c.appendChild(footerNav(State.games.length?`#play-${State.games[0]}`:'#players','Jouer →', '#modes'));
  return c;
}

function footerNav(nextHash, nextLabel='Continuer →', backHash){
  const bar = Object.assign(document.createElement('div'),{className:'footerNav'});
  if(backHash){
    const back = Object.assign(document.createElement('button'),{className:'btn-ghost',textContent:'← Retour'});
    back.onclick = ()=>{ play('click'); location.hash = backHash; };
    bar.appendChild(back);
  }
  const next = Object.assign(document.createElement('button'),{textContent:nextLabel});
  next.onclick = ()=>{ play('click'); location.hash = nextHash; };
  bar.appendChild(next);
  return bar;
}

// ---- Games ----
const CARDS_TRUTH = [
  "Raconte une honte soft d'enfance.",
  "Vérité : as-tu déjà triché à un jeu de société ?",
  "Action : fais un toast pour la soirée 🍻",
  "Action : imite une star pendant 10 secondes.",
  "Vérité : ton crush celebrité ?",
  "Action : fais 5 squats en rythme 🎶",
  "Action : laisse quelqu'un choisir ton emoji pendant 2 tours."
];
const CARDS_DARE_HOT = [
  "Action 🔥 : complimente la personne à ta gauche.",
  "Action 🔥 : danse 10 s.",
  "Vérité 🔥 : ton pire rencard ?",
  "Action 🔥 : parle avec une voix dramatique pendant 1 tour."
];
const CARDS_ULTRA = [
  "Ultra 💀 : échange ta boisson avec quelqu'un pour 1 tour.",
  "Ultra 💀 : parle sans dire oui/non pendant 2 tours.",
  "Ultra 💀 : fais un selfie d'équipe 😎"
];

function nextPlayer(){
  if(State.players.length===0) return {name:"Solo",emoji:'🙂'};
  State.turn = (State.turn ?? -1) + 1;
  return State.players[State.turn % State.players.length];
}

function viewPlay(gameKey){
  const c = Object.assign(document.createElement('div'),{className:'container'});
  const meta = GAME_META[gameKey];
  const head = Object.assign(document.createElement('div'),{className:'card'});
  head.innerHTML = `<div class="row" style="align-items:center;justify-content:space-between">
    <div class="badge backBtn">←</div>
    <h2>${meta.title} ${meta.emoji}</h2>
    <div class="badge">🏆 ${totalScore()}</div>
  </div>`;
  c.appendChild(head);
  $('.backBtn', head).onclick = ()=>{ play('click'); location.hash = '#games'; };

  if(gameKey==='truthdare'){ c.appendChild(gameTruthDare()); }
  if(gameKey==='purple'){ c.appendChild(gamePurple()); }
  if(gameKey==='rps'){ c.appendChild(gameRPS()); }
  if(gameKey==='who'){ c.appendChild(gameWho()); }
  if(gameKey==='bottle'){ c.appendChild(gameBottle()); }
  if(gameKey==='quiz'){ c.appendChild(gameQuiz()); }

  // next/prev game buttons
  const list = State.games;
  const i = list.indexOf(gameKey);
  c.appendChild(navPrevNext(list[i-1] ? '#play-'+list[i-1] : '#games', list[i+1] ? '#play-'+list[i+1] : '#games'));
  return c;
}

function navPrevNext(prev, next){
  const bar = Object.assign(document.createElement('div'),{className:'footerNav'});
  const b1 = Object.assign(document.createElement('button'),{className:'btn-ghost',textContent:'←'});
  b1.onclick = ()=>{ play('click'); location.hash = prev; };
  const b2 = Object.assign(document.createElement('button'),{textContent:'→'});
  b2.onclick = ()=>{ play('click'); location.hash = next; };
  bar.append(b1,b2);
  return bar;
}

function addScore(name, delta=1){
  State.scores[name] = (State.scores[name]||0)+delta;
  Store.save('scores', State.scores);
  $('.badge', $('.card')).textContent = `🏆 ${totalScore()}`;
}
function totalScore(){ return Object.values(State.scores).reduce((a,b)=>a+b,0); }

function gameTruthDare(){
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  const p = nextPlayer();
  const pool = [...CARDS_TRUTH, ...(State.mode!=='soft'?CARDS_DARE_HOT:[]), ...(State.mode==='ultra'?CARDS_ULTRA:[])];
  const card = document.createElement('div');
  card.innerHTML = `<div class="small">Au tour de</div><h3>${p.emoji} ${p.name}</h3><img src="logo.png" style="height:46px;margin:8px auto;display:block;opacity:.9"/>`+
  `<p style="font-size:18px;margin-top:8px;text-align:center">Tape « Action » ou « Vérité »</p>`;
  wrap.appendChild(card);
  const row = Object.assign(document.createElement('div'),{className:'row', style:'margin-top:12px'});
  const b1 = Object.assign(document.createElement('button'),{textContent:'Vérité'});
  const b2 = Object.assign(document.createElement('button'),{textContent:'Action', className:'btn-ghost'});
  row.append(b1,b2); wrap.appendChild(row);
  const reveal = ()=>{
    const txt = pool[Math.floor(Math.random()*pool.length)];
    card.innerHTML = `<div class="small">Au tour de</div><h3>${p.emoji} ${p.name}</h3><img src="logo.png" style="height:46px;margin:8px auto;display:block;opacity:.9"/><h3 style="margin-top:8px">${txt}</h3>`;
    confettiBurst(); addScore(p.name,1); play('success');
  };
  b1.onclick = b2.onclick = ()=>{ play('flip'); reveal(); };
  return wrap;
}

// Build and shuffle deck for Purple (52 cards)
const SUITS = ['♥','♦','♣','♠'];
const COLORS = {'♥':'red','♦':'red','♣':'black','♠':'black'};
function buildDeck(){
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const d=[];
  for(const s of SUITS){ for(const r of ranks){ d.push({suit:s,rank:r,color:COLORS[s]}); } }
  // shuffle
  for(let i=d.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; }
  return d;
}
function gamePurple(){
  if(!State.deck.length) State.deck = buildDeck();
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  const info = document.createElement('div'); info.innerHTML = `<div class="badge">Jeu : Purple</div> <div class="badge">Intensité : ${State.mode==='ultra'?'Ultra Spicy':' '+(State.mode==='hot'?'Hot':'Soft')}</div>`;
  wrap.appendChild(info);
  const score = Object.assign(document.createElement('div'),{className:'badge', style:'margin-top:10px'});
  let localScore = 0; score.textContent = 'Score: '+localScore; wrap.appendChild(score);
  const deckEl = Object.assign(document.createElement('div'),{className:'deck'}); wrap.appendChild(deckEl);

  const slots = [0,1,2].map(()=>{
    const c = Object.assign(document.createElement('div'),{className:'card3D'});
    const front = Object.assign(document.createElement('div'),{className:'face front', innerHTML:'<div style="font-size:22px;color:#111">?</div>'});
    const back = Object.assign(document.createElement('div'),{className:'face back', innerHTML:'🂠'});
    c.append(front,back); deckEl.appendChild(c); return c;
  });

  function drawAndFlip(){
    play('flip');
    const card = State.deck.pop() || buildDeck().pop();
    const html = `<div style="display:grid;place-items:center;width:100%;height:100%;border-radius:12px;
      background:${card.color==='red'?'#fff0f5':'#eef1f6'}; color:${card.color==='red'?'#e11d48':'#0f172a'}; font-size:26px; font-weight:800">
      <div>${card.rank} ${card.suit}</div></div>`;
    const target = slots[Math.floor(Math.random()*slots.length)];
    target.querySelector('.front').innerHTML = html;
    target.classList.add('flipped');
    setTimeout(()=>{ target.classList.remove('flipped'); }, 1400);
    if(card.color==='red'){ localScore++; score.textContent='Score: '+localScore; confettiBurst(); addScore('purple',1); }
  }

  const row = Object.assign(document.createElement('div'),{className:'row', style:'justify-content:center'});
  const bMix = Object.assign(document.createElement('button'),{textContent:'Mélanger'});
  const bDraw = Object.assign(document.createElement('button'),{textContent:'Tirer & Retourner', className:'btn-ghost'});
  bMix.onclick = ()=>{ State.deck = buildDeck(); toast('Paquet mélangé'); play('click'); };
  bDraw.onclick = ()=> drawAndFlip();
  row.append(bMix,bDraw); wrap.appendChild(row);
  const backHome = Object.assign(document.createElement('button'),{className:'btn-ghost',textContent:'Accueil'});
  backHome.onclick = ()=>{ location.hash='#games'; };
  wrap.appendChild(Object.assign(document.createElement('div'),{style:'text-align:center;margin-top:8px'})).appendChild(backHome);
  return wrap;
}

function gameRPS(){
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  wrap.innerHTML = `<p class="small">Choisis un signe :</p>`;
  const row = Object.assign(document.createElement('div'),{className:'row'});
  const signs = ['✊','✋','✌️'];
  signs.forEach((s,i)=>{
    const b = Object.assign(document.createElement('button'),{textContent:s});
    b.onclick = ()=>{ const ai = Math.floor(Math.random()*3); const res = (i===ai? 'Égalité' : ((i===0&&ai===2)||(i===1&&ai===0)||(i===2&&ai===1))?'Gagné 🏆':'Perdu 😵'); toast(`${s} vs ${signs[ai]} → ${res}`); if(res.startsWith('Gagné')){ confettiBurst(); addScore('rps',1);} play('click'); };
    row.appendChild(b);
  });
  wrap.appendChild(row);
  return wrap;
}

function gameWho(){
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  const qPool = [
    "… survivre le plus longtemps sur une île déserte ?",
    "… raconter la meilleure blague ?",
    "… oublier son tour ?",
    "… commencer le karaoké ?"
  ];
  const q = qPool[Math.floor(Math.random()*qPool.length)];
  const title = Object.assign(document.createElement('h3'),{textContent:'Votez 👉 '+q});
  wrap.appendChild(title);
  const row = Object.assign(document.createElement('div'),{className:'row'});
  State.players.forEach(p=>{
    const b = Object.assign(document.createElement('button'),{className:'btn-ghost',textContent:`${p.emoji} ${p.name}`});
    b.onclick = ()=>{ addScore(p.name,1); confettiBurst(); play('success'); };
    row.appendChild(b);
  });
  wrap.appendChild(row);
  return wrap;
}

function gameBottle(){
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  wrap.innerHTML = `<div class="spinBottle"><img src="logo.png" alt="bottle"/></div>`;
  const b = Object.assign(document.createElement('button'),{textContent:'Tourner'});
  b.onclick = ()=>{
    const img = $('.spinBottle img', wrap);
    const rot = 360*3 + Math.floor(Math.random()*360);
    img.style.transform = `rotate(${rot}deg)`;
    setTimeout(()=>{ const idx = Math.floor((rot%360)/ (360/(State.players.length||1))); const p = State.players[idx% (State.players.length||1)]||{name:'Solo'}; toast(`Cible: ${p.name}`); addScore(p.name,1); confettiBurst(); }, 2100);
    play('flip');
  };
  wrap.appendChild(b);
  return wrap;
}

function gameQuiz(){
  const Q = [
    {q:"Quel est le plus grand océan ?", a:["Atlantique","Pacifique","Indien","Arctique"], i:1},
    {q:"Combien font 3×7 ?", a:["18","21","24","27"], i:1},
    {q:"Capitale de l'Italie ?", a:["Rome","Milan","Pise","Venise"], i:0}
  ];
  const wrap = Object.assign(document.createElement('div'),{className:'card'});
  const eqA = State.players[0]?.emoji || '😀';
  const eqB = State.players[1]?.emoji || '🔥';
  const head = Object.assign(document.createElement('div'),{className:'row',style:'margin-bottom:8px'});
  head.innerHTML = `<div class="badge">Équipe A: ${eqA}</div><div class="badge">Équipe B: ${eqB}</div>`;
  wrap.appendChild(head);
  const q = Q[Math.floor(Math.random()*Q.length)];
  const title = Object.assign(document.createElement('h3'),{textContent:q.q});
  wrap.appendChild(title);
  q.a.forEach((ans,idx)=>{
    const b = Object.assign(document.createElement('button'),{className:'btn-wide'+(idx===q.i?'':' btn-ghost'),textContent:ans, style:'margin-top:10px'});
    b.onclick = ()=>{
      if(idx===q.i){ toast('Bonne réponse !'); addScore('quiz',1); confettiBurst(); play('success'); }
      else{ toast('Raté !'); play('click'); }
    };
    wrap.appendChild(b);
  });
  return wrap;
}

// Shot timer
let shotTimerId;
function startShotTimer(ms=90_000){
  clearInterval(shotTimerId);
  shotTimerId = setInterval(()=>{ toast('SHOT TIME 🔔 Tout le monde boit !'); confettiBurst(); play('success'); }, ms);
}

// PWA install
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e; window.deferredPrompt = e;
});

// Init
window.addEventListener('hashchange', ()=>router(location.hash));
window.addEventListener('load', ()=>{
  applyTheme(State.theme);
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('./sw.js'); }
  location.hash = location.hash || '#splash';
  router(location.hash);
  startShotTimer(60_000); // plus court
});
