import {CARDS} from './cards.js';
import {endTurn, livingEnemies, playCard, requiresTarget} from './combat.js';
import {sound} from './audio.js';
import {bindInput} from './input.js';
import {animateCard, animateFeedback, renderGame} from './render.js';
import {buyCard, claimReward, createRun, enterRoom, restAtShelter, updateCombatOutcome} from './run.js';
import {screenshotRun} from './shots.js';

const root = document.querySelector('#app');
const url = new URLSearchParams(location.search);
const fixedSeed = url.has('seed') ? Number(url.get('seed')) >>> 0 : null;
const shot = url.get('shot');
let run = ['cover','map','reward','end'].includes(shot) ? screenshotRun(shot,fixedSeed ?? 1) : null;
const ui = {card:null,target:null,locked:false,modal:null,muted:false};

function draw() {
  renderGame(root,run,ui);
}

function newDispatch() {
  const seed = fixedSeed ?? crypto.getRandomValues(new Uint32Array(1))[0];
  run = createRun(seed);
  ui.card = ui.target = ui.modal = null;
}

function resolveCombat() {
  const combat = run.combat;
  updateCombatOutcome(run);
  draw();
  animateFeedback(root,combat.feedback);
  document.querySelector('#announce').textContent = run.screen==='combat' ?
    `Turn ${combat.turn}. ${run.hp} health. ${combat.energy} energy.` : run.screen;
  sound(run.screen==='defeat'?'loss':run.screen==='victory'||run.screen==='reward'?'win':combat.feedback.length?'hit':'play',ui.muted);
}

function commitCard(index,target) {
  const card = run.combat.hand[index];
  if (!card || !playCard(run.combat,index,target)) return;
  animateCard(root,root.querySelector(`[data-action="card"][data-value="${index}"]`),target);
  ui.card = ui.target = null;
  resolveCombat();
}

function dispatch(name,value) {
  if (ui.locked) return;
  if (ui.modal && name !== 'close') return;
  const index = Number(value);
  const combat = run?.screen==='combat' ? run.combat : null;
  switch (name) {
    case 'start': case 'restart': newDispatch(); break;
    case 'sound': ui.muted=!ui.muted; break;
    case 'help': case 'route': ui.modal=name; break;
    case 'pile': ui.modal=value; break;
    case 'close': ui.modal=null; break;
    case 'room': enterRoom(run,value); break;
    case 'reward': claimReward(run,index); break;
    case 'rest': restAtShelter(run,index); break;
    case 'buy': buyCard(run,index); break;
    case 'leave': run.screen='map'; break;
    case 'cancel': ui.card=ui.target=null; break;
    case 'card': {
      const card=combat?.hand[index];
      if (!card || CARDS[card.id].cost>combat.energy) return;
      if (!requiresTarget(card)) {
        commitCard(index);
        return;
      }
      ui.card=ui.card===index?null:index;
      ui.target=ui.card===null?null:livingEnemies(combat)[0].id;
      break;
    }
    case 'enemy':
      if (ui.card!==null) { commitCard(ui.card,index); return; }
      break;
    case 'aim': {
      if (ui.card===null) return;
      const ids=livingEnemies(combat).map(enemy=>enemy.id);
      ui.target=ids[(ids.indexOf(ui.target)+Number(value)+ids.length)%ids.length];
      break;
    }
    case 'confirm':
      if (ui.card!==null) commitCard(ui.card,ui.target);
      return;
    case 'turn':
      if (!combat) return;
      ui.locked=true;
      ui.card=ui.target=null;
      sound('turn',ui.muted);
      draw();
      setTimeout(()=>{
        endTurn(combat);
        ui.locked=false;
        resolveCombat();
      },300);
      return;
    default: return;
  }
  if (!['cancel','aim','close'].includes(name)) sound('choose',ui.muted);
  draw();
}

bindInput(root,()=>({screen:run?.screen??'title',modal:ui.modal,locked:ui.locked,aiming:ui.card!==null}),dispatch);
draw();
