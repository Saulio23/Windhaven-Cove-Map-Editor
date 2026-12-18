(() => {
  'use strict';
  const TILE = 16;
  // The five terrain IDs deliberately map to names already understood by WHC v0.5.
  const TILES = [
    {id:'grass',label:'Grass (placeholder)',color:'#71935a'},
    {id:'dirt',label:'Dirt / mud',color:'#8b6244'},
    {id:'stone',label:'Natural stone',color:'#858b8c'},
    {id:'shallow',label:'Shallow freshwater',color:'#5795a6'},
    {id:'deep',label:'Deep freshwater',color:'#244b69'}
  ];
  const $ = id => document.getElementById(id);
  const canvas = $('mapCanvas'), ctx = canvas.getContext('2d');
  let map = {format:'whc-editor-project',version:2,areaId:'farm_test',name:'Farm Test',w:56,h:44,seed:11,base:'void',spawn:[27,12],exits:[],tiles:[]};
  let selected='grass', tool='paint', zoom=1, panX=20, panY=20, painting=false, panning=false, lastCell=null, lastPointer=null, spaceHeld=false;
  let undoStack=[], redoStack=[], strokeSnapshot=null, changedInStroke=false;
  const HISTORY_LIMIT=100;
  const tileById=id=>TILES.find(t=>t.id===id)||TILES[0];
  const setStatus=s=>$('status').textContent=s;
  const makeBlank=(w,h,base=null)=>Array.from({length:w*h},()=>base);
  map.tiles=makeBlank(map.w,map.h,'grass');
  const cloneMap=()=>JSON.parse(JSON.stringify(map));
  function pushUndo(snapshot=cloneMap()){
    undoStack.push(snapshot); if(undoStack.length>HISTORY_LIMIT)undoStack.shift(); redoStack=[]; updateHistoryButtons();
  }
  function updateHistoryButtons(){ $('undoBtn').disabled=!undoStack.length; $('redoBtn').disabled=!redoStack.length; }
  function restoreMap(data){map={...data,exits:Array.isArray(data.exits)?data.exits:[],tiles:[...data.tiles]};syncFields();draw();updateHistoryButtons();}
  function undo(){if(!undoStack.length)return;redoStack.push(cloneMap());restoreMap(undoStack.pop());setStatus('Undo complete.');}
  function redo(){if(!redoStack.length)return;undoStack.push(cloneMap());restoreMap(redoStack.pop());setStatus('Redo complete.');}
  function syncFields(){ $('areaId').value=map.areaId; $('areaName').value=map.name; $('mapW').value=map.w; $('mapH').value=map.h; $('spawnX').value=map.spawn[0]; $('spawnY').value=map.spawn[1]; $('mapInfo').textContent=`${map.areaId} · ${map.w} × ${map.h} · 16px tiles · ${map.tiles.filter(t=>t!==null).length} placed · ${(map.exits||[]).length} exits`; }
  function buildPalette(){
    $('palette').innerHTML='';
    for(const t of TILES){const b=document.createElement('button');b.className='tile-choice'+(t.id===selected?' active':'');b.innerHTML=`<span class="swatch" style="background:${t.color}"></span><span>${t.label}</span>`;b.addEventListener('click',()=>{selected=t.id;buildPalette();if(tool==='eyedropper')selectTool('paint');setStatus(`Selected ${t.label}. Painting adds or replaces a tile.`);});$('palette').appendChild(b);}
  }
  function fitCanvas(){const r=$('canvasWrap').getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));draw();}
  function draw(){
    const dpr=canvas.width/Math.max(1,canvas.clientWidth);ctx.setTransform(dpr,0,0,dpr,0,0);const cw=canvas.clientWidth,ch=canvas.clientHeight;ctx.clearRect(0,0,cw,ch);
    const cell=TILE*zoom,ox=panX,oy=panY;ctx.fillStyle='#0b1216';ctx.fillRect(0,0,cw,ch);
    for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
      const id=map.tiles[y*map.w+x],px=ox+x*cell,py=oy+y*cell;if(px+cell<0||py+cell<0||px>cw||py>ch)continue;
      if(id===null){if($('debugToggle').checked){ctx.fillStyle='rgba(255,60,60,.20)';ctx.fillRect(px,py,cell,cell);}continue;}
      const t=tileById(id);ctx.fillStyle=t.color;ctx.fillRect(px,py,cell+.3,cell+.3);
      ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(px+cell*.18,py+cell*.18,Math.max(1,cell*.12),Math.max(1,cell*.12));
      // Placeholder solidity mirrors the current v0.5 flags. Planned shallow-water walkability is a later game change.
      if($('debugToggle').checked&&(id==='shallow'||id==='deep')){ctx.fillStyle='rgba(255,60,60,.35)';ctx.fillRect(px,py,cell,cell);}
    }
    if($('gridToggle').checked){ctx.beginPath();ctx.strokeStyle=$('debugToggle').checked?'rgba(255,255,255,.28)':'rgba(0,0,0,.22)';ctx.lineWidth=1;for(let x=0;x<=map.w;x++){let px=ox+x*cell;ctx.moveTo(px,oy);ctx.lineTo(px,oy+map.h*cell);}for(let y=0;y<=map.h;y++){let py=oy+y*cell;ctx.moveTo(ox,py);ctx.lineTo(ox+map.w*cell,py);}ctx.stroke();}
    for(const ex of (map.exits||[])){const px=ox+ex.x*cell,py=oy+ex.y*cell;ctx.fillStyle=ex.mode==='interaction'?'rgba(255,190,70,.72)':'rgba(70,220,190,.72)';ctx.fillRect(px,py,(ex.w||1)*cell,(ex.h||1)*cell);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.strokeRect(px+1,py+1,(ex.w||1)*cell-2,(ex.h||1)*cell-2);if($('debugToggle').checked){ctx.fillStyle='#fff';ctx.font='bold 10px monospace';ctx.fillText(ex.id,px+2,py+11);}}
    const sx=ox+(map.spawn[0]+.5)*cell,sy=oy+(map.spawn[1]+.5)*cell;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,Math.max(4,cell*.28),0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 11px monospace';ctx.fillText('SPAWN',sx+7,sy-7);
    syncMapInfo();
  }
  function syncMapInfo(){ $('mapInfo').textContent=`${map.areaId} · ${map.w} × ${map.h} · 16px tiles · ${map.tiles.filter(t=>t!==null).length} placed · ${(map.exits||[]).length} exits`; }
  function canvasCell(e){const r=canvas.getBoundingClientRect();return{x:Math.floor((e.clientX-r.left-panX)/(TILE*zoom)),y:Math.floor((e.clientY-r.top-panY)/(TILE*zoom))};}
  function inBounds(c){return c.x>=0&&c.y>=0&&c.x<map.w&&c.y<map.h;}
  function applyAt(c){if(!inBounds(c))return false;const size=+$('brushSize').value,id=tool==='remove'?null:selected;let changed=false;for(let yy=0;yy<size;yy++)for(let xx=0;xx<size;xx++){const x=c.x+xx,y=c.y+yy;if(x>=map.w||y>=map.h)continue;const i=y*map.w+x;if(map.tiles[i]!==id){map.tiles[i]=id;changed=true;}}if(changed){changedInStroke=true;draw();}return changed;}
  function interpolatePaint(from,to){let x0=from.x,y0=from.y,x1=to.x,y1=to.y,dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){applyAt({x:x0,y:y0});if(x0===x1&&y0===y1)break;const e2=2*err;if(e2>=dy){err+=dy;x0+=sx;}if(e2<=dx){err+=dx;y0+=sy;}}}
  function floodFill(start){if(!inBounds(start))return;const index=start.y*map.w+start.x,old=map.tiles[index],next=selected;if(old===next)return;pushUndo();const stack=[start],seen=new Uint8Array(map.w*map.h);while(stack.length){const p=stack.pop();if(!inBounds(p))continue;const i=p.y*map.w+p.x;if(seen[i]||map.tiles[i]!==old)continue;seen[i]=1;map.tiles[i]=next;stack.push({x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1});}draw();setStatus('Filled connected region.');}
  function selectTool(next){tool=next;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));canvas.classList.toggle('pan-tool',tool==='pan');setStatus(({pan:'Pan tool selected. Drag to move the map without editing tiles.',remove:'Remove Tile selected. Drag to cut away cells and create irregular map edges.',fill:'Fill tool selected. Tap a connected region to fill it.',eyedropper:'Eyedropper selected. Tap a placed tile to select its terrain.',paint:'Paint tool selected. Drag to add or replace tiles.'})[tool]||'Tool selected.');}
  function beginPan(e){panning=true;painting=false;lastCell=null;lastPointer={x:e.clientX,y:e.clientY};canvas.classList.add('panning');canvas.setPointerCapture(e.pointerId);setStatus('Moving map view. Tiles will not be changed.');}
  function addConnection(c){
    if(!inBounds(c))return;
    const id=prompt('Unique exit ID:',`exit_${(map.exits||[]).length+1}`);if(!id)return;
    const to=prompt('Destination map ID (must match another exported area):','test_area_b');if(!to)return;
    const ew=Math.max(1,Math.min(12,+(prompt('Exit width in tiles:','1')||1))),eh=Math.max(1,Math.min(12,+(prompt('Exit height in tiles:','1')||1)));
    const ax=+(prompt('Arrival X tile on destination map:','2')||0),ay=+(prompt('Arrival Y tile on destination map:','2')||0);
    const mode=prompt('Type "walk" for automatic walk-through, or "interact" for button-operated doorway:','walk');if(!mode)return;
    const face=prompt('Arrival facing: n, s, e or w','s')||'s';
    const faces={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};
    const exit={id:id.trim().replace(/[^a-zA-Z0-9_-]/g,'_'),x:c.x,y:c.y,w:Math.min(ew,map.w-c.x),h:Math.min(eh,map.h-c.y),to:to.trim(),at:[ax,ay],face:faces[face.toLowerCase()]||[0,1],mode:mode.toLowerCase().startsWith('i')?'interaction':'walk'};
    if(!Array.isArray(map.exits))map.exits=[];pushUndo();map.exits.push(exit);draw();setStatus(`Added ${exit.mode} exit ${exit.id} → ${exit.to} (${ax}, ${ay}).`);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(tool==='pan'||spaceHeld||e.button===1||e.button===2){e.preventDefault();beginPan(e);return;}if(e.button!==0)return;
    const c=canvasCell(e);if(!inBounds(c))return;
    if(tool==='connection'){addConnection(c);return;}
    if(tool==='fill'){floodFill(c);return;}
    if(tool==='eyedropper'){const id=map.tiles[c.y*map.w+c.x];if(id!==null){selected=id;buildPalette();setStatus(`Picked ${tileById(id).label}.`);}else setStatus('That cell is empty.');return;}
    painting=true;strokeSnapshot=cloneMap();changedInStroke=false;lastCell=null;canvas.setPointerCapture(e.pointerId);applyAt(c);lastCell=c;
  });
  canvas.addEventListener('pointermove',e=>{
    if(panning&&lastPointer){panX+=e.clientX-lastPointer.x;panY+=e.clientY-lastPointer.y;lastPointer={x:e.clientX,y:e.clientY};draw();return;}
    if(!painting)return;const c=canvasCell(e);if(!lastCell||c.x!==lastCell.x||c.y!==lastCell.y){if(lastCell)interpolatePaint(lastCell,c);else applyAt(c);lastCell=c;}
  });
  const endPointer=()=>{if(painting&&changedInStroke&&strokeSnapshot){pushUndo(strokeSnapshot);}painting=false;panning=false;lastCell=null;lastPointer=null;strokeSnapshot=null;changedInStroke=false;canvas.classList.remove('panning');};
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){spaceHeld=true;e.preventDefault();}if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo();}if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();redo();}});
  window.addEventListener('keyup',e=>{if(e.code==='Space')spaceHeld=false;});window.addEventListener('blur',()=>{spaceHeld=false;endPointer();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const old=zoom;zoom=Math.max(.35,Math.min(3,zoom*(e.deltaY<0?1.12:.89)));const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;panX=mx-(mx-panX)*(zoom/old);panY=my-(my-panY)*(zoom/old);draw();},{passive:false});
  document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>selectTool(b.dataset.tool)));
  $('undoBtn').addEventListener('click',undo);$('redoBtn').addEventListener('click',redo);$('gridToggle').addEventListener('change',draw);$('debugToggle').addEventListener('change',draw);
  $('resetViewBtn').addEventListener('click',()=>{zoom=1;panX=20;panY=20;draw();});
  $('resizeBtn').addEventListener('click',()=>{const w=Math.max(8,Math.min(160,+$('mapW').value||56)),h=Math.max(8,Math.min(160,+$('mapH').value||44));if(w===map.w&&h===map.h)return;pushUndo();const next=makeBlank(w,h,null);for(let y=0;y<Math.min(h,map.h);y++)for(let x=0;x<Math.min(w,map.w);x++)next[y*w+x]=map.tiles[y*map.w+x];map.w=w;map.h=h;map.tiles=next;map.spawn=[Math.min(map.spawn[0],w-1),Math.min(map.spawn[1],h-1)];syncFields();draw();setStatus(`Resized map to ${w} × ${h}. New cells are empty; use Paint to add terrain.`);});
  $('areaId').addEventListener('change',e=>{map.areaId=e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g,'_')||'new_area';syncMapInfo();});$('areaName').addEventListener('change',e=>map.name=e.target.value.trim()||'New Area');
  $('spawnX').addEventListener('change',e=>{map.spawn[0]=Math.max(0,Math.min(map.w-1,+e.target.value||0));draw();});$('spawnY').addEventListener('change',e=>{map.spawn[1]=Math.max(0,Math.min(map.h-1,+e.target.value||0));draw();});
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function saveProject(){download(`${map.areaId}.whc-project.json`,JSON.stringify({...map,tiles:[...map.tiles]},null,2),'application/json');setStatus('Editable World Editor project saved.');}
  $('saveBtn').addEventListener('click',saveProject);$('openBtn').addEventListener('click',()=>$('fileInput').click());
  $('fileInput').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.format!=='whc-editor-project'||!Array.isArray(d.tiles)||d.tiles.length!==d.w*d.h)throw Error('Not a valid WHC editor project.');if(!Number.isInteger(d.w)||!Number.isInteger(d.h)||d.w<1||d.h<1)throw Error('Invalid map dimensions.');if(d.tiles.some(t=>t!==null&&!TILES.some(v=>v.id===t)))throw Error('Project contains an unknown terrain ID.');undoStack=[];redoStack=[];restoreMap({...d,version:2});setStatus(`Opened ${map.areaId}.`);}catch(err){setStatus(`Could not open project: ${err.message}`);}e.target.value='';});
  function makeOps(){const ops=[];for(let y=0;y<map.h;y++){let x=0;while(x<map.w){const id=map.tiles[y*map.w+x];if(id===null){x++;continue;}let end=x+1;while(end<map.w&&map.tiles[y*map.w+end]===id)end++;ops.push(['fill',id,x,y,end-x,1]);x=end;}}return ops;}
  function exportGame(){
    if(!map.tiles.some(t=>t!==null)){setStatus('Cannot export an entirely empty map. Add some terrain first.');return;}
    const [sx,sy]=map.spawn;if(map.tiles[sy*map.w+sx]===null){setStatus('Cannot export: the spawn position is on an empty cell. Move the spawn onto a placed tile.');return;}
    const safeId=map.areaId.replace(/[^a-zA-Z0-9_-]/g,'_');const def={name:map.name,w:map.w,h:map.h,seed:map.seed||11,base:'void',spawn:[sx,sy],ops:makeOps(),exits:(map.exits||[]).map(e=>({rect:[e.x,e.y,e.w||1,e.h||1],to:e.to,at:e.at,face:e.face,tile:'path',mode:e.mode,id:e.id})),objects:[]};
    const source=`// WHC World Editor 0.3 export\n// Uses the existing v0.5 AREA_DEFS / buildArea() operation format.\n// Requires the small VOID-tile compatibility change described in integration/README.md.\nObject.assign(AREA_DEFS, ${JSON.stringify({[safeId]:def},null,2)});\n`;
    download(`${safeId}.maps_custom.js`,source,'text/javascript');setStatus('Custom map exported with connections. Load all custom map scripts after maps.js and before game.js.');
  }
  $('exportBtn').addEventListener('click',exportGame);
  $('newBtn').addEventListener('click',()=>{if(!confirm('Start a new empty map? Unsaved changes will be lost.'))return;pushUndo();map={format:'whc-editor-project',version:2,areaId:'new_area',name:'New Area',w:56,h:44,seed:11,base:'void',spawn:[27,12],exits:[],tiles:makeBlank(56,44,null)};syncFields();draw();setStatus('New empty map created. Paint adds terrain; Remove Tile cuts the outline.');});
  buildPalette();syncFields();updateHistoryButtons();fitCanvas();
})();
