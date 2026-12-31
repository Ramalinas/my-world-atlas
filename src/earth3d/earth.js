import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const host=document.querySelector("#stage"),status=document.querySelector("#status");
const isMobile=matchMedia("(pointer:coarse)").matches||innerWidth<700;
const renderer=new THREE.WebGLRenderer({antialias:!isMobile,alpha:false,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.8));
renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
host.appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x02050d);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);
camera.position.set(0,0,4.2);
const root=new THREE.Group();scene.add(root);
scene.add(new THREE.HemisphereLight(0x9bbfe0,0x101725,.28));
scene.add(new THREE.AmbientLight(0x243b59,.22));
const sun=new THREE.DirectionalLight(0xfff3df,2.55);
sun.position.set(-4,2.4,5);scene.add(sun);
const R=1,segments=isMobile?112:192;
const geometry=new THREE.SphereGeometry(R,segments,Math.floor(segments*.72));

// Downsample satellite maps before GPU upload on phones to limit texture memory.
const textureEdge=isMobile?1024:2048;
const textureAnisotropy=Math.min(isMobile?2:6,renderer.capabilities.getMaxAnisotropy());
function makeImageTexture(image,colorSpace=THREE.SRGBColorSpace){
 const scale=Math.min(1,textureEdge/Math.max(image.naturalWidth||image.width,image.naturalHeight||image.height));
 const canvas=document.createElement("canvas");
 canvas.width=Math.max(1,Math.round((image.naturalWidth||image.width)*scale));
 canvas.height=Math.max(1,Math.round((image.naturalHeight||image.height)*scale));
 const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0,canvas.width,canvas.height);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=colorSpace;
 texture.anisotropy=textureAnisotropy;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;
 return texture;
}

/* Vector-derived Earth surface: land and coastlines are painted from country geometry. */
const mapCanvas=document.createElement("canvas");
mapCanvas.width=2048;mapCanvas.height=1024;
const mapCtx=mapCanvas.getContext("2d",{alpha:false});
const mapTexture=new THREE.CanvasTexture(mapCanvas);
mapTexture.colorSpace=THREE.SRGBColorSpace;
let baseEarthImage=null,baseBumpImage=null;
function loadSatelliteBase(){
 const image=new Image();image.crossOrigin="anonymous";image.decoding="async";
 const fallbackTimer=setTimeout(()=>{if(!baseEarthImage)status.textContent="LOADING SATELLITE SURFACE…";},5000);
 image.onload=()=>{clearTimeout(fallbackTimer);baseEarthImage=image;paintEarth();status.textContent="SATELLITE SURFACE · VECTOR COUNTRIES READY";};
 image.onerror=()=>{clearTimeout(fallbackTimer);status.textContent="VECTOR EARTH · SATELLITE TEXTURE UNAVAILABLE";};
 image.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_day_4096.jpg";
 const bump=new Image();bump.crossOrigin="anonymous";bump.decoding="async";
 bump.onload=()=>{baseBumpImage=bump;paintEarth();status.textContent="SATELLITE SURFACE · REAL RELIEF MAP READY";};
 bump.onerror=()=>{status.textContent="SATELLITE SURFACE · PROCEDURAL RELIEF FALLBACK";};
 bump.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_bump_roughness_clouds_4096.jpg";
 const normal=new Image();normal.crossOrigin="anonymous";normal.decoding="async";
 normal.onload=()=>{const texture=makeImageTexture(normal,THREE.NoColorSpace);earthMaterial.normalMap=texture;earthMaterial.normalScale.set(.32,.32);earthMaterial.needsUpdate=true;status.textContent="SATELLITE EARTH · NORMAL RELIEF READY";};
 normal.onerror=()=>{status.textContent="SATELLITE EARTH · BUMP RELIEF FALLBACK";};
 normal.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_normal_2048.jpg";
 const specular=new Image();specular.crossOrigin="anonymous";specular.decoding="async";
 specular.onload=()=>{const texture=makeImageTexture(specular,THREE.NoColorSpace);earthMaterial.specularMap=texture;earthMaterial.specular.setHex(0x526d85);earthMaterial.shininess=42;earthMaterial.needsUpdate=true;status.textContent="SATELLITE EARTH · OCEAN REFLECTION MAP READY";};
 specular.onerror=()=>{status.textContent="SATELLITE EARTH · STANDARD OCEAN REFLECTION";};
 specular.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_specular_2048.jpg";
}
const bumpCanvas=document.createElement("canvas");bumpCanvas.width=mapCanvas.width;bumpCanvas.height=mapCanvas.height;
const bumpCtx=bumpCanvas.getContext("2d",{willReadFrequently:true});
const bumpTexture=new THREE.CanvasTexture(bumpCanvas);
bumpTexture.colorSpace=THREE.NoColorSpace;
mapTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const earthMaterial=new THREE.MeshPhongMaterial({map:mapTexture,bumpMap:bumpTexture,bumpScale:.012,specular:0x344c60,shininess:34});
const earth=new THREE.Mesh(geometry,earthMaterial);root.add(earth);

