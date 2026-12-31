const escapeHTML=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const countryName=f=>f.properties?.ADMIN||f.properties?.name||f.properties?.NAME||f.properties?.name_long||f.properties?.SOVEREIGNT||"";
export function createGlobe(host,onCountryClick){
 if(typeof window.Globe!=="function")throw Error("The 3D globe library did not load.");
 const mobile=window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
 const globe=new window.Globe(host,{animateIn:false,waitForGlobeReady:false,rendererConfig:{antialias:false,alpha:true,powerPreference:"low-power",precision:"mediump"}})
 .width(host.clientWidth).height(host.clientHeight).backgroundColor("rgba(0,0,0,0)")
 .globeImageUrl("https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg")
 .showAtmosphere(false)
 .pointsData([]).pointLat("lat").pointLng("lng")
 .pointColor(p=>p.kind==="wishlist"?"#c18aff":"#ffb347")
 .pointRadius(mobile?.12:.2).pointAltitude(.025)
 .pointLabel(p=>"<b>"+escapeHTML(p.name)+"</b><br>"+(p.kind==="wishlist"?"Wishlist":"Visited"))
 .polygonsData([]).polygonLabel(f=>countryName(f))
 .polygonCapColor(f=>f.properties?.visited?"rgba(40,255,190,.34)":"rgba(5,12,25,.008)")
 .polygonSideColor(f=>f.properties?.visited?"rgba(30,255,190,.16)":"rgba(20,35,60,0)")
 .polygonStrokeColor(f=>f.properties?.visited?"#55ffd2":"rgba(110,150,190,.22)")
 .polygonAltitude(f=>f.properties?.visited ? .012 : .0005)
 .onPolygonClick(f=>onCountryClick(countryName(f)));
 const renderer=globe.renderer?.();if(renderer?.setPixelRatio)renderer.setPixelRatio(mobile?.7:1);
 const controls=globe.controls();controls.autoRotate=false;controls.enableDamping=false;controls.enableZoom=true;controls.rotateSpeed=.45;
 const resize=()=>globe.width(host.clientWidth).height(host.clientHeight),observer=new ResizeObserver(resize);observer.observe(host);
 return{globe,controls,destroy:()=>observer.disconnect()};
}
export async function loadCountryFeatures({mobile=false}={}){
 const urls=mobile
 ?["https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"]
 :["https://cdn.jsdelivr.net/gh/datasets/geo-countries@main/data/countries.geojson","https://raw.githubusercontent.com/datasets/geo-countries/main/data/countries.geojson"];
 for(const url of urls){try{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);const r=await fetch(url,{signal:controller.signal});clearTimeout(timer);if(!r.ok)continue;const d=await r.json();if(Array.isArray(d.features)&&d.features.length)return d.features;}catch(error){console.warn("Country data source failed",error);}}
 throw Error("Country boundaries unavailable");
}
