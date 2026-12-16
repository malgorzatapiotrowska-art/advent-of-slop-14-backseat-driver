export {};
const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const button = document.querySelector<HTMLButtonElement>('#start')!;
const statusLine = document.querySelector('#status')!;
const act = document.querySelector('#act')!;
const timer = document.querySelector('#time')!;
const voice = document.querySelector<HTMLMeterElement>('#voice')!;
const breath = document.querySelector<HTMLMeterElement>('#breath')!;
const racers = [
  {name:'Basil', color:'#68e4b7', shell:'#158d88', distance:0},
  {name:'Ruby', color:'#ff98bd', shell:'#db254e', distance:0},
  {name:'Fig', color:'#8ad7ff', shell:'#5350bf', distance:0}
];
const ruby = racers[1]!;
const gold = '#ffcc66';
const ink = '#291332';
const strips = [.22,.53,.80];
let phase: 'idle'|'calibrate'|'ready'|'race'|'result' = 'idle';
let elapsed = 0, energy = 1, boost = 0, held = 0, quiet = 0, floor = 0;
let voiced = false, exhausted = false;
let stream: MediaStream | undefined;
let audio: AudioContext | undefined;
let analyser: AnalyserNode | undefined;
const samples = new Float32Array(2048);

function oval(x:number,y:number,rx:number,ry:number,color:string,edge=''){
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=color;
  ctx.fill();
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=3;ctx.stroke()}
}
function path(shape:string,fill:string,stroke='',width=3){
  const line=new Path2D(shape);
  if(fill){ctx.fillStyle=fill;ctx.fill(line)}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(line)}
}
function label(text:string,x:number,y:number,size:number,color:string){
  ctx.fillStyle=color;
  ctx.font='bold '+size+'px Georgia';
  ctx.textAlign='center';
  ctx.fillText(text,x,y);
}
function snail(index:number,x:number,y:number,t:number,scale:number){
  const racer=racers[index]!;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  oval(0,3,84,10,'#2c142a65');
  const singing=index===1 && voiced && phase==='race';
  const moving=phase==='race' && (index!==1 || singing);
  ctx.translate(0,moving?Math.sin(t*14)*3:0);
  path('M-87 -4 Q-68 -8 -57 -23 L25 -25 Q30 -69 52 -65 Q83 -64 69 -32 L63 -15 Q81 -9 76 -3 Q50 7 -87 1Z',racer.color,ink);
  for(const dx of [42,65]){
    path('M'+dx+' -54 l6 -24','',ink,5);
    oval(dx+6,-78,9,11,'#fffae6',ink);
    oval(dx+10,-77,4,6,ink);
  }
  oval(44,-39,7,4,'#e15169');
  if(singing) oval(63,-41,6,9,ink);
  else path('M55 -43 q6 7 12 0','',ink);
  oval(-13,-43,49,44,racer.shell,ink);
  oval(-13,-43,42,37,racer.shell,gold);
  path('M-49 -47 C-51 -10 14 -5 16 -45 C17 -78 -35 -80 -35 -46 C-35 -24 -2 -24 -2 -44 Q-4 -59 -18 -49','',racer.color,7);
  oval(-34,-70,9,4,'#ffffff95');
  if(index===1){
    path('M-35 -84 L-42 -110 L-23 -99 L-13 -119 L-2 -99 L15 -110 L9 -84Z',gold,ink);
    oval(-13,-97,5,6,'#dd2050');
    path('M29 -23 l-15 -9 v19 l15 -8 12 9 v-21Z','#ed244b',ink);
    if(singing) label('♫',99,-75-8*Math.sin(t*7),37,gold);
  }else if(index===0){
    path('M-47 -81 L-40 -91 L-36 -113 L3 -113 L6 -91 L17 -81Z',ink,gold);
    path('M-40 -93 H6','',racer.color,6);
  }else{
    for(let i=0;i<5;i++) oval(-45+i*16,-86-Math.sin(i*.8)*12,13,13,'#fff0c8',ink);
  }
  ctx.restore();
}

