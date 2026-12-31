import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const host=document.querySelector("#stage"),status=document.querySelector("#status");
const isMobile=matchMedia("(pointer:coarse)").matches||innerWidth<700;
const renderer=new THREE.WebGLRenderer({antialias:!isMobile,alpha:false,powerPreference:"low-power"});
renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.8));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x02050d);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,100);camera.position.set(0,0,4.2);
const root=new THREE.Group();scene.add(root);
const ambient=new THREE.AmbientLight(0x263b58,.38);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xfff0d7,3.0);sun.position.set(-4,2.4,5);scene.add(sun);
const R=1,segments=isMobile?96:160;
const sphere=new THREE.SphereGeometry(R,segments,Math.floor(segments*.72));
const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=1024;
const ctx=canvas.getContext("2d");ctx.fillStyle="#102b46";ctx.fillRect(0,0,canvas.width,canvas.height);
const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const earthMat=new THREE.MeshPhongMaterial({map:tex,specular:new THREE.Color(0x253d55),shininess:22});
const earth=new THREE.Mesh(sphere,earthMat);root.add(earth);
const borderMat=new THREE.LineBasicMaterial({color:0x527b91,transparent:true,opacity:.48});
const visitedMat=new THREE.LineBasicMaterial({color:0x42ffd0,transparent:true,opacity:.95});
function point(lon,lat,r=1.006){const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));}
function drawRing(ring){ctx.beginPath();ring.forEach(([lon,lat],i)=>{const x=(lon+180)/360*canvas.width,y=(90-lat)/180*canvas.height;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();ctx.stroke();}
function addBorders(features){for(const f of features){const polys=f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates;for(const poly of polys){for(const ring of poly){const pts=ring.map(([lon,lat])=>point(lon,lat,1.008));const geo=new THREE.BufferGeometry().setFromPoints(pts);root.add(new THREE.Line(geo,borderMat));}}}}
async function loadGeography(){status.textContent="LOADING VECTOR GEOGRAPHY…";const url="https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson";const res=await fetch(url);if(!res.ok)throw Error("Country geometry download failed");const data=await res.json();ctx.fillStyle="#456b64";ctx.strokeStyle="rgba(170,205,190,.3)";ctx.lineWidth=1;for(const f of data.features){const polys=f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates;for(const poly of polys)for(const ring of poly)drawRing(ring);}tex.needsUpdate=true;addBorders(data.features);status.textContent="VECTOR EARTH · SUNLIGHT · ATMOSPHERE READY";}
const atmosphereMat=new THREE.ShaderMaterial({vertexShader:`varying vec3 vNormal;varying vec3 vView;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying vec3 vNormal;varying vec3 vView;void main(){float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),3.0);gl_FragColor=vec4(0.18,0.55,0.95,rim*.68);}`,blending:THREE.AdditiveBlending,side:THREE.BackSide,transparent:true,depthWrite:false});
const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(1.035,segments,Math.floor(segments*.72)),atmosphereMat);root.add(atmosphere);
let dragging=false,lastX=0,lastY=0,velocityX=0,velocityY=0,zoom=4.2;
renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;root.rotation.y+=dx*.005;root.rotation.x=Math.max(-1.25,Math.min(1.25,root.rotation.x+dy*.005));velocityX=dx*.0005;velocityY=dy*.0005;lastX=e.clientX;lastY=e.clientY});
const end=()=>dragging=false;renderer.domElement.addEventListener("pointerup",end);renderer.domElement.addEventListener("pointercancel",end);
renderer.domElement.addEventListener("wheel",e=>{zoom=Math.max(2.1,Math.min(7,zoom+e.deltaY*.003));camera.position.z=zoom},{passive:true});
let last=0;function animate(t){requestAnimationFrame(animate);if(!dragging){root.rotation.y+=velocityX;root.rotation.x=Math.max(-1.25,Math.min(1.25,root.rotation.x+velocityY));velocityX*=.94;velocityY*=.94;}renderer.render(scene,camera)}requestAnimationFrame(animate);
document.querySelector("#reset").addEventListener("click",()=>{root.rotation.set(0,0,0);zoom=4.2;camera.position.z=zoom;velocityX=velocityY=0});
window.addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.8))});
loadGeography().catch(e=>{console.error(e);status.textContent="GEOGRAPHY DATA UNAVAILABLE · "+e.message});
