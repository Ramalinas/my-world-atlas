import test from "node:test";
import assert from "node:assert/strict";
import {searchPlaces} from "../src/search.js";

test("search sends a place query and normalizes OpenStreetMap results",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    const parsed=new URL(url);
    assert.equal(parsed.hostname,"nominatim.openstreetmap.org");
    assert.equal(parsed.searchParams.get("q"),"Ostrava");
    assert.equal(parsed.searchParams.get("format"),"jsonv2");
    assert.equal(options.headers["Accept-Language"],"en");
    return {ok:true,json:async()=>[{osm_type:"node",osm_id:42,name:"Ostrava",lat:"49.8209",lon:"18.2625",address:{country:"Czechia",country_code:"cz"}}]};
  };
  try{const results=await searchPlaces("Ostrava");assert.deepEqual(results,[{id:"node-42",name:"Ostrava",lat:49.8209,lng:18.2625,country:"Czechia",countryCode:"CZ"}]);}
  finally{globalThis.fetch=original;}
});

test("search reports HTTP errors clearly",async()=>{
  const original=globalThis.fetch;globalThis.fetch=async()=>({ok:false,status:429});
  try{await assert.rejects(searchPlaces("Prague"),/returned 429/);}
  finally{globalThis.fetch=original;}
});
