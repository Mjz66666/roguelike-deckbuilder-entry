import {shuffle} from './rng.js';

const routes = [
  ['fight'], ['rest','shop'], ['fight','elite','fight'], ['rest','shop','rest'],
  ['elite','fight','fight'], ['rest','shop'], ['boss']
];
const locations = {
  fight:['Rime Cut','Tin Switch','The Split Rail','Cirque Crossing','Glacier Span'],
  elite:['Gantry Nine','Deadman Grade','Broken Pylon'],
  rest:['Wool Stove','Juniper Hut','Snow Shed','Survey Camp'],
  shop:['Tin Exchange','Cable Cache','Beacon Store'],
  boss:['Summit Relay']
};

export function generateMap(random) {
  const names = Object.fromEntries(Object.entries(locations).map(([type, pool]) => [type, shuffle(pool, random)]));
  const rows = routes.map((types, stage) => {
    const ordering = stage > 1 && stage < 5 ? shuffle(types, random) : types;
    return ordering.map((type,lane)=>({
      id:stage + '-' + lane, stage, lane, type, name:names[type].shift(), links:[]
    }));
  });
  for (let stage = 0; stage < rows.length - 1; stage++) {
    const row = rows[stage], next = rows[stage + 1];
    for (const node of row) {
      node.links = next.filter(target => row.length === 1 || next.length === 1 ||
        Math.abs(node.lane / (row.length - 1) - target.lane / (next.length - 1)) <= 0.5
      ).map(target => target.id);
    }
    if (row.length === 3 && next.length === 3) {
      const edge = random() < .5 ? 0 : 2;
      row[edge].links = row[edge].links.filter(id => id !== next[1].id);
    }
  }
  return rows;
}

export function availableRooms(run) {
  if (!run.room) return run.map[0];
  return run.map[run.room.stage + 1]?.filter(node => run.room.links.includes(node.id)) ?? [];
}
