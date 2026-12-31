export async function searchPlaces(q){
  const u=new URL("https://nominatim.openstreetmap.org/search");
  u.search=new URLSearchParams({q,format:"jsonv2",addressdetails:"1",limit:"8"});
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const r=await fetch(u,{signal:controller.signal,headers:{"Accept-Language":"en"}});
    if(!r.ok)throw Error("Search service returned "+r.status);
    return(await r.json()).map(x=>({id:String(x.osm_type)+"-"+x.osm_id,name:x.name||x.display_name.split(",")[0],lat:Number(x.lat),lng:Number(x.lon),country:x.address?.country||"",countryCode:(x.address?.country_code||"").toUpperCase()})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lng));
  }finally{clearTimeout(timer);}
}
