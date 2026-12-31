import test from "node:test";
import assert from "node:assert/strict";
import {loadState,normalizeState,saveState,importState} from "../src/storage.js";

function memoryStorage(seed={}) {
  const values=new Map(Object.entries(seed));
  return {getItem:key=>values.has(key)?values.get(key):null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key),dump:()=>Object.fromEntries(values)};
}

test("migrates v2 countries, cities and wishlist without deleting source",()=>{
  const legacy={visited:["Czechia","Azerbaijan"],cities:[{id:"city-1",name:"Ostrava",lat:49.82,lon:18.26,country:"Czechia"}],wishlist:[{id:"city-2",name:"Tokyo",lat:35.68,lon:139.69,country:"Japan"}]};
  globalThis.localStorage=memoryStorage({"atlas-personal-v2":JSON.stringify(legacy)});
  const state=loadState();
  assert.deepEqual(state.visitedCountries,["Czechia","Azerbaijan"]);
  assert.equal(state.visited[0].name,"Ostrava");
  assert.equal(state.wishlist[0].name,"Tokyo");
  const saved=globalThis.localStorage.dump();
  assert.ok(saved["atlas-personal-v2"],"legacy source key remains intact");
  assert.ok(saved["my-world-atlas:v1"],"migrated copy is stored under the current key");
});

test("loads v3 state without losing visited countries",()=>{
  const old={visited:[{id:"c1",name:"Prague",lat:50.08,lng:14.43,country:"Czechia"}],wishlist:[],visitedCountries:["Czechia"]};
  globalThis.localStorage=memoryStorage({"atlas-personal-v3":JSON.stringify(old)});
  const state=loadState();
  assert.equal(state.visited[0].name,"Prague");
  assert.deepEqual(state.visitedCountries,["Czechia"]);
});

test("normalizes coordinates, removes duplicates and avoids duplicate wishlist entries",()=>{
  const state=normalizeState({visited:[{id:"x",name:"A",lat:1,lng:2},{id:"x",name:"duplicate",lat:3,lng:4}],wishlist:[{id:"x",name:"A again",lat:1,lng:2},{id:"y",name:"B",lat:5,lng:6}]});
  assert.equal(state.visited.length,1);
  assert.deepEqual(state.wishlist.map(p=>p.id),["y"]);
});

test("rejects malformed imported backup",async()=>{
  await assert.rejects(importState({text:async()=>JSON.stringify({visited:[]})}),/Backup format/);
});

test("saves normalized state under current key",()=>{
  globalThis.localStorage=memoryStorage();
  const state=saveState({visited:[{id:"p",name:"Prague",lat:50,lng:14}],wishlist:[],visitedCountries:["Czechia"]});
  assert.equal(JSON.parse(globalThis.localStorage.getItem("my-world-atlas:v1")).visited[0].name,"Prague");
  assert.deepEqual(state.visitedCountries,["Czechia"]);
});

test("imports a legacy v2 JSON backup and retains country names",async()=>{
  const legacy={visited:["Czechia"],cities:[{id:"old-city",name:"Ostrava",lat:49.82,lon:18.26}],wishlist:[]};
  const state=await importState({text:async()=>JSON.stringify(legacy)});
  assert.deepEqual(state.visitedCountries,["Czechia"]);
  assert.equal(state.visited[0].name,"Ostrava");
});
