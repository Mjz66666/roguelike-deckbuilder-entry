import {seededRandom} from './rng.js';

function polygon(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx,x,y,r,color) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function paintLandscape(canvas) {
  const ctx = canvas.getContext('2d');
  const {width:w,height:h} = canvas;
  const mood = canvas.dataset.landscape;
  const random = seededRandom(17);
  ctx.save();
  ctx.scale(w/1000,h/400);
  ctx.fillStyle = mood === 'dark' ? '#153b38' : '#cbdcce';
  ctx.fillRect(0,0,1000,400);
  const sun = mood === 'dark' ? '#e3a45f' : '#f4b56e';
  circle(ctx,757,102,64,sun);
  for (let y=55; y<160; y+=6) line(ctx,[[680,y],[834,y]],mood === 'dark' ? '#153b383b' : '#cbdcce55');
  const contours = [
    {color:'#9eb7a9', ridge:[[0,160],[78,96],[114,111],[221,22],[284,88],[319,65],[473,187],[556,133],[659,197],[778,114],[824,142],[906,63],[1000,153]]},
    {color:'#719890', ridge:[[0,215],[96,155],[154,193],[242,115],[306,184],[359,142],[405,166],[501,77],[547,131],[580,121],[633,177],[682,155],[798,235],[907,171],[1000,211]]},
    {color:'#48766e', ridge:[[0,264],[100,210],[155,219],[294,294],[410,250],[475,269],[620,210],[666,223],[761,177],[872,220],[920,200],[1000,233]]},
    {color:'#28534f', ridge:[[0,283],[106,273],[233,322],[412,294],[516,316],[692,270],[820,282],[1000,250]]}
  ];
  for (const [layer,{color,ridge}] of contours.entries()) {
    const shape = [...ridge,[1000,400],[0,400]];
    polygon(ctx,shape,color);
    ctx.save();
    polygon(ctx,shape);
    ctx.clip();
    for (const [index,[x,y]] of ridge.entries()) {
      if (index === 0 || index === ridge.length-1) continue;
      const peak = y < ridge[index-1][1] && y < ridge[index+1][1];
      if (peak && layer < 3) {
        polygon(ctx,[[x,y],[x+18,y+21],[x+66,y+94],[x+25,y+78],[x+19,y+47],[x+2,y+56],[x-12,y+27],[x-52,y+63]],layer === 0 ? '#e2e8d6' : '#bbd1c1');
      }
      if (peak) polygon(ctx,[[x,y],[x+13,y+28],[x+27,y+43],[x+52,400],[x+112,400],[x+55,y+52]],'#15363143');
    }
    for (let j=0;j<340;j++) {
      const x=random()*1000, y=random()*400, length=3+random()*19;
      line(ctx,[[x,y],[x+length,y-length*.38]],random()<.5 ? '#15383334':'#ffeac036',.8);
    }
    ctx.restore();
  }
  if (mood === 'field') {
    line(ctx,[[0,321],[136,330],[348,325],[624,336],[1000,314]],'#dfbd7c',2);
    line(ctx,[[0,333],[136,340],[348,334],[624,346],[1000,327]],'#142c2c',3);
    for (let x=10;x<1000;x+=24) {
      const y=x<624 ? 329+Math.sin(x/80)*4+x*.012 : 344-(x-624)*.057;
      line(ctx,[[x-5,y+6],[x+8,y-7]],'#1f403b',3);
    }
  }
  for (let j=0;j<2600;j++) {
    const x=random()*1000, y=random()*400;
    ctx.fillStyle = random()<.5 ? '#f9ead22b' : '#10292222';
    ctx.fillRect(x,y,random()*2+.4,.7);
  }
  ctx.restore();
}

