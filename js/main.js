/* One beam, one WebGL quad. Every section states where its four corners belong; the renderer walks between them. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
const small=()=>innerWidth<=900||innerWidth<=innerHeight;
const mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=t=>(t=cl(t),t*t*(3-2*t));
const R=el=>el.getBoundingClientRect();
let W=innerWidth,H=innerHeight;

/* ---------- renderer ---------- */
const cv=$('#beam');let gl=null,U={},dpr=1;
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;uniform vec2 uR,uQ[4];uniform vec3 uK;uniform float uT,uD,uM;
float ed(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return dot(p-a,vec2(e.y,-e.x))/max(length(e),.001);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float dust(vec2 p,float c,float s,float sp){p+=vec2(uT*sp,uT*sp*-.6)+vec2(0.,uM*s);vec2 q=p/c,i=floor(q),f=fract(q),r=h2(i);vec2 o=.2+.6*r;float d=length(f-o)*c;float tw=.45+.55*sin(uT*(.4+r.x)+r.y*6.28);return smoothstep(s*(.5+r.y),0.,d)*tw*step(.35,r.x);}
void main(){vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uD;
 float a=ed(p,uQ[0],uQ[1]),b=ed(p,uQ[1],uQ[2]),c=ed(p,uQ[2],uQ[3]),d=ed(p,uQ[3],uQ[0]);
 float s=uK.y;float side=smoothstep(s,-.7,b)*smoothstep(s,-.7,d);float m=side*smoothstep(.7,-.7,a)*smoothstep(.7,-.7,c);
 float t=cl(a/(a+c-.001));
 float u=b/(b+d-.001);
 float body=mix(1.,uK.z,smoothstep(.15,1.,t));
 body*=1.-.10*n1(u*26.+3.)*n1(u*7.+uT*.05)*step(.5,s);
 vec3 col=vec3(30.,92.,204.)/255.*uK.x*body*m;
 float g=dust(p,58.,1.5,5.)+.8*dust(p+31.,97.,2.4,-7.)+.6*dust(p+77.,170.,3.6,11.);
 col+=vec3(.62,.74,1.)*g*m*.5*uK.x*mix(1.,.5,t);
 col+=(h2(gl_FragCoord.xy).x-.5)/255.*m;
 gl_FragColor=vec4(max(col,0.),1.);}`.replace('float ed(','float cl(float x){return clamp(x,0.,1.);}\nfloat ed(');
function initGL(){
 gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return false;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
 for(const k of['uR','uQ','uK','uT','uD','uM'])U[k]=gl.getUniformLocation(pr,k);return true}
let ok=false;try{ok=initGL()}catch(e){console.warn(e.message)}
if(!ok)root.classList.add('flat');
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;root.classList.add('flat')});
function size(){W=root.clientWidth;H=innerHeight;const ch=cv.clientHeight||H;dpr=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(W*dpr);cv.height=Math.round(ch*dpr);if(ok)gl.viewport(0,0,cv.width,cv.height)}

/* ---------- where the light goes. corners run clockwise from the source: a b (source) c d (end). then [power, edge softness, end power] ---------- */
const act={};let pick=null,row=null,px=0,py=0,intro=calm?1:0;
const lean=(r,l,s)=>{ // extend the slanted sides of a frame to the edges of the screen
 const k=l*r.width/r.height,x=y=>r.left+l*r.width-(y-r.top)*k,yb=H+40;return[x(-40),-40,x(-40)+s,-40,x(yb)+s,yb,x(yb),yb]};
const E={top:$('#top'),works:$('#works'),slab:$('#slab'),read:$('#read'),stage:$('#lecture'),hall:$('#phead'),field:$('#field'),low:$('#low'),hp:$('#hp'),talk:$('#talk'),say:$('.lecture__t'),end:$('#contact'),shelf:$('#shelf'),list:$('#list')};
// plain reading sections: the light waits on the page margin, clear of the text
const rest=()=>small()?[W-9,-20,W-4,-20,W-8,H+20,W-14,H+20,1,1,.9]:[W-22,-20,W-13,-20,W-25,H+20,W-37,H+20,1,1,.9];
const axis={};$$('.axis span').forEach(s=>axis[s.dataset.y]=s);
const pose={
 top(){const r=R(E.top);return[W*.8,r.top-40,W*.9,r.top-40,W*.7,r.top+H,W*.6,r.top+H,0,1,0]},
 about(){const r=R(E.slab),q=lean(r,.2,r.width*.8);if(!small())return ext([...q,1,1,.9]);const yb=r.bottom+24,x=r.left+.2*r.width-(yb-r.top)*.2*r.width/r.height;q[4]=x+r.width*.8;q[5]=yb;q[6]=x;q[7]=yb;return[...q,1,1,1]},
 research(){if(small())return rest();const yb=Math.min(H+60,R($('.big')).bottom),l=y=>W*(.71-.125*y/H),r=y=>W*(.765-.1*y/H);if(yb<-80)return[l(-160),-160,r(-160),-160,r(-90),-90,l(-90),-90,0,1,.85];return[l(-160),-160,r(-160),-160,r(yb),yb,l(yb),yb,1,1,.85]},
 works(){const q=R(E.read),b=pick?R(pick):{left:W/2,width:0,top:0,height:0},x=b.left+b.width/2,y=b.top+b.height/2,ax=pick&&axis[pick.dataset.y];if(!ax)return rest();
  if(small()){const t=y-21,u=q.top-.6;return[-40,u,-40,t,W+40,t,W+40,u,1,1,1]}
  const c=R(ax),m=c.left+c.width/2,w=Math.max(c.width/2-5,24);return[x-5,y,x+5,y,m+w,q.top+1,m-w,q.top+1,1,1,1]},
 list(){return rest()},
 books(){return rest()},
 lecture(){const r=R(E.stage),s=small();if(s){const y=R(E.say).top-6;return[-60,y+7,-60,y,W+60,y-26,W+60,y-6,1,1,1]}const h=s?R(E.say).top-r.top+6:r.height*.94,k=(s?.2:.17)*W/h,x=(f,y)=>W*f-(y-r.top)*k,[f,g]=[.93,1.1],t=Math.max(-60,r.top+h*.05),u=Math.max(-60,r.top+h*.01),b=r.top+h;return[x(f,t),t,x(g,u),u,x(g,b),b,x(f,b),b,1,1,0]},
 topics(k='topics'){const b=act[k],r=b?R(b):{top:H*.4,height:76,bottom:H*.4+76},c=r.top+r.height/2,f=small()?.47:.36;
  return b&&b===hover&&b.getAttribute('aria-expanded')!=='true'?[-60,r.bottom,-60,r.top,W+40,c-r.height*f,W+40,c+r.height*f,1,1,1]:[-60,r.bottom+1.5,-60,r.bottom-2.5,W+40,r.bottom-1.5,W+40,r.bottom+.5,small()&&!(b&&b.getAttribute('aria-expanded')==='true')?.42:1,1,1]},
 plist(){return pose.topics('plist')},
 press(){const r=R(E.hall),h=r.height;return small()?[-60,r.top-h*.02,-60,r.top-h*.13,W+60,r.top+h*.02,W+60,r.top+h*.27,.85,1,.8]:[-60,r.top,-60,r.top-h*.12,W+60,r.top+h*.04,W+60,r.top+h*.32,.85,1,.8]},
 courses(){return rest()},
 lumio(){return[...rest().slice(0,8),0,1,0]},
 media(){return rest()},
 openchat(){if(small())return rest();const r=R(E.talk);return[...lean(r,.62,r.width*.42),1,1,.9]},
 contact(){const r=R(E.low);if(small()){const y=r.top,t=Math.max(-100,R(E.end).top);return[-20,t+W*.1,W+20,t,W+20,y+2,-20,y+r.height*.13+2,1,1,1]}
  const x=y=>r.left+.17*r.width-(y-r.top)*.17*r.width/r.height;const t=Math.max(-100,R(E.end).top);return[-60,t+W*.035,x(t)+1,t,x(H+40)+1,H+40,-60,H+40,1,1,1]}
};
// run both ends well past the screen so a turning beam never shows a cut end
const ext=(q,f=.4,g=.6)=>{const w0=Math.hypot(q[0]-q[2],q[1]-q[3]),w1=Math.hypot(q[4]-q[6],q[5]-q[7]);if(w0<w1)f=Math.min(f,.8*w0/(w1-w0));else if(w1<w0)g=Math.min(g,.8*w1/(w0-w1));
 const [ax,ay,bx,by,cx,cy,dx,dy]=q;return[ax+(ax-dx)*f,ay+(ay-dy)*f,bx+(bx-cx)*f,by+(by-cy)*f,cx+(cx-bx)*g,cy+(cy-by)*g,dx+(dx-ax)*g,dy+(dy-ay)*g,q[8],q[9],q[10]]};
for(const k of['list','books','press','courses','media','openchat']){const f=pose[k];pose[k]=()=>ext(f())}
const zones=['top','about','research','works','list','books','lecture','topics','press','plist','courses','lumio','media','openchat','contact'].map(id=>({id,el:$('#'+id)}));
let cur=null,lastY=scrollY,tops=[];
const measure=()=>{tops=zones.map(z=>R(z.el).top+scrollY)};
new ResizeObserver(()=>measure()).observe(document.body);
// screen heights between which the light leaves the previous section and lands on this one
const win=id=>({works:small()?[.82,.5]:[.6,.25],list:[.34,.04],lecture:[.62,.25],topics:[.74,.52],press:[.6,.2],plist:[.6,.4]}[id]||[.82,.4]);
// between these the light goes out and comes back, so it never rests on something it does not mean
const CUT=/^(works|list|lecture|topics|plist|courses|lumio|openchat|contact)$/;
function target(){
 const y=scrollY;let i=0;for(let k=1;k<zones.length;k++){const v=win(zones[k].id);if(tops[k]-y<H*(calm?(v[0]+v[1])/2:v[0]))i=k}
 zid=zones[i].id;const hk=hover&&Object.keys(sets).find(k=>sets[k].includes(hover));if(hk){zid=hk;return{q:pose[hk](),id:hk}}
 let q=pose[zid]();
 if(i&&!calm){const v=win(zones[i].id),w=ss((H*v[0]-(tops[i]-y))/(H*(v[0]-v[1])));if(w<1){const o=pose[zones[i-1].id]();if(CUT.test(zid)){q=(w<.5?o:q).slice();q[8]*=Math.abs(2*w-1)}else q=q.map((v,k)=>mix(o[k],v,w))}}
 return{q,id:zones[i].id}}
function draw(t){
 const y=scrollY,dy=y-lastY;lastY=y;readRow();let T=target();if(calm){readRow();T=target()}
 if(!cur||calm)cur=T.q.slice();
 else{const k=.17;for(let i=0;i<11;i++){if(i<8&&i%2&&/works|topics|press|plist|about|research|lecture|openchat|contact|top/.test(T.id))cur[i]-=dy;cur[i]+=(T.q[i]-cur[i])*k}}
 if(ok){gl.uniform2f(U.uR,cv.width,cv.height);gl.uniform1f(U.uD,dpr);gl.uniform2fv(U.uQ,cur.slice(0,8));gl.uniform3f(U.uK,cur[8],cur[9],cur[10]);gl.uniform1f(U.uT,calm?4:t/1000);gl.uniform1f(U.uM,calm?0:y*.12);gl.drawArrays(gl.TRIANGLES,0,3)}
 else{const c=cur;cv.style.clipPath=`polygon(${c[0]}px ${c[1]}px,${c[2]}px ${c[3]}px,${c[4]}px ${c[5]}px,${c[6]}px ${c[7]}px)`;cv.style.opacity=c[8]}}

/* ---------- light field ---------- */
const pts=$$('.pt'),field=$('#field'),rb=$('#read'),wi=$('.works__in'),rd={n:$('#rN'),y:$('#rY'),t:$('#rT'),c:$('#rC'),u:$('#rU'),l:$('#rL')};let filt='';
const live=()=>pts.filter(p=>!filt||p.dataset.t===filt);
// phones: the record opens under its own year; rows below make room for it
function place(){if(!small()||!pick)return;const y=pick.dataset.y;for(const p of pts)p.classList.toggle('dn',p.dataset.y<y);for(const k in axis)axis[k].classList.toggle('dn',k<y);wi.style.setProperty('--sr',2026-y);wi.style.setProperty('--ft',field.offsetTop+'px');wi.style.setProperty('--rh',rb.offsetHeight+'px')}
new ResizeObserver(()=>place()).observe(rb);
// hold: the element that must stay where it is on the screen while the rows move
function choose(b,focus,hold){if(!b)return;const el=small()&&hold,y0=el&&R(el).top;if(pick&&pick!==b){pick.classList.remove('on');pick.tabIndex=-1}pick=b;b.classList.add('on');b.tabIndex=0;for(const k in axis)axis[k].classList.toggle('on',k===b.dataset.y);if(focus)b.focus({preventScroll:true});
 const li=$('#pub-'+b.dataset.i),p=$('p',li).cloneNode(true),a=$('.src',p),aw=$('em',p);aw&&aw.remove();rd.u.hidden=!a;rd.u.style.display=a?'':'none';if(a){rd.u.href=a.href;rd.u.innerHTML=a.innerHTML;a.remove()}
 rd.c.innerHTML=p.innerHTML;rd.y.textContent=li.closest('.yr').dataset.y;rd.t.textContent=b.dataset.t+($('em',li)?', 우수논문':'');rd.l.href='#pub-'+b.dataset.i;const l=live(),ly=l.filter(p=>p.dataset.y===b.dataset.y);rd.n.textContent=(ly.indexOf(b)+1)+' / '+ly.length;$('#rP').disabled=$('#rF').disabled=l.length<2;place();if(el){const d=R(el).top-y0;if(Math.abs(d)>1)window.lenis?lenis.scrollTo(scrollY+d,{immediate:true,force:true}):scrollBy({top:d,behavior:'instant'})}if(el){const o=R(rb).bottom-H+14;if(o>0){const by=Math.min(o,R(b).top-110);window.lenis?lenis.scrollTo(scrollY+by):scrollBy({top:by,behavior:calm?'instant':'smooth'})}}if(calm)tick()}
// until a visitor takes over, scrolling plays the timeline: one record per year
let manual=calm;const tour=[2018,2019,2020,2021,2022,2023,2024,2025,2026].map(y=>{const g=pts.filter(p=>$('#pub-'+p.dataset.i).closest('.yr').dataset.y==y);return g.find(p=>p.dataset.i==='2')||g[g.length>>1]});
function play(){if(manual||filt||small())return;const r=R(field);if(r.bottom<0||r.top>H)return;const w=R(E.works);if(w.height<H*1.8)return;const k=cl(-w.top/((w.height-H)*.86));const b=tour[Math.min(8,Math.floor(k*9))];if(b!==pick)choose(b)}
field.addEventListener('pointerdown',()=>manual=true);field.addEventListener('keydown',()=>manual=true);field.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&e.target.closest('.pt'))manual=true});
// a point answers within a generous radius; a year label answers with its first record. A click holds the choice until the pointer leaves the section
const near=e=>{const t=e.target.closest('.pt');if(t&&(!e.detail||small()))return t;const s=e.target.closest('.axis span');if(s&&e.clientX-R(field).left<(small()?56:1e4))return live().find(p=>p.dataset.y===s.dataset.y);let m=44,b=null;for(const p of live()){const q=R(p),d=Math.hypot(e.clientX-q.left-q.width/2,e.clientY-q.top-q.height/2);if(d<m){m=d;b=p}}return b||t};
let pin=false,hv=0;field.addEventListener('pointerover',e=>{clearTimeout(hv);const b=e.target.closest('.pt');if(b&&e.pointerType==='mouse'&&!pin)hv=setTimeout(()=>choose(b),80)});E.works.addEventListener('pointerleave',()=>{pin=false;clearTimeout(hv)});
const step=d=>{manual=pin=true;const l=live(),i=l.indexOf(pick);choose(l[(i+d+l.length)%l.length],false,rb)};$('#rP').addEventListener('click',()=>step(-1));$('#rF').addEventListener('click',()=>step(1));
field.addEventListener('focusin',e=>{const b=e.target.closest('.pt');if(b&&b!==pick)choose(b,false,b)});
field.addEventListener('click',e=>{const b=near(e);if(b){manual=pin=true;clearTimeout(hv);choose(b,false,b)}});
field.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1}[e.key],l=live(),i=l.indexOf(pick);let n=null;if(d)n=l[(i+d+l.length)%l.length];if(e.key==='Home')n=l[0];if(e.key==='End')n=l[l.length-1];if(n){e.preventDefault();choose(n,true,n)}});
const fb=$$('.works .filters button');fb.forEach(b=>b.addEventListener('click',()=>{filt=b.dataset.f;fb.forEach(x=>x.setAttribute('aria-pressed',x===b));
 pts.forEach(p=>{const off=filt&&p.dataset.t!==filt;p.classList.toggle('off',off);p.toggleAttribute('disabled',off)});
 $('#list').classList.toggle('flt',!!filt);$$('.yr li').forEach(l=>l.hidden=!!filt&&l.dataset.t!==filt);$$('.gp').forEach(g=>g.hidden=!!filt&&g.dataset.t!==filt);$$('.yr').forEach(y=>{const n=$$('li:not([hidden])',y).length;y.hidden=!n;$('small',y).textContent=n+'건'});
 for(const y in axis){const s=axis[y],n=live().filter(p=>p.dataset.y===y).length,em=$('em',s);em.dataset.all??=em.textContent;$('small',s).textContent=n+'건';em.textContent=filt?(n?filt+' '+n:'없음'):em.dataset.all;s.classList.toggle('zero',!n);$$('a[data-y="'+y+'"]').forEach(a=>{a.hidden=!n;$('small',a).textContent=n+'건'})}
 const l=live();choose(l.includes(pick)?pick:l[l.length-1]);measure();window.ScrollTrigger&&ScrollTrigger.refresh()}));
rd.l.addEventListener('click',e=>{e.preventDefault();const li=$(rd.l.getAttribute('href')),yr=li.closest('.yr');go(li,-H*.35);$$('.hit').forEach(x=>x.classList.remove('hit'));li.classList.add('hit');li.focus({preventScroll:true})});

/* ---------- folds: every record stays in the page, long lists start short ---------- */
const relay=()=>{measure();window.ScrollTrigger&&ScrollTrigger.refresh();if(calm)tick()};
function fold(box,open){const b=$('.more',box);if(!b)return;box.classList.toggle('open',open);b.setAttribute('aria-expanded',open);b.textContent=open?'접기':b.dataset.l}
$$('#tlist .row').forEach(b=>b.addEventListener('click',()=>{const o=b.closest('.tg').classList.toggle('open');b.setAttribute('aria-expanded',o);relay()}));
$$('.more').forEach(b=>b.addEventListener('click',()=>{const box=b.closest('.py,.cols'),o=!box.classList.contains('open');fold(box,o);relay();if(o)$('.x a',box).focus({preventScroll:true});else go(b,-H*.6)}));

/* ---------- rows the light can rest on: topics, all reported lectures ---------- */
const sets={topics:$$('#tlist .row'),plist:$$('#plist li')};const boxes={topics:$('#topics'),plist:$('#plist')};let hover=null,hy=0,zid='top';
const hit=t=>t.closest('#tlist')?t.closest('.row'):t.closest('li');$$('#tlist,#plist').forEach(u=>{u.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'){hover=hit(e.target);hy=scrollY}});u.addEventListener('pointerleave',()=>hover=null);u.addEventListener('focusin',e=>{hover=hit(e.target);hy=scrollY});u.addEventListener('focusout',()=>hover=null);u.addEventListener('click',e=>{hover=hit(e.target);hy=scrollY});if(calm)for(const t of['pointerover','pointerleave','focusin','focusout','click'])u.addEventListener(t,()=>tick())});let reading=null;
function readRow(){if(hover&&Math.abs(scrollY-hy)>60)hover=null;let at=null;
 for(const k in sets){const s=sets[k],box=R(boxes[k]);if(box.bottom<-H||box.top>H*2)continue;
  let b=hover&&s.includes(hover)?hover:null;if(!b){let m=1e9;for(const r of s){const q=R(r);if(!q.height)continue;const d=Math.abs(q.top+q.height/2-H*.46);if(d<m){m=d;b=r}}}act[k]=b;if(k===zid)at=b}
 const lit=hover,rd1=hover?null:at;if(rd1!==reading){reading&&reading.classList.remove('now');rd1&&rd1.classList.add('now');reading=rd1}
 if(lit!==row){row&&row.classList.remove('lit');lit&&lit.classList.add('lit');row=lit}}
const sb=$$('#plist .filters button');sb.forEach(b=>b.addEventListener('click',()=>{const f=b.dataset.s;sb.forEach(x=>x.setAttribute('aria-pressed',x===b));$('#plist').classList.toggle('flt',!!f);sets.plist.forEach(l=>l.hidden=!!f&&l.dataset.s!==f);
 $$('.py').forEach(y=>{const n=$$('li:not([hidden])',y).length;y.hidden=!n;$('small',y).textContent=n+'건'});relay()}));

/* ---------- nav, scroll ---------- */
const nav=$('#nav'),links=$$('#menu a'),dock=$('#dock'),where=$('#where'),toc=$('#toc'),tl=$$('#toc nav a');let ny=scrollY;
$$('.burger,.dock .tb').forEach(b=>b.addEventListener('click',()=>{toc.showModal();lenis&&lenis.stop()}));toc.addEventListener('close',()=>lenis&&lenis.start());toc.addEventListener('click',e=>{if(e.target===toc)toc.close()});
// inside the long list the section name becomes a year picker
const yp=$('#yp'),years=o=>{yp.hidden=!o;where.setAttribute('aria-expanded',o)};where.addEventListener('click',()=>years(yp.hidden));yp.addEventListener('click',e=>{if(e.target.closest('a'))years(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!yp.hidden){years(false);where.focus()}});document.addEventListener('pointerdown',e=>{if(!yp.hidden&&!e.target.closest('#yp,#where'))years(false)});
let lenis=null;if(window.Lenis&&!calm&&fine){lenis=new Lenis({lerp:.13,wheelMultiplier:1});window.lenis=lenis}
function go(el,off=0){const y=el===document.body?0:R(el).top+scrollY+off;lenis?lenis.scrollTo(y,{duration:1.1}):scrollTo({top:y,behavior:calm?'auto':'smooth'})}
$$('a[href^="#"]').forEach(a=>{if(a===rd.l)return;a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();if(toc.open){toc.close();lenis&&lenis.start()}go(t,t.classList.contains('yr')?-(dock.offsetHeight+24):0);history.replaceState(null,'',a.getAttribute('href'));if(!t.hasAttribute('tabindex'))t.tabIndex=-1;t.focus({preventScroll:true})})});
function chrome(id){const y=scrollY;if(Math.abs(y-ny)>6){nav.classList.toggle('up',y>ny&&y>30||id==='list');ny=y}if(id==='list')nav.classList.add('up');nav.classList.toggle('solid',y>30);document.querySelector('meta[name=theme-color]').content=y>H*.9?'#070608':'#F2F4F7';nav.classList.toggle('past',y>H*.72);
 dock.classList.toggle('on',nav.classList.contains('up')&&y>H*.6);
 const m={works:'works',list:'works',topics:'lecture',plist:'press',courses:'lecture',openchat:'media'}[id]||id,v={list:'works',lecture:'topics',plist:'press'}[id]||id;
 dock.classList.toggle('pre',id!=='topics');
  links.forEach(a=>a.getAttribute('href')==='#'+m?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 tl.forEach(a=>{const on=a.getAttribute('href')==='#'+v;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){let s=a.dataset.w||a.textContent;where.disabled=id!=='list';if(where.disabled||!dock.classList.contains('on'))years(false);if(id==='list'){const c=$$('.yr:not([hidden])').filter(q=>R(q).top<150).pop();if(c)s=c.dataset.y+'년 실적';$$('a',yp).forEach(q=>c&&q.dataset.y===c.dataset.y?q.setAttribute('aria-current','true'):q.removeAttribute('aria-current'))}if(where.textContent!==s)where.textContent=s}})}

/* ---------- frame ---------- */
let zone='';
function tick(t=0){play();draw(t);const z=(()=>{let i=0;for(let k=1;k<zones.length;k++)if(tops[k]-scrollY<H*.28)i=k;return zones[i].id})();if(z!==zone||Math.abs(scrollY-ny)>6||nav.classList.contains('solid')!==(scrollY>30)){zone=z;chrome(z)}}
const cw=()=>nav.style.setProperty('--cw',$('.nav__cta').offsetWidth+'px');cw();document.fonts.ready.then(cw);addEventListener('resize',cw);
size();measure();choose(pts.find(p=>p.dataset.i==='2'));
addEventListener('resize',()=>{size();place();measure();if(calm)tick()});new ResizeObserver(()=>{measure();if(calm)tick()}).observe(document.body);
if(calm){addEventListener('scroll',()=>requestAnimationFrame(()=>tick()),{passive:true});tick();return}

addEventListener('load',()=>setTimeout(()=>$$('img[loading=lazy]').forEach(i=>i.loading='eager'),1200));
const G=window.gsap;let raf=0;const loop=t=>{raf=requestAnimationFrame(loop);lenis&&lenis.raf(t);tick(t)};raf=requestAnimationFrame(loop);
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(loop)});
if(!G){intro=1;return}
G.registerPlugin(ScrollTrigger,SplitText);lenis&&lenis.on('scroll',ScrollTrigger.update);
const st={v:0};G.to(st,{v:1,duration:1.35,ease:'expo.out',onUpdate:()=>intro=st.v});
G.from('.hero__p',{autoAlpha:0,y:24,duration:1.1,delay:.1,ease:'power3.out',clearProps:'all'});

G.from('.hero__t>*',{autoAlpha:0,y:16,duration:.9,stagger:.09,ease:'power3.out',clearProps:'all'});

const mm=G.matchMedia();
document.fonts.ready.then(()=>{
 $$('[data-split]').forEach(h=>{SplitText.create(h,{type:'lines',mask:'lines',autoSplit:true,onSplit(s){return G.from(s.lines,{yPercent:108,rotate:2.5,transformOrigin:'0 100%',duration:1.05,stagger:.09,ease:'expo.out',scrollTrigger:{trigger:h,start:'top 90%',once:true}})}})});
 // rays fall, then the points catch light
 const tl=G.timeline({scrollTrigger:{trigger:field,start:'top 84%',once:true}});
 tl.fromTo('.pt .ray',{clipPath:'inset(0% -9px 100% -9px)'},{clipPath:'inset(0% -9px 0% -9px)',duration:.9,ease:'expo.out',stagger:{each:.014}},0).from('.pt>.g',{autoAlpha:0,duration:.3,stagger:{each:.014},clearProps:'opacity,visibility'},.22);
 tl.eventCallback('onComplete',()=>G.set('.pt .ray',{clearProps:'clipPath'}));
 G.from('.talk li,.qr',{autoAlpha:0,y:34,duration:.8,stagger:.13,ease:'expo.out',clearProps:'all',scrollTrigger:{trigger:'#talk',start:'top 78%',once:true}});
 G.from('#steps .bar',{scaleY:0,scaleX:small()?0:1,transformOrigin:'0 100%',duration:1.1,stagger:.12,ease:'expo.out',clearProps:'all',scrollTrigger:{trigger:'#steps',start:'top 82%',once:true}});
  G.fromTo('.vol',{'--ry':'26deg'},{'--ry':'-10deg',ease:'none',stagger:.02,scrollTrigger:{trigger:'#shelf',start:'top bottom',end:'bottom top',scrub:.6}});
 G.fromTo('.stagebox img',{yPercent:-7},{yPercent:0,ease:'none',scrollTrigger:{trigger:'#lecture',start:'top bottom',end:'bottom top',scrub:true}});

 measure();ScrollTrigger.refresh()});

if(fine){

 $$('[data-magnet]').forEach(b=>{const x=G.quickTo(b,'x',{duration:.5,ease:'power3'}),y=G.quickTo(b,'y',{duration:.5,ease:'power3'});b.addEventListener('pointermove',e=>{const r=R(b);x((e.clientX-r.left-r.width/2)*.18);y((e.clientY-r.top-r.height/2)*.28)});b.addEventListener('pointerleave',()=>{x(0);y(0)})});
 $$('.shelf li').forEach(l=>{const v=$('.vol',l);l.addEventListener('pointermove',e=>{const r=R(l);v.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*10)+'deg')});l.addEventListener('pointerleave',()=>v.style.setProperty('--rx','0deg'))})}
})();
