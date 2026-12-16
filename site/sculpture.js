const {cos,sin,PI,sqrt,max,min,pow}=Math, TAU=2*PI;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>sqrt(dot(a,a)),unit=a=>scale(a,1/len(a));
const clamp=x=>min(1,max(x,0))
function turn([x,y,z],a,b,c=0){
  let u=x*cos(a)+z*sin(a),v=z*cos(a)-x*sin(a);
  let j=y*cos(b)-v*sin(b);
  return [u*cos(c)-j*sin(c),j*cos(c)+u*sin(c),y*sin(b)+v*cos(b)]
}
function shape(segs=192,sides=64,angles=[.10,-.10,.35],radius=.83){
  const point=t=>turn([sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.13*sin(3*t)], ...angles);
  let length=0, marks=[0], last=point(0),res=3000;
  for(let i=1;i<=res;i++){let p=point(i*TAU/res);length+=len(sub(p,last));marks.push(length);last=p}
  let pts=[],at=1;
  for(let i=0;i<segs;i++){
    let d=i*length/segs;
    while(marks[at]<d)at++;
    let [x,y,z]=point((at-1+(d-marks[at-1])/(marks[at]-marks[at-1]))*TAU/res);pts.push([1.16*x,.92*y,z])
  }
  let v=[],f=[],low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  const profile=[[.0,-1,-1.57,.12],[.78,-1,-1.57,.19],[.94,-1,-1.57,.5],[.976,-1,-1.57,.82],[.991,-.91,-.85,.96],[1,-.54,0,1],[1,.54,0,1],[.991,.91,.85,.96],[.976,1,1.57,.82],[.94,1,1.57,.5],[.78,1,1.57,.19],[0,1,1.57,.12]]
  for(let i=0;i<segs;i++){
    const p=pts[i], t=unit(sub(pts[(i+1)%segs],pts[(i+segs-1)%segs])),b=unit(cross(t,[0,0,1])),c=cross(t,b);
    let curve=scale(add(sub(pts[(i+1)%segs],p),sub(pts[(i+segs-1)%segs],p)),(segs/length)**2);let start=v.length/7
    for(let j=0;j<sides;j++){
      let a=TAU*j/sides, N=add(scale(b,cos(a)),scale(c,sin(a))),q=add(p,scale(N,radius));
      let occ=0;
      for(let k=0;k<segs;k+=3){
        if(Math.min(Math.abs(i-k),segs-Math.abs(i-k))<10)continue;
        const d=sub(pts[k],q),r=len(d);
        occ+=max(0,(dot(N,d)+.32)/r)*radius*length/segs*3/(r*r);
      }
      let ao=.18+.82*Math.exp(-occ*.66)
      for(let h=0;h<profile.length;h++){
        const [r,offset,angle,g]=profile[h],pos=add(add(p,scale(N,r*radius)),scale(t,offset*length/segs*.281*max(.45,1-dot(curve,N)*r*radius))),normal=add(scale(N,cos(angle)),scale(t,sin(angle)));
        for(let ax=0;ax<3;ax++){low[ax]=min(low[ax],pos[ax]);high[ax]=max(high[ax],pos[ax])}
        v.push(...pos,...normal,ao*g)
        let x=start+j*profile.length+h,z=start+((j+1)%sides)*profile.length+h;
        if(h>0)f.push(x-1,z-1,z,z,x,x-1)
      }
    }
  }
  let center=scale(add(high,low),.5),size=sub(high,low);
  for(let i=0;i<v.length;i+=7){for(let j=0;j<3;j++)v[i+j]-=center[j]}
  return {v:new Float32Array(v),f:new Uint32Array(f),size}
}
// The pre-rendered artwork stays visible until the first interaction.
function enableSculpture(){
 const box=document.querySelector('.sculpture'),canvas=box.querySelector('canvas'),img=box.querySelector('img');
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl)return;
 let ready=false,program,rot,count,drag=null,yaw=0,pitch=0,task=0;
 function setup(){
   program=gl.createProgram();
   function shader(type,source){
     const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
     gl.attachShader(program,s);
   }
   shader(gl.VERTEX_SHADER,`#version 300 es
   in vec3 pos; in vec3 norm; in float ao;
   uniform vec2 angle;
   out vec3 n; out vec3 p; out float k;
   vec3 turn(vec3 v){
     vec2 c=cos(angle),s=sin(angle);
     vec3 t=vec3(c.x*v.x+s.x*v.z,v.y,c.x*v.z-s.x*v.x);
     return vec3(t.x,t.y*c.y-t.z*s.y,t.y*s.y+t.z*c.y);
   }
   void main(){p=turn(pos); n=turn(norm);k=ao;gl_Position=vec4(p.xy/4.5,-p.z/7.,1.);}`);
   shader(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in vec3 n; in vec3 p; in float k;
   out vec4 frag;
   void main(){
     vec3 N=normalize(n);
     float l=clamp(dot(N,vec3(-.42,.77,.48)),0.,1.);
     float rim=pow(clamp(1.-N.z,0.,1.),3.);
     float h=pow(clamp(dot(N,vec3(-.28,.56,.78)),0.,1.),9.);
     float t=clamp(k*(.52+.48*l+.11*N.y+.10*rim+.033*p.y+.035*p.z),0.,1.);
     float spec=(h*.215+rim*.09)*k;
     frag=vec4(1.43*pow(t,.67)+spec,.405*pow(t,1.62)+spec,.135*t*t+spec*.9,1.);
   }`);
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const {v,f}=shape();count=f.length;
   for(const [type,data] of [[gl.ARRAY_BUFFER,v],[gl.ELEMENT_ARRAY_BUFFER,f]]){
     gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW)
   }
   for(const [attr,size,off] of [['pos',3,0],['norm',3,12],['ao',1,24]]){
     const a=gl.getAttribLocation(program,attr);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,28,off);
   }
   gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
   rot=gl.getUniformLocation(program,'angle');ready=true;
 }
 function reset(){yaw=pitch=0;img.hidden=false;canvas.hidden=true}
 function render(){
   task=0;
   if(!ready)setup();
   const size=Math.min(1300,Math.round(box.offsetWidth*1.168*Math.max(2,devicePixelRatio)));
   if(canvas.width!==size){canvas.width=canvas.height=size;gl.viewport(0,0,size,size)}
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform2f(rot,yaw,pitch);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
   img.hidden=true;canvas.hidden=false;
 }
 function paint(){if(!task)task=requestAnimationFrame(render)}
 box.tabIndex=0;box.setAttribute('role','group');box.setAttribute('aria-label','Escultura 3D. Arraste ou use as setas para girar. Pressione Início para restaurar.');
 box.title='Arraste para girar. Clique duas vezes para restaurar.';
 box.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;drag=[e.clientX,e.clientY,yaw,pitch];box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!drag||!e.isPrimary)return;yaw=drag[2]+(e.clientX-drag[0])*5/box.offsetWidth;pitch=drag[3]+(e.clientY-drag[1])*5/box.offsetWidth;paint()};
 box.onlostpointercapture=()=>drag=null;
 box.ondblclick=reset;
 box.onkeydown=e=>{
  if(e.key==='Home'){e.preventDefault();reset();return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();yaw+=.19*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));pitch+=.19*((e.key==='ArrowDown')-(e.key==='ArrowUp'));paint();
 };
 canvas.addEventListener('webglcontextlost',()=>{reset();box.removeAttribute('tabindex')});
}
enableSculpture()
