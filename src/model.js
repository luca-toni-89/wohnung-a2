import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id),pi=Math.PI,P=41.67,H=2.5,D=2.80,scene=new T.Scene(),house=new T.Group(),camera=new T.PerspectiveCamera(70,1,.09,85),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement);scene.add(house)
const X=x=>(x-700)/P,Z=z=>(z-510)/P
let seed=337,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
function texture(kind,span){
let c=document.createElement('canvas');c.width=c.height=1024;let g=c.getContext('2d')
function rect(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
if(kind=='oak'){
rect('#937257',0,0,1024,1024)
for(let j=0;j<16;j++){let shift=rnd()*512
for(let i=-1;i<2;i++){let x=shift+i*512,y=j*64
rect('hsl(32,42%,'+(65+rnd()*9)+'%)',x,y,511,63)
for(let k=0;k<125;k++){let t=rnd()*63;g.beginPath();g.moveTo(x,y+t);g.bezierCurveTo(x+240,y+t+Math.sin(t*.15)*5,x+290,y+t-3,x+511,y+t);g.strokeStyle=rnd()<.5?'#6b371417':'#ffffef26';g.lineWidth=rnd()*1.4;g.stroke()}}}
}else{
rect(kind=='stone'?'#bcb6ac':kind=='grass'?'#89a163':'#d5cfc4',0,0,1024,1024)
if(kind=='stone')for(let i=0;i<110;i++){let y=rnd()*1400-350;g.beginPath();g.moveTo(0,y);for(let j=0;j<1024;j+=6)g.lineTo(j,y+=rnd()*10-3);g.strokeStyle='#ffffff44';g.lineWidth=rnd()*3;g.stroke()}
if(kind=='tile'){g.fillStyle='#958e84';for(let i=0;i<1024;i+=256){g.fillRect(i,0,2,1024);g.fillRect(0,i,1024,2)}}
}
let data=g.getImageData(0,0,1024,1024);for(let i=0;i<data.data.length;i+=4){let a=(rnd()-.5)*(kind=='grass'?65:kind=='stone'?29:12);for(let k=0;k<3;k++)data.data[i+k]+=a}g.putImageData(data,0,0)
let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.minFilter=T.LinearMipmapLinearFilter;return new T.MeshStandardMaterial({map:t,roughness:.83,name:kind})
}
let wood=texture('oak'),tile=texture('tile'),stone=texture('stone'),grass=texture('grass'),white='#f9f7f0',wall='#f2efe7',oak='#bb9168',dark='#323331',grey='#90897f',sage='#718176',sand='#d6c6ac',glass=new T.MeshStandardMaterial({color:0xb8d6da,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide}),mats={}
function mat(c){return typeof c=='string'?mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.78}):c}
const levels=[],blocks=[[],[],[]];let l,group,base,furn,ceil,extras,stair
function add(g,c,x,y,z,a=0){
if(c.map){let {position:p,normal:n,uv}=g.attributes,s=c==wood?3.2:2.4
for(let i=0;i<p.count;i++){let nx=Math.abs(n.getX(i))>.65,ny=Math.abs(n.getY(i))>.65;uv.setXY(i,(nx?p.getZ(i):p.getX(i))/s,(ny?p.getZ(i):p.getY(i))/s)}}
let o=new T.Mesh(g,mat(c));o.position.set(X(x),y,Z(z));o.rotation.y=-a;group.add(o);return o}
function b(x,z,w,d,h,y,c,a=0){return add(new T.BoxGeometry(w/P,h,d/P),c,x,y+h/2,z,a)}
function cyl(x,z,r,h,y,c,r2=r){return add(new T.CylinderGeometry(r/P,r2/P,h,32),c,x,y+h/2,z)}
function ball(x,z,w,d,h,y,c,a=0){let g=new T.SphereGeometry(1,16,10);g.scale(w/P,h,d/P);return add(g,c,x,y,z,a)}
function slab(coords,c,y=0,th=.11,holes=[]){
const points=ring=>ring.map(([x,z])=>new T.Vector2(X(x),-Z(z)))
const s=new T.Shape(points(coords))
for(const ring of holes)s.holes.push(new T.Path(points(ring)))
let g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false});g.rotateX(-pi/2);add(g,c,700,y-th,510)}
function floor(x,z,u,v,c=wood,y=0){b((x+u)/2,(z+v)/2,u-x,v-z,.12,y-.12,c)}
function block(x,z,u,v,w=0){blocks[l+1].push([x,z,u,v,w/2])}
function line(x,z,u,v,w,h,y,c){return b((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),w,h,y,c,Math.atan2(v-z,u-x))}
function W(x,z,u,v,w=7,c=wall){line(x,z,u,v,w,H+.3,0,c);line(x,z,u,v,w+.9,.075,0,c==tile?tile:oak);block(x,z,u,v,w)}
function chain(points,w=7,c){points.slice(1).forEach((p,i)=>W(...points[i],...p,w,c))}
function frame(x,z,u,v,mode='door',n=1,s=0){
let win=mode=='win'||mode=='slide',top=win?2.33:2.13,m=win?5:7,len=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
line(x,z,u,v,m,H+.3-top,top,wall)
if(s)line(x,z,u,v,m,s,0,wall)
for(let i=0;i<=n;i++){let t=i/n;b(x+t*(u-x),z+t*(v-z),2.4,m+.6,top-s,s,white,a)}
line(x,z,u,v,m+.5,.06,top-.06,white)
if(win){line(x,z,u,v,m,.055,s,white);if(mode=='win')line(x,z,u,v,1,top-s-.06,s+.03,glass)}
if(mode=='entry'){line(x,z,u,v,3,top-.06,0,'#b89877');let px=x+.8*(u-x),pz=z+.8*(v-z);b(px,pz,2,6,.24,.92,dark,a);b(px,pz,8,7,.03,1,dark,a)}
if(mode=='win'||mode=='entry')block(x,z,u,v,3)}
function light(x,z){cyl(x,z,3.4,.024,H-.029,dark);cyl(x,z,3,.028,H-.036,new T.MeshBasicMaterial({color:0xfff9e1}))}
function unit(x,z,w,d,h,c=white,y=0,a=0){b(x,z,w,d,h,y,c,a);if(y<1.5)block(x-(w-d)*Math.cos(a)/2,z-(w-d)*Math.sin(a)/2,x+(w-d)*Math.cos(a)/2,z+(w-d)*Math.sin(a)/2,Math.min(w,d))}
function closet(x,z,num){for(let i=0;i<num;i++){b(x,z+i*25,25,24.7,2.41,.06,'#ddd6c9');b(x,z+i*25,23,25,.06,0,grey)}block(x,z,x,z+(num-1)*25,25)}
function local(x,z,a){return (i,j)=>[x+i*Math.cos(a)-j*Math.sin(a),z+i*Math.sin(a)+j*Math.cos(a)]}
function plant(x,z,r=8){cyl(x,z,r,.35,0,'#b88b6c',r*.73);for(let i=0;i<17;i++){let a=i*2.4,q=local(x,z,a),h=.18+rnd()*.32;let leaf=ball(...q(r*.9,0),r*.43,r*.24,h,.32+h*.83,i%2?'#486747':'#789061',a);leaf.rotation.order='YXZ';leaf.rotation.z=-.25-rnd()*.75}}
function sofa(x,z,w,a=0,c='#e8dcc7'){let q=local(x,z,a);b(x,z,w,36,.3,.1,c,a);b(...q(0,15),w,8,.55,.29,c,a)
for(let i of [-1,1]){b(...q(i*(w/2-3),0),6,36,.42,.2,c,a);b(...q(i*(w-12)/4,-3),(w-13)/2,27,.13,.39,c,a);b(...q(i*(w/2-11),7),14,6,.33,.49,i>0?sage:sand,a).rotation.x=-.16}
block(...q(0,5),...q(0,5),28)}
function table(x,z,r,h,c=oak){cyl(x,z,r,.05,h-.05,c);cyl(x,z,r*.28,h-.05,0,dark,r*.4)}
function bed(x,z,w,a){let q=local(x,z,a);b(x,z,w,87,.29,.08,grey,a);b(...q(0,42),w+2,4,1,0,sand,a);b(x,z,w-1,83,.2,.36,white,a);b(...q(0,-10),w,63,.09,.54,'#ede5d9',a);b(...q(0,-26),w+1,23,.06,.63,sage,a)
for(let i of w>50?[-1,1]:[0])ball(...q(i*w/4,30),16,9,.09,.62,white,a)
for(let i of w>50?[-1,1]:[1]){let p=q(i*(w/2+11),31);b(...p,16,16,.4,0,oak,a);cyl(...p,1,.22,.4,dark);ball(...p,4,4,.1,.64,white)}
block(...q(0,-25),...q(0,25),w*.8)}
function desk(x,z,w,a=0){let q=local(x,z,a);b(x,z,w,24,.055,.69,oak,a);for(let i of [-1,1])b(...q(i*(w/2-3),0),2,22,.69,0,dark,a);b(...q(0,17),17,16,.1,.38,sage,a);b(...q(0,24),17,2,.4,.44,sage,a);cyl(...q(0,17),2,.38,0,dark,6);b(...q(0,-5),21,1,.31,.82,dark,a);b(...q(0,-5),3,3,.15,.74,dark,a)}
function basin(x,z,a){let q=local(x,z,a);unit(x,z,25,20,.51,oak,.3,a);b(x,z,26,21,.07,.81,white,a);cyl(x,z,6,.012,.88,'#c7c6c0');cyl(...q(0,-7),.8,.19,.87,dark);b(...q(0,-5),1.5,5,.03,1.05,dark,a);b(...q(0,-9),24,3,.84,1.15,'#afc2c4',a);b(...q(0,-8),24,3,.03,2,white,a)}
function wc(x,z,a){let q=local(x,z,a);ball(x,z,7.5,11,.19,.305,white,a);b(...q(0,-8),14,7,.29,.16,white,a);ball(x,z,6,8,.015,.49,'#cccac6',a);b(...q(0,-11),8,1,.13,1,'#aaa9a3',a)}
function shower(x,z,u,v){line(x,z,u,v,.7,2,0,glass);line(x,z,u,v,1,.03,2,dark);line(x,z,x,v,1,.025,.01,dark);block(x,z,u,v)}
function rain(x,z,dir){cyl(x,z,.6,1.22,.93,dark);b(x+dir*6,z,13,1.2,.035,2.13,dark);cyl(x+dir*12,z,5,.04,2.09,dark);cyl(x,z,1.6,.12,1,dark)}
// Coordinates read from the 1450 px-wide garage sheet. Anchor at the A2 threshold.
const gx=u=>705+(u-1106)*1.80,gz=v=>610+(v-563)*1.80
const insideGarage=(x,z)=>z<610&&(x<726||z<472)||x<513||z>675
function garage(){
 const G=(u,v)=>[gx(u),gz(v)],concrete='#bcbbb5',paint='#e8e6dc',band='#37615d'
 const plan=[[870,418],[625,418],[625,488],[755,488],[755,563],[870,563],[870,596],[625,596],[625,665],[755,665],[755,740],[870,740],[870,774],[819,774],[819,852],[1262,852],[1262,774],[1008,774],[1008,740],[1122,740],[1122,665],[1262,665],[1262,596],[1008,596],[1008,563],[1094,563],[1094,563],[1118,563],[1122,563],[1122,488],[1262,488],[1262,418],[1008,418],[1008,387],[1122,387],[1122,275],[1156,275],[1156,244],[958,244],[958,256],[916,256],[916,240],[755,254],[755,387],[870,387]]
 let poly=plan.map(p=>G(...p))
 // Reconcile the shallower A2 stairs and offset service wall of the apartment drawing.
 poly.splice(23,7,[986,676],[519,676],[519,618],[578,618],[683,618],[683,610],[726,610],[726,477])
 slab(poly,'#949997',-.008,.14);group=ceil;slab(poly,concrete,H+.13,.13);group=base.children[0]
 function wallRun(a,d){
 line(...a,...d,7,H+.17,0,concrete);line(...a,...d,7.3,.24,.77,band);line(...a,...d,7.35,.15,0,'#565f60');block(...a,...d,7)}
 poly.forEach((a,i)=>{if(i>=25&&i<=29)return;wallRun(a,poly[(i+1)%poly.length])})
 // Open passage at the apartment, perimeter return and floor sill.
 slab([[683,610],[726,610],[726,612],[695,612],[695,618],[683,618]],wood);block(519,618,683,618,4)
 const marking=mat(paint).clone()
 Object.assign(marking,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 function stripe(u,v,a,d,w=1.6){line(...G(u,v),...G(a,d),w,.006,-.012,marking)}
 for(let v of [273,352,421,485,598,662,718]){
 const left=755
 for(let [a,d] of [[left,871],[1006,1118]])stripe(a,v,d,v)
 }
 for(let v of [421,598])for(let [a,d] of [[629,755],[1122,1258]]){
 stripe(a,v,d,v);stripe(a,v+64,d,v+64);stripe(a,v,a,v+64);stripe(d,v,d,v+64)
 }
 for(let [u,v] of [[870,274],[1006,273],[870,421],[1006,421],[870,598],[1006,598]]){
 stripe(u,v,u,v+63);stripe(u,v+63,u,v+119)
 }
 for(let u of [819,1008])for(let i=0;i<14;i++)b(...G(u,813),4,135,.15,i*.166,'#747d7e')
 block(...G(1008,774),...G(1008,852),4)
 for(let v of [287,375,452,529,627,701,806]){
 for(let u of [811,939,1060,...([452,627].includes(v)?[688,1190]:[])]){
 if(v==806&&u==811)continue
 group=ceil;b(...G(u,v),66,6,.075,H-.08,'#5e6868');b(...G(u,v),63,4,.024,H-.10,new T.MeshBasicMaterial({color:'#fffcea'}));group=base.children[0]
 }}
 for(let v of [318,493,670,800]){b(...G(936,v),3,282,.05,2.36,'#657272');b(...G(932,v),2,282,.05,2.36,'#ae684c')}
 for(let [u,v] of [[767,560],[767,737],[767,384],[1105,384],[1105,737]]){
 b(...G(u,v),38,4,2.12,0,band);b(...G(u+7,v-1),6,5,.045,1,paint)}
 for(let v of [452,630])for(let u of [636,1251])for(let t of [-16,16])b(...G(u,v+t),7,31,.11,0,'#373f43')
 // A2 wayfinding on the lintel and on the floor
 b(704,608,43,3,.33,2.135,band)
 for(let [u,v,a,d] of [[718,2.18,714,2.41],[714,2.41,710,2.18],[716,2.27,712,2.27],[705,2.4,697,2.4],[697,2.4,697,2.31],[697,2.31,705,2.22],[705,2.22,705,2.19],[705,2.19,697,2.19]]){
 let len=Math.hypot((a-u)/P,d-v);let o=b((a+u)/2,606,len*P,.6,.024,(d+v)/2-.012,white);o.rotation.z=Math.atan2(d-v,(a-u)/P)}
 for(let i of [-1,1])line(705,586,705+i*9,577,2,.012,.001,'#fff1bf')
 line(705,585,705,558,2,.012,.001,'#fff1bf')
 function car(u,v,c){
 let [a,d]=G(u,v)
 b(a,d,183,73,.63,.21,c);b(a-5,d,99,66,.52,.83,'#34434d');b(a-5,d,88,64,.065,1.35,c)
 for(let j of [-1,1]){b(a-5,d+j*33,5,2,.52,.83,c)
 for(let k of [-1,1]){let wheel=cyl(a+58*k,d+j*35,13,.19,.23,'#26282b');wheel.rotation.x=pi/2
 let hub=cyl(a+58*k,d+j*39,8,.025,.3,'#a8adae');hub.rotation.x=pi/2
 b(a+k*92,d+j*22,2,18,.14,.59,k<0?'#f9edd0':'#9f3532')}}
 }
 group=furn;car(691,452,'#95a6ac');car(691,630,'#7d8877');car(1198,630,'#e2dfd6');car(1190,452,'#597484');group=base.children[0]
}

function stairs(){
let y=0,dh=D/18
function step(p){y+=dh;slab(p,wood,y,.199)}
for(let i=0;i<10;i++){let x=695-12*i;step([[x,621],[x,667],[x-12,667],[x-12,621]])}
let pts=[[575,667],[549,667],[529,647],[529,621]]
for(let i=0;i<3;i++)step([[575,621],pts[i],...(i==1?[[529,667]]:[]),pts[i+1]])
for(let i=0;i<5;i++){let z=621-i*10.6;step([[529,z],[575,z],[575,z-10.6],[529,z-10.6]])}
block(690,621,690,667);block(529,568,575,568)
}
for(l=-1;l<=1;l++){
base=new T.Group();base.name=['Untergeschoss','Erdgeschoss','Obergeschoss'][l+1];base.position.y=l*D;house.add(base)
let shell=group=new T.Group();base.add(shell);furn=new T.Group();base.add(furn);ceil=new T.Group();base.add(ceil);stair=new T.Group();base.add(stair);levels.push({base,shell,furn,ceil,stair})
if(l==-1){
floor(695,612,799,667);floor(736,484,796,612,tile);floor(799,484,982,667)
chain([[578,618],[683,618],[683,610]],7);W(526,671,986,671,8);W(526,671,526,618);block(526,618,578,618);frame(683,610,726,610);garage()
chain([[726,610],[733,610],[733,481],[986,481],[986,487]])
frame(986,487,986,530,'win',1,1.26);W(986,530,986,671)
W(733,612,743,612);W(776,612,799,612);frame(743,612,776,612);W(799,481,799,625);frame(799,625,799,658);W(799,658,799,671)
closet(816,497,5)
for(let i=0;i<2;i++){b(751,499,25,26,.84,.85*i,white);let o=cyl(751,512,8,.04,.43+.85*i,dark);o.rotation.x=pi/2}
basin(780,496,0);group=furn;desk(905,544,75,pi);sofa(950,641,43,.63);table(958,610,8,.4);plant(854,503)
group=ceil;floor(695,614,987,671,white,H+.12);floor(731,481,987,614,white,H+.12);for(let x of [740,836,942])light(x,642);light(767,548);light(889,535)
group=shell;b(1001,508,2,52,1.4,1.15,'#cccabe')
}else{
let eg=l==0,outer=[[500,354],[747,354],[756,349],[890,581],[744,667],[695,667],[695,621],[575,621],[575,568],[529,568],[529,467],[500,467]]
// Each finish has its own footprint. Keep the ceiling below the next floor slab.
const bath=eg?[[613,531],[687,531],[687,613],[582,613],[582,576],[613,576]]:[[582,533],[681,533],[681,613],[582,613]]
slab(outer,wood,0,.11,[bath]);slab(bath,tile)
group=ceil;slab(outer,white,H+.16,.16);if(!eg){floor(528,568,575,621,white,H+.12);floor(528,621,695,667,white,H+.12)}
for(let p of [[551,509],[645,489],[648,553],[665,599],...(eg?[[553,384],[553,444],[598,392],[598,449]]:[])])light(...p)
group=shell
chain([[493,383],[493,347],[746,347],[756,341]],14);frame(493,383,493,440,'win',1,eg?.94:.15);chain([[493,440],[493,476],[521,476]],14)
if(eg)frame(524,484,524,525,'entry');else frame(524,482,524,526,'win',1,.12)
W(524,525,524,624,10);frame(524,624,524,665,'win',1,.15)
chain([[520,673],[747,673],[957,552]],13)
if(eg){
frame(757,348,887,578,'slide',4);line(757,348,822,463,1,2.26,.05,glass);line(855,521,887,578,1,2.26,.05,glass)
block(757,348,822,463);block(855,521,887,578)
slab([[758,348],[870,284],[1002,514],[888,580]],tile,-.015)
slab([[870,284],[939,244],[1100,244],[1100,541],[972,541],[952,552],[946,546],[1002,514]],grass,-.033)
line(754,343,955,228,10,H,0,wall);block(754,343,955,228,10)
for(let p of [[947,253,1097,253],[1097,253,1097,539],[1097,539,963,539],[963,539,947,549],[945,551,888,584]]){block(...p,10);line(...p,13,1.03,0,'#60804a');for(let i=0;i<30;i++)ball(p[0]+i*(p[2]-p[0])/30,p[1]+i*(p[3]-p[1])/30,9,9,.28,.93+rnd()*.2,i%2?'#61864a':'#789855')}
group=ceil;slab([[757,348],[827,308],[959,540],[888,581]],white,H+.15,.15);group=shell
chain([[578,621],[578,572],[609,572],[609,527],[618,527]]);frame(618,527,651,527);chain([[651,527],[691,527],[691,617],[578,617]])

b(682,572,10,82,2.5,0,tile);b(630,612,95,1,2.5,0,tile);b(586,595,8,38,2.5,0,tile);shower(621,613,621,577);rain(592,595,1);basin(666,549,pi/2);wc(665,594,pi/2)
closet(591,537,2)
for(let z of [367,455])unit(514,z,25,25,2.48,'#c2b7a8')
b(526,455,1.5,22,.53,.97,dark);b(527,455,2,18,.025,1.41,grey)
unit(514,411,25,62,.88,'#c2b7a8');b(514,411,26,63,.045,.88,stone);b(514,405,16,20,.02,.927,dark);cyl(505,405,.7,.34,.92,dark);b(509,405,9,1.4,.034,1.24,dark)
for(let i=0;i<4;i++){b(602,368+i*28.3,50,28,.82,.065,'#b8ad9f');b(602,368+i*28.3,46,28.3,.065,0,dark)}
block(602,380,602,443,50);b(602,411,52,114,.05,.885,stone);b(602,355,52,1.6,.41,.93,stone);for(let k=0;k<4;k++)b(627.1,368+k*28.3,.55,27.95,.021,.82,grey);b(589,399,22,34,.014,.94,'#222323')
for(let x of [584,594])for(let z of [391,407])cyl(x,z,4,.004,.955,'#424244')
group=furn;table(705,423,29,.76);for(let i=0;i<6;i++){let a=i*pi/3,q=local(705,423,a);b(...q(40,0),17,17,.1,.39,sand,a);b(...q(48,0),3,18,.46,.42,sand,a);for(let j of [-1,1])for(let k of [-1,1])cyl(...q(40+j*6,k*6),.7,.4,0,dark)}
cyl(705,423,.4,.68,1.82,dark);cyl(705,423,4,.19,1.64,'#a4744b',14)
b(701,572,12,66,.42,0,oak);b(696,572,2,62,.84,.68,dark);b(698,572,1,59,.76,.72,'#394349')
b(781,571,83,88,.012,.008,'#d7c9b7',-.52);sofa(800,611,73,-pi/6);sofa(797,517,39,pi+.34,sage);table(775,575,13,.36);table(786,560,9,.44,stone);plant(850,576);plant(735,372,7)
sofa(843,359,72,pi-pi/6,sage);sofa(933,502,78,-pi/6,sage);table(875,401,19,.43,stone)
}else{
frame(767,342,831,455,'slide',2);line(767,342,799,399,1,2.26,.05,glass);block(767,342,799,399);W(831,455,837,468);frame(837,468,898,574,'slide',2);line(867,521,898,574,1,2.26,.05,glass);block(867,521,898,574)
slab([[753,350],[827,307],[899,441],[899,478],[938,551],[887,581]],tile,-.018)
for(let p of [[754,346,827,307],[827,307,899,441],[899,441,899,478],[899,478,938,551],[938,551,888,581]]){line(...p,2,1,0,glass);line(...p,2,.043,1,dark);block(...p);for(let i=0;i<6;i++)b(p[0]+i*(p[2]-p[0])/6,p[1]+i*(p[3]-p[1])/6,1,1,1,0,dark)}
W(658,354,658,473);W(524,472,592,472);frame(592,472,626,472);W(626,472,690,472);frame(690,472,724,472);chain([[724,472],[733,472],[754,513],[835,466]])
W(689,531,704,522);frame(704,522,734,505);W(734,505,746,499)
chain([[578,621],[578,529],[587,529]]);frame(587,529,621,529);chain([[621,529],[687,529],[685,531],[685,668]]);W(578,617,685,617)
b(632,606,99,13,2.5,0,tile);b(680,567,2,69,2.5,0,tile);rain(677,581,-1);shower(648,600,648,534);basin(603,588,pi);wc(632,588,pi)
group=furn;closet(642,431,2);closet(674,431,2);closet(701,591,3);bed(605,378,40,-pi/2);bed(709,378,40,pi/2);bed(803,575,78,-pi/6);desk(537,455,52,pi);desk(775,479,52,pi-pi/6);table(845,389,11,.49);plant(863,439,6)
}}
if(l<1){group=stair;stairs()}
}
group=levels[0].shell
b(526,592,7,55,D,0,wall);b(578,592,6,55,D,0,wall);b(551,565,47,6,D,0,wall)
group=levels[2].shell;b(690,644,10,46,.25,-.25,wood);blocks[2].push([528,568,578,568,0]);blocks[2].push([685,620,685,668,0])
group=levels[1].shell;b(891,577,14,10,D,0,white,-pi/6)
group=levels[2].shell;b(760,345,16,9,D,0,white,-pi/6);b(893,577,15,10,D,0,white,-pi/6)
let shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
let ctx=shadeCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
gradient.addColorStop(0,'rgba(40,24,10,.47)');gradient.addColorStop(.48,'rgba(42,31,18,.24)');gradient.addColorStop(1,'rgba(42,31,18,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
let shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
for(let o of levels)for(let g of [o.furn,o.shell]){
 for(let m of [...g.children]){
 let p=m.position;m.geometry.computeBoundingBox();let bb=m.geometry.boundingBox,size=bb.getSize(new T.Vector3())
 if(p.y+bb.min.y<-.04||p.y+bb.min.y>.42||size.y<.06||size.y>2.6||Math.max(size.x,size.z)>3||Math.max(size.x,size.z)<.17)continue
 let plane=new T.Mesh(new T.PlaneGeometry(size.x*1.48+.45,size.z*1.48+.45).rotateX(-pi/2),shade)
 plane.position.set(p.x,.009,p.z);plane.rotation.y=m.rotation.y;g.add(plane)
 }}
for(let {shell,ceil,furn,stair} of levels)for(let g of [shell,ceil,furn,stair]){
let m=new Map()
for(let o of g.children){o.updateMatrix();let geo=o.geometry.applyMatrix4(o.matrix);if(geo.index)geo=geo.toNonIndexed()
let p=geo.attributes.position,n=geo.attributes.normal,colors=[]
for(let i=0;i<p.count;i++){let y=p.getY(i),x=p.getX(i),z=p.getZ(i),k=1
if(g==shell||g==furn){k=.74+.26*Math.min(1,Math.max(0,y/.38));if(n.getY(i)>.8)k=1;k*=.86+.14*Math.max(0,Math.min(1,(x+4)/7))}
colors.push(k,k*.99,k*.97)}
geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));o.material.vertexColors=true
if(!m.has(o.material))m.set(o.material,[]);m.get(o.material).push(geo)}
g.clear();for(let [material,geos] of m)g.add(new T.Mesh(mergeGeometries(geos),material))
}
scene.add(new T.HemisphereLight(0xfff9ee,0xfff1dd,2.13))
let sun=new T.DirectionalLight(0xfff7e8,1.46);sun.position.set(6,9,-4);scene.add(sun)
let fill=new T.DirectionalLight(0xe4efff,.77);fill.position.set(-5,4,6);scene.add(fill)
let sky=new T.Group();scene.add(sky);group=sky
b(700,510,3800,3800,.15,-3.44,grass)
for(let i=0;i<90;i++){let a=i*2.4,r=680+rnd()*385,x=700+r*Math.cos(a),z=510+r*Math.sin(a);cyl(x,z,5,2.8,-.25,oak);ball(x,z,50+rnd()*55,64,1.3+rnd()*2,2.8,['#769462','#95ab77','#487459'][i%3])}
let spots=[
['Wohnen',0,710,479,838,532],['Küche',0,680,487,537,400],['Entrée',0,547,506,707,486],['Dusche EG',0,637,544,615,605],['Terrasse',0,906,463,787,507],['Garten',0,1061,330,820,448],
['Gang',1,553,514,695,482],['Zimmer 1',1,603,451,558,370],['Zimmer 2',1,707,449,737,373],['Master',1,734,542,823,579],['Dusche OG',1,607,549,636,595],['Balkon',1,902,527,819,351],
['Studio',-1,838,628,928,540],['Reduit',-1,759,589,755,498],['Garageneingang',-1,705,649,705,540],['Tiefgarage',-1,680,487,705,610],['Fahrgasse',-1,401,883,405,209],['Vorplatz A2',-1,548,531,705,610]]
let garageView=false;let x,z,f,yaw,pitch,overview=false,angle=.2,elev=1.04,radius=15.6,decor=true,travel=null,keys={},vx=0,vz=0,dirty=true
function visibility(){
$('garage').classList.toggle('on',garageView)

for(let [i,o] of levels.entries()){o.base.visible=!overview||i==f+1;o.ceil.visible=!overview;o.furn.visible=decor;o.stair.visible=!overview||f==-1}
if(overview){$('stairs').hidden=true;$('tip').hidden=true}
for(let [i,o] of levels.entries()){
o.base.visible=!overview||i==f+1||i==f
o.shell.visible=o.furn.visible=o.ceil.visible=true
o.shell.visible=!overview||i==f+1;o.furn.visible=decor&&o.shell.visible;o.ceil.visible=!overview;o.stair.visible=!overview||i==f||f==-1&&i==0}
sky.visible=!overview;scene.background=new T.Color(overview?'#e6e6dd':'#deeff7');scene.fog=overview?null:new T.FogExp2(0xe6eff0,.027)
$('map').src=plans[garageView?3:f+1];$('mapbox').hidden=overview;$('pad').hidden=overview;$('mode').textContent=overview?'Begehen':'3D-Ansicht'
for(let i=-1;i<=1;i++)$('f'+i).classList.toggle('on',f==i)
$('rooms').value='';dirty=true}
function go(i,keep=false){if(f!==undefined)$('tip').hidden=true;let a,d;[,f,x,z,a,d]=spots[i];yaw=Math.atan2(a-x,z-d);garageView=i>=15;pitch=-.14;travel=null;if(!keep)overview=false;visibility()}
spots.forEach(([name,l],i)=>$('rooms').add(new Option(['UG','EG','OG'][l+1]+' · '+name,i)))
$('rooms').onchange=e=>{if(e.target.value!=='')go(+e.target.value)}
for(let i=-1;i<=1;i++)$('f'+i).onclick=()=>go([12,0,6][i+1],true)
$('garage').onclick=()=>go(garageView?14:15,true);
$('mode').onclick=()=>{if(!travel){overview=!overview;visibility()}}
$('decor').onclick=()=>{decor=!decor;$('decor').classList.toggle('on',decor);visibility()}
$('info').onclick=()=>$('about').showModal()
const lens=$('lens')
try{const saved=localStorage.getItem('a2-lens');if(['normal','wide','extra'].includes(saved))lens.value=saved}catch{}
lens.onchange=()=>{try{localStorage.setItem('a2-lens',lens.value)}catch{}resize()}
function walkFov(aspect){
 const [portrait,landscape]={normal:[81,67],wide:[107,83],extra:[116,92]}[lens.value]
 return T.MathUtils.lerp(portrait,landscape,T.MathUtils.smoothstep(aspect,.55,1.6))
}
setTimeout(()=>$('tip').hidden=true,5000);function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.near=overview?.4:.09;camera.fov=overview?48:walkFov(camera.aspect);camera.updateProjectionMatrix();dirty=true}
window.onresize=resize
function clear(a,b){
if(decor&&f===-1)for(let [u,v] of [[691,452],[691,630],[1198,630],[1190,452]])if(Math.abs(a-gx(u))<100&&Math.abs(b-gz(v))<44)return false

for(let [i,j,u,v,r] of blocks[f+1]){let h=u-i,k=v-j,t=Math.max(0,Math.min(1,((a-i)*h+(b-j)*k)/(h*h+k*k||1)))
if((a-i-t*h)**2+(b-j-t*k)**2<(7+r)**2)return false}
return true}
function move(dx,dz){
if(!garageView&&f<1&&x>=695&&x+dx<703&&z>627&&z<660&&dx<0)return ride(1)
if(!garageView&&f>-1&&z<=568&&z+dz>560&&x>535&&x<568&&dz>0)return ride(-1)
if(clear(x+dx,z))x+=dx;if(clear(x,z+dz))z+=dz}
function ride(dir){if(travel||overview)return
travel={dir,start:performance.now(),from:f,turn:yaw,oldX:x,oldZ:z};vx=vz=0;keys={};$('stairs').hidden=true}
$('stairs').onclick=()=>ride(x<610?-1:1)
function draw(now){
let h=f*D+1.57
if(travel){let {dir,start,from,turn,oldX,oldZ}=travel,t=Math.min(1,(now-start)/4000),k=Math.min(1,t*6),s=dir==1?t:1-t
let A=[0,.08,.575,.72,.93,1],B=[715,695,575,552,552,552],C=[644,644,644,621,568,542],Y=[0,0,10,13,18,18]
function interp(arr){let i=1;while(A[i]<s)i++;return arr[i-1]+(arr[i]-arr[i-1])*(s-A[i-1])/(A[i]-A[i-1])}
x=oldX*(1-k)+interp(B)*k;z=oldZ*(1-k)+interp(C)*k;h=(from+(dir<0?-1:0)+interp(Y)/18)*D+1.57
let target=(dir<0?pi:0)-pi/2*(1-Math.max(0,Math.min(1,(s-.47)/.32)))
yaw=turn+Math.atan2(Math.sin(target-turn),Math.cos(target-turn))*k;pitch=dir>0?.1:-.55
if(t>=1){f=from+dir;travel=null;pitch=-.13;visibility()}}
resizeIf()
if(!travel&&f===-1&&!overview&&garageView!==insideGarage(x,z)){garageView=!garageView;visibility()}
if(overview){let center=new T.Vector3(f==0?2.2:1,f*D+1.1,f==0?-.58:f==1?.35:1.55),R=radius*Math.max(1,1.12/camera.aspect)
if(garageView){center.set(X(414),-1.8,Z(567));R*=3.19}
camera.position.copy(center).add(new T.Vector3(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).multiplyScalar(R));camera.lookAt(center)}
else{camera.position.set(X(x),h,Z(z));camera.rotation.set(pitch,-yaw,0,'YXZ')
let [i,j,w,d]=garageView?[gx(594),gz(195),688*1.80,677*1.80]:[[510,462,500,230],[470,210,650,485],[470,210,520,485]][f+1]
$('dot').style.cssText='left:'+100*(x-i)/w+'%;top:'+100*(z-j)/d+'%;transform:translate(-50%,-50%) rotate('+yaw+'rad)'
$('stairs').hidden=garageView||!!travel||!((f<1&&x>=695&&x<747&&z>606)||(f>-1&&x<575&&z>510&&z<=568))
$('stairs').textContent=x<610?'↓ Treppe hinunter':'↑ Treppe hinauf'}
renderer.render(scene,camera)}
let lastMode
function resizeIf(){if(lastMode!==overview){lastMode=overview;resize()}}
let last=0
function loop(t){let dt=Math.min(.05,(t-last)/1000);last=t
if(!overview&&!travel){let a=vx+(keys.d||0)-(keys.a||0),d=vz+(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0),turn=(keys.arrowright||0)-(keys.arrowleft||0)
if(a||d||turn){yaw+=turn*dt*1.7;let r=dt*(garageView?89:58)/Math.max(1,Math.hypot(a,d));move((a*Math.cos(yaw)+d*Math.sin(yaw))*r,(a*Math.sin(yaw)-d*Math.cos(yaw))*r);dirty=true}}
if(dirty||travel){draw(t);dirty=false}
requestAnimationFrame(loop)}
onkeydown=e=>{if(!$('about').open)keys[e.key.toLowerCase()]=1}
onkeyup=e=>keys[e.key.toLowerCase()]=0;onblur=()=>{keys={};vx=vz=0}
let canvas=renderer.domElement,points={}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points[e.pointerId]=[e.clientX,e.clientY];$('tip').hidden=true}
canvas.onlostpointercapture=e=>delete points[e.pointerId]
canvas.onpointermove=e=>{let p=points[e.pointerId];if(!p||travel)return;let dx=e.clientX-p[0],dy=e.clientY-p[1],other=Object.values(points).find(q=>q!==p)
if(overview){if(other){let dist=(x,y)=>Math.hypot(x-other[0],y-other[1]);zoom((dist(...p)-dist(e.clientX,e.clientY))*.04)}else{angle-=dx*.008;elev=Math.min(1.56,Math.max(.18,elev+dy*.008))}}
else{yaw-=dx*.005;pitch=Math.max(-1.45,Math.min(1.45,pitch+dy*.005))}points[e.pointerId]=[e.clientX,e.clientY];dirty=true}
function zoom(d){radius=Math.max(6,Math.min(26,radius+d));dirty=true}
canvas.onwheel=e=>{if(overview)zoom(e.deltaY*.01)}
let pad=$('pad');pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);$('tip').hidden=true;stick(e)}
function stick(e){let b=pad.getBoundingClientRect(),a=e.clientX-b.left-b.width/2,d=e.clientY-b.top-b.height/2,r=Math.max(33,Math.hypot(a,d));vx=a/r;vz=-d/r;$('knob').style.transform='translate('+vx*33+'px,'+-vz*33+'px)'}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)}
pad.onlostpointercapture=()=>{vx=vz=0;$('knob').style.transform=''}
$('mapbox').onclick=()=>$('mapbox').classList.toggle('big')
window.exportModel=async()=>{let m=overview;overview=false;decor=true;visibility();let buf=await new GLTFExporter().parseAsync(house,{binary:true});let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf]));a.download='TwentySeven_A2.glb';a.click();overview=m;visibility()}
go(location.hash==='#garage'?15:0);loop(0)
