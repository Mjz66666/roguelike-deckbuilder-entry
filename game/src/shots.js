import {CARDS} from './cards.js';
import {availableRooms} from './map-gen.js';
import {damageAmount, endTurn, enemyIntent, livingEnemies, playCard, requiresTarget} from './combat.js';
import {buyCard, claimReward, createRun, enterRoom, restAtShelter, updateCombatOutcome} from './run.js';

// The camera follows a deterministic courier through the same rules as a player.
export function playCourierTurn(run) {
  const c = run.combat;
  for (let step=0;step<18 && run.screen==='combat';step++) {
    const foes = livingEnemies(c);
    const forecast = foes.reduce((sum,foe)=>{
      const intent = enemyIntent(foe,c.player);
      return sum + (intent.kind==='strike' ? intent.n : 0);
    },0);
    const need = Math.max(0,forecast-c.player.block);
    let best = {score:0};
    c.hand.forEach((card,index)=>{
      const spec = CARDS[card.id];
      if (spec.cost>c.energy) return;
      for (const foe of requiresTarget(card)?foes:[null]) {
        let score=0, damage=0;
        for (const [op,base,tuned] of spec.ops) {
          const n=card.up?tuned:base;
          if (op==='hit') damage+=damageAmount(n,c.player,foe);
          if (op==='blockHit') damage+=damageAmount(n+c.player.block,c.player,foe);
          if (op==='frostHit') damage+=damageAmount(n+2*foe.frost,c.player,foe);
          if (op==='block') score+=Math.min(n,need)*(run.hp<30?1.65:1.12);
          if (op==='mark') score+=!foe.mark && foe.hp>10 ? 4 : 0;
          if (op==='frost') score+=n*1.5;
          if (op==='weak' && enemyIntent(foe,c.player).kind==='strike') score+=Math.min(need,3);
          if (op==='sweep') score+=foes.reduce((s,e)=>s+Math.min(e.hp,Math.max(0,damageAmount(n,c.player,e)-e.block)),0);
          if (op==='allFrost') score+=n*foes.length*1.6;
          if (op==='draw') score+=n*(c.energy-spec.cost>0?4:0);
          if (op==='energy') score+=n*6;
          if (['force','plating','generator'].includes(op)) score+=n*(foes.reduce((s,e)=>s+e.hp,0)>30?4:1);
        }
        if (foe && damage) {
          const net=Math.max(0,damage-foe.block);
          score+=Math.min(foe.hp,net);
          if (net>=foe.hp) score+=9;
        }
        score=score/(spec.cost||.55);
        if (score>best.score) best={score,index,id:foe?.id};
      }
    });
    if (!best.score) break;
    playCard(c,best.index,best.id);
    updateCombatOutcome(run);
  }
  if (run.screen==='combat') {
    endTurn(c);
    updateCombatOutcome(run);
  }
}

export function screenshotRun(shot, seed) {
  const run=createRun(seed);
  enterRoom(run,availableRooms(run)[0].id);
  if (shot==='cover') return run;
  for (let step=0;step<160;step++) {
    if (run.screen==='combat') playCourierTurn(run);
    else if (run.screen==='reward') {
      if (shot==='reward') return run;
      const pick = run.reward.findIndex(id=>['dynamo','volley','bell','axes','radio','avalanche','battery','rime'].includes(id));
      claimReward(run,pick>=0 ? pick : 2);
    } else if (run.screen==='map') {
      if (shot==='map' && run.room.stage>=2) return run;
      const rooms=availableRooms(run);
      const preferred=run.hp<60?'rest':run.gold>=32?'shop':'fight';
      enterRoom(run,(rooms.find(room=>room.type===preferred)??rooms.find(room=>room.type==='fight')??rooms[0]).id);
    } else if (run.screen==='rest') {
      restAtShelter(run,run.hp<=52?-1:run.deck.findIndex(card=>!card.up && ['flare','ram','rime','volley'].includes(card.id)));
    } else if (run.screen==='shop') {
      buyCard(run,run.stock.findIndex(id=>['dynamo','axes','avalanche','battery','radio','cleat'].includes(id)));
      run.screen='map';
    } else break;
  }
  return run;
}
