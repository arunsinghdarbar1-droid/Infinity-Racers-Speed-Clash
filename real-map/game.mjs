import {requestMap} from './map-loader.mjs';
import {queryFor,convert,fresh,drive,onRoad} from './core.mjs';
import * as THREE from './vendor/three.module.js';
const $=id=>document.getElementById(id);
let mapTick=0,world=null,s=null,scene=null,car=null,renderer,camera,paused=true,keys={},last=0,acc=0,loading=false;
try{
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$('screen').appendChild(renderer.domElement);
 camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.15,1800);
}catch(e){$('status').textContent='WebGL renderer unavailable: '+e.message;throw e}
const material=(color,roughness=.85,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const roadMat=material(0x434953),edgeMat=material(0x72777a),lineMat=material(0xd3d0bd),groundMat=material(0x63715c),bodyMat=material(0xb52431,.24,.55),glassMat=material(0x293b53,.18,.25),rubber=material(0x11141b,.95),metal=material(0x9aa3b2,.26,.8);
const facade=[0x9b938c,0x8191a1,0x9b8374,0x646c7a].map(c=>material(c));
// World-space procedural facade windows, no external artwork or new draw calls.
for(const mat of facade){
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vStreetWorld;\nvarying vec3 vStreetNormal;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvStreetWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\nvStreetNormal=normalize(mat3(modelMatrix)*objectNormal);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vStreetWorld;\nvarying vec3 vStreetNormal;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(abs(vStreetNormal.y)<0.4 && vStreetWorld.y>2.0){
    float u=abs(vStreetNormal.x)>abs(vStreetNormal.z)?vStreetWorld.z:vStreetWorld.x;
    vec2 tile=vec2(u/3.0,vStreetWorld.y/3.3);
    vec2 q=fract(tile);float mask=step(.20,q.x)*step(q.x,.72)*step(.22,q.y)*step(q.y,.72);
    float lit=step(.56,fract(sin(dot(floor(tile),vec2(12.9898,78.233)))*43758.5453));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.065,.10),mask*.86);
    totalEmissiveRadiance+=mask*lit*vec3(.72,.43,.16)*.48;
   }`);
 };
 mat.customProgramCacheKey=()=>'street-facade-v1';
}
function mesh(g,m,parent,x,y,z){let obj=new THREE.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj}
function instances(parent,geometry,mat,transforms){if(!transforms.length)return;const inst=new THREE.InstancedMesh(geometry,mat,transforms.length),dummy=new THREE.Object3D();transforms.forEach((t,i)=>{dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,t.angle||0,0);dummy.scale.set(t.w||1,t.h||1,t.d||1);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)});inst.instanceMatrix.needsUpdate=true;inst.receiveShadow=true;parent.add(inst)}
function makeCar(){
 const g=new THREE.Group();g.userData.wheels=[];g.userData.frontPivots=[];
 // Original procedural coupe silhouette, actual 3D mesh with bevelled edges.
 const outline=new THREE.Shape();outline.moveTo(-2.2,.10);outline.lineTo(-2.22,.56);outline.quadraticCurveTo(-2,.78,-1.65,.79);outline.lineTo(-.93,.88);outline.lineTo(-.60,1.23);outline.quadraticCurveTo(0,1.48,.57,1.27);outline.lineTo(1.06,.90);outline.lineTo(1.85,.78);outline.quadraticCurveTo(2.17,.72,2.20,.43);outline.lineTo(2.12,.12);outline.closePath();
 const geom=new THREE.ExtrudeGeometry(outline,{depth:1.78,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.075,bevelThickness:.075,curveSegments:8});geom.translate(0,0,-.89);geom.rotateY(-Math.PI/2);
 const body=mesh(geom,bodyMat,g,0,0,0);body.castShadow=true;
 mesh(new THREE.BoxGeometry(1.6,.09,1.3),glassMat,g,0,1.31,.05);
 const rear=mesh(new THREE.BoxGeometry(1.53,.40,.07),glassMat,g,0,1.07,-.89);rear.rotation.x=-.56;
 const front=mesh(new THREE.BoxGeometry(1.53,.42,.07),glassMat,g,0,1.08,.86);front.rotation.x=.61;
 const red=new THREE.MeshStandardMaterial({color:0xff2345,emissive:0xb70a1f,emissiveIntensity:1.1}),white=new THREE.MeshStandardMaterial({color:0xfff4da,emissive:0xffd9aa,emissiveIntensity:.6});
 for(const x of [-.68,.68]){
 mesh(new THREE.BoxGeometry(.46,.13,.06),red,g,x,.57,-2.25);mesh(new THREE.BoxGeometry(.46,.13,.06),white,g,x,.58,2.24);
 for(const z of [-1.37,1.34]){
 const pivot=new THREE.Group();pivot.position.set(Math.sign(x)*.99,.38,z);g.add(pivot);
 const axle=new THREE.Group();pivot.add(axle);g.userData.wheels.push(axle);if(z>0)g.userData.frontPivots.push(pivot);
 const wheel=mesh(new THREE.CylinderGeometry(.36,.36,.25,24),rubber,axle,0,0,0);wheel.rotation.z=Math.PI/2;wheel.castShadow=true;
 const rim=mesh(new THREE.CylinderGeometry(.24,.24,.267,20),metal,axle,0,0,0);rim.rotation.z=Math.PI/2;
 for(let a=0;a<5;a++){let spoke=mesh(new THREE.BoxGeometry(.018,.34,.037),rubber,axle,Math.sign(x)*.14,0,0);spoke.rotation.x=a*Math.PI/5}
 }
 }
 mesh(new THREE.BoxGeometry(1.7,.11,.27),rubber,g,0,.84,-1.98);
 mesh(new THREE.BoxGeometry(1.66,.15,.08),rubber,g,0,.26,-2.25);
 const head=new THREE.SpotLight(0xd9ebff,85,65,.43,.55,1.4);head.position.set(0,.65,2.05);head.target.position.set(0,.05,23);g.add(head,head.target);
 const brake=new THREE.PointLight(0xff1835,1.8,6,2);brake.position.set(0,.52,-2.4);g.add(brake);g.userData.brake=brake;
 return g;
}
const minimap=$('map').getContext('2d');
function drawMap(){if(!world||!s)return;const l=world.limits,k=Math.min(140/(l[2]-l[0]),140/(l[3]-l[1])),X=x=>75+(x-(l[0]+l[2])/2)*k,Z=z=>75+(z-(l[1]+l[3])/2)*k;minimap.fillStyle='#152233';minimap.fillRect(0,0,150,150);minimap.strokeStyle='#98a8b7';minimap.lineWidth=1.2;for(let r of world.roads){minimap.beginPath();r.points.forEach((p,i)=>i?minimap.lineTo(X(p[0]),Z(p[1])):minimap.moveTo(X(p[0]),Z(p[1])));minimap.stroke()}minimap.save();minimap.translate(X(s.x),Z(s.z));minimap.rotate(-s.yaw);minimap.fillStyle='#ffb35c';minimap.beginPath();minimap.moveTo(0,5);minimap.lineTo(-3,-4);minimap.lineTo(3,-4);minimap.fill();minimap.restore()}
function build(w){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x26354d);scene.fog=new THREE.FogExp2(0x26354d,.0025);
 scene.add(new THREE.HemisphereLight(0x9cbce9,0x514451,1.65));const sun=new THREE.DirectionalLight(0xffc5a1,1.8);sun.position.set(80,150,-50);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;sun.shadow.normalBias=.03;scene.add(sun,sun.target);scene.userData.sun=sun;
 const l=w.limits;const land=mesh(new THREE.BoxGeometry(l[2]-l[0]+200,.1,l[3]-l[1]+200),groundMat,scene,0,-.1,0);land.receiveShadow=true;
 let asphalt=[],edges=[],mark=[],joints=[],seen=new Set();
 for(const seg of w.segments){const [a,b]=[seg.a,seg.b],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);if(d<.2)continue;const angle=Math.atan2(dx,dz),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
 edges.push({x,y:.012,z,angle,w:seg.width+1.2,d:d+1.3,h:.015});asphalt.push({x,y:.027,z,angle,w:seg.width,d:d+.25,h:.015});
 for(const p of [a,b]){const key=p.map(v=>v.toFixed(1)).join(':');if(!seen.has(key)){seen.add(key);joints.push({x:p[0],y:.028,z:p[1],w:seg.width*.5,h:.016,d:seg.width*.5})}}
 if(seg.width>=6){for(let q=3;q<d-3;q+=10){mark.push({x:a[0]+dx*q/d,y:.044,z:a[1]+dz*q/d,angle,w:.13,d:Math.min(3,d-q),h:.008})}}
 }
 instances(scene,new THREE.BoxGeometry(1,1,1),edgeMat,edges);instances(scene,new THREE.BoxGeometry(1,1,1),roadMat,asphalt);instances(scene,new THREE.CylinderGeometry(1,1,1,12),roadMat,joints);instances(scene,new THREE.BoxGeometry(1,1,1),lineMat,mark);
 // Group nearby buildings by material into bounded chunks to reduce draw calls.
 const chunks=new Map();
 for(const b of w.buildings){
  const shape=new THREE.Shape();b.ring.forEach((p,i)=>i?shape.lineTo(p[0],-p[1]):shape.moveTo(p[0],-p[1]));shape.closePath();
  const geom=new THREE.ExtrudeGeometry(shape,{depth:b.height,bevelEnabled:false});geom.rotateX(-Math.PI/2);
  const materialIndex=Math.abs(Number(b.id)||0)%facade.length,key=Math.floor(b.bbox[0]/80)+':'+Math.floor(b.bbox[1]/80)+':'+materialIndex;
  if(!chunks.has(key))chunks.set(key,{materialIndex,positions:[],normals:[],vertices:0});
  const chunk=chunks.get(key),pos=geom.getAttribute('position').array,norm=geom.getAttribute('normal').array;
  chunk.positions.push(pos.slice());chunk.normals.push(norm.slice());chunk.vertices+=pos.length;geom.dispose();
 }
 for(const chunk of chunks.values()){
  const p=new Float32Array(chunk.vertices),n=new Float32Array(chunk.vertices);let offset=0;
  for(let i=0;i<chunk.positions.length;i++){p.set(chunk.positions[i],offset);n.set(chunk.normals[i],offset);offset+=chunk.positions[i].length}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));geo.setAttribute('normal',new THREE.BufferAttribute(n,3));geo.computeBoundingSphere();
  const o=mesh(geo,facade[chunk.materialIndex],scene,0,0,0);o.receiveShadow=true;o.castShadow=true;
 }
 // Roadside lamp silhouettes and emissive fixtures share instanced geometry.
 const poles=[],fixtures=[],lampSeen=new Set();
 for(const seg of w.segments){
  if(seg.width<6)continue;
  const dx=seg.b[0]-seg.a[0],dz=seg.b[1]-seg.a[1],d=Math.hypot(dx,dz);
  if(d<28)continue;
  for(let t=14;t<d-8;t+=32){
   const x=seg.a[0]+dx*t/d+dz/d*(seg.width/2+1.2),z=seg.a[1]+dz*t/d-dx/d*(seg.width/2+1.2),key=Math.round(x/14)+':'+Math.round(z/14);
   if(lampSeen.has(key)||poles.length>=850)continue;lampSeen.add(key);poles.push({x,y:2.8,z,w:.13,h:5.6,d:.13});fixtures.push({x,y:5.55,z,w:.65,h:.16,d:.36});
  }
 }
 instances(scene,new THREE.BoxGeometry(1,1,1),material(0x333b48),poles);
 instances(scene,new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffe0a0,emissive:0xffb95b,emissiveIntensity:2}),fixtures);
 car=makeCar();scene.add(car);s=fresh(w);car.position.set(s.x,.04,s.z);car.rotation.y=s.yaw;camera.position.set(s.x-Math.sin(s.yaw)*8,4.1,s.z-Math.cos(s.yaw)*8);camera.lookAt(s.x,1.3,s.z);$('stats').textContent=w.roads.length+' roads / '+w.buildings.length+' footprints';$('pause').disabled=false;$('reset').disabled=false;
}
const getBounds=()=>Object.fromEntries(['south','west','north','east'].map(id=>[id,Number($(id).value)]));
function loaded(data,b){const w=convert(data,b);if(w.segments.length>18000||w.buildings.length>5000)throw Error('This extract is too detailed for the prototype. Use a smaller area.');world=w;build(w);keys={};paused=false;acc=0;$('setup').hidden=true;$('pause').textContent='Pause'}
async function load(file){if(loading)return;loading=true;$('load').disabled=true;$('status').textContent='Loading map geometry…';try{let b=getBounds(),q=queryFor(b),data;if(file){if(file.size>15000000)throw Error('Choose a smaller JSON extract (under 15 MB).');data=JSON.parse(await file.text())}else{const isDefault=b.south===22.747&&b.west===75.887&&b.north===22.759&&b.east===75.901;if(isDefault){const res=await fetch('./data/indore.json');if(!res.ok)throw Error('Bundled Indore map is not available in this build.');data=await res.json()}else{data=await requestMap(q,{notify:msg=>$('status').textContent=msg,validate:data=>{try{convert(data,b);return true}catch{return false}}})}}loaded(data,b)}catch(e){$('status').textContent='Map not loaded: '+e.message+' You can import a matching Overpass JSON file.'}finally{loading=false;$('load').disabled=false}}
$('load').onclick=()=>load();$('file').onchange=e=>{if(e.target.files[0])load(e.target.files[0])};$('copyQuery').onclick=async()=>{try{await navigator.clipboard.writeText(queryFor(getBounds()));$('status').textContent='Copied: paste into Overpass Turbo, run and export raw JSON.'}catch(e){$('status').textContent=e.message}};
function toggle(){if(!world)return;paused=!paused;keys={};acc=0;$('pause').textContent=paused?'Resume':'Pause'}
$('pause').onclick=toggle;$('reset').onclick=()=>{if(world){s=fresh(world);keys={};acc=0}};
const bind={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'drift',ShiftLeft:'nitro',ShiftRight:'nitro'};
window.addEventListener('keydown',e=>{if(!world||!$('setup').hidden)return;if(bind[e.code]){e.preventDefault();keys[bind[e.code]]=true}if(e.code==='KeyP'&&!e.repeat)toggle()});window.addEventListener('keyup',e=>{if(bind[e.code])keys[bind[e.code]]=false});window.addEventListener('blur',()=>{keys={};if(world&&!paused)toggle()});
document.querySelectorAll('[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};for(let t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>keys[b.dataset.k]=false)});
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
// Synthesized engine audio: starts only after a user gesture; no downloaded assets.
let audio=null,engine=null,engineGain=null,filter=null,muted=false;
function audioStart(){try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();engine=audio.createOscillator();engine.type='sawtooth';filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=180;engineGain=audio.createGain();engineGain.gain.value=0;engine.connect(filter).connect(engineGain).connect(audio.destination);engine.start()}audio.resume().catch(()=>{})}catch{}}
$('load').addEventListener('click',audioStart);$('file').addEventListener('change',audioStart);
const mute=document.createElement('button');mute.textContent='Sound on';mute.style.pointerEvents='auto';$('reset').after(mute);mute.onclick=()=>{muted=!muted;mute.textContent=muted?'Sound off':'Sound on';if(!muted)audioStart()};
let challenge=null;
const challengeHud=document.createElement('div');challengeHud.style.cssText='font-size:12px;color:#ffd3a0;margin-top:6px';$('stats').after(challengeHud);
function updateChallenge(dt,v){if(!challenge||challenge.state!==s)challenge={state:s,time:0,distance:0,done:false};if(!paused&&!challenge.done){challenge.time+=dt;challenge.distance+=onRoad(world,s.x,s.z)?v*dt:0;if(challenge.distance>=250||challenge.time>=60)challenge.done=true}challengeHud.textContent=challenge.done?(challenge.distance>=250?'Challenge complete!':'Time up — Reset to retry'):'Asphalt sprint: '+Math.floor(challenge.distance)+' / 250 m · '+Math.max(0,Math.ceil(60-challenge.time))+' s';}
let desired=new THREE.Vector3(),look=new THREE.Vector3();
function frame(t){const dt=Math.min(.08,(t-(last||t))/1000);last=t;if(world){if(!paused){acc+=dt;while(acc>=1/60){drive(world,s,keys,1/60);acc-=1/60}}car.position.set(s.x,.04,s.z);car.rotation.y=s.yaw;const v=Math.hypot(s.vx,s.vz),dist=7.5+v*.055;if(!paused){const forward=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);for(const wheel of car.userData.wheels)wheel.rotation.x-=forward*dt/.36;for(const pivot of car.userData.frontPivots)pivot.rotation.y=THREE.MathUtils.lerp(pivot.rotation.y,(Number(!!keys.right)-Number(!!keys.left))*.38,1-Math.exp(-10*dt));car.userData.brake.intensity=keys.down?5:1.8;}updateChallenge(dt,v);if(audio&&engineGain){const now=audio.currentTime;engine.frequency.setTargetAtTime(38+v*3.5+(keys.up?18:0),now,.09);filter.frequency.setTargetAtTime(150+v*18+(keys.up?120:0),now,.12);engineGain.gain.setTargetAtTime(paused||muted?0:keys.up?.045:.018,now,.1);}const targetFov=65+Math.min(9,v*.25)+(keys.nitro&&keys.up&&s.boost>0?4:0);camera.fov=THREE.MathUtils.lerp(camera.fov,targetFov,1-Math.exp(-4*dt));camera.updateProjectionMatrix();desired.set(s.x-Math.sin(s.yaw)*dist,3.8+v*.025,s.z-Math.cos(s.yaw)*dist);camera.position.lerp(desired,1-Math.exp(-6*dt));look.set(s.x+Math.sin(s.yaw)*3,1.1,s.z+Math.cos(s.yaw)*3);camera.lookAt(look);const sun=scene.userData.sun;sun.position.set(s.x+24,65,s.z-32);sun.target.position.set(s.x,0,s.z);renderer.render(scene,camera);$('speed').textContent=Math.round(v*3.6);$('drift').textContent=Math.floor(s.drift);$('boost').style.width=s.boost+'%';$('surface').textContent=paused?'Paused':s.impact>0?'Impact':onRoad(world,s.x,s.z)?'Asphalt':'Off-road';mapTick+=dt;if(mapTick>=.1){drawMap();mapTick=0}}requestAnimationFrame(frame)}requestAnimationFrame(frame);
