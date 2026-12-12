// Amounts are [base, tuned]. Each operation is resolved in printed order.
const attack = (name, cost, rarity, symbol, ...ops) => ({name, cost, rarity, symbol, ops, type:'Attack'});
const skill = (name, cost, rarity, symbol, ...ops) => ({name, cost, rarity, symbol, ops, type:'Skill'});
const power = (name, cost, rarity, symbol, ...ops) => ({name, cost, rarity, symbol, ops, type:'Power'});

export const CARDS = {
  hook: attack('Line Hook', 1, 'Basic', 'hook', ['hit',7,10]),
  brace: skill('Snow Brace', 1, 'Basic', 'shield', ['block',6,9]),
  flare: attack('Signal Flare', 1, 'Basic', 'burst', ['hit',5,8], ['mark',2,3]),
  sling: skill('Return Cable', 0, 'Basic', 'coil', ['draw',1,2], ['exhaust']),
  ram: attack('Freight Ram', 2, 'Basic', 'peak', ['hit',14,19]),
  ricochet: attack('Twin Spikes', 1, 'Common', 'spikes', ['hit',4,5], ['hit',4,5]),
  gaiter: skill('Wind Gaiter', 1, 'Common', 'shield', ['block',8,11], ['weak',1,2]),
  volley: attack('Icefall', 1, 'Common', 'peak', ['sweep',6,9]),
  wax: skill('Track Wax', 0, 'Common', 'coil', ['draw',1,2], ['block',3,4], ['exhaust']),
  pocket: attack('Pocket Pick', 0, 'Common', 'hook', ['hit',4,6], ['retain']),
  rime: attack('Rime Needle', 1, 'Common', 'spikes', ['hit',4,6], ['frost',4,6]),
  tag: skill('Survey Tag', 0, 'Common', 'burst', ['mark',2,3], ['exhaust']),
  bell: skill('Shelter Bell', 1, 'Uncommon', 'shield', ['block',11,15], ['retain']),
  counter: attack('Shoulder Check', 1, 'Uncommon', 'peak', ['blockHit',4,8]),
  dynamo: power('Boot Dynamo', 1, 'Uncommon', 'coil', ['plating',3,5]),
  axes: power('Climbing Axes', 1, 'Uncommon', 'spikes', ['force',2,3]),
  thermal: skill('Thermal Flask', 0, 'Uncommon', 'burst', ['energy',1,2], ['exhaust']),
  gasket: skill('Ice Jacket', 1, 'Uncommon', 'shield', ['block',7,10], ['allFrost',3,4]),
  avalanche: attack('Cornice Break', 2, 'Rare', 'peak', ['sweep',15,20], ['exhaust']),
  battery: power('Relay Battery', 2, 'Rare', 'coil', ['generator',1,2]),
  radio: skill('Weather Radio', 1, 'Rare', 'burst', ['draw',3,4], ['energy',1,1]),
  cleat: attack('Crux Cleat', 1, 'Rare', 'hook', ['frostHit',8,11])
};

export const STARTER = ['ram','brace','hook','hook','hook','brace','flare','sling','brace'];
export const TARGET_OPS = ['hit','mark','weak','frost','blockHit','frostHit'];
const describe = {
  hit:n=>`Deal <b>${n}</b> damage.`, block:n=>`Gain <b>${n}</b> block.`,
  mark:n=>`Apply <b>${n}</b> Exposed.`, draw:n=>`Draw <b>${n}</b>.`,
  exhaust:()=> 'Exhaust.', retain:()=> 'Retain.',
  weak:n=>`Apply <b>${n}</b> Weakened.`, sweep:n=>`Deal <b>${n}</b> to all.`,
  frost:n=>`Apply <b>${n}</b> Frost.`, allFrost:n=>`Apply <b>${n}</b> Frost to all.`,
  blockHit:n=>`Deal <b>${n}</b> + your block as damage.`,
  frostHit:n=>`Deal <b>${n}</b> + twice their Frost.`,
  plating:n=>`Gain <b>${n}</b> block each turn.`, force:n=>`Attacks deal <b>+${n}</b> per hit.`,
  energy:n=>`Gain <b>${n}</b> energy.`, generator:n=>`Gain <b>${n}</b> energy each turn.`
};
export function cardRules(card) {
  return CARDS[card.id].ops.map(([op, base, tuned]) => describe[op](card.up ? tuned : base)).join(' ');
}
