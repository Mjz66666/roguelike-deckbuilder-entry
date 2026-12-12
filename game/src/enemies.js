const strike = n => ({kind:'strike', n});
const guard = n => ({kind:'guard', n});
const charge = n => ({kind:'charge', n});
const expose = n => ({kind:'expose', n});
export const ENEMIES = {
  jack: {name:'Crag Jack', hp:29, art:'jack', moves:[strike(9), guard(8), strike(13)]},
  kite: {name:'Wire Kite', hp:19, art:'kite', moves:[expose(2), strike(7), charge(2)]},
  bore: {name:'Switchback Bore', hp:43, art:'bore', moves:[guard(11), strike(14), strike(9)]},
  crane: {name:'Signal Crane', hp:32, art:'kite', moves:[strike(8), charge(3), strike(9)]},
  warden: {name:'Gantry Warden', hp:62, art:'bore', moves:[strike(14), charge(3), strike(16), guard(14)]},
  relay: {name:'The White Relay', hp:104, art:'relay', moves:[strike(15), expose(2), strike(23), guard(15), charge(3)]}
};
export function makeEnemies(type, stage, random) {
  let group;
  if (type === 'boss') group = ['relay'];
  else if (type === 'elite') group = stage >= 4 ? ['warden','kite'] : ['warden'];
  else if (stage === 0) group = ['jack','kite'];
  else group = random() < 0.5 ? ['bore', 'kite'] : ['jack', 'crane'];
  return group.map((id, i) => {
    const spec = ENEMIES[id];
    const hp = spec.hp + (type === 'fight' ? Math.max(0, stage - 1) * 2 : 0);
    return {...spec, id:i, hp, maxHp:hp, block:0, force:0, frost:0, mark:0, weak:0, move:0};
  });
}
