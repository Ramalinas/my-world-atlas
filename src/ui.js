const $=id=>document.getElementById(id);
export function setStatus(s,error=false){$("status").textContent=s;$("status").classList.toggle("error",error);}
export function render(s,remove,focus,removeCountry,totalCountries=0){
  $("countryCount").textContent=s.visitedCountries.length;
  $("cityCount").textContent=s.visited.length;
  $("wishCount").textContent=s.wishlist.length;
  $("worldPercent").textContent=totalCountries?Math.round(s.visitedCountries.length/totalCountries*100)+"%":"—";
  const fill=(a,id,empty)=>{const root=$(id);root.replaceChildren();if(!a.length){root.textContent=empty;root.className="hint";return;}root.className="";a.forEach(p=>{const row=document.createElement("div");row.className="place";const label=document.createElement("span");label.textContent=p.name;const small=document.createElement("small");small.textContent=p.country;label.append(small);label.onclick=()=>focus(p);const b=document.createElement("button");b.className="remove";b.textContent="×";b.setAttribute("aria-label","Remove "+p.name);b.onclick=()=>remove(p.id,id==="visitedList"?"visited":"wishlist");row.append(label,b);root.append(row);});};
  fill(s.visited,"visitedList","No cities saved yet.");
  fill(s.wishlist,"wishList","Your wishlist is empty.");
  const countries=$("countryList");countries.replaceChildren();
  if(!s.visitedCountries.length){countries.textContent="Click a country on the globe to mark it visited.";countries.className="hint";}
  else{s.visitedCountries.slice().sort((a,b)=>a.localeCompare(b)).forEach(name=>{const row=document.createElement("div");row.className="place";const label=document.createElement("span");label.textContent=name;const b=document.createElement("button");b.className="remove";b.textContent="×";b.setAttribute("aria-label","Remove "+name);b.onclick=()=>removeCountry(name);row.append(label,b);countries.append(row);});}
}
export function showResults(a,select){const root=$("results");root.replaceChildren();if(!a.length){root.textContent="No results. Try another spelling.";return;}a.forEach(p=>{const b=document.createElement("button");b.className="result";const n=document.createElement("span");n.textContent=p.name;const sm=document.createElement("small");sm.textContent=p.country||"Place";n.append(sm);const act=document.createElement("b");act.textContent="SELECT →";b.append(n,act);b.onclick=()=>select(p);root.append(b);});}
