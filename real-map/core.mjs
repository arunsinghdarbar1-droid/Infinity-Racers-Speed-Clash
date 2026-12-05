// Geographic import and arcade driving simulation (metres, seconds).
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DEFAULT_AREA={south:22.747,west:75.887,north:22.759,east:75.901};
export function queryFor(b){
 const v=[b.south,b.west,b.north,b.east].map(Number);
 if(v.some(n=>!Number.isFinite(n))||v[0]<-85||v[2]>85||v[1]<-180||v[3]>180||v[2]<=v[0]||v[3]<=v[1]||v[2]-v[0]>.018||v[3]-v[1]>.018)throw Error('Select a valid area no larger than 0.018° in either direction.');
 const bbox=v.join(',');
 return '[out:json][timeout:25];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"]('+bbox+');way["building"]('+bbox+'););out geom;';
}
export function convert(osm,b){
 queryFor(b);
 if(!Array.isArray(osm?.elements))throw Error('Invalid Overpass JSON: missing elements array.');
 const lat=(b.south+b.north)/2,lon=(b.west+b.east)/2,scale=111195,lonScale=scale*Math.cos(lat*Math.PI/180);
 const xy=p=>[(p.lon-lon)*lonScale,-(p.lat-lat)*scale];
 const roads=[],buildings=[],segments=[];
 for(const way of osm.elements){
  if(way.type!=='way'||!Array.isArray(way.geometry))continue;
  const t=way.tags||{},points=way.geometry.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map(xy);
  if(t.highway&&points.length>1&&!t.bridge&&!t.tunnel&&t.access!=='private'){
   const taggedWidth=parseFloat(t.width),lanes=parseInt(t.lanes,10);
   const width=clamp(Number.isFinite(taggedWidth)?taggedWidth:Number.isFinite(lanes)?lanes*3.3:({motorway:12,trunk:12,primary:10,secondary:8,tertiary:7,service:4,living_street:4}[t.highway]||6),3,24);
   roads.push({id:way.id,points,width,name:t.name||t.highway});
   for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.2)segments.push({a,b,width})}
  }else if(t.building&&points.length>=4&&Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.3){
   const h=parseFloat(t.height),levels=parseFloat(t['building:levels']);
   const ring=points.slice(0,-1);if(ring.length<3)continue;
   buildings.push({id:way.id,ring,height:clamp(Number.isFinite(h)?h:Number.isFinite(levels)?levels*3.2:7,3,100),bbox:[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]});
  }
 }
 if(!segments.length)throw Error('No supported road geometry in this area.');
 const limits=[(b.west-lon)*lonScale,-(b.north-lat)*scale,(b.east-lon)*lonScale,-(b.south-lat)*scale];
 const world={roads,buildings,segments,limits,origin:{lat,lon}};
 world.roadIndex=makeIndex(segments,s=>[Math.min(s.a[0],s.b[0])-s.width/2-1,Math.min(s.a[1],s.b[1])-s.width/2-1,Math.max(s.a[0],s.b[0])+s.width/2+1,Math.max(s.a[1],s.b[1])+s.width/2+1]);
 world.buildingIndex=makeIndex(buildings,b=>[b.bbox[0]-2,b.bbox[1]-2,b.bbox[2]+2,b.bbox[3]+2]);
 const ordered=segments.slice().sort((a,b)=>Math.hypot(a.a[0]+a.b[0],a.a[1]+a.b[1])-Math.hypot(b.a[0]+b.b[0],b.a[1]+b.b[1]));
 for(const seg of ordered){
  const dx=seg.b[0]-seg.a[0],dz=seg.b[1]-seg.a[1],length=Math.hypot(dx,dz);
  if(length<12||seg.width<4)continue;
  const x=(seg.a[0]+seg.b[0])/2,z=(seg.a[1]+seg.b[1])/2,yaw=Math.atan2(dx,dz);
  if(x<limits[0]+15||x>limits[2]-15||z<limits[1]+15||z>limits[3]-15)continue;
  for(const dir of [1,-1]){
   if([0,2,4,6,8].every(d=>!blocked(world,x+dir*dx/length*d,z+dir*dz/length*d)&&onRoad(world,x+dir*dx/length*d,z+dir*dz/length*d))){
    world.spawn={x,z,yaw:yaw+(dir<0?Math.PI:0)};return world;
   }
  }
 }
 throw Error('No safe road spawn found. Select an area with accessible roads.');
}
export function distanceToSegment(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],d=dx*dx+dz*dz;
 const t=d?clamp(((x-a[0])*dx+(z-a[1])*dz)/d,0,1):0;
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
const CELL=48;
function makeIndex(items,bounds){
 const cells=new Map();
 for(const item of items){const [x0,z0,x1,z1]=bounds(item);for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const key=i+':'+j;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(item)}}
 return cells;
}
function nearby(index,all,x,z){return index?(index.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))||[]):all}
export function onRoad(world,x,z){return nearby(world.roadIndex,world.segments,x,z).some(s=>distanceToSegment(x,z,s.a,s.b)<s.width/2+0.8)}
export function inside(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
export function blocked(world,x,z){
 const l=world.limits;if(x<l[0]+1||z<l[1]+1||x>l[2]-1||z>l[3]-1)return true;
 return nearby(world.buildingIndex,world.buildings,x,z).some(b=>x>=b.bbox[0]-1.15&&z>=b.bbox[1]-1.15&&x<=b.bbox[2]+1.15&&z<=b.bbox[3]+1.15&&(inside(x,z,b.ring)||b.ring.some((p,i)=>distanceToSegment(x,z,p,b.ring[(i+1)%b.ring.length])<1.15)));
}
export function fresh(world){return {...world.spawn,vx:0,vz:0,steer:0,drift:0,boost:100,impact:0}}
export function drive(world,s,k,dt){
 dt=clamp(dt,0,.033);s.impact=Math.max(0,s.impact-dt);
 let speed=Math.hypot(s.vx,s.vz),paved=onRoad(world,s.x,s.z),forward=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);
 const target=(Number(!!k.right)-Number(!!k.left))*(.52/(1+speed*.035));
 s.steer+=(target-s.steer)*(1-Math.exp(-9*dt));
 s.yaw+=forward*Math.tan(s.steer)/2.65*(k.drift?1.25:1)*dt;
 const nitro=k.nitro&&s.boost>0&&k.up&&!k.down;s.boost=clamp(s.boost+(nitro?-22:5)*dt,0,100);
 const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw);
 const accel=k.down?(forward>1?-18:-4):k.up?(nitro?13:7):0;
 let f=s.vx*fx+s.vz*fz+accel*dt,side=s.vx*fz-s.vz*fx;
 if(k.down&&forward>1&&f<0)f=0;
 f*=Math.exp(-(paved?.23:1.1)*dt);f=clamp(f,-7,paved?(nitro?49:38):11);
 side*=Math.exp(-(k.drift?1.3:paved?7:3)*dt);
 if(k.drift&&Math.abs(f)>6)s.drift+=Math.abs(side)*dt*10;
 s.vx=fx*f+fz*side;s.vz=fz*f-fx*side;
 const x=s.x+s.vx*dt,z=s.z+s.vz*dt;
 if(blocked(world,x,z)){s.vx*=-.22;s.vz*=-.22;s.impact=.35}else{s.x=x;s.z=z}
}
