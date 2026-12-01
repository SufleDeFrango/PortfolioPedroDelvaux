(()=>{
'use strict';
const SPRITE_DATA={idle:'../../imagens/extraidas/imagem-018.png',walk:'../../imagens/extraidas/imagem-019.png',run:'../../imagens/extraidas/imagem-020.png',jump:'../../imagens/extraidas/imagem-021.png',fall:'../../imagens/extraidas/imagem-022.png',roll:'../../imagens/extraidas/imagem-023.png'};
const BACKGROUND_DATA='../../imagens/extraidas/imagem-024.webp';
const OBSTACLE_DATA={
computer:"../../imagens/extraidas/imagem-025.png",
lampCyan:"../../imagens/extraidas/imagem-026.png",
lampGreen:"../../imagens/extraidas/imagem-027.png",
lampWhite:"../../imagens/extraidas/imagem-028.png",
lampRed:"../../imagens/extraidas/imagem-029.png"
};
const $=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const W=canvas.width,H=canvas.height,GROUND=259,CHAR_SIZE=80;
const ANIMS={
 idle:{frames:8,fps:6},walk:{frames:8,fps:10},run:{frames:8,fps:14},
 jump:{frames:10,fps:12},fall:{frames:4,fps:10},roll:{frames:8,fps:13}
};
const sprites={};let assetsLoaded=0,assetErrors=[];
const obstacleSprites={};
const background=new Image();let backgroundLoaded=false;
background.onload=()=>{backgroundLoaded=true;assetsLoaded++;prepareBackground();enableWhenReady();render();};
background.onerror=()=>{assetErrors.push('background');enableWhenReady();};
background.src=BACKGROUND_DATA;
for(const name of Object.keys(ANIMS)){
 const image=new Image();sprites[name]=image;
 image.onload=()=>{assetsLoaded++;enableWhenReady();render();};
 image.onerror=()=>{assetErrors.push(name);enableWhenReady();};
 image.src=SPRITE_DATA[name];
}
for(const [name,src] of Object.entries(OBSTACLE_DATA)){
 const image=new Image();obstacleSprites[name]=image;
 image.onload=()=>{assetsLoaded++;enableWhenReady();render();};
 image.onerror=()=>{assetErrors.push(name);enableWhenReady();};
 image.src=src;
}
function enableWhenReady(){
 const total=Object.keys(ANIMS).length+1+Object.keys(OBSTACLE_DATA).length;
 if(assetsLoaded+assetErrors.length===total){
  $('start').disabled=false;
  $('start').textContent=mode==='over'?'JOGAR NOVAMENTE':'COMEÇAR';
  $('overlayText').textContent=assetErrors.length
   ? 'Alguns gráficos não carregaram ('+assetErrors.join(', ')+'), mas você já pode jogar.'
   : 'Pule os computadores e abaixe-se para passar sob as luminárias.';
 }
}
let mode='ready',lastTime=0,score=0,best=0;try{best=Number(localStorage.getItem('officeRunBest')||0);}catch(e){best=0;}
let speed=225,passed=0,spawnTimer=1.55,obstacles=[],distance=0,duckHeld=false;
let player={x:150,y:GROUND-CHAR_SIZE,vy:0,onGround:true,anim:'idle',frame:0,animClock:0};
$('best').textContent=String(best).padStart(5,'0');

// The provided office panorama contains several distinct office areas. It is repeated
// in alternating mirrored copies to create a long, seamless scrolling background.
const bgTile=document.createElement('canvas');bgTile.width=W;bgTile.height=H;
const bgCtx=bgTile.getContext('2d');bgCtx.imageSmoothingEnabled=false;
function prepareBackground(){if(!backgroundLoaded)return;bgCtx.clearRect(0,0,W,H);bgCtx.drawImage(background,0,0,W,H);}
function drawBackground(){
 if(!backgroundLoaded){ctx.fillStyle='#1c2940';ctx.fillRect(0,0,W,H);return;}
 const offset=distance% (W*2);
 for(let i=-1;i<3;i++){
  const x=i*W-offset;
  ctx.save();
  if(Math.abs(i)%2===1){ctx.translate(x+W,0);ctx.scale(-1,1);ctx.drawImage(bgTile,0,0);}
  else ctx.drawImage(bgTile,x,0);
  ctx.restore();
 }
}
function pixelRect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function drawComputer(o){
 const image=obstacleSprites.computer;
 const w=46,h=41.4,x=Math.round(o.x),y=GROUND-h;
 if(!image||!image.complete||!image.naturalWidth){
  pixelRect(x+3,y+3,40,27,'#9aa7b8');pixelRect(x+6,y+6,34,21,'#24334d');
  pixelRect(x+18,y+30,10,6,'#aeb8c8');pixelRect(x+8,y+36,30,5,'#68758b');return;
 }
 ctx.imageSmoothingEnabled=false;
 // Original computer/desk artwork at 30% of the previous display size.
 ctx.drawImage(image,x,y,w,h);
}
function currentLampColor(){return ['Ciano','Verde','Branco','Vermelho'][Math.floor(passed/15)%4];}
function drawLight(o){
 const color=['Cyan','Green','White','Red'][Math.floor(passed/15)%4];
 const image=obstacleSprites['lamp'+color];
 const w=69,h=23,x=Math.round(o.x),y=GROUND-78;
 pixelRect(x+33,0,3,y+3,'#596477');
 pixelRect(x+34,0,1,y+3,'#aab4c4');
 pixelRect(x+29,0,11,3,'#7b879a');
 if(!image||!image.complete||!image.naturalWidth){
  pixelRect(x+30,y,8,8,'#7b879a');pixelRect(x+5,y+8,59,5,'#d6dbe3');
  pixelRect(x+10,y+13,49,5,'#7b879a');return;
 }
 ctx.imageSmoothingEnabled=false;
 // Original hanging lamp artwork at 30% of the previous display size.
 ctx.drawImage(image,x,y,w,h);
}
function drawPlayer(){
 const image=sprites[player.anim]||sprites.idle;
 if(!image||!image.complete||!image.naturalWidth){
  const x=Math.round(player.x+20),y=Math.round(player.y+12);
  pixelRect(x+10,y+3,24,24,'#e7c49a');
  pixelRect(x+7,y+27,31,29,'#4f83bd');
  pixelRect(x+5,y+52,12,18,'#26364f');pixelRect(x+27,y+52,12,18,'#26364f');
  pixelRect(x+13,y+11,4,4,'#202536');pixelRect(x+27,y+11,4,4,'#202536');
  return;
 }
 const data=ANIMS[player.anim]||ANIMS.idle;
 const frame=Math.max(0,Math.min(data.frames-1,player.frame));
 // Each PNG is a horizontal strip of exact 64x64 transparent frames. roll.png is 512x64/8 frames.
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,frame*64,0,64,64,Math.round(player.x),Math.round(player.y),CHAR_SIZE,CHAR_SIZE);
}
function render(){
 ctx.clearRect(0,0,W,H);drawBackground();
 for(const obstacle of obstacles){if(obstacle.type==='computer')drawComputer(obstacle);else drawLight(obstacle);}
 // Small ground shadow under the character.
 pixelRect(player.x+22,GROUND-2,38,3,'#101725');drawPlayer();

}
function setAnimation(name){if(player.anim!==name){player.anim=name;player.frame=0;player.animClock=0;}}
function startGame(){
 mode='play';score=0;speed=225;passed=0;spawnTimer=1.5;obstacles=[];distance=0;duckHeld=false;
 player={x:150,y:GROUND-CHAR_SIZE,vy:0,onGround:true,anim:'walk',frame:0,animClock:0};
 $('score').textContent='00000';$('overlay').classList.add('hidden');
 lastTime=performance.now();requestAnimationFrame(loop);
}
$('start').addEventListener('click',startGame);
function jump(){if(mode!=='play'||!player.onGround||duckHeld)return;player.vy=-610;player.onGround=false;setAnimation('jump');}
function setDuck(value){duckHeld=value;}
window.addEventListener('keydown',event=>{
 if(['Space','ArrowUp','ArrowDown'].includes(event.code))event.preventDefault();
 if((event.code==='Space'||event.code==='ArrowUp')&&!event.repeat)jump();
 if(event.code==='ArrowDown')setDuck(true);
 if((event.code==='Enter'||event.code==='KeyR')&&mode!=='play')startGame();
});
window.addEventListener('keyup',event=>{if(event.code==='ArrowDown')setDuck(false);});
$('jumpBtn').addEventListener('pointerdown',event=>{event.preventDefault();jump();});
$('duckBtn').addEventListener('pointerdown',event=>{event.preventDefault();setDuck(true);});
['pointerup','pointerleave','pointercancel'].forEach(type=>$('duckBtn').addEventListener(type,()=>setDuck(false)));
function addObstacle(){const type=Math.random()<.56?'computer':'light';obstacles.push({type,x:W+35,w:type==='computer'?40:69,passed:false});}
function endGame(){
 if(mode!=='play')return;mode='over';best=Math.max(best,Math.floor(score));
 try{localStorage.setItem('officeRunBest',String(best));}catch(e){}
 $('best').textContent=String(best).padStart(5,'0');
 $('overlayTitle').textContent='Fim do expediente.';
 $('overlayText').textContent=`Você fez ${Math.floor(score)} pontos e desviou de ${passed} obstáculos.`;
 $('start').textContent='JOGAR NOVAMENTE';$('overlay').classList.remove('hidden');
}
function update(dt){
 const running=passed>=5;
 speed=Math.min(560,(running?305:225)+Math.max(0,score-5)*2.1);
 score+=dt*(running?14:8);$('score').textContent=String(Math.floor(score)).padStart(5,'0');
 distance+=speed*.24*dt;spawnTimer-=dt;
 if(spawnTimer<=0){addObstacle();spawnTimer=Math.max(1.02,1.72-(speed-225)/720)+Math.random()*.38;}
 for(const obstacle of obstacles)obstacle.x-=speed*dt;
 obstacles=obstacles.filter(obstacle=>obstacle.x+obstacle.w>-20);
 for(const obstacle of obstacles){if(!obstacle.passed&&obstacle.x+obstacle.w<player.x){obstacle.passed=true;passed++;}}
 player.vy+=1550*dt;player.y+=player.vy*dt;
 if(player.y>=GROUND-CHAR_SIZE){player.y=GROUND-CHAR_SIZE;player.vy=0;player.onGround=true;}
 const ducking=duckHeld&&player.onGround;
 if(!player.onGround)setAnimation(player.vy>100?'fall':'jump');
 else if(ducking)setAnimation('roll');
 else setAnimation(running?'run':'walk');
 const animation=ANIMS[player.anim];player.animClock+=dt;
 // Roll is a real 8-frame looping animation while the down key is held.
 player.frame=Math.floor(player.animClock*animation.fps)%animation.frames;
 // Character hitbox changes during roll so overhead lights can be passed safely.
 const px=player.x+25,pw=34;
 const py=ducking?GROUND-43:player.y+17;
 const ph=ducking?31:61;
 for(const obstacle of obstacles){
  // Hitboxes are inset from transparent artwork so collisions match visible pixels.
  const ox=obstacle.x+(obstacle.type==='computer'?2:3);
  const ow=obstacle.type==='computer'?42:63;
  const oy=obstacle.type==='computer'?GROUND-37:GROUND-64;
  const oh=obstacle.type==='computer'?37:16;
  if(px<ox+ow&&px+pw>ox&&py<oy+oh&&py+ph>oy){endGame();break;}
 }
}
function loop(now){if(mode!=='play')return;const dt=Math.min((now-lastTime)/1000,.035);lastTime=now;update(dt);render();if(mode==='play')requestAnimationFrame(loop);}
window.officeRunDiagnostics=()=>({mode,loaded:Object.keys(ANIMS).filter(name=>sprites[name].complete&&sprites[name].naturalWidth>0),failed:assetErrors.slice(),rollWidth:sprites.roll.naturalWidth,rollFrames:sprites.roll.naturalWidth/64,obstacleAssets:Object.fromEntries(Object.entries(obstacleSprites).map(([k,v])=>[k,{loaded:v.complete&&v.naturalWidth>0,width:v.naturalWidth,height:v.naturalHeight}])),playerAnimation:player.anim,playerFrame:player.frame,passed,lampColor:currentLampColor(),lampStage:Math.floor(passed/15)%4,assetsReady:assetsLoaded,obstacleDisplay:{computer:{width:46,height:41.4},lamp:{width:69,height:23}},collision:{computer:{width:36,height:32},lamp:{width:63,height:16}}});
prepareBackground();render();
})();
