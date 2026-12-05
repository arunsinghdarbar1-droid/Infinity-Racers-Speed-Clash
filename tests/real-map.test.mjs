import {test} from 'node:test';
import assert from 'node:assert/strict';
import {queryFor,convert,onRoad,blocked,fresh,drive} from '../real-map/core.mjs';
test('map import and driving with synthetic fixture',()=>{
const checks=[];function ok(name,v){assert.ok(v,name);checks.push(name)}
const b={south:22.75,west:75.89,north:22.76,east:75.90};
const g=(lat,lon)=>({lat,lon});
const world=convert({elements:[{type:'way',id:1,tags:{highway:'primary',lanes:'2'},geometry:[g(22.751,75.895),g(22.759,75.895)]},{type:'way',id:2,tags:{building:'yes','building:levels':'3'},geometry:[g(22.754,75.896),g(22.754,75.897),g(22.755,75.897),g(22.755,75.896),g(22.754,75.896)]}]},b);
ok('road width from lanes',world.roads[0].width===6.6);
ok('building height from levels',Math.abs(world.buildings[0].height-9.6)<1e-8);
ok('map projection and spawn',Math.abs(world.spawn.x)<1e-6&&onRoad(world,world.spawn.x,world.spawn.z));
const bb=world.buildings[0].bbox;ok('building collision',blocked(world,(bb[0]+bb[2])/2,(bb[1]+bb[3])/2));
let s=fresh(world);for(let i=0;i<120;i++)drive(world,s,{up:true},1/60);
ok('acceleration',Math.hypot(s.vx,s.vz)>5);
let speed=Math.hypot(s.vx,s.vz);for(let i=0;i<25;i++)drive(world,s,{down:true},1/60);ok('braking',Math.hypot(s.vx,s.vz)<speed);
let rejected=false;try{queryFor({...b,north:24})}catch{rejected=true}ok('oversized query rejected',rejected);
assert.equal(checks.length,7);
});

test('spatial index agrees with exhaustive lookup and spawn is safe',()=>{
 const b={south:22.75,west:75.89,north:22.76,east:75.90},p=(lat,lon)=>({lat,lon});
 const w=convert({elements:[{type:'way',id:1,tags:{highway:'primary'},geometry:[p(22.751,75.895),p(22.759,75.895)]},{type:'way',id:2,tags:{building:'yes'},geometry:[p(22.754,75.896),p(22.754,75.897),p(22.755,75.897),p(22.755,75.896),p(22.754,75.896)]}]},b);
 const slow={...w,roadIndex:null,buildingIndex:null};
 for(let x=-600;x<600;x+=13)for(let z=-600;z<600;z+=17){assert.equal(onRoad(w,x,z),onRoad(slow,x,z));assert.equal(blocked(w,x,z),blocked(slow,x,z))}
 assert.ok(!blocked(w,w.spawn.x,w.spawn.z));assert.ok(onRoad(w,w.spawn.x,w.spawn.z));
});
