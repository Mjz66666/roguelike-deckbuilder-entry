import {MAX_HP, ROOM_TYPES} from './config.js';
import {CARDS, cardRules} from './cards.js';
import {enemyIntent, requiresTarget} from './combat.js';
import {paintArtwork} from './art.js';
import {paintRoute, renderMap} from './map-view.js';
import {PRICE} from './run.js';

const INTENTS = {
  strike:['✦','Attack','damage'], guard:['⬟','Guard','block'],
  charge:['↟','Charge','force'], expose:['◎','Expose','turns']
};
const STATUS = {
  block:['⬟','Block absorbs incoming attack damage this turn.'],
  force:['↟','Force adds damage to every attack hit.'],
  mark:['◎','Exposed takes 50% more attack damage.'],
  weak:['↓','Weakened deals 25% less attack damage.'],
  frost:['❄','Frost deals its current damage before this enemy acts, then drops by one.'],
  plating:['▦','Boot Dynamo grants block at the start of each turn.'],
  generator:['ϟ','Relay Battery grants extra energy at the start of each turn.']
};
const action = (label, name, opts='') => `<button class="button" data-action="${name}" ${opts}>${label}</button>`;
const landscape = mood => `<canvas class="landscape" data-landscape="${mood}" width="1200" height="420" aria-hidden="true"></canvas>`;

function header(run, ui) {
  return `<header class="masthead">
    <div class="brand"><span class="brand-icon">▲</span><span>WHITEOUT<strong> DISPATCH</strong></span></div>
    ${run ? `<div class="telemetry">
      <span class="header-stat health" data-player><i>♥</i> <b>${run.hp}</b><small>/${MAX_HP} HP</small></span>
      <span class="header-stat"><i>◈</i> <b>${run.gold}</b><small> SCRIP</small></span>
      ${action(`▤ <b>${run.deck.length}</b> <small>DECK</small>`,'pile','data-value="deck"')}
    </div>` : '<span class="edition">ALPINE POSTAL SERVICE</span>'}
    <div class="mast-actions"><button data-action="sound" aria-label="${ui.muted?'Unmute':'Mute'} sound" title="${ui.muted?'Unmute':'Mute'} sound">${ui.muted?'♪ OFF':'♪ ON'}</button>
    <button data-action="help" aria-label="How to play" title="How to play">?</button></div>
  </header>`;
}

function cardFace(card, {index, mode, active=false, unavailable=false, caption=''} = {}) {
  const spec = CARDS[card.id];
  const color = {Attack:'#ad513e',Skill:'#4c8174',Power:'#a06f35'}[spec.type];
  const tag = mode ? 'button' : 'article';
  const attrs = mode ? `data-action="${mode}" data-value="${index}" ${unavailable?'disabled':''}` : '';
  return `<${tag} class="card ${active?'selected':''} ${spec.rarity.toLowerCase()}" style="--accent:${color}" ${attrs}>
    <span class="card-title"><span class="cost">${spec.cost}</span><strong>${spec.name}${card.up?'+':''}</strong></span>
    <canvas class="card-art" width="160" height="61" data-glyph="${spec.symbol}" data-color="${color}" aria-hidden="true"></canvas>
    <span class="card-type">${spec.type}<small>${spec.rarity}</small></span>
    <span class="card-rules">${cardRules(card)}</span>
    ${caption ? `<span class="card-caption">${caption}</span>` : ''}
  </${tag}>`;
}

function statuses(unit) {
  return Object.entries(STATUS).filter(([key])=>unit[key]>0).map(([key,[icon,description]])=>
    `<span class="status ${key}" title="${description}" aria-label="${description} ${unit[key]}">${icon} ${unit[key]}</span>`).join('');
}

function enemyPanel(enemy, combat, ui) {
  if (!enemy.hp) return '';
  const intent = enemyIntent(enemy,combat.player);
  const [icon,label,unit] = INTENTS[intent.kind];
  return `<button class="enemy ${ui.target===enemy.id?'targeted':''}" data-action="enemy" data-value="${enemy.id}"
    title="${label} ${intent.n} ${unit}" aria-label="${enemy.name}, ${enemy.hp} HP, ${label} ${intent.n} ${unit}">
    <span class="intent ${intent.kind}"><span>${icon} ${label}</span><b>${intent.n}</b></span>
    <canvas width="240" height="170" data-machine="${enemy.art}" aria-hidden="true"></canvas>
    <span class="enemy-label"><strong>${enemy.name}</strong><b>${enemy.hp}<small>/${enemy.maxHp}</small></b></span>
    <span class="hp-track"><i style="width:${100*enemy.hp/enemy.maxHp}%"></i></span>
    <span class="enemy-status">${statuses(enemy)}</span>
  </button>`;
}

