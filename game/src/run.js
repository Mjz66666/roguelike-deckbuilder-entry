import {MAX_HP} from './config.js';
import {CARDS, STARTER} from './cards.js';
import {seededRandom, shuffle} from './rng.js';
import {generateMap, availableRooms} from './map-gen.js';
import {startCombat, livingEnemies} from './combat.js';

export function createRun(seed) {
  const random = seededRandom(seed);
  return {seed, random, map:generateMap(random), room:null, screen:'map', hp:MAX_HP,
    gold:18, deck:STARTER.map(id=>({id,up:false})), visited:[], victories:0, turns:0};
}

function stock(run, rare) {
  const pool = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'Basic');
  const commons = shuffle(pool.filter(id=>CARDS[id].rarity === 'Common'), run.random);
  const specials = shuffle(pool.filter(id=>CARDS[id].rarity === (rare ? 'Rare' : 'Uncommon')), run.random);
  return [...commons.slice(0,rare ? 1 : 2), ...specials.slice(0,rare ? 2 : 1)];
}

export function enterRoom(run, id) {
  if (run.screen !== 'map') return;
  const room = availableRooms(run).find(node => node.id === id);
  if (!room) return;
  run.room = room;
  run.visited.push(id);
  if (room.type === 'rest') run.screen = 'rest';
  else if (room.type === 'shop') {
    run.screen = 'shop';
    run.stock = stock(run, true);
  } else {
    run.screen = 'combat';
    run.combat = startCombat(run);
  }
}

export function updateCombatOutcome(run) {
  const combat = run.combat;
  run.hp = combat.player.hp;
  if (run.hp === 0) {
    run.turns += combat.turn;
    run.screen = 'defeat';
  } else if (!livingEnemies(combat).length) {
    run.turns += combat.turn;
    run.victories++;
    if (run.room.type === 'boss') run.screen = 'victory';
    else {
      run.earned = run.room.type === 'elite' ? 28 : 16;
      run.gold += run.earned;
      run.reward = stock(run, run.room.type === 'elite');
      run.screen = 'reward';
    }
  }
}

export function claimReward(run, index) {
  if (run.screen !== 'reward') return;
  const id = run.reward[index];
  if (id) run.deck.push({id,up:false});
  run.screen = 'map';
}

export function restAtShelter(run, index) {
  if (run.screen !== 'rest') return;
  if (index === -1) run.hp = Math.min(MAX_HP,run.hp+22);
  else {
    const card = run.deck[index];
    if (!card || card.up) return;
    card.up = true;
  }
  run.screen = 'map';
}

export const PRICE = {Common:16, Uncommon:24, Rare:32};
export function buyCard(run, index) {
  if (run.screen !== 'shop') return;
  const id = run.stock[index];
  if (!id || PRICE[CARDS[id].rarity] > run.gold) return;
  run.gold -= PRICE[CARDS[id].rarity];
  run.deck.push({id,up:false});
  run.stock[index] = null;
}
