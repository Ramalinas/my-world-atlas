import{loadState,saveState,exportState,importState}from"./storage.js?v=20261231-6";
import{searchPlaces}from"./search.js?v=20261231-6";
import{createGlobe,loadCountryFeatures}from"./globe.js?v=20261231-6";
import{render,setStatus,showResults}from"./ui.js?v=20261231-6";

const $=id=>document.getElementById(id);
let state,selected=null,api=null,features=[];
try{state=loadState();}catch(error){console.error("Atlas storage initialization failed",error);state={version:1,visited:[],wishlist:[],visitedCountries:[]};}

const mobile=window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
const refresh=()=>{
  render(state,(id,list)=>{state[list]=state[list].filter(p=>p.id!==id);persist();},p=>api?.globe.pointOfView({lat:p.lat,lng:p.lng,altitude:.7},900),name=>{state.visitedCountries=state.visitedCountries.filter(x=>x!==name);persist();},features.length);
  if(api){api.globe.pointsData([...state.visited.map(p=>({...p,kind:"visited"})),...state.wishlist.map(p=>({...p,kind:"wishlist"}))]);const marked=new Set(state.visitedCountries);api.globe.polygonsData(features.map(f=>({...f,properties:{...f.properties,visited:marked.has(f.properties.ADMIN||f.properties.name||f.properties.NAME||f.properties.name_long||f.properties.SOVEREIGNT)}})));}
};
const persist=()=>{try{state=saveState(state);refresh();setStatus("SAVED · LOCAL");}catch(e){console.error(e);setStatus("Could not save: "+e.message,true);}};
function choose(p){selected=p;$("choiceName").textContent=p.name;$("choiceInfo").textContent=p.country||"Location found";$("choice").hidden=false;api?.globe.pointOfView({lat:p.lat,lng:p.lng,altitude:.65},850);}
function saveSelected(list){if(!selected)return;if(state[list].some(p=>p.id===selected.id)){setStatus("Already saved");return;}const other=list==="visited"?"wishlist":"visited";state[other]=state[other].filter(p=>p.id!==selected.id);state[list].push(selected);$("choice").hidden=true;$("results").replaceChildren();persist();}
async function runSearch(){const q=$("query").value.trim();if(!q)return;$("search").disabled=true;$("search").textContent="…";$("results").textContent="Searching OpenStreetMap…";try{showResults(await searchPlaces(q),choose);}catch(e){$("results").textContent=e.name==="AbortError"?"Search timed out. Please try again.":"Search failed: "+e.message;}finally{$("search").disabled=false;$("search").textContent="Search";}}
async function loadMobileGlobe(){const button=$("loadGlobe");button.disabled=true;button.textContent="Loading 3D…";try{if(typeof window.Globe!=="function"){await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js";s.onload=resolve;s.onerror=()=>reject(Error("3D library could not load"));document.head.append(s);});}api=createGlobe($("globe"),name=>{if(!name)return;const i=state.visitedCountries.indexOf(name);if(i>=0)state.visitedCountries.splice(i,1);else state.visitedCountries.push(name);persist();setStatus(i>=0?name+" removed from visited":name+" is now glowing");});$("globe").classList.add("globe-active");refresh();try{setStatus("LOADING LIGHTWEIGHT COUNTRY BORDERS…");features=await loadCountryFeatures({mobile:true});refresh();setStatus("NIGHT EARTH · CITIES & BORDERS READY");}catch(error){console.error("Country boundaries failed",error);setStatus("NIGHT EARTH READY · BORDERS UNAVAILABLE",true);}button.hidden=true;}catch(e){button.disabled=false;button.textContent="Try loading 3D globe again";setStatus(e.message,true);}}
function bind(){
  $("search").addEventListener("click",runSearch);$("loadGlobe").addEventListener("click",loadMobileGlobe);
  $("query").addEventListener("keydown",e=>{if(e.key==="Enter")runSearch();});
  $("markVisited").addEventListener("click",()=>saveSelected("visited"));
  $("markWish").addEventListener("click",()=>saveSelected("wishlist"));
  $("reset").addEventListener("click",()=>api?.globe.pointOfView({lat:18,lng:0,altitude:2.2},900));
  $("rotate").addEventListener("click",()=>{if(!api){setStatus("3D globe is unavailable on this device");return;}const on=!api.controls.autoRotate;api.controls.autoRotate=on;$("rotate").textContent=on?"Ⅱ Pause":"↻ Rotate";});
  $("export").addEventListener("click",()=>exportState(state));
  $("import").addEventListener("click",()=>$("file").click());
  $("file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{state=await importState(f);persist();setStatus("BACKUP IMPORTED");}catch(err){setStatus(err.message,true);}finally{e.target.value="";}});
}
function startDesktopGlobe(){
  const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js";script.onload=async()=>{try{api=createGlobe($("globe"),name=>{if(!name)return;const i=state.visitedCountries.indexOf(name);if(i>=0)state.visitedCountries.splice(i,1);else state.visitedCountries.push(name);persist();});setStatus("3D GLOBE READY");try{features=await loadCountryFeatures();refresh();}catch{setStatus("GLOBE READY · BORDERS OFFLINE");}}catch(e){console.error(e);setStatus("3D globe unavailable: "+e.message,true);}};script.onerror=()=>{setStatus("3D globe library unavailable",true);};document.head.append(script);
}
function boot(){
  try{bind();refresh();window.__ATLAS_BOOTED=true;if(mobile){document.body.classList.add("mobile-safe");$("globe").textContent="3D globe is paused to keep the atlas responsive. Load it when you want to explore.";setStatus("MOBILE SAFE MODE · 3D ON DEMAND");return;}$("loadGlobe").hidden=true;startDesktopGlobe();}
  catch(error){console.error("Atlas startup failed",error);setStatus("Startup error: "+error.message,true);}
}
window.addEventListener("error",event=>{console.error("Atlas runtime error",event.error||event.message);});
window.addEventListener("unhandledrejection",event=>{console.error("Atlas async error",event.reason);});
boot();
