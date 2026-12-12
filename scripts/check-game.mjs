import assert from 'node:assert/strict';
import {CARDS} from '../game/src/cards.js';
import {endTurn, enemyIntent, livingEnemies, playCard} from '../game/src/combat.js';
import {availableRooms} from '../game/src/map-gen.js';
import {buyCard, claimReward, createRun, enterRoom, restAtShelter, updateCombatOutcome} from '../game/src/run.js';
import {playCourierTurn, screenshotRun} from '../game/src/shots.js';

const run = createRun(1);
assert.equal(run.room, null);
assert.equal(run.screen, 'map');
enterRoom(run, '6-0');
assert.equal(run.room, null, 'Cannot skip to a disconnected stop');
enterRoom(run, availableRooms(run)[0].id);
const {combat} = run;
assert.equal(combat.hand.length, 5);
assert.equal(combat.draw.length, 4);
assert.equal(combat.energy, 3);
assert.equal(combat.enemies[0].hp, 29);
assert.equal(enemyIntent(combat.enemies[0], combat.player).n, 9);
assert(!playCard(combat, 0), 'A targeted card needs a living target');
assert(playCard(combat, 0, 0));
assert.equal(combat.energy, 2);
assert.equal(combat.enemies[0].hp, 24);
assert.equal(combat.enemies[0].mark, 2);
endTurn(combat);
updateCombatOutcome(run);
assert.equal(run.hp, 57);
assert.equal(combat.player.mark, 2);
assert.equal(combat.turn, 2);
assert.equal(combat.energy, 3);

for (let turn = 0; turn < 30 && run.screen === 'combat'; turn++) playCourierTurn(run);
assert.equal(run.screen, 'reward');
assert.equal(new Set(run.reward).size, 3);
const prize = run.reward[0];
claimReward(run, 0);
assert.equal(run.screen, 'map');
assert.equal(run.deck.at(-1).id, prize);
assert.equal(run.deck.length, 10);

const depot = availableRooms(run).find(room => room.type === 'shop');
enterRoom(run, depot.id);
assert.equal(run.screen, 'shop');
const offered = run.stock[0];
buyCard(run, 0);
assert.equal(run.deck.at(-1).id, offered);
assert.equal(CARDS[offered].rarity, 'Common');
assert.equal(run.gold, 18);
buyCard(run, 0);
assert.equal(run.deck.length, 11, 'Sold equipment cannot be bought twice');

const shelter = createRun(1);
enterRoom(shelter, '0-0');
while (shelter.screen === 'combat') playCourierTurn(shelter);
claimReward(shelter, -1);
enterRoom(shelter, availableRooms(shelter).find(room => room.type === 'rest').id);
restAtShelter(shelter, 0);
assert.equal(shelter.screen, 'map');
assert(shelter.deck[0].up);

const defeat = createRun(1);
enterRoom(defeat, '0-0');
for (let turn = 0; turn < 30 && defeat.screen === 'combat'; turn++) {
  endTurn(defeat.combat);
  updateCombatOutcome(defeat);
}
assert.equal(defeat.screen, 'defeat');
assert.equal(defeat.hp, 0);
assert.equal(createRun(1).hp, 66, 'A fresh dispatch resets HP after defeat');

const expected = {cover:'combat', map:'map', reward:'reward', end:'victory'};
for (const [shot, screen] of Object.entries(expected)) {
  const state = screenshotRun(shot, 1);
  assert.equal(state.screen, screen);
  assert.deepEqual(JSON.parse(JSON.stringify(state)), JSON.parse(JSON.stringify(screenshotRun(shot, 1))));
}
const victory = screenshotRun('end', 1);
assert.equal(victory.visited.length, 7);
assert.equal(victory.room.type, 'boss');
assert.equal(livingEnemies(victory.combat).length, 0);

const outcomes = {victory:0, defeat:0};
for (let seed = 1; seed <= 100; seed++) {
  const result = screenshotRun('end', seed);
  assert(result.screen in outcomes, `Seed ${seed} failed to reach an ending`);
  outcomes[result.screen]++;
}
assert(outcomes.victory && outcomes.defeat);
assert.notDeepEqual(createRun(1).map, createRun(2).map);
console.log('Gameplay checks passed. Deterministic courier across 100 seeds:', outcomes);

if (process.argv.includes('--browser')) {
  const {openGameBrowser} = await import('./screenshot.mjs');
  const {browser, origin, close} = await openGameBrowser();
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()); });
    page.on('request', request => {
      if (!request.url().startsWith(origin + '/') && !request.url().startsWith('data:')) errors.push(request.url());
    });
    const screen = name => page.locator(`#app[data-screen="${name}"]`).waitFor();
    await page.goto(origin + '/?seed=1');
    await screen('title');
    await page.keyboard.press('Enter');
    await screen('map');
    await page.keyboard.press('1');
    await screen('combat');
    await page.keyboard.press('1');
    await page.locator('[data-action="enemy"][data-value="0"]').click();
    assert.equal(await page.locator('.energy strong').textContent(), '2');
    assert.match(await page.locator('.enemy-label').first().textContent(), /24/);
    await page.keyboard.press('Space');
    await page.locator('.turn-tag b').filter({hasText:'02'}).waitFor();
    assert.equal(await page.locator('.health b').textContent(), '57');
    for (let i = 0; i < 20 && await page.locator('.combat').count(); i++) {
      await page.locator('[data-action="turn"]').click();
      await page.locator('.combat.resolving').waitFor({state:'hidden'});
    }
    await screen('defeat');
    await page.locator('[data-action="restart"]').click();
    await screen('map');
    assert.equal(await page.locator('.health b').textContent(), '66');
    await page.goto(origin + '/?shot=reward&seed=1');
    await screen('reward');
    await page.keyboard.press('1');
    await screen('map');
    await page.goto(origin + '/?shot=end&seed=1');
    await screen('victory');
    assert.deepEqual(errors, []);
    console.log('Browser controls, state transitions and offline request checks passed.');
  } finally {
    await close();
  }
}