function paint(t:number){
  const narrow=canvas.clientWidth<680;
  const w=narrow?820:1440;
  if(canvas.width!==w) canvas.width=w;
  const start=narrow?178:273, finish=w-(narrow?97:174);
  const length=finish-start;
  const backdrop=ctx.createLinearGradient(0,0,0,492);
  backdrop.addColorStop(0,'#1b102d');
  backdrop.addColorStop(.55,'#512043');
  backdrop.addColorStop(1,'#932e42');
  ctx.fillStyle=backdrop;
  ctx.fillRect(0,0,w,492);
  for(let i=0;i<65;i++){
    label('✦',((i*137)%w),25+(i*87)%415,8+(i%4)*3,'#ffdc9266');
  }
  for(const spot of [.22,.5,.78]){
    const x=spot*w;
    path('M'+x+' 0 l-165 468 h330Z','#ffdf9610');
  }
  for(let i=0;i<3;i++){
    const y=188+i*131;
    ctx.fillStyle=['#77344d','#a04855','#75344c'][i]!;
    ctx.fillRect(0,y-18,w,44);
    for(let j=0;j<5;j++){
      ctx.fillStyle=j===4?'#f9b75d':'#efb47877';
      ctx.fillRect(0,y-16+j*10,w,j===4?3:1);
    }
    for(const strip of strips){
      const x=start+length*strip;
      ctx.fillStyle='#ffbc4caa';
      ctx.fillRect(x,y-18,length*.083,43);
      label('♪',x+length*.041,y+15,31,'#63203d');
    }
    for(let j=0;j<4;j++) for(let k=0;k<2;k++){
      ctx.fillStyle=(j+k)%2?ink:'#ffefc3';
      ctx.fillRect(finish+k*11,y-18+j*11,11,11);
    }
    const racer=racers[i]!;
    const x=start+length*racer.distance;
    const size=narrow?.72:.87;
    snail(i,x-54*size,y,t,size);
    label(i===1?'YOU':racer.name.toUpperCase(),Math.min(w-50,x+36),y-84,narrow?18:17,i===1?'#ffb3cf':'#f9deb5');
  }
  for(const side of [0,1]){
    ctx.save();
    if(side){ctx.translate(w,0);ctx.scale(-1,1)}
    ctx.scale(narrow?.48:1,1);
    path('M0 0 H180 Q144 145 47 240 Q80 370 71 492 H0Z','#af133c','#e79d52',5);
    for(let i=0;i<5;i++){
      const x=22+i*33;
      path('M'+x+' 0 Q'+x+' 125 '+(i*10)+' 235 Q'+(i*14)+' 351 '+(i*15)+' 492','',i%2?'#7b1134':'#e62c48',13);
    }
    path('M0 222 L55 234 M0 238 L54 244','',gold,8);
    ctx.restore();
  }
  for(let i=0;i<6;i++){
    const span=w/6;
    path('M'+i*span+' 0 q'+span/2+' 78 '+span+' 0Z','#af1239',gold,4);
    oval((i+.5)*span,41,5,8,gold);
  }
  label('✦   '+(phase==='result'?statusLine.textContent:'LA CORSA')+'   ✦',w/2,80,narrow?24:29,gold);
}