function routeRail(run) {
  return `<aside class="route-rail"><div class="eyebrow">SUMMIT LINE</div><ol>
    ${run.map.map((row,stage)=>{
      const used = row.find(node=>run.visited.includes(node.id));
      const icon = used ? ROOM_TYPES[used.type][1] : row.length===1 ? ROOM_TYPES[row[0].type][1] : '⋔';
      const text = used?.name ?? (row.length===1 ? row[0].name : 'Junction');
      return `<li class="${stage===run.room.stage?'current':used?'passed':''}"><span>${icon}</span><b>${text}</b></li>`;
    }).join('')}
    </ol>${action('↗ Route map','route')}</aside>`;
}

function renderCombat(run, ui) {
  const combat = run.combat;
  const selected = combat.hand[ui.card];
  const hint = ui.locked ? 'Enemy turn' : selected && requiresTarget(selected) ? 'Choose a target · Enter to confirm' : combat.log.at(-1) ? combat.log.at(-1) + ' played' : 'Select a card to make your move';
  return `<main class="combat ${ui.locked?'resolving':''} ${selected?'aiming':''}">
    <div class="battle-top">
      <section class="field">
        ${landscape('field')}
        <div class="field-heading"><div><div class="eyebrow">STOP ${String(run.room.stage+1).padStart(2,'0')} / ${ROOM_TYPES[run.room.type][0]}</div>
        <h1>${run.room.name}</h1></div><span class="turn-tag">TURN <b>${String(combat.turn).padStart(2,'0')}</b></span></div>
        <div class="enemy-line">${combat.enemies.map(enemy=>enemyPanel(enemy,combat,ui)).join('')}</div>
        <div class="field-footer"><span data-player class="courier"><strong>COURIER</strong> <span class="status block" title="${STATUS.block[1]}">⬟ ${combat.player.block} BLOCK</span>${statuses({...combat.player,block:0})}</span><span class="battle-hint">${hint}</span></div>
      </section>
      ${routeRail(run)}
    </div>
    <section class="console">
      <div class="left-console">
        <div class="eyebrow">ENERGY</div>
        <div class="energy"><strong>${combat.energy}</strong><small>/ ${combat.maxEnergy}</small></div>
        <div class="pips" aria-hidden="true">${Array.from({length:Math.max(combat.maxEnergy,combat.energy)},(_,i)=>`<i class="${i<combat.energy?'full':''}"></i>`).join('')}</div>
        ${action(`↥ <b>${combat.draw.length}</b> DRAW`,'pile','data-value="draw"')}
        ${action(`↧ <b>${combat.discard.length}</b> DISCARD`,'pile','data-value="discard"')}
      </div>
      <div class="hand-area"><div class="hand-heading"><span class="eyebrow">HAND <b>${combat.hand.length}</b></span><span>PLAY <kbd>1–9</kbd> <b>·</b> AIM <kbd>← →</kbd></span></div>
        <div class="hand ${combat.hand.length>5?'wide-hand':''}">${combat.hand.map((card,index)=>cardFace(card,{index, mode:'card', active:ui.card===index,
          unavailable:CARDS[card.id].cost>combat.energy || ui.locked, caption:`<kbd>${index+1}</kbd>`})).join('') || '<div class="empty-hand">Hand empty</div>'}</div>
      </div>
      <div class="right-console">${action('End turn <span>→</span>','turn',ui.locked?'disabled':'')}<span><kbd>SPACE</kbd> / <kbd>ENTER</kbd></span></div>
    </section>
  </main>`;
}

