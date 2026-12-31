const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const countryName=f=>f.properties?.ADMIN||f.properties?.name||f.properties?.NAME||f.properties?.name_long||f.properties?.SOVEREIGNT||"";
export function createGlobe(host,onCountryClick){
 if(typeof window.Globe!=="function")throw Error("The 3D globe library did not load.");
 const mobile=window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
 const globe=new window.Globe(host,{animateIn:!mobile,waitForGlobeReady:false,rendererConfig:{antialias:!mobile,alpha:true,powerPreference:"low-power",precision:mobile?"mediump":"highp"}})
 .width(host.clientWidth).height(host.clientHeight).backgroundColor("rgba(0,0,0,0)")
 .globeImageUrl("https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg")
 .bumpImageUrl(mobile?"":"https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png")
 .showAtmosphere(!mobile).atmosphereColor("#6db8ee").atmosphereAltitude(.13)
 .pointsData([]).pointLat("lat").pointLng("lng")
 .pointColor(p=>p.kind==="wishlist"?"#c18aff":"#ffb347")
 .pointRadius(p=>p.kind==="wishlist"?.24:.2).pointAltitude(.035)
 .pointLabel(p=>"<b>"+escapeHTML(p.name)+"</b><br>"+(p.kind==="wishlist"?"Wishlist":"Visited"))
 .polygonsData([]).polygonLabel(f=>countryName(f))
 .polygonCapColor(f=>f.properties?.visited?"rgba(40,255,190,.30)":"rgba(5,12,25,.025)")
 .polygonSideColor(f=>f.properties?.visited?"rgba(30,255,190,.20)":"rgba(20,35,60,.02)")
 .polygonStrokeColor(f=>f.properties?.visited?"#55ffd2":"rgba(110,150,190,.32)")
 .polygonAltitude(f=>f.properties?.visited ? 0.018 : 0.0015)
 .onPolygonClick(f=>onCountryClick(countryName(f)));
 const controls=globe.controls();controls.autoRotate=!mobile;controls.autoRotateSpeed=.35;controls.enableDamping=!mobile;controls.dampingFactor=.06;controls.enableZoom=true;controls.rotateSpeed=.65;
 const resize=()=>globe.width(host.clientWidth).height(host.clientHeight),observer=new ResizeObserver(resize);observer.observe(host);
 return{globe,controls,destroy:()=>observer.disconnect()};
}
export async function loadCountryFeatures(){
 const urls=["https://cdn.jsdelivr.net/gh/datasets/geo-countries@main/data/countries.geojson","https://raw.githubusercontent.com/datasets/geo-countries/main/data/countries.geojson"];
 for(const url of urls){try{const r=await fetch(url);if(!r.ok)continue;const d=await r.json();if(Array.isArray(d.features)&&d.features.length)return d.features;}catch{}}
 throw Error("Country boundaries unavailable");
}