function detect(){
  if(!analyser || !audio) return false;
  analyser.getFloatTimeDomainData(samples);
  let power=0;
  for(const sample of samples) power+=sample*sample;
  const volume=Math.sqrt(power/samples.length);
  if(phase==='calibrate') floor=.92*floor+.08*volume;
  const gate=Math.max(.006,Math.min(.08,floor*2.6));
  voice.value=volume/(gate*4);
  if(volume<gate) return false;
  // A repeated waveform separates a held note from brief, noisy sounds.
  for(let lag=Math.floor(audio.sampleRate/850);lag<Math.min(1024,audio.sampleRate/75);lag+=3){
    let cross=0,total=0;
    for(let i=0;i<1024;i+=4){
      const a=samples[i]!, b=samples[i+lag]!;
      cross+=2*a*b;
      total+=a*a+b*b;
    }
    if(cross>total*.68) return true;
  }
  return false;
}
function reset(){
  for(const racer of racers) racer.distance=0;
  elapsed=held=quiet=boost=0;
  exhausted=false;
  breath.value=energy=1;
  timer.textContent='0.0 s';
}
function update(dt:number){
  if(phase==='idle') return;
  const tone=detect();
  quiet=tone?0:quiet+dt;
  held=tone?held+dt:0;
  if(phase==='calibrate'){
    elapsed+=dt;
    if(elapsed>1.3){
      reset();
      phase='ready';
      statusLine.textContent='Hum a note to start the race.';
    }
    return;
  }
  if(phase==='result'){
    if(quiet>.8){phase='ready';statusLine.textContent+=' Hum for a rematch.'}
    return;
  }
  if(phase==='ready'){
    if(held<.32) return;
    reset();
    phase='race';
  }
  elapsed+=dt;
  const onGold=strips.some(x=>ruby.distance>=x && ruby.distance<x+.083);
  if(tone && !voiced && onGold && !exhausted) boost=1.5;
  voiced=tone;
  boost=Math.max(0,boost-dt);
  if(tone && !exhausted){
    energy=Math.max(0,energy-dt/5);
    ruby.distance+=dt*(boost>0?.094:.059);
    if(energy===0) exhausted=true;
  }else if(!tone){
    energy=Math.min(1,energy+dt*.65);
    if(energy>.3) exhausted=false;
  }
  racers[0]!.distance=elapsed*.044+.012*Math.sin(elapsed*1.5);
  racers[2]!.distance=elapsed*.041+.016*Math.sin(elapsed*.9);
  breath.value=energy;
  timer.textContent=elapsed.toFixed(1)+' s';
  act.textContent=['ACT I','ACT II','ACT III'][Math.min(2,Math.floor(ruby.distance*3))]!;
  statusLine.textContent=exhausted?'Rest your voice to recover.':boost>0?'Bravissima! A burst of speed!':onGold?'Pause, then hum for a boost!':energy<.24?'Take a breath…':tone?'Ruby is singing!':'Hum to move Ruby.';
  const winner=racers.find(r=>r.distance>=1);
  if(winner){
    winner.distance=1;
    phase='result';
    act.textContent='FINALE';
    statusLine.textContent=winner===ruby?'Ruby wins! Encore!':winner.name+' wins!';
    quiet=held=0;
    voiced=false;
  }
}
function stop(message:string){
  phase='idle';
  stream?.getTracks().forEach(track=>track.stop());
  stream=undefined;
  void audio?.close();
  audio=undefined;
  voiced=false;
  voice.value=floor=0;
  reset();
  button.textContent='Enable microphone ↗';
  act.textContent='OVERTURE';
  statusLine.textContent=message;
}
button.onclick=async()=>{
  if(stream){stop('Microphone off.');return}
  button.disabled=true;
  try{
    audio=new AudioContext();
    await audio.resume();
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    analyser=audio.createAnalyser();
    analyser.fftSize=samples.length;
    audio.createMediaStreamSource(stream).connect(analyser);
    stream.getAudioTracks()[0]!.onended=()=>stop('Microphone disconnected. Try again.');
    phase='calibrate';
    statusLine.textContent='A moment of silence to tune the mic…';
    button.textContent='Disconnect mic';
  }catch{
    stop('Microphone unavailable. Allow access in browser settings and retry.');
  }finally{button.disabled=false}
};
window.addEventListener('pagehide',()=>stop('Microphone off.'));
let previous=performance.now();
function frame(now:number){
  update(Math.min(.1,(now-previous)/1000));
  previous=now;
  paint(now/1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
