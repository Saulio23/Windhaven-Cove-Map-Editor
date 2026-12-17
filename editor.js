(() => {
  'use strict';
  const TILE = 16;
  // These names and solidity flags mirror the current v0.5 game.js T/TILE_NAMES/SOLID_TILE tables.
  const TILES = [
    {id:'grass',label:'Grass (placeholder)',color:'#71935a',solid:false},
    {id:'dirt',label:'Dirt / mud',color:'#8b6244',solid:false},
    {id:'stone',label:'Natural stone',color:'#858b8c',solid:false},
    {id:'shallow',label:'Shallow freshwater',color:'#5795a6',solid:true},
    {id:'deep',label:'Deep freshwater',color:'#244b69',solid:true}
  ];
  const $ = id => document.getElementById(id);
  const canvas = $('mapCanvas'), ctx = canvas.getContext('2d');
  let map = {format:'whc-editor-project',version:1,areaId:'farm',name:'Farm',w:56,h:44,seed:11,base:'grass',spawn:[27,12],tiles:[]};
  let selected = 'grass', tool = 'paint', zoom = 1, panX = 20, panY = 20, painting = false, panning = false, lastCell = null, lastPointer = null, spaceHeld = false;
  const tileById = id => TILES.find(t => t.id === id) || TILES[0];
  const setStatus = s => $('status').textContent = s;
  function makeBlank(w,h,base='grass') { return Array.from({length:w*h},()=>base); }
  map.tiles = makeBlank(map.w,map.h);
  function syncFields(){ $('areaId').value=map.areaId; $('areaName').value=map.name; $('mapW').value=map.w; $('mapH').value=map.h; $('spawnX').value=map.spawn[0]; $('spawnY').value=map.spawn[1]; $('mapInfo').textContent=`${map.areaId} · ${map.w} × ${map.h} · 16px tiles`; }
  function buildPalette(){
    $('palette').innerHTML='';
    for(const t of TILES){const b=document.createElement('button');b.className='tile-choice'+(t.id===selected?' active':'');b.innerHTML=`<span class="swatch" style="background:${t.color}"></span><span>${t.label}</span>`;b.addEventListener('click',()=>{selected=t.id;buildPalette();setStatus(`Selected ${t.label}.`);});$('palette').appendChild(b);}
  }
  function fitCanvas(){const r=$('canvasWrap').getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));draw();}
  function draw(){
    const dpr=canvas.width/Math.max(1,canvas.clientWidth);ctx.setTransform(dpr,0,0,dpr,0,0);const cw=canvas.clientWidth,ch=canvas.clientHeight;ctx.clearRect(0,0,cw,ch);
    const cell=TILE*zoom, ox=panX, oy=panY;
    ctx.fillStyle='#0b1216';ctx.fillRect(0,0,cw,ch);
    for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
      const t=tileById(map.tiles[y*map.w+x]);const px=ox+x*cell,py=oy+y*cell;
      if(px+cell<0||py+cell<0||px>cw||py>ch)continue;
      ctx.fillStyle=t.color;ctx.fillRect(px,py,cell+0.3,cell+0.3);
      // Lightweight temporary texture so the palette is readable before final tile art exists.
      ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(px+cell*.18,py+cell*.18,Math.max(1,cell*.12),Math.max(1,cell*.12));
      if($('debugToggle').checked&&t.solid){ctx.fillStyle='rgba(255,60,60,.35)';ctx.fillRect(px,py,cell,cell);}
    }
    if($('gridToggle').checked){ctx.beginPath();ctx.strokeStyle=$('debugToggle').checked?'rgba(255,255,255,.28)':'rgba(0,0,0,.22)';ctx.lineWidth=1;for(let x=0;x<=map.w;x++){let px=ox+x*cell;ctx.moveTo(px,oy);ctx.lineTo(px,oy+map.h*cell);}for(let y=0;y<=map.h;y++){let py=oy+y*cell;ctx.moveTo(ox,py);ctx.lineTo(ox+map.w*cell,py);}ctx.stroke();}
    // Spawn marker is always visible, matching the game's debug spawn indication.
    const sx=ox+(map.spawn[0]+.5)*cell,sy=oy+(map.spawn[1]+.5)*cell;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,Math.max(4,cell*.28),0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 11px monospace';ctx.fillText('SPAWN',sx+7,sy-7);
  }
  function canvasCell(e){const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left-panX)/(TILE*zoom),y=(e.clientY-r.top-panY)/(TILE*zoom);return {x:Math.floor(x),y:Math.floor(y)};}
  function paintAt(c){if(c.x<0||c.y<0||c.x>=map.w||c.y>=map.h)return;const size=+$('brushSize').value;const id=tool==='erase'?'grass':selected;for(let yy=0;yy<size;yy++)for(let xx=0;xx<size;xx++){let x=c.x+xx,y=c.y+yy;if(x<map.w&&y<map.h)map.tiles[y*map.w+x]=id;}draw();}
  function beginPan(e){panning=true;painting=false;lastCell=null;lastPointer={x:e.clientX,y:e.clientY};canvas.classList.add('panning');canvas.setPointerCapture(e.pointerId);setStatus('Moving map view. Tiles will not be changed.');}
  canvas.addEventListener('pointerdown',e=>{
    // Pan is deliberately separate from painting. It also works with Space+drag
    // and the middle/right mouse buttons on desktop.
    if(tool==='pan'||spaceHeld||e.button===1||e.button===2){e.preventDefault();beginPan(e);return;}
    if(e.button!==0)return;
    painting=true;lastCell=null;canvas.setPointerCapture(e.pointerId);const c=canvasCell(e);paintAt(c);lastCell=c;
  });
  canvas.addEventListener('pointermove',e=>{
    if(panning&&lastPointer){panX+=e.clientX-lastPointer.x;panY+=e.clientY-lastPointer.y;lastPointer={x:e.clientX,y:e.clientY};draw();return;}
    if(!painting)return;const c=canvasCell(e);if(!lastCell||c.x!==lastCell.x||c.y!==lastCell.y){paintAt(c);lastCell=c;}
  });
  const endPointer=()=>{painting=false;panning=false;lastCell=null;lastPointer=null;canvas.classList.remove('panning');};
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('lostpointercapture',endPointer);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){spaceHeld=true;e.preventDefault();}});
  window.addEventListener('keyup',e=>{if(e.code==='Space'){spaceHeld=false;}});
  window.addEventListener('blur',()=>{spaceHeld=false;endPointer();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const old=zoom;zoom=Math.max(.35,Math.min(3,zoom*(e.deltaY<0?1.12:.89)));const r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;panX=mx-(mx-panX)*(zoom/old);panY=my-(my-panY)*(zoom/old);draw();},{passive:false});
  $('canvasWrap').addEventListener('pointerdown',e=>{if(e.target===canvas)return;});
  document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));canvas.classList.toggle('pan-tool',tool==='pan');setStatus(tool==='pan'?'Pan tool selected. Drag to move the map without editing tiles.':`${tool==='erase'?'Erase':'Paint'} tool selected.`);}));
  $('gridToggle').addEventListener('change',draw);$('debugToggle').addEventListener('change',draw);
  $('resetViewBtn').addEventListener('click',()=>{zoom=1;panX=20;panY=20;draw();});
  $('resizeBtn').addEventListener('click',()=>{const w=Math.max(8,Math.min(160,+$('mapW').value||56)),h=Math.max(8,Math.min(160,+$('mapH').value||44));const next=makeBlank(w,h);for(let y=0;y<Math.min(h,map.h);y++)for(let x=0;x<Math.min(w,map.w);x++)next[y*w+x]=map.tiles[y*map.w+x];map.w=w;map.h=h;map.tiles=next;map.spawn=[Math.min(map.spawn[0],w-1),Math.min(map.spawn[1],h-1)];syncFields();draw();setStatus(`Resized map to ${w} × ${h}.`);});
  $('areaId').addEventListener('change',e=>map.areaId=e.target.value.trim().replace(/[^a-zA-Z0-9_-]/g,'_')||'new_area');$('areaName').addEventListener('change',e=>map.name=e.target.value.trim()||'New Area');
  $('spawnX').addEventListener('change',e=>{map.spawn[0]=Math.max(0,Math.min(map.w-1,+e.target.value||0));draw();});$('spawnY').addEventListener('change',e=>{map.spawn[1]=Math.max(0,Math.min(map.h-1,+e.target.value||0));draw();});
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function saveProject(){const data={...map,tiles:[...map.tiles]};download(`${map.areaId}.whc-project.json`,JSON.stringify(data,null,2),'application/json');setStatus('Editable World Editor project saved.');}
  $('saveBtn').addEventListener('click',saveProject);
  $('openBtn').addEventListener('click',()=>$('fileInput').click());
  $('fileInput').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.format!=='whc-editor-project'||!Array.isArray(d.tiles)||d.tiles.length!==d.w*d.h)throw Error('Not a valid WHC editor project.');map={...d,tiles:[...d.tiles]};syncFields();draw();setStatus(`Opened ${map.areaId}.`);}catch(err){setStatus(`Could not open project: ${err.message}`);}e.target.value='';});
  function makeOps(){
    const ops=[];
    // The v0.5 buildArea() parser understands fill operations. Emit horizontal runs per row;
    // all non-base cells are represented, so the output remains compatible with its current parser.
    for(let y=0;y<map.h;y++){let x=0;while(x<map.w){const id=map.tiles[y*map.w+x];if(id==='grass'){x++;continue;}let end=x+1;while(end<map.w&&map.tiles[y*map.w+end]===id)end++;ops.push(['fill',id,x,y,end-x,1]);x=end;}}
    return ops;
  }
  function exportGame(){
    const safeId=map.areaId.replace(/[^a-zA-Z0-9_-]/g,'_');
    const def={name:map.name,w:map.w,h:map.h,seed:map.seed||11,base:'grass',spawn:[map.spawn[0],map.spawn[1]],ops:makeOps(),exits:[],objects:[]};
    const source=`// WHC World Editor 0.1 export\n// Compatible with Windhaven Cove v0.5 maps.js buildArea() format.\n// Merge this area into AREA_DEFS in maps.js, then rebuild the areas.\nconst EDITOR_AREA_DEFS = ${JSON.stringify({[safeId]:def},null,2)};\n`;
    download(`${safeId}.maps-export.js`,source,'text/javascript');
    setStatus('Game map definition exported. Add it to AREA_DEFS and rebuild areas in the main game (integration notes included in the ZIP).');
  }
  $('exportBtn').addEventListener('click',exportGame);
  $('newBtn').addEventListener('click',()=>{if(!confirm('Start a new blank map? Unsaved changes will be lost.'))return;map={format:'whc-editor-project',version:1,areaId:'new_area',name:'New Area',w:56,h:44,seed:11,base:'grass',spawn:[27,12],tiles:makeBlank(56,44)};syncFields();draw();setStatus('New blank map created.');});
  window.addEventListener('resize',fitCanvas);buildPalette();syncFields();fitCanvas();
})();