export function paintMachine(canvas) {
  const ctx = canvas.getContext('2d');
  const art = canvas.dataset.machine;
  const ink = '#183837', edge = '#0d2526', iron = '#49736d', snow = '#a8c4af', gold = '#f7bd75', red = '#ce6850';
  const plate = (p,color=iron) => polygon(ctx,p,color,edge,2.5);
  const cable = (p,color=gold,width=2) => line(ctx,p,color,width);
  const bolt = (x,y) => { circle(ctx,x,y,3,edge); circle(ctx,x-.6,y-.6,1.15,snow); };
  const visor = (p) => { plate(p,edge); const [x,y] = p[0]; cable([[x+6,y+5],[x+23,y+5]],gold,3); };
  ctx.fillStyle='#152e2e58';
  ctx.beginPath(); ctx.ellipse(120,160,93,10,0,0,Math.PI*2); ctx.fill();
  if (art === 'kite') {
    plate([[108,90],[69,77],[22,24],[92,40],[118,72]],ink);
    plate([[127,89],[177,73],[228,22],[154,40],[120,72]],ink);
    plate([[27,26],[80,48],[102,76],[67,68]],snow);
    plate([[222,24],[160,48],[138,75],[174,65]],snow);
    for (const x of [60,77,162,179]) cable([[x,45],[x+4,61]],iron,3);
    plate([[103,72],[123,55],[147,74],[138,111],[119,133],[99,108]],red);
    visor([[105,77],[136,77],[139,91],[103,92]]);
    plate([[102,107],[120,117],[137,105],[132,123],[121,139],[108,127]],iron);
    cable([[118,138],[112,150],[123,154]],gold,2);
    bolt(96,68); bolt(147,68); bolt(119,108);
  } else {
    const mass = art !== 'jack';
    if (art === 'relay') {
      plate([[70,144],[95,45],[113,12],[128,12],[149,48],[174,144]],ink);
      cable([[74,128],[152,50],[93,50],[165,128]],gold,3);
      plate([[107,22],[122,5],[140,23],[122,41]],snow);
      circle(ctx,122,23,7,red);
    }
    plate([[68,106],[98,107],[79,135],[69,151],[39,156],[41,144],[56,134]],ink);
    plate([[155,100],[178,99],[187,131],[204,143],[202,153],[177,149],[165,134]],ink);
    plate([[88,110],[107,117],[109,145],[100,159],[74,158],[72,149],[85,138]],iron);
    plate([[143,112],[161,106],[170,138],[187,151],[184,160],[157,158],[146,141]],iron);
    plate([[55,84],[77,58],[139,50],[175,68],[192,97],[162,121],[96,124],[55,106]],ink);
    plate([[56,83],[83,58],[137,52],[155,65],[119,84],[78,95]],snow);
    plate([[78,95],[119,84],[155,65],[164,105],[124,122],[94,118]],iron);
    plate([[142,65],[156,48],[185,56],[204,79],[195,104],[164,104]],mass ? red : iron);
    visor([[164,67],[191,68],[198,83],[161,83]]);
    plate([[168,97],[210,84],[220,89],[210,102],[186,111]],mass ? snow : red);
    if (mass) plate([[177,105],[214,105],[227,112],[214,125],[182,120]],red);
    for (let i=0;i<5;i++) cable([[97+i*8,98-i*2],[101+i*8,109-i*2]],ink,3);
    cable([[64,101],[84,112],[93,137]],gold);
    cable([[142,85],[150,106],[149,126]],gold);
    for (const [x,y] of [[68,88],[85,75],[147,98],[193,96],[87,147],[168,142]]) bolt(x,y);
  }
}

export function paintCardGlyph(canvas) {
  const ctx = canvas.getContext('2d');
  const accent = canvas.dataset.color, paper='#f5e8cb', ink='#203c38';
  const kind = canvas.dataset.glyph;
  const random = seededRandom(52);
  ctx.fillStyle = accent;
  ctx.fillRect(0,0,160,61);
  for (let i=0;i<160;i++) {
    const x=random()*160,y=random()*61;
    line(ctx,[[x,y],[x+8,y-3]],'#f9edd847',.6);
  }
  circle(ctx,80,31,23,paper);
  if (kind === 'hook') {
    line(ctx,[[66,41],[90,17],[101,21],[97,33],[88,36]],ink,6);
    line(ctx,[[61,43],[73,47]],ink,4);
  } else if (kind === 'shield') {
    polygon(ctx,[[63,19],[80,14],[97,19],[94,36],[80,48],[66,36]],ink);
    line(ctx,[[70,29],[77,35],[90,23]],paper,3);
  } else if (kind === 'peak') {
    polygon(ctx,[[52,44],[72,18],[82,30],[91,14],[109,44]],ink);
    line(ctx,[[67,26],[72,21],[77,28]],paper,2);
  } else if (kind === 'spikes') {
    polygon(ctx,[[59,45],[67,19],[79,28],[71,44]],ink);
    polygon(ctx,[[76,44],[86,15],[100,23],[91,44]],ink);
  } else if (kind === 'burst') {
    polygon(ctx,[[83,10],[87,24],[104,23],[93,33],[98,46],[83,39],[73,48],[73,36],[56,32],[73,26]],ink);
  } else {
    for(let r=7;r<=19;r+=6) {
      ctx.beginPath(); ctx.arc(80,31,r,.2,Math.PI*1.9);
      ctx.lineWidth=2.5; ctx.strokeStyle=ink; ctx.stroke();
    }
  }
}

export function paintArtwork(root) {
  root.querySelectorAll('[data-landscape]').forEach(paintLandscape);
  root.querySelectorAll('[data-machine]').forEach(paintMachine);
  root.querySelectorAll('[data-glyph]').forEach(paintCardGlyph);
}
