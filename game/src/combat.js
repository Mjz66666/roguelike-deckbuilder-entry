import {ENERGY, HAND_SIZE} from './config.js';
import {CARDS, TARGET_OPS} from './cards.js';
import {makeEnemies} from './enemies.js';
import {shuffle} from './rng.js';

export function livingEnemies(combat) {
  return combat.enemies.filter(enemy => enemy.hp > 0);
}

export function damageAmount(base, attacker, target) {
  return Math.floor((base + attacker.force) * (attacker.weak ? .75 : 1) * (target.mark ? 1.5 : 1));
}

export function enemyIntent(enemy, player) {
  const intent = enemy.moves[enemy.move % enemy.moves.length];
  return intent.kind === 'strike' ? {...intent, n:damageAmount(intent.n, enemy, player)} : intent;
}

export function startCombat(run) {
  const combat = {
    player:{hp:run.hp, block:0, force:0, mark:0, weak:0, plating:0, generator:0},
    enemies:makeEnemies(run.room.type, run.room.stage, run.random),
    draw:shuffle(run.deck, run.random), discard:[], hand:[], exhaust:[],
    turn:0, energy:0, maxEnergy:ENERGY, log:[], feedback:[], random:run.random
  };
  beginTurn(combat);
  return combat;
}

function drawCards(combat, count) {
  for (let i = 0; i < count && combat.hand.length < 9; i++) {
    if (!combat.draw.length) {
      combat.draw = shuffle(combat.discard, combat.random);
      combat.discard = [];
    }
    if (!combat.draw.length) break;
    combat.hand.push(combat.draw.pop());
  }
}

function beginTurn(combat) {
  combat.turn++;
  combat.player.block = combat.player.plating;
  combat.maxEnergy = ENERGY + combat.player.generator;
  combat.energy = combat.maxEnergy;
  drawCards(combat, HAND_SIZE);
}

function hit(combat, target, amount) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const damage = amount - blocked;
  target.hp = Math.max(0, target.hp - damage);
  combat.feedback.push({target:target.id ?? 'player', text:damage ? '−' + damage : 'Blocked', big:damage >= 13});
}

export function requiresTarget(card) {
  return CARDS[card.id].ops.some(([op]) => TARGET_OPS.includes(op));
}

export function playCard(combat, index, targetId) {
  const card = combat.hand[index];
  if (!card || combat.player.hp <= 0 || !livingEnemies(combat).length) return false;
  const spec = CARDS[card.id];
  const target = livingEnemies(combat).find(enemy => enemy.id === targetId);
  if (spec.cost > combat.energy || (requiresTarget(card) && !target)) return false;
  const player = combat.player;
  combat.feedback = [];
  combat.energy -= spec.cost;
  combat.hand.splice(index,1);
  combat.log.push(spec.name);
  const damage = (enemy,n) => hit(combat, enemy, damageAmount(n,player,enemy));
  for (const [op, base, tuned] of spec.ops) {
    const n = card.up ? tuned : base;
    switch (op) {
      case 'hit': if (target.hp > 0) damage(target,n); break;
      case 'sweep': for (const enemy of livingEnemies(combat)) damage(enemy,n); break;
      case 'frostHit': damage(target,n + 2 * target.frost); break;
      case 'blockHit': damage(target,n + player.block); break;
      case 'block': player.block += n; break;
      case 'weak': target.weak += n; break;
      case 'mark': target.mark += n; break;
      case 'frost': target.frost += n; break;
      case 'allFrost': for (const enemy of livingEnemies(combat)) enemy.frost += n; break;
      case 'draw': drawCards(combat,n); break;
      case 'energy': combat.energy += n; break;
      case 'plating': player.plating += n; break;
      case 'force': player.force += n; break;
      case 'generator': player.generator += n; break;
    }
  }
  const removed = spec.type === 'Power' || spec.ops.some(([op]) => op === 'exhaust');
  (removed ? combat.exhaust : combat.discard).push(card);
  return true;
}

export function endTurn(combat) {
  if (!livingEnemies(combat).length || combat.player.hp <= 0) return;
  combat.feedback = [];
  const player = combat.player;
  const retained = [];
  for (const card of combat.hand) {
    if (CARDS[card.id].ops.some(([op]) => op === 'retain')) retained.push(card);
    else combat.discard.push(card);
  }
  combat.hand = retained;
  combat.log = [];
  for (const enemy of livingEnemies(combat)) {
    enemy.block = 0;
    if (enemy.frost) {
      hit(combat, enemy, enemy.frost);
      enemy.frost--;
    }
    if (enemy.hp <= 0) continue;
    const intent = enemyIntent(enemy, player);
    switch (intent.kind) {
      case 'strike': hit(combat,player,intent.n); break;
      case 'guard': enemy.block += intent.n; break;
      case 'charge': enemy.force += intent.n; break;
      case 'expose': player.mark += intent.n + 1; break;
    }
    enemy.move++;
    enemy.mark = Math.max(0, enemy.mark - 1);
    enemy.weak = Math.max(0, enemy.weak - 1);
    if (player.hp <= 0) break;
  }
  player.mark = Math.max(0, player.mark - 1);
  if (player.hp > 0 && livingEnemies(combat).length) beginTurn(combat);
}
