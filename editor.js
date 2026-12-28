(() => {
  'use strict';
  const TILE=16, LEVELS=8, LEVEL_PX=32;
  // Terrain IDs and colours follow the supplied WHC 0.3 game.js renderer.
  const TILES=[
    {id:'deep',label:'Deep freshwater',color:'#25608a'},
    {id:'shallow',label:'Shallow freshwater',color:'#4aa3c7'},
    {id:'sand',label:'Sand',color:'#e3cf8f'},
    {id:'grass',label:'Grass',color:'#71935a'},
    {id:'dirt',label:'Dirt / mud',color:'#8a5a35'},
    {id:'floor',label:'Wood floor',color:'#a9835a'},
    {id:'wall',label:'Wood wall',color:'#5a4636'},
    {id:'stone',label:'Natural stone',color:'#8a8f96'},
    {id:'path',label:'Stone / dirt path',color:'#c8b58a'},
    {id:'plank',label:'Wood planks',color:'#9b7648'},
    {id:'hedge',label:'Hedge',color:'#2a5a30'},
    {id:'cliff',label:'Rock / cliff',color:'#6b6f76'}
  ];
  const MATERIALS=[
    ['auto','Automatic'],['earth','Natural earth / rock'],['sandstone','Sandstone'],['rock','Exposed rock'],['packed-earth','Packed earth'],['brick','Brick retaining wall'],['stone','Dressed stone'],['timber','Timber retaining wall']
  ];
  const $=id=>document.getElementById(id), canvas=$('mapCanvas'),ctx=canvas.getContext('2d');
  let map={format:'whc-editor-project',version:4,areaId:'farm_test',name:'Farm Test',w:56,h:44,seed:11,base:'void',spawn:[27,12],exits:[],tiles:[],elevation:[],stairs:[],cliffOverrides:{}};
  let selected='grass',tool='paint',selectedLevel=1,zoom=1,panX=20,panY=20,painting=false,panning=false,lastCell=null,lastPointer=null,spaceHeld=false;
  let undoStack=[],redoStack=[],strokeSnapshot=null,changedInStroke=false;const HISTORY_LIMIT=100;
  const tileById=id=>TILES.find(t=>t.id===id)||TILES[3],cloneMap=()=>JSON.parse(JSON.stringify(map));
  const setStatus=s=>$('status').textContent=s,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const makeBlank=(w,h,base=null)=>Array.from({length:w*h},()=>base);
  map.tiles=makeBlank(map.w,map.h,'grass');map.elevation=makeBlank(map.w,map.h,0);
  function pushUndo(snapshot=cloneMap()){undoStack.push(snapshot);if(undoStack.length>HISTORY_LIMIT)undoStack.shift();redoStack=[];updateHistoryButtons();}
  function updateHistoryButtons(){$('undoBtn').disabled=!undoStack.length;$('redoBtn').disabled=!redoStack.length;}
  function normalizeMap(d){
    const n={...d,version:4,exits:Array.isArray(d.exits)?d.exits:[],stairs:Array.isArray(d.stairs)?d.stairs:[],cliffOverrides:d.cliffOverrides&&typeof d.cliffOverrides==='object'?d.cliffOverrides:{},tiles:[...d.tiles]};
    n.elevation=Array.isArray(d.elevation)&&d.elevation.length===d.w*d.h?d.elevation.map((v,i)=>n.tiles[i]===null?null:clamp(Number.isFinite(+v)?Math.round(+v):0,0,7)):n.tiles.map(t=>t===null?null:0);
    for(let i=0;i<n.tiles.length;i++)if(n.tiles[i]===null)n.elevation[i]=null;
    n.stairs=n.stairs.filter(s=>Number.isInteger(s.x)&&Number.isInteger(s.y)&&s.x>=0&&s.y>=0&&s.x<n.w&&s.y<n.h).map(s=>({...s,widthTiles:clamp(Math.round(Number(s.widthTiles)||2),1,8)}));
    return n;
  }
  function restoreMap(data){map=normalizeMap(data);syncFields();draw();updateHistoryButtons();}
  function undo(){if(!undoStack.length)return;redoStack.push(cloneMap());restoreMap(undoStack.pop());setStatus('Undo complete.');}
  function redo(){if(!redoStack.length)return;undoStack.push(cloneMap());restoreMap(redoStack.pop());setStatus('Redo complete.');}
  function syncFields(){$('areaId').value=map.areaId;$('areaName').value=map.name;$('mapW').value=map.w;$('mapH').value=map.h;$('spawnX').value=map.spawn[0];$('spawnY').value=map.spawn[1];$('levelSelect').value=String(selectedLevel);$('mapInfo').textContent=`${map.areaId} · ${map.w} × ${map.h} · ${map.tiles.filter(t=>t!==null).length} placed · ${map.stairs.length} stairs`;}
  function buildPalette(){$('palette').innerHTML='';for(const t of TILES){const b=document.createElement('button');b.className='tile-choice'+(t.id===selected?' active':'');b.innerHTML=`<span class="swatch" style="background:${t.color}"></span><span>${t.label}</span>`;b.addEventListener('click',()=>{selected=t.id;buildPalette();if(tool==='eyedropper')selectTool('paint');setStatus(`Selected ${t.label}.`);});$('palette').appendChild(b);}}
  function fitCanvas(){const r=$('canvasWrap').getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));draw();}
  const idx=(x,y)=>y*map.w+x, stairContains=(st,x,y)=>{const w=clamp(Math.round(Number(st.widthTiles)||2),1,8);return st.orientation==='ew'?(x===st.x&&y>=st.y&&y<st.y+w):(y===st.y&&x>=st.x&&x<st.x+w);}, elev=(x,y)=>{if(x<0||y<0||x>=map.w||y>=map.h)return -1;const v=map.elevation[idx(x,y)];return v==null?-1:v;};
  function hash(x,y){return ((x*73856093)^(y*19349663))>>>0;}
  function drawGround(id,x,y,px,py,cell){const h=hash(x,y),t=tileById(id);ctx.fillStyle=t.color;ctx.fillRect(px,py,cell+.25,cell+.25);const sx=v=>px+v*cell/16,sy=v=>py+v*cell/16,sw=v=>Math.max(1,v*cell/16);
    if(id==='grass'){if(h%5===0){ctx.fillStyle='#91b56a';ctx.fillRect(sx((h>>3)%12+2),sy((h>>6)%12+2),sw(2),sw(1));}if(h%11===0){ctx.fillStyle='#b3c978';ctx.fillRect(sx((h>>4)%12+2),sy((h>>7)%12+2),sw(1),sw(2));}}
    else if(id==='sand'){if(h%4===0){ctx.fillStyle='#d1bb78';ctx.fillRect(sx((h>>3)%13+1),sy((h>>6)%13+1),sw(2),sw(1));}}
    else if(id==='dirt'){ctx.fillStyle='#7d5532';if(h%3===0)ctx.fillRect(sx((h>>3)%12+2),sy((h>>6)%12+2),sw(2),sw(1));}
    else if(id==='floor'||id==='wall'){ctx.fillStyle=id==='floor'?'#8f6a44':'#46362a';ctx.fillRect(px,sy(7),cell,sw(1));ctx.fillRect(sx((x+y)%2?4:11),py,sw(1),cell*.44);ctx.fillRect(sx((x+y)%2?11:4),sy(8),sw(1),cell*.5);}
    else if(id==='path'||id==='stone'||id==='cliff'){ctx.fillStyle=id==='path'?'#b5a276':'#737980';if(h%3===0)ctx.fillRect(sx((h>>3)%12+2),sy((h>>6)%12+2),sw(3),sw(1));}
    else if(id==='plank'){ctx.fillStyle='#7a5a34';ctx.fillRect(px,sy(5),cell,sw(1));ctx.fillRect(px,sy(11),cell,sw(1));}
    else if(id==='hedge'){ctx.fillStyle='#1f4524';ctx.fillRect(sx((h>>2)%10),sy((h>>5)%10+3),sw(5),sw(4));}
    else if(id==='shallow'||id==='deep'){ctx.fillStyle=id==='shallow'?'#7fd0e6':'#2d6e9c';if(h%3===0)ctx.fillRect(sx(4),sy(6),sw(6),sw(1));}}
  function autoMaterial(a,b){const pair=[a,b];if(pair.includes('sand'))return 'sandstone';if(pair.includes('path')||pair.includes('stone'))return 'stone';if(pair.includes('floor')||pair.includes('plank')||pair.includes('wall'))return 'timber';if(pair.includes('cliff'))return 'rock';if(pair.includes('dirt'))return 'packed-earth';return 'earth';}
  function materialColor(m){return ({earth:['#684b35','#96704c'],sandstone:['#9c8052','#d0b47a'],rock:['#535a60','#858b91'], 'packed-earth':['#795338','#a4774f'],brick:['#874a3c','#bd7560'],stone:['#747b80','#b0b4b5'],timber:['#69452d','#a8794d']})[m]||['#684b35','#96704c'];}
  function overrideKey(x,y,dir){return `${x},${y},${dir}`;}
  function cliffMat(x,y,nx,ny,dir){const ov=map.cliffOverrides[overrideKey(x,y,dir)];if(ov)return ov;return autoMaterial(map.tiles[idx(x,y)],(nx>=0&&ny>=0&&nx<map.w&&ny<map.h)?map.tiles[idx(nx,ny)]:'void');}
  // Three-quarter top-down presentation: retain square 16px map cells (the game grid),
  // draw upper surfaces first, then the visible south/east vertical faces toward the viewer.
  function drawCliffRect(x,y,dir,low,high,cell,ox,oy){
    const diff=high-low;if(diff<=0)return;
    const px=ox+x*cell,top=oy+y*cell-high*LEVEL_PX*zoom,faceH=diff*LEVEL_PX*zoom;
    const mat=cliffMat(x,y,dir==='S'?x:x+1,dir==='S'?y+1:y,dir),c=materialColor(mat);
    ctx.save();ctx.lineWidth=Math.max(1,zoom);ctx.strokeStyle='#302b27';
    if(dir==='S'){
      const fy=top+cell;ctx.fillStyle=c[0];ctx.fillRect(px,fy,cell,faceH);
      ctx.fillStyle=c[1];ctx.fillRect(px,fy,cell,Math.max(2,2*zoom));
      ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(px,fy+faceH*.55,cell,faceH*.45);
      ctx.strokeRect(px+.5,fy+.5,cell-1,Math.max(1,faceH-1));
    }else{
      const sideW=Math.max(3*zoom,cell*.32),fx=px+cell-sideW;
      ctx.fillStyle=c[0];ctx.fillRect(fx,top,sideW,cell+faceH);
      ctx.fillStyle=c[1];ctx.fillRect(fx,top,sideW,Math.max(2,2*zoom));
      ctx.fillStyle='rgba(0,0,0,.16)';ctx.fillRect(fx+sideW*.65,top,sideW*.35,cell+faceH);
      ctx.strokeRect(fx+.5,top+.5,sideW-1,cell+faceH-1);
    }
    ctx.restore();
  }
  function draw(){
    const dpr=canvas.width/Math.max(1,canvas.clientWidth);ctx.setTransform(dpr,0,0,dpr,0,0);
    const cw=canvas.clientWidth,ch=canvas.clientHeight;ctx.clearRect(0,0,cw,ch);ctx.fillStyle='#0b1216';ctx.fillRect(0,0,cw,ch);
    const cell=TILE*zoom,ox=panX,oy=panY;
    // Ghost footprints sit on the base plane, beneath raised platforms.
    if($('ghostToggle').checked){ctx.save();ctx.globalAlpha=.16;for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const i=idx(x,y);if(map.tiles[i]===null||(map.elevation[i]||0)===0)continue;ctx.fillStyle=tileById(map.tiles[i]).color;ctx.fillRect(ox+x*cell,oy+y*cell,cell,cell);}ctx.restore();}
    // Square tile tops are retained to match WHC's 16x16 world grid. The three-quarter
    // camera is expressed through back-to-front row ordering and visible south/east faces.
    const ground=[];for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const i=idx(x,y);if(map.tiles[i]!==null)ground.push({x,y,z:map.elevation[i]||0,id:map.tiles[i]});}
    ground.sort((a,b)=>(a.y-b.y)||(a.z-b.z)||(a.x-b.x));
    for(const t of ground){const px=ox+t.x*cell,py=oy+t.y*cell-t.z*LEVEL_PX*zoom;if(px+cell<0||py+cell<0||px>cw||py>ch)continue;drawGround(t.id,t.x,t.y,px,py,cell);
      // Restrained top-plane lighting gives tiles a consistent overhead/front-lit read.
      ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(px,py,cell,Math.max(1,zoom));
      ctx.fillStyle='rgba(0,0,0,.075)';ctx.fillRect(px,py+cell-Math.max(1,zoom),cell,Math.max(1,zoom));
    }
    // Visible front and right-hand retaining faces are drawn after platform tops.
    for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const z=elev(x,y);if(z<0)continue;const south=elev(x,y+1),east=elev(x+1,y);if(south>=0&&z>south)drawCliffRect(x,y,'S',south,z,cell,ox,oy);if(east>=0&&z>east)drawCliffRect(x,y,'E',east,z,cell,ox,oy);}
    // Stair footprints are 2 tiles wide by default, perpendicular to their travel direction.
    for(const st of map.stairs){const width=clamp(Math.round(Number(st.widthTiles)||2),1,8),ns=st.orientation!=='ew';
      const x0=st.x,y0=st.y,x1=x0+(ns?width:1),y1=y0+(ns?1:width);
      const zTop=Math.max(st.fromLevel??0,st.toLevel??1),px=ox+x0*cell,py=oy+y0*cell-zTop*LEVEL_PX*zoom;
      ctx.save();ctx.fillStyle='#8b7658';ctx.strokeStyle='#e4c99a';ctx.lineWidth=Math.max(1,zoom);
      const rw=(x1-x0)*cell,rh=(y1-y0)*cell;ctx.fillRect(px+cell*.08,py+cell*.08,rw-cell*.16,rh-cell*.16);
      ctx.strokeStyle='#5c4630';ctx.lineWidth=Math.max(1,zoom);ctx.strokeRect(px+cell*.08,py+cell*.08,rw-cell*.16,rh-cell*.16);
      ctx.strokeStyle='#e4c99a';ctx.lineWidth=Math.max(1,zoom);
      const treadCount=Math.max(4,Math.abs((st.toLevel??1)-(st.fromLevel??0))*4);
      for(let k=1;k<treadCount;k++){const f=k/treadCount;ctx.beginPath();if(ns){const yy=py+cell*.08+rh*.84*f;ctx.moveTo(px+cell*.08,yy);ctx.lineTo(px+rw-cell*.08,yy);}else{const xx=px+cell*.08+rw*.84*f;ctx.moveTo(xx,py+cell*.08);ctx.lineTo(xx,py+rh-cell*.08);}ctx.stroke();}
      ctx.restore();
    }
    if($('gridToggle').checked){ctx.strokeStyle=$('debugToggle').checked?'rgba(255,255,255,.35)':'rgba(0,0,0,.25)';ctx.lineWidth=1;for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){if(map.tiles[idx(x,y)]===null)continue;const py=oy+y*cell-(map.elevation[idx(x,y)]||0)*LEVEL_PX*zoom;ctx.strokeRect(ox+x*cell+.5,py+.5,cell-1,cell-1);}}
    for(const ex of map.exits||[]){const px=ox+ex.x*cell,py=oy+ex.y*cell-(elev(ex.x,ex.y)>-1?elev(ex.x,ex.y):0)*LEVEL_PX*zoom;ctx.fillStyle=ex.mode==='interaction'?'rgba(255,190,70,.72)':'rgba(70,220,190,.72)';ctx.fillRect(px,py,(ex.w||1)*cell,(ex.h||1)*cell);ctx.strokeStyle='#fff';ctx.strokeRect(px+1,py+1,(ex.w||1)*cell-2,(ex.h||1)*cell-2);if($('debugToggle').checked){ctx.fillStyle='#fff';ctx.font='bold 10px monospace';ctx.fillText(ex.id,px+2,py+11);}}
    const sx=ox+(map.spawn[0]+.5)*cell,sy=oy+(map.spawn[1]+.5)*cell-(Math.max(0,elev(map.spawn[0],map.spawn[1]))*LEVEL_PX*zoom);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,Math.max(4,cell*.28),0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 11px monospace';ctx.fillText('SPAWN',sx+7,sy-7);
    if($('debugToggle').checked){ctx.font='bold 10px monospace';for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const z=elev(x,y);if(z<0)continue;ctx.fillStyle='#fff';ctx.fillText(`E${z}`,ox+x*cell+2,oy+y*cell-z*LEVEL_PX*zoom+11);}}
    syncMapInfo();
  }
  function syncMapInfo(){$('mapInfo').textContent=`${map.areaId} · ${map.w} × ${map.h} · ${map.tiles.filter(t=>t!==null).length} placed · ${map.stairs.length} stairs`;}
  function canvasCell(e){const r=canvas.getBoundingClientRect(),cell=TILE*zoom;let gx=(e.clientX-r.left-panX)/cell,gy=(e.clientY-r.top-panY)/cell;let best=null,dist=Infinity;const cx=Math.floor(gx),cy=Math.floor(gy);for(let y=cy-2;y<=cy+2;y++)for(let x=cx-2;x<=cx+2;x++){if(x<0||y<0||x>=map.w||y>=map.h||map.tiles[idx(x,y)]===null)continue;const z=map.elevation[idx(x,y)]||0,top=y-z*LEVEL_PX/TILE,dx=gx-(x+.5),dy=gy-(top+.5),d=dx*dx+dy*dy;if(d<dist){dist=d;best={x,y};}}return best||{x:cx,y:cy};}
  function inBounds(c){return c&&c.x>=0&&c.y>=0&&c.x<map.w&&c.y<map.h;}
  function applyAt(c){if(!inBounds(c))return false;const size=+$('brushSize').value;let changed=false;for(let yy=0;yy<size;yy++)for(let xx=0;xx<size;xx++){const x=c.x+xx,y=c.y+yy;if(x>=map.w||y>=map.h)continue;const i=idx(x,y);if(tool==='remove'){if(map.tiles[i]!==null){map.tiles[i]=null;map.elevation[i]=null;map.stairs=map.stairs.filter(s=>!stairContains(s,x,y));changed=true;}}else if(tool==='raise'||tool==='lower'){if(map.tiles[i]!==null){const v=clamp((map.elevation[i]||0)+(tool==='raise'?1:-1),0,7);if(v!==map.elevation[i]){map.elevation[i]=v;changed=true;}}}else if(tool==='elevation'){if(map.tiles[i]!==null&&map.elevation[i]!==selectedLevel){map.elevation[i]=selectedLevel;changed=true;}}else if(tool==='paint'){if(map.tiles[i]!==selected||map.elevation[i]==null){map.tiles[i]=selected;map.elevation[i]=selectedLevel;changed=true;}}}
    if(changed){changedInStroke=true;draw();}return changed;}
  function interpolatePaint(a,b){let x0=a.x,y0=a.y,x1=b.x,y1=b.y,dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){applyAt({x:x0,y:y0});if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}}}
  function floodFill(start){if(!inBounds(start))return;const i0=idx(start.x,start.y),old=map.tiles[i0],next=selected;if(old===next)return;pushUndo();const stack=[start],seen=new Uint8Array(map.w*map.h);while(stack.length){const p=stack.pop();if(!inBounds(p))continue;const i=idx(p.x,p.y);if(seen[i]||map.tiles[i]!==old)continue;seen[i]=1;map.tiles[i]=next;if(map.elevation[i]==null)map.elevation[i]=selectedLevel;stack.push({x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1});}draw();setStatus('Filled connected region.');}
  function selectTool(next){tool=next;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));canvas.classList.toggle('pan-tool',tool==='pan');const msg={pan:'Pan selected. Drag to move the map.',remove:'Remove Tile selected.',fill:'Bucket Fill selected.',eyedropper:'Eyedropper selected.',paint:'Paint / Add selected. New tiles use the selected elevation.',raise:'Raise selected. Each stroke raises tiles by one level.',lower:'Lower selected. Each stroke lowers tiles by one level.',elevation:'Elevation Paint selected. Paint the chosen elevation onto existing ground.',stair:'Staircase placement selected. Tap a ground tile to place or edit a staircase.',cliff:'Cliff Override selected. Tap an elevated tile, then choose a visible edge and material.'};setStatus(msg[tool]||'Tool selected.');}
  function beginPan(e){panning=true;painting=false;lastCell=null;lastPointer={x:e.clientX,y:e.clientY};canvas.classList.add('panning');canvas.setPointerCapture(e.pointerId);}
  function addConnection(c){if(!inBounds(c))return;const id=prompt('Unique exit ID:',`exit_${map.exits.length+1}`);if(!id)return;const to=prompt('Destination map ID:','test_area_b');if(!to)return;const ew=clamp(+(prompt('Exit width in tiles:','1')||1),1,12),eh=clamp(+(prompt('Exit height in tiles:','1')||1),1,12),ax=+(prompt('Arrival X tile:','2')||0),ay=+(prompt('Arrival Y tile:','2')||0),mode=prompt('Type "walk" or "interact":','walk');if(!mode)return;const face=prompt('Arrival facing: n, s, e or w','s')||'s',faces={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]},exit={id:id.trim().replace(/[^a-zA-Z0-9_-]/g,'_'),x:c.x,y:c.y,w:Math.min(ew,map.w-c.x),h:Math.min(eh,map.h-c.y),to:to.trim(),at:[ax,ay],face:faces[face.toLowerCase()]||[0,1],mode:mode.toLowerCase().startsWith('i')?'interaction':'walk'};pushUndo();map.exits.push(exit);draw();setStatus(`Added ${exit.mode} exit ${exit.id}.`);}
  function addStair(c){
    if(!inBounds(c)||map.tiles[idx(c.x,c.y)]===null){setStatus('Place stairs on existing ground.');return;}
    const orientation=prompt('Stair orientation: "ns" (north–south) or "ew" (east–west):','ns');if(!orientation)return;
    const orient=orientation.toLowerCase().startsWith('e')?'ew':'ns';
    const width=clamp(+(prompt('Staircase width in tiles (default 2):','2')||2),1,8);
    const from=clamp(+(prompt('Lower / starting elevation (0–7):',String(map.elevation[idx(c.x,c.y)]||0))||0),0,7);
    const to=clamp(+(prompt('Upper / destination elevation (0–7):',String(Math.min(7,from+1)))||from+1),0,7);
    if(from===to){setStatus('Stairs must connect two different elevations.');return;}
    const cells=[];for(let n=0;n<width;n++){const x=c.x+(orient==='ns'?n:0),y=c.y+(orient==='ew'?n:0);if(x>=map.w||y>=map.h||map.tiles[idx(x,y)]===null){setStatus(`The ${width}-tile-wide staircase needs ${width} adjacent ground tiles. Nothing placed.`);return;}cells.push({x,y});}
    pushUndo();map.stairs=map.stairs.filter(s=>!cells.some(p=>stairContains(s,p.x,p.y))); 
    map.stairs.push({id:`stair_${Date.now().toString(36)}`,x:c.x,y:c.y,orientation:orient,widthTiles:width,fromLevel:from,toLevel:to,bidirectional:true});
    draw();setStatus(`Placed ${orient.toUpperCase()} staircase, ${width} tiles wide, connecting elevation ${from} to ${to}.`);
  }
  function overrideCliff(c){if(!inBounds(c)||map.tiles[idx(c.x,c.y)]===null){setStatus('Select a tile with an elevation boundary.');return;}const dirs=[];for(const [dir,nx,ny] of [['S',c.x,c.y+1],['E',c.x+1,c.y]]){if(elev(c.x,c.y)>elev(nx,ny)&&elev(nx,ny)>=0)dirs.push(dir);}if(!dirs.length){setStatus('No visible south/east cliff boundary on this tile. Try the higher tile at the boundary.');return;}const dir=prompt(`Choose cliff edge (${dirs.join('/')}) or type AUTO to reset:`,dirs[0]);if(!dir)return;const d=dir.toUpperCase();if(d==='AUTO'){pushUndo();for(const k of Object.keys(map.cliffOverrides))if(k.startsWith(`${c.x},${c.y},`))delete map.cliffOverrides[k];draw();return;}if(!dirs.includes(d)){setStatus('That edge is not a visible cliff boundary.');return;}const choices=MATERIALS.map(m=>`${m[0]} = ${m[1]}`).join('\n'),material=prompt(`Cliff material for ${d} edge:\n${choices}`,cliffMat(c.x,c.y,c.x+(d==='E'?1:0),c.y+(d==='S'?1:0),d));if(!material)return;pushUndo();if(material==='auto')delete map.cliffOverrides[overrideKey(c.x,c.y,d)];else if(MATERIALS.some(m=>m[0]===material))map.cliffOverrides[overrideKey(c.x,c.y,d)]=material;else setStatus('Unknown material; no change made.');draw();}
  canvas.addEventListener('pointerdown',e=>{if(tool==='pan'||spaceHeld||e.button===1||e.button===2){e.preventDefault();beginPan(e);return;}if(e.button!==0)return;const c=canvasCell(e);if(!inBounds(c))return;if(tool==='connection'){addConnection(c);return;}if(tool==='stair'){addStair(c);return;}if(tool==='cliff'){overrideCliff(c);return;}if(tool==='fill'){floodFill(c);return;}if(tool==='eyedropper'){const id=map.tiles[idx(c.x,c.y)];if(id!==null){selected=id;selectedLevel=map.elevation[idx(c.x,c.y)]||0;$('levelSelect').value=String(selectedLevel);buildPalette();setStatus(`Picked ${tileById(id).label}, elevation ${selectedLevel}.`);}return;}painting=true;strokeSnapshot=cloneMap();changedInStroke=false;lastCell=null;canvas.setPointerCapture(e.pointerId);applyAt(c);lastCell=c;});
  canvas.addEventListener('pointermove',e=>{if(panning&&lastPointer){panX+=e.clientX-lastPointer.x;panY+=e.clientY-lastPointer.y;lastPointer={x:e.clientX,y:e.clientY};draw();return;}if(!painting)return;const c=canvasCell(e);if(c&&(!lastCell||c.x!==lastCell.x||c.y!==lastCell.y)){if(lastCell)interpolatePaint(lastCell,c);else applyAt(c);lastCell=c;}});
  const endPointer=()=>{if(painting&&changedInStroke&&strokeSnapshot)pushUndo(strokeSnapshot);painting=false;panning=false;lastCell=null;lastPointer=null;strokeSnapshot=null;changedInStroke=false;canvas.classList.remove('panning');};
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){spaceHeld=true;e.preventDefault();}if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo();}if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();redo();}});window.addEventListener('keyup',e=>{if(e.code==='Space')spaceHeld=false;});window.addEventListener('blur',()=>{spaceHeld=false;endPointer();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const old=zoom;zoom=clamp(zoom*(e.deltaY<0?1.12:.89),.35,3);const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;panX=mx-(mx-panX)*(zoom/old);panY=my-(my-panY)*(zoom/old);draw();},{passive:false});
  document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>selectTool(b.dataset.tool)));$('undoBtn').addEventListener('click',undo);$('redoBtn').addEventListener('click',redo);$('gridToggle').addEventListener('change',draw);$('debugToggle').addEventListener('change',draw);$('ghostToggle').addEventListener('change',draw);
  $('levelSelect').addEventListener('change',e=>{selectedLevel=clamp(+e.target.value,0,7);setStatus(`Selected elevation ${selectedLevel}. New painted ground and Elevation Paint use this level.`);});
  $('resetViewBtn').addEventListener('click',()=>{zoom=1;panX=20;panY=20;draw();});
  $('resizeBtn').addEventListener('click',()=>{const w=clamp(+$('mapW').value||56,8,160),h=clamp(+$('mapH').value||44,8,160);if(w===map.w&&h===map.h)return;pushUndo();const tiles=makeBlank(w,h,null),elevation=makeBlank(w,h,null);for(let y=0;y<Math.min(h,map.h);y++)for(let x=0;x<Math.min(w,map.w);x++){tiles[y*w+x]=map.tiles[idx(x,y)];elevation[y*w+x]=map.elevation[idx(x,y)];}map.w=w;map.h=h;map.tiles=tiles;map.elevation=elevation;map.stairs=map.stairs.filter(s=>s.x+(s.orientation==='ew'?1:(s.widthTiles||2))<=w&&s.y+(s.orientation==='ew'?(s.widthTiles||2):1)<=h);map.spawn=[Math.min(map.spawn[0],w-1),Math.min(map.spawn[1],h-1)];syncFields();draw();setStatus(`Resized map to ${w} × ${h}.`);});
  $('areaId').addEventListener('change',e=>{map.areaId=e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g,'_')||'new_area';syncMapInfo();});$('areaName').addEventListener('change',e=>map.name=e.target.value.trim()||'New Area');$('spawnX').addEventListener('change',e=>{map.spawn[0]=clamp(+e.target.value||0,0,map.w-1);draw();});$('spawnY').addEventListener('change',e=>{map.spawn[1]=clamp(+e.target.value||0,0,map.h-1);draw();});
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function saveProject(){download(`${map.areaId}.whc-project.json`,JSON.stringify({...map,tiles:[...map.tiles],elevation:[...map.elevation]},null,2),'application/json');setStatus('Editable v0.4.1 project saved with elevation and 2-tile-default staircase data.');}
  $('saveBtn').addEventListener('click',saveProject);$('openBtn').addEventListener('click',()=>$('fileInput').click());
  $('fileInput').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.format!=='whc-editor-project'||!Array.isArray(d.tiles)||d.tiles.length!==d.w*d.h)throw Error('Not a valid WHC editor project.');if(!Number.isInteger(d.w)||!Number.isInteger(d.h)||d.w<1||d.h<1)throw Error('Invalid map dimensions.');if(d.tiles.some(t=>t!==null&&!TILES.some(v=>v.id===t)))throw Error('Project contains an unknown terrain ID.');undoStack=[];redoStack=[];restoreMap(d);setStatus(`Opened ${map.areaId}. ${Array.isArray(d.elevation)?'Elevation data loaded.':'Legacy project loaded at elevation 0.'}`);}catch(err){setStatus(`Could not open project: ${err.message}`);}e.target.value='';});
  function makeOps(){const ops=[];for(let y=0;y<map.h;y++){let x=0;while(x<map.w){const id=map.tiles[idx(x,y)];if(id===null){x++;continue;}let end=x+1;while(end<map.w&&map.tiles[idx(end,y)]===id)end++;ops.push(['fill',id,x,y,end-x,1]);x=end;}}return ops;}
  function exportGame(){if(!map.tiles.some(t=>t!==null)){setStatus('Cannot export an entirely empty map.');return;}const [sx,sy]=map.spawn;if(map.tiles[idx(sx,sy)]===null){setStatus('Cannot export: spawn is on an empty cell.');return;}const safeId=map.areaId.replace(/[^a-zA-Z0-9_-]/g,'_');const elevationData={version:1,levels:map.elevation.map((v,i)=>map.tiles[i]===null?null:clamp(v??0,0,7)),levelHeightPx:LEVEL_PX,stairs:map.stairs.map(s=>({...s})),cliffMaterialMode:'auto-with-overrides',cliffOverrides:{...map.cliffOverrides},camera:'three-quarter-top-down-square-grid',notes:'Elevation data is exported for the planned WHC main-game elevation patch. The supplied v0.3 game.js does not yet interpret this field.'};const def={name:map.name,w:map.w,h:map.h,seed:map.seed||11,base:'void',spawn:[sx,sy],ops:makeOps(),exits:(map.exits||[]).map(e=>({rect:[e.x,e.y,e.w||1,e.h||1],to:e.to,at:e.at,face:e.face,tile:'path',mode:e.mode,id:e.id})),objects:[],elevation:elevationData};const source=`// WHC World Editor 0.4.1 – Three-quarter elevation export\n// Compatible with the existing v0.5 AREA_DEFS / buildArea() map-definition structure.\n// The current main game ignores the optional elevation property until the separate elevation patch is installed.\n// Load this file after maps.js and before game.js, as with existing custom maps.\nObject.assign(AREA_DEFS, ${JSON.stringify({[safeId]:def},null,2)});\n`;download(`${safeId}.maps_custom.js`,source,'text/javascript');setStatus('Exported terrain, connections, elevation and staircase width metadata. Main-game elevation support is a separate patch.');}
  $('exportBtn').addEventListener('click',exportGame);
  $('newBtn').addEventListener('click',()=>{if(!confirm('Start a new empty map? Unsaved changes will be lost.'))return;pushUndo();map={format:'whc-editor-project',version:4,areaId:'new_area',name:'New Area',w:56,h:44,seed:11,base:'void',spawn:[27,12],exits:[],tiles:makeBlank(56,44,null),elevation:makeBlank(56,44,null),stairs:[],cliffOverrides:{}};syncFields();draw();setStatus('New empty map created.');});
  buildPalette();syncFields();updateHistoryButtons();fitCanvas();
})();