function titleScreen() {
  return `<main class="title-screen">${landscape('dark')}
    <div class="title-plate"><span class="eyebrow">ALPINE POSTAL SERVICE</span><h1>Whiteout<br><em>Dispatch</em></h1>
    <p>The summit’s relay has stopped answering. Carry the dispatch up seven stops, through the old line’s wayward machines.</p>
    ${action('Start dispatch <span>↗</span>','start')}<div class="title-help"><kbd>ENTER</kbd> TO START ${action('How to play','help')}</div></div>
    <div class="title-seal"><span>▲</span>SUMMIT<br>MAIL ROUTE</div>
  </main>`;
}

function choiceScreen(run) {
  const shop = run.screen==='shop';
  return `<main class="screen choice-screen">
    <div class="screen-heading"><div><span class="eyebrow">STOP ${String(run.room.stage+1).padStart(2,'0')} / ${shop?'SUPPLY DEPOT':'PATROL CLEARED'}</span>
    <h1>${shop?run.room.name:'Salvage manifest'}</h1>
    <p>${shop?'Spend scrip to add equipment to your deck.':'Choose one card to add to your deck.'}</p></div>
    <span class="track-count">◈ ${shop?run.gold:'+'+run.earned} <small>SCRIP</small></span></div>
    <div class="choice-field">${landscape('dark')}<div class="choice-cards">${(shop?run.stock:run.reward).map((id,index)=>
      id ? cardFace({id},{index,mode:shop?'buy':'reward',unavailable:shop&&run.gold<priceFor(id),
        caption:shop?`<kbd>${index+1}</kbd> ◈ ${priceFor(id)}`:`<kbd>${index+1}</kbd> Take card`}) : '<span class="sold">SOLD</span>').join('')}</div></div>
    <div class="screen-footer">${action(shop?'Leave depot →':'Skip card →',shop?'leave':'reward','data-value="-1"')}<span><kbd>1–3</kbd> SELECT · <kbd>ENTER</kbd> CONTINUE</span></div>
  </main>`;
}

const priceFor = id => PRICE[CARDS[id].rarity];

function restScreen(run) {
  return `<main class="screen rest-screen">
    <div class="screen-heading"><div><span class="eyebrow">SUMMIT LINE / SHELTER</span><h1>${run.room.name}</h1>
    <p>Warm up by the stove or permanently tune one card.</p></div></div>
    <div class="rest-options">${action('♥ Rest · Recover up to 22 HP','rest','data-value="-1"')}
    <div class="upgrade-list">${run.deck.map((card,index)=>cardFace({...card,up:true},{index,mode:'rest',unavailable:card.up,caption:card.up?'Already tuned':index<9?`<kbd>${index+1}</kbd> Tune card`:'Tune card'})).join('')}</div></div>
  </main>`;
}

function endScreen(run) {
  const won = run.screen==='victory';
  return `<main class="end-screen">${landscape('dark')}
    <div class="end-plate"><div class="eyebrow">ALPINE POSTAL SERVICE / FINAL REPORT</div>
    <div class="end-stamp">${won?'▲ VICTORY':'✦ DEFEAT'}</div>
    <h1>${won?'Dispatch<br>delivered.':'Line<br>gone cold.'}</h1>
    <p>${won?'The White Relay is down. The summit has your signal.':`The courier fell at ${run.room.name}. The summit is still silent.`}</p>
    <div class="end-stats"><div><b>${run.visited.length}/7</b><span>STOPS REACHED</span></div>
    <div><b>${run.victories}</b><span>FIGHTS WON</span></div><div><b>${run.deck.length}</b><span>CARDS IN DECK</span></div>
    <div><b>${run.turns}</b><span>TURNS TAKEN</span></div></div>
    ${action('New dispatch <span>↗</span>','restart')} <span class="end-seed">SEED ${run.seed}</span></div>
  </main>`;
}

