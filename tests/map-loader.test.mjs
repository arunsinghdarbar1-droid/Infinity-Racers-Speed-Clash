import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestMap} from '../real-map/map-loader.mjs';
const response=(status,data)=>({ok:status===200,status,json:async()=>data});
test('502 falls back once',async()=>{let n=0;const r=await requestMap('q',{fetcher:async()=>++n===1?response(502,{}):response(200,{elements:[]})});assert.equal(n,2);assert.deepEqual(r,{elements:[]})});
test('partial response falls back',async()=>{let n=0;await requestMap('q',{fetcher:async()=>++n===1?response(200,{remark:'timeout',elements:[]}):response(200,{elements:[1]})});assert.equal(n,2)});
test('both failed produces clear error',async()=>{let n=0;await assert.rejects(requestMap('q',{fetcher:async()=>{n++;return response(503,{})}}),/Both map servers failed/);assert.equal(n,2)});
test('first success makes one request',async()=>{let n=0;await requestMap('q',{fetcher:async()=>{n++;return response(200,{elements:[]})}});assert.equal(n,1)});
