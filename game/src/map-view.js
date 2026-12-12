import {ROOM_TYPES} from './config.js';
import {availableRooms} from './map-gen.js';

function stationPosition(node, map) {
  const x = 7 + node.stage * 14.3;
  const offset = node.lane - (map[node.stage].length - 1) / 2;
  return [x, 69 - node.stage * 5.7 + offset * 24];
}

export function renderMap(run) {
  const available = availableRooms(run);
  return `<section class="screen map-screen">
    <div class="screen-heading"><div><span class="eyebrow">ALPINE POSTAL SERVICE / ROUTE CHART</span>
    <h1>The Summit Line</h1><p>Choose a connected stop. Every route terminates at the White Relay.</p></div>
    <span class="track-count">${run.visited.length} <small>/ 7 STOPS</small></span></div>
    <div class="map-field">
      <canvas class="landscape" data-landscape="dark" width="1200" height="435" aria-hidden="true"></canvas>
      <canvas class="map-lines" width="1200" height="435" aria-hidden="true"></canvas>
      ${run.map.flat().map(node=>{
        const [type,icon] = ROOM_TYPES[node.type];
        const [x,y] = stationPosition(node,run.map);
        const index = available.indexOf(node);
        const state = index>=0 ? 'open' : run.visited.includes(node.id) ? 'visited' : 'closed';
        return `<button class="station ${state} ${node.type}" style="left:${x}%;top:${y}%"
          data-action="room" data-value="${node.id}" ${index<0 ? 'disabled' : ''} title="${type}">
          <span class="station-icon">${icon}</span><strong>${node.name}</strong>
          ${index>=0 ? `<kbd>${index+1}</kbd>` : ''}</button>`;
      }).join('')}
    </div>
    <div class="map-legend">${Object.values(ROOM_TYPES).map(([type,icon])=>`<span><b>${icon}</b> ${type}</span>`).join('')}</div>
  </section>`;
}

export function paintRoute(canvas,run) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const byId = Object.fromEntries(run.map.flat().map(node=>[node.id,node]));
  const available = availableRooms(run).map(node=>node.id);
  for (const node of run.map.flat()) for (const id of node.links) {
    const next = byId[id];
    const [x,y] = stationPosition(node,run.map);
    const [nx,ny] = stationPosition(next,run.map);
    const travelled = run.visited.includes(node.id) && run.visited.includes(id);
    const reachable = run.room?.id === node.id && available.includes(id);
    ctx.beginPath();
    ctx.moveTo(x*canvas.width/100,y*canvas.height/100);
    ctx.lineTo(nx*canvas.width/100,ny*canvas.height/100);
    ctx.strokeStyle = reachable ? '#ffca79' : travelled ? '#eab16f' : '#d1dfc69a';
    ctx.lineWidth = reachable || travelled ? 4 : 2;
    ctx.setLineDash(reachable || travelled ? [] : [5,6]);
    ctx.stroke();
  }
}