function modal(run, ui) {
  if (!ui.modal) return '';
  let content;
  if (ui.modal==='help') content = `<h2>Courier’s handbook</h2><div class="handbook">
    <p><b>Route.</b> Follow connected stops to the Summit Relay. Shelters heal or tune one card. Depots sell cards for scrip. Defeat the Relay to deliver the dispatch.</p>
    <p><b>Combat.</b> Draw five cards each turn and spend energy to play them. Click a card or press its number. For targeted cards, click an enemy or aim with <kbd>← →</kbd> and confirm with <kbd>ENTER</kbd>. Press <kbd>SPACE</kbd> to end the turn.</p>
    <p><b>Intent.</b> Badges show each enemy’s next action. Your block expires when your next turn begins. Exposed takes 50% more attack damage and Weakened deals 25% less.</p>
    <p><b>Equipment.</b> Frost ticks before the enemy acts, then drops by one. Retain keeps a card in hand. Exhaust and played Powers leave the fight’s rotation. The discard is shuffled back when the draw pile runs out.</p></div>`;
  else if (ui.modal==='route') content = renderMap(run).replaceAll('data-action="room"','disabled');
  else {
    const cards = ui.modal==='deck' ? run.deck : run.combat[ui.modal];
    const sorted = ui.modal==='draw' ? [...cards].sort((a,b)=>CARDS[a.id].name.localeCompare(CARDS[b.id].name)) : cards;
    content = `<h2>${{deck:'Dispatch deck',draw:'Draw pile',discard:'Discard pile'}[ui.modal]} · ${cards.length}</h2>
      ${ui.modal==='draw'?'<p>Listed alphabetically. Your next draw is hidden.</p>':''}
      <div class="pile-grid">${sorted.map(card=>cardFace(card)).join('') || '<p>This pile is empty.</p>'}</div>`;
  }
  return `<dialog open class="modal" aria-modal="true" aria-label="Game information"><div class="modal-inner">
    ${action('Close ×','close','autofocus')}${content}</div></dialog>`;
}

export function renderGame(root, run, ui) {
  let screen;
  if (!run) screen=titleScreen();
  else if (run.screen==='combat') screen=renderCombat(run,ui);
  else if (run.screen==='map') screen=renderMap(run);
  else if (run.screen==='rest') screen=restScreen(run);
  else if (['reward','shop'].includes(run.screen)) screen=choiceScreen(run);
  else screen=endScreen(run);
  root.dataset.screen=run?.screen ?? 'title';
  const previous = document.activeElement;
  const focusAction = previous?.dataset.action;
  const focusValue = previous?.dataset.value;
  root.innerHTML = header(run,ui)+screen+modal(run,ui);
  paintArtwork(root);
  if (run) root.querySelectorAll('.map-lines').forEach(canvas=>paintRoute(canvas,run));
  if (ui.modal) {
    root.querySelector('.modal').removeAttribute('open');
    root.querySelector('.modal').showModal();
  } else if (focusAction) {
    const replacement = [...root.querySelectorAll('[data-action]')].find(el=>el.dataset.action===focusAction && el.dataset.value===focusValue && !el.disabled);
    replacement?.focus({preventScroll:true});
  }
}

export function animateFeedback(root, feedback) {
  for (const [index,event] of feedback.entries()) {
    const target = event.target==='player' ? root.querySelector('.health') : root.querySelector(`.enemy[data-value="${event.target}"]`);
    const container = target ?? root.querySelector('.field');
    if (!container) continue;
    const float = document.createElement('span');
    float.className = 'damage-float';
    float.textContent = event.text;
    float.style.setProperty('--delay',index*85+'ms');
    float.style.setProperty('--drift',(index%2?24:-12)+'px');
    container.append(float);
    float.addEventListener('animationend',()=>float.remove(),{once:true});
    if (event.big) container.animate([{translate:'-4px 0',filter:'brightness(1.35)'},{translate:'4px 0'},{translate:'0 0'}],{duration:260});
  }
}

export function animateCard(root, source, targetId) {
  if (!source) return;
  const {left,top,width,height} = source.getBoundingClientRect();
  const target = root.querySelector(`.enemy[data-value="${targetId}"]`)?.getBoundingClientRect();
  const ghost = source.cloneNode(true);
  const sourceArt = source.querySelector('canvas');
  if (sourceArt) ghost.querySelector('canvas').getContext('2d').drawImage(sourceArt,0,0);
  ghost.classList.add('card-ghost');
  ghost.setAttribute('aria-hidden','true');
  ghost.tabIndex = -1;
  Object.assign(ghost.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  document.body.append(ghost);
  ghost.animate([
    {transform:'translate(0,0) scale(1)',opacity:1},
    {transform:`translate(${target?target.left-left+30:30}px,${target?target.top-top+100:-120}px) scale(.62) rotate(9deg)`,opacity:0}
  ],{duration:270,easing:'cubic-bezier(.15,.6,.25,1)'}).finished.then(()=>ghost.remove());
}