// Narrow warm twilight band at the day/night boundary, following the live sun vector.
const twilightMaterial=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{sunDirection:{value:new THREE.Vector3()}},
 vertexShader:`varying vec3 vWorldNormal;void main(){vWorldNormal=normalize(mat3(modelMatrix)*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform vec3 sunDirection;varying vec3 vWorldNormal;void main(){float facing=dot(normalize(vWorldNormal),normalize(sunDirection));float band=exp(-pow((facing+0.035)/0.075,2.0));float alpha=band*0.19;if(alpha<0.008)discard;gl_FragColor=vec4(1.0,0.34,0.12,alpha);}`
});
const twilightLayer=new THREE.Mesh(new THREE.SphereGeometry(1.002,segments,Math.floor(segments*.72)),twilightMaterial);
root.add(twilightLayer);

const atmosphereMaterial=new THREE.ShaderMaterial({
 uniforms:{sunDirection:{value:sun.position.clone().normalize()}},
 vertexShader:`varying vec3 vWorldNormal;varying vec3 vWorldPosition;void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorldPosition=world.xyz;vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`uniform vec3 sunDirection;varying vec3 vWorldNormal;varying vec3 vWorldPosition;void main(){vec3 n=normalize(vWorldNormal);vec3 viewDir=normalize(cameraPosition-vWorldPosition);float facing=max(dot(n,viewDir),0.0);float rim=pow(1.0-facing,3.8);float day=smoothstep(-0.32,0.72,dot(n,normalize(sunDirection)));float forwardScatter=pow(max(dot(viewDir,normalize(sunDirection)),0.0),2.0);float alpha=smoothstep(0.015,0.95,rim)*(0.035+day*0.10+forwardScatter*0.07);if(alpha<0.003)discard;vec3 blue=mix(vec3(0.12,0.30,0.58),vec3(0.30,0.62,0.95),day);gl_FragColor=vec4(blue,alpha);}`,
 blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false
});

root.add(new THREE.Mesh(new THREE.SphereGeometry(1.018,segments,Math.floor(segments*.72)),atmosphereMaterial));

/* Lightweight procedural cloud veil: soft translucent clusters, no external image. */
function makeCloudTexture(){
 // Seamless, deterministic multi-octave value noise. This creates broad cloud
 // systems with wispy detail instead of isolated translucent radial dots.
 const w=1024,h=512,canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext("2d"),img=ctx.createImageData(w,h),data=img.data;
 let seed=731;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 function lattice(cols,rows){
  const values=Array.from({length:rows},()=>Array.from({length:cols},rand));
  return (u,v)=>{
   const x=u*cols,y=v*rows,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
   const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
   const a=values[iy%rows][ix%cols],b=values[iy%rows][(ix+1)%cols];
   const d=values[(iy+1)%rows][ix%cols],e=values[(iy+1)%rows][(ix+1)%cols];
   return (a+(b-a)*sx)*(1-sy)+(d+(e-d)*sx)*sy;
  };
 }
 const layers=[lattice(8,4),lattice(16,8),lattice(32,16),lattice(64,32)];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h;
  const n=layers[0](u,v)*.52+layers[1](u,v)*.27+layers[2](u,v)*.14+layers[3](u,v)*.07;
  const edge=THREE.MathUtils.smoothstep(n,.49,.68);
  const alpha=Math.pow(edge,1.35)*150;
  const i=(y*w+x)*4;data[i]=235;data[i+1]=242;data[i+2]=255;data[i+3]=alpha;
 }
 ctx.putImageData(img,0,0);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;return texture;
}
let cloudTexture=makeCloudTexture();
 const cloudShadowMaterial=new THREE.ShaderMaterial({
  uniforms:{cloudMap:{value:cloudTexture},sunDirection:{value:new THREE.Vector3()}},
  vertexShader:`varying vec2 vUv;varying vec3 vWorldNormal;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.0);vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`uniform sampler2D cloudMap;uniform vec3 sunDirection;varying vec2 vUv;varying vec3 vWorldNormal;void main(){float cloud=texture2D(cloudMap,vUv).r;float day=smoothstep(-0.18,0.28,dot(normalize(vWorldNormal),normalize(sunDirection)));float density=smoothstep(0.20,0.72,cloud);float alpha=density*day*0.13;if(alpha<0.008)discard;gl_FragColor=vec4(0.018,0.035,0.055,alpha);}`,
  transparent:true,depthWrite:false,side:THREE.FrontSide
 });
 const cloudShadowLayer=new THREE.Mesh(new THREE.SphereGeometry(1.002,segments,Math.floor(segments*.72)),cloudShadowMaterial);
 cloudShadowLayer.renderOrder=1;root.add(cloudShadowLayer);
const cloudMaterial=new THREE.ShaderMaterial({
 uniforms:{cloudMap:{value:cloudTexture},sunDirection:{value:new THREE.Vector3()},cloudOpacity:{value:.30}},
 vertexShader:`varying vec2 vUv;varying vec3 vWorldNormal;varying vec3 vWorldPosition;void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.0);vWorldPosition=world.xyz;vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`uniform sampler2D cloudMap;uniform vec3 sunDirection;uniform float cloudOpacity;varying vec2 vUv;varying vec3 vWorldNormal;varying vec3 vWorldPosition;void main(){vec3 tex=texture2D(cloudMap,vUv).rgb;float signal=max(max(tex.r,tex.g),tex.b);float density=smoothstep(0.20,0.72,signal);if(density<0.025)discard;vec3 n=normalize(vWorldNormal);vec3 viewDir=normalize(cameraPosition-vWorldPosition);float sunDot=dot(n,normalize(sunDirection));float day=smoothstep(-0.22,0.24,sunDot);float direct=smoothstep(-0.12,0.72,sunDot);float silverLining=pow(max(dot(normalize(n+normalize(sunDirection)),viewDir),0.0),5.0)*direct;float shade=mix(0.20,1.0,direct);vec3 cloudColor=vec3(0.48,0.57,0.68)*shade+vec3(0.34,0.39,0.44)*silverLining;float alpha=density*cloudOpacity*(0.30+0.70*day);gl_FragColor=vec4(cloudColor,alpha);}`,
 transparent:true,depthWrite:false,blending:THREE.NormalBlending,side:THREE.FrontSide
});
const cloudLayer=new THREE.Mesh(new THREE.SphereGeometry(1.014,segments,Math.floor(segments*.72)),cloudMaterial);
cloudLayer.rotation.x=.025;cloudLayer.renderOrder=2;
root.add(cloudLayer);
// Replace the procedural fallback with the pinned global cloud atlas when available.
const cloudImage=new Image();cloudImage.crossOrigin="anonymous";cloudImage.decoding="async";
cloudImage.onload=()=>{
 const satelliteClouds=new THREE.Texture(cloudImage);
 satelliteClouds.colorSpace=THREE.SRGBColorSpace;
 satelliteClouds.wrapS=THREE.RepeatWrapping;satelliteClouds.wrapT=THREE.ClampToEdgeWrapping;
 satelliteClouds.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 satelliteClouds.needsUpdate=true;
 cloudShadowMaterial.uniforms.cloudMap.value=satelliteClouds;cloudShadowMaterial.needsUpdate=true;
  const previous=cloudMaterial.uniforms.cloudMap.value;cloudMaterial.uniforms.cloudMap.value=satelliteClouds;cloudMaterial.needsUpdate=true;
 if(previous&&previous!==satelliteClouds)previous.dispose();
 status.textContent="SATELLITE EARTH · CLOUD SYSTEM ONLINE";
};
cloudImage.onerror=()=>{status.textContent="SATELLITE EARTH · PROCEDURAL CLOUD FALLBACK";};
cloudImage.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_clouds_1024.png";

const countryLines=new THREE.Group();root.add(countryLines);
const visitedLines=new THREE.Group();root.add(visitedLines);
const cityLayer=new THREE.Group();root.add(cityLayer);
const starCount=isMobile?500:1100,starPositions=new Float32Array(starCount*3);
let starSeed=20261231;const starRand=()=>{starSeed=(starSeed*1664525+1013904223)>>>0;return starSeed/4294967296;};
for(let i=0;i<starCount;i++){const z=starRand()*2-1,a=starRand()*Math.PI*2,r=14+starRand()*24,q=Math.sqrt(1-z*z);starPositions[i*3]=r*q*Math.cos(a);starPositions[i*3+1]=r*z;starPositions[i*3+2]=r*q*Math.sin(a);}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute("position",new THREE.BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xb8cde4,size:.045,transparent:true,opacity:.68,sizeAttenuation:true}));scene.add(stars);
const nightCityLayer=new THREE.Group();root.add(nightCityLayer);
const majorCities=[[-74.0,40.7],[ -0.12,51.5],[2.35,48.86],[14.42,50.08],[10.0,56.0],[28.97,41.01],[49.87,40.41],[55.27,25.2],[77.2,28.6],[116.4,39.9],[121.47,31.23],[139.69,35.68],[126.98,37.56],[103.82,1.35],[100.5,13.75],[151.2,-33.87],[144.96,-37.81],[18.42,-33.92],[31.24,30.04],[3.38,6.52],[-46.63,-23.55],[-58.38,-34.6],[-99.13,19.43],[-118.24,34.05],[-122.42,37.77],[-87.63,41.88],[-79.38,43.65],[-3.7,40.42],[12.5,41.9],[37.62,55.75],[30.52,50.45],[24.94,60.17],[18.06,59.33],[4.9,52.37],[8.68,50.11],[13.4,52.52],[23.73,37.98],[29.92,31.2],[72.88,19.07],[90.41,23.81],[106.85,-6.2],[114.17,22.3],[121.56,25.03],[18.06,-34.0],[28.05,-26.2]];
const nightPositions=majorCities.map(([lon,lat])=>surfacePoint(lon,lat,1.006));
const nightGeometry=new THREE.BufferGeometry().setFromPoints(nightPositions);
nightGeometry.setAttribute("normal",new THREE.Float32BufferAttribute(nightPositions.flatMap(p=>p.clone().normalize().toArray()),3));
const nightMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{sunDirection:{value:new THREE.Vector3(-.6,.35,.72)}},vertexShader:`uniform vec3 sunDirection;varying float vNight;void main(){vec3 n=normalize(normal);vNight=1.0-smoothstep(-0.20,0.16,dot(n,normalize(sunDirection)));vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=4.0;}`,fragmentShader:`varying float vNight;void main(){vec2 p=gl_PointCoord-vec2(.5);float d=length(p);if(d>.5)discard;float glow=exp(-d*9.0);float a=vNight*glow*.9;gl_FragColor=vec4(1.0,.62,.28,a);}`});
nightCityLayer.add(new THREE.Points(nightGeometry,nightMaterial));

// Global satellite night-lights atlas. City points remain as brighter landmarks;
// the raster layer adds the real clustered pattern of settlements and roads.
const nightLightsMaterial=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{nightMap:{value:null},sunDirection:{value:new THREE.Vector3()}},
 vertexShader:`varying vec2 vUv;varying vec3 vWorldNormal;void main(){vUv=uv;vWorldNormal=normalize(mat3(modelMatrix)*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D nightMap;uniform vec3 sunDirection;varying vec2 vUv;varying vec3 vWorldNormal;void main(){vec3 sampleColor=texture2D(nightMap,vUv).rgb;float brightness=max(max(sampleColor.r,sampleColor.g),sampleColor.b);float night=1.0-smoothstep(-0.16,0.12,dot(normalize(vWorldNormal),normalize(sunDirection)));float glow=smoothstep(0.025,0.42,brightness);float alpha=glow*night*0.92;if(alpha<0.008)discard;vec3 warm=vec3(1.0,0.58,0.25)*pow(brightness,0.72);gl_FragColor=vec4(warm,alpha);}`
});
const nightLightsLayer=new THREE.Mesh(new THREE.SphereGeometry(1.004,segments,Math.floor(segments*.72)),nightLightsMaterial);
root.add(nightLightsLayer);
const nightLightsImage=new Image();nightLightsImage.crossOrigin="anonymous";nightLightsImage.decoding="async";
nightLightsImage.onload=()=>{
 const texture=makeImageTexture(nightLightsImage);
 nightLightsMaterial.uniforms.nightMap.value=texture;nightLightsMaterial.needsUpdate=true;
 status.textContent="SATELLITE EARTH · GLOBAL NIGHT LIGHTS ONLINE";
};
nightLightsImage.onerror=()=>{status.textContent="SATELLITE EARTH · CITY LIGHT LANDMARKS FALLBACK";};
nightLightsImage.src="https://raw.githubusercontent.com/mrdoob/three.js/a4b7d83da139eb98d1db64a93deef319751abfc4/examples/textures/planets/earth_lights_2048.png";
const lineBase=new THREE.LineBasicMaterial({color:0x62849a,transparent:true,opacity:.18});
const lineVisited=new THREE.LineBasicMaterial({color:0x54ffd2,transparent:true,opacity:.98});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let features=[],visitedCountries=[],cities=[],dragging=false,moved=false,lastX=0,lastY=0,vx=0,vy=0,zoom=4.2,lastTap=0;

function surfacePoint(lon,lat,r=1.008){
 const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;
 return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
}
function countryName(f){return f.properties?.ADMIN||f.properties?.name||f.properties?.NAME||f.properties?.name_long||f.properties?.SOVEREIGNT||"Unknown";}
function drawRing(ctx,ring,fill,stroke){
 ctx.beginPath();
 ring.forEach(([lon,lat],i)=>{const x=(lon+180)/360*mapCanvas.width,y=(90-lat)/180*mapCanvas.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
 ctx.closePath();if(fill)ctx.fill();if(stroke)ctx.stroke();
}
function polygonRings(feature){return feature.geometry.type==="Polygon"?feature.geometry.coordinates:feature.geometry.coordinates.flat();}
function paintEarth(){
 if(baseEarthImage){mapCtx.drawImage(baseEarthImage,0,0,mapCanvas.width,mapCanvas.height);}
 else{const gradient=mapCtx.createLinearGradient(0,0,0,mapCanvas.height);gradient.addColorStop(0,"#10263d");gradient.addColorStop(.48,"#0b2942");gradient.addColorStop(1,"#07182c");mapCtx.fillStyle=gradient;mapCtx.fillRect(0,0,mapCanvas.width,mapCanvas.height);}
 mapCtx.lineJoin="round";mapCtx.lineWidth=.8;
 for(const f of features){
  const name=countryName(f),visited=visitedCountries.includes(name);
  mapCtx.fillStyle=baseEarthImage?(visited?"rgba(30,255,190,.20)":"rgba(85,160,135,.035)"):(visited?"#2d6d64":"#456b62");
  mapCtx.strokeStyle=visited?"rgba(82,255,207,.96)":"rgba(150,190,183,.27)";
  const polys=f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const poly of polys){mapCtx.beginPath();for(const ring of poly)ring.forEach(([lon,lat],i)=>{const x=(lon+180)/360*mapCanvas.width,y=(90-lat)/180*mapCanvas.height;i?mapCtx.lineTo(x,y):mapCtx.moveTo(x,y)});mapCtx.closePath();mapCtx.fill("evenodd");mapCtx.stroke();}
 }
 // Subtle ocean texture and soft polar tint, generated locally rather than a flat image.
 mapCtx.globalAlpha=.08;
 for(let i=0;i<1800;i++){const x=(i*7919)%mapCanvas.width,y=(i*3571)%mapCanvas.height;mapCtx.fillStyle=i%2?"#8bb4c9":"#020b18";mapCtx.fillRect(x,y,1+(i%3),1);}
 mapCtx.globalAlpha=1;mapTexture.needsUpdate=true;
 // Prefer a pinned global relief texture; retain a lightweight fallback if it fails.
 if(baseBumpImage){
  bumpCtx.drawImage(baseBumpImage,0,0,bumpCanvas.width,bumpCanvas.height);baseBumpImage=null;
 }else{
  bumpCtx.drawImage(mapCanvas,0,0);
  const pixels=bumpCtx.getImageData(0,0,bumpCanvas.width,bumpCanvas.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   const px=(i/4)%bumpCanvas.width,py=Math.floor((i/4)/bumpCanvas.width);
   const land=THREE.MathUtils.smoothstep(d[i+1]-d[i+2],-2,12);
   const broad=Math.sin(px*.018+Math.sin(py*.013)*2.1)*Math.cos(py*.021+px*.004);
   const ridges=Math.sin(px*.071+Math.sin(py*.047)*1.8)*Math.cos(py*.063-px*.019);
   const fine=Math.sin(px*.19+py*.11)*Math.cos(py*.17-px*.08);
   const height=land*(118+broad*30+ridges*17+fine*7)+(1-land)*12;
   const h=THREE.MathUtils.clamp(height,0,255);d[i]=d[i+1]=d[i+2]=h;d[i+3]=255;
  }
  bumpCtx.putImageData(pixels,0,0);
 }
 bumpTexture.needsUpdate=true;
}
function clearGroup(group){for(const child of group.children){child.geometry?.dispose();}group.clear();}
function rebuildCountryLines(){
 clearGroup(countryLines);clearGroup(visitedLines);
 for(const f of features){
  const isVisited=visitedCountries.includes(countryName(f));
  for(const ring of polygonRings(f)){
   // Natural Earth rings can cross the +/-180° meridian. Split those edges
   // so Three.js never draws a false straight line across the visible globe.
   let segment=[];
   const flush=()=>{if(segment.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(segment),isVisited?lineVisited:lineBase);(isVisited?visitedLines:countryLines).add(line);}segment=[];};
   for(let i=0;i<ring.length;i++){
    const [lon,lat]=ring[i],prev=ring[i-1];
    if(prev&&Math.abs(lon-prev[0])>180)flush();
    segment.push(surfacePoint(lon,lat,isVisited?1.012:1.009));
   }
   flush();
  }
 }
}
function makeGlowTexture(color){
 const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");
 const g=x.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,color);g.addColorStop(.18,color);g.addColorStop(.45,color.replace("1)","0.28)"));g.addColorStop(1,"rgba(0,0,0,0)");
 x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
const orangeGlow=makeGlowTexture("rgba(255,174,55,1)"),purpleGlow=makeGlowTexture("rgba(190,90,255,1)");
function renderCities(){
 for(const child of cityLayer.children){child.geometry?.dispose();if(child.material&&!Array.isArray(child.material))child.material.dispose();}
 cityLayer.clear();
 for(const city of cities){
  const wish=city.kind==="wishlist",color=wish?0xc66cff:0xffae37,p=surfacePoint(city.lng,city.lat,1.018);
  const dot=new THREE.Mesh(new THREE.SphereGeometry(isMobile ? 0.009 : 0.012,10,8),new THREE.MeshBasicMaterial({color}));
  dot.position.copy(p);cityLayer.add(dot);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:wish?purpleGlow:orangeGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  halo.position.copy(surfacePoint(city.lng,city.lat,1.023));halo.userData.baseScale=isMobile ? 0.12 : 0.16;halo.scale.setScalar(halo.userData.baseScale);cityLayer.add(halo);
 }
}
function readSavedPlaces(){
 try{const data=JSON.parse(localStorage.getItem("my-world-atlas:v1")||"{}");visitedCountries=Array.isArray(data.visitedCountries)?data.visitedCountries:[];cities=[...(data.visited||[]).map(p=>({...p,kind:"visited"})),...(data.wishlist||[]).map(p=>({...p,kind:"wishlist"}))].filter(p=>Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))).map(p=>({...p,lat:Number(p.lat),lng:Number(p.lng)}));}catch{visitedCountries=[];cities=[];}
}
function pointInRing(lon,lat,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;}return inside;}
function contains(feature,lon,lat){const polys=feature.geometry.type==="Polygon"?[feature.geometry.coordinates]:feature.geometry.coordinates;return polys.some(poly=>pointInRing(lon,lat,poly[0])&&!poly.slice(1).some(h=>pointInRing(lon,lat,h)));}
function hitCountry(event){
 const rect=renderer.domElement.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
 raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObject(earth,false);if(!hits.length)return null;
 const local=root.worldToLocal(hits[0].point.clone()).normalize();
 const lat=90-Math.acos(THREE.MathUtils.clamp(local.y,-1,1))*180/Math.PI;
 const lon=(Math.atan2(local.z,-local.x)*180/Math.PI+180+360)%360-180;
 return features.find(f=>contains(f,lon,lat))||null;
}
window.addEventListener("storage",event=>{
 if(event.key!=="my-world-atlas:v1")return;
 readSavedPlaces();
 if(features.length){paintEarth();rebuildCountryLines();renderCities();}
 status.textContent="ATLAS SYNCED · "+cities.length+" SAVED PLACES";
});
function toggleCountry(feature){
 const name=countryName(feature);if(!name||name==="Unknown")return;
 const i=visitedCountries.indexOf(name);if(i>=0)visitedCountries.splice(i,1);else visitedCountries.push(name);
 try{const data=JSON.parse(localStorage.getItem("my-world-atlas:v1")||"{}");data.version=1;data.visitedCountries=visitedCountries;localStorage.setItem("my-world-atlas:v1",JSON.stringify(data));}catch(e){console.warn("Could not save country",e);}
 paintEarth();rebuildCountryLines();status.textContent=(i>=0?"REMOVED ":"VISITED · ")+name.toUpperCase();
}
async function loadGeography(){
 status.textContent="LOADING VECTOR CONTINENTS…";
 const url="https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson";
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 let response;try{response=await fetch(url,{signal:controller.signal});}finally{clearTimeout(timeout);}
 if(!response.ok)throw Error("Country geometry download failed ("+response.status+")");
 const data=await response.json();features=data.features||[];
 readSavedPlaces();paintEarth();rebuildCountryLines();renderCities();
 status.textContent="VECTOR EARTH · "+features.length+" COUNTRIES · "+cities.length+" SAVED PLACES";
}
let pinchStart=0,pinchZoom=zoom;
const pointers=new Map();
renderer.domElement.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragging=true;if(pointers.size===1){moved=false;}else{moved=true;}renderer.domElement.setPointerCapture(e.pointerId);if(pointers.size===2){const a=[...pointers.values()];pinchStart=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pinchZoom=zoom;}});
renderer.domElement.addEventListener("pointermove",e=>{
 if(!pointers.has(e.pointerId))return;
 const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinchStart>0){zoom=THREE.MathUtils.clamp(pinchZoom*pinchStart/Math.max(1,d),2.1,7);camera.position.z=zoom;}moved=true;return;}
 const dx=e.clientX-old.x,dy=e.clientY-old.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;
 root.rotation.y+=dx*.005;root.rotation.x=THREE.MathUtils.clamp(root.rotation.x+dy*.005,-1.25,1.25);vx=dx*.00035;vy=dy*.00035;
});
function releasePointer(e){pointers.delete(e.pointerId);if(!pointers.size)dragging=false;}
renderer.domElement.addEventListener("pointerup",e=>{if(!moved&&pointers.size===1){const f=hitCountry(e);if(f)toggleCountry(f);}releasePointer(e);});
renderer.domElement.addEventListener("pointercancel",releasePointer);
renderer.domElement.addEventListener("wheel",e=>{zoom=THREE.MathUtils.clamp(zoom+e.deltaY*.003,2.1,7);camera.position.z=zoom;},{passive:true});
let frame=0,raf=0,lastTime=0;
function animate(time){
 raf=requestAnimationFrame(animate);
 if(document.hidden)return;
 const dt=Math.min(.05,(time-lastTime)/1000||0);lastTime=time;
 const inverse=root.quaternion.clone().invert();
 nightMaterial.uniforms.sunDirection.value.copy(sun.position).normalize().applyQuaternion(inverse);
 nightLightsMaterial.uniforms.sunDirection.value.copy(sun.position).normalize();
 twilightMaterial.uniforms.sunDirection.value.copy(sun.position).normalize();
  atmosphereMaterial.uniforms.sunDirection.value.copy(sun.position).normalize();
 cloudShadowMaterial.uniforms.sunDirection.value.copy(sun.position).normalize();
  cloudMaterial.uniforms.sunDirection.value.copy(sun.position).normalize();
  cloudLayer.rotation.y+=dt*.008;
 if(!dragging){root.rotation.y+=vx;root.rotation.x=THREE.MathUtils.clamp(root.rotation.x+vy,-1.25,1.25);vx*=.94;vy*=.94;}
 if(++frame%2===0){const pulse=1+Math.sin(time*.002)*.07;for(const child of cityLayer.children){if(child.isSprite)child.scale.setScalar((child.userData.baseScale||.14)*pulse);}renderer.render(scene,camera);}
}
function onVisibility(){if(document.hidden){cancelAnimationFrame(raf);}else{lastTime=0;raf=requestAnimationFrame(animate);}}
document.addEventListener("visibilitychange",onVisibility);
renderer.domElement.addEventListener("webglcontextlost",event=>{event.preventDefault();cancelAnimationFrame(raf);status.textContent="GRAPHICS PAUSED · RELOAD TO RESTORE";});
raf=requestAnimationFrame(animate);
document.querySelector("#reset").addEventListener("click",()=>{root.rotation.set(0,0,0);zoom=4.2;camera.position.z=zoom;vx=vy=0;});
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.8));});
loadSatelliteBase();
loadGeography().catch(error=>{console.error(error);status.textContent="GEOGRAPHY DATA UNAVAILABLE · "+error.message;});
