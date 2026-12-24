const APP_ROOT=new URL('./',document.baseURI).href
const baseTag=document.querySelector('base');if(baseTag)baseTag.href=APP_ROOT
const author='فتحية إبراهيم الشهري',q='ابن القيم',dark='#342835',light='#f5e5c6'
const catalog=[
['rawdat-al-uns','روضة الأنس في أدعية النفس',author,30,'#fcf4e8',dark,'13'],
['daa','الداء والدواء',q,326,'#102e2e',light,'2'],
['mudawat','مداواة النفوس وتهذيب الأخلاق','ابن حزم',98,'#faefe5',dark,'2'],
['fawaid','الفوائد',q,256,'#1b2940',light,'2'],
['wabil','الوابل الصيب من الكلم الطيب',q,245,'#342238',light,'2'],
...['الأول','الثاني','الثالث','الرابع','الخامس'].map((part,i)=>['adhkar-0'+(i+1),'الأذكار — الجزء '+part,'الإمام النووي',[126,125,107,139,127][i],'#292522',light,'12']),
['al-iman-wal-yaqin','البحث عن الإيمان واليقين',author,26,'#162338',light,'3']
].map(([id,title,writer,count,color,ink,group])=>{
 const web=writer===author,base='assets/'+id,cover=base+(web?'.webp':'-cover.webp'),img=new Image()
 const dimensions=id==="rawdat-al-uns"?[685,1000]:id==="al-iman-wal-yaqin"?[740,1079]:id==="daa"?[434,632]:id==="mudawat"?[504,722]:id.startsWith("adhkar")?[398,570]:[424,608]
 const aspect=dimensions[0]/dimensions[1];img.fetchPriority=["rawdat-al-uns","daa","al-iman-wal-yaqin"].includes(id)?"high":"low";img.src=cover
 return {id,title,writer,count,color,ink,group,cover,img,aspect,pages:Array.from({length:count},(_,i)=>base+'-full/screen/'+String(i+1).padStart(2,'0')+'.webp')}
})
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const books=catalog;let pos=0,target=0,items=new Map(),frame,last,drag,active
const at=i=>books[(i%books.length+books.length)%books.length]
function create(i){
 const b=at(i),el=document.createElement('button')
 el.className='book';el.ariaLabel=b.title;el.tabIndex=-1;el.style.left="0px";el.style.top="0px"
 el.style.cssText='--cloth:'+b.color+';--type:'+b.ink
 el.innerHTML='<div class="solid"><div class="back"></div><i class="rear"></i><i class="edge"></i><i class="top"></i><i class="bottom"></i><div class="front"></div></div>'
 el.firstChild.firstChild.style.backgroundImage='url(assets/binding-'+catalog.indexOf(b)+'.jpg)'
 el.style.setProperty('--print','url("'+b.cover+'")')
 shelf.append(el)
 const item={el,b,solid:el.firstChild,back:el.firstChild.firstChild,i,open:0}
 el.slotIndex=i;item.front=item.solid.lastChild;size(item)
 items.set(i,item)
 return item
}
let flight,h,t,step,radius,velocity=0,wheeling=false,timer,cursor,wheelGoal=0,arrival=null,lastSettled=0
const clamp=(v,l,r)=>Math.min(r,Math.max(l,v))
function resize(){
 h=document.querySelector('main').getBoundingClientRect().height
 t=h*.150
 step=h*.204
 radius=Math.ceil(innerWidth/2/step)+3
 for(const o of items.values())size(o)
 schedule()
}
function size(o){
 const w=o.w=h*o.b.aspect
 o.solid.style.width=w+'px'
 o.el.style.setProperty('--depth',t+'px')
 o.el.style.setProperty('--width',w+'px')
}
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function go(i){
 clearTimeout(timer);wheeling=false
 target=i
 flight=!velocity&&!reduce.matches?{from:pos,start:null,duration:270+Math.min(370,Math.abs(i-pos)*38)}:null
 const delta=target-pos
 velocity=delta*velocity>0?Math.sign(delta)*Math.min(Math.abs(velocity),Math.abs(delta)*24):0
 schedule()
}
function metadata(i){
 const b=at(i)
 if(active===b)return
 active=b
 warmDetailArt(b)
 document.body.style.setProperty("--ambient",viewFor(b)[1]);
 info.innerHTML='<h1>'+b.title+'</h1><div>'+b.writer+'</div><small>'+b.count+' صفحة</small>'
 document.documentElement.style.setProperty('--half',items.get(i).w/2+'px')
}
// Project the same eight corners as the compositor, in camera coordinates.
function pose(o,d){
 const smooth=clamp(1-Math.abs(d),0,1)
 const a=o.open=smooth*smooth*(3-2*smooth)
 const lift=(o.lift||0);
 o.rise=lift*Math.min(13,h*.033)
 const fixed=!a?1:0
 if(fixed&&o.fixed===fixed&&o.h===h)return
 o.fixed=fixed;o.h=h
 const turn=a*(.78+.22*a*a)
 const yaw=(1-turn)*(Math.PI/2-.045)+turn*.12
 const pitch=.018+a*.022
 const roll=-.043*a
 const cam=h*4.4,z0=-(o.w*Math.sin(yaw)+t*Math.cos(yaw))/2+h*.054*a
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll)
 let lo=Infinity,hi=-Infinity
 for(const x of [-o.w/2,o.w/2])for(const y of [-h/2,h/2])for(const z of [-t/2,t/2]){
  const u=x*cy+z*sy,v=z*cy-x*sy
  const px=(u*cr-(y*cx-v*sx)*sr)*cam/(cam-z0-y*sx-v*cx)
  lo=Math.min(lo,px);hi=Math.max(hi,px)
 }
 o.lo=lo;o.width=hi-lo
 o.solid.style.setProperty('transform','perspective('+cam+'px) translateZ('+z0+'px) rotateZ('+roll+'rad) rotateX('+pitch+'rad) rotateY('+yaw+'rad)','important')
 o.front.style.setProperty("--shade",.26*Math.abs(sy))
}
function draw(now){
 frame=0
 if(!step)return
 const dt=Math.min(.075,Math.max(0,(now-last)/1000||.016));last=now
 if(flight&&!drag&&!wheeling){
  flight.start??=now
  const u=clamp((now-flight.start)/flight.duration,0,1)
  pos=flight.from+(target-flight.from)*(u*u*u*(10+u*(-15+6*u)))
  if(u===1)flight=null
 }else if(wheeling){
  pos+=(wheelGoal-pos)*(1-Math.exp(-dt*7.5));
 }else if(!drag){
  const error=pos-target,k=24,decay=Math.exp(-k*dt),j=velocity+k*error
  pos=target+(error+j*dt)*decay
  velocity=(velocity-k*j*dt)*decay
  if(reduce.matches||Math.abs(pos-target)<.0003){pos=target;velocity=0}
 }
 const center=Math.round(pos)
 if(!drag&&!wheeling&&!flight&&Math.abs(pos-target)<.001&&lastSettled!==target){arrival={slot:target,time:now};lastSettled=target}
 if(arrival&&now-arrival.time>350)arrival=null
 const pointer=cursor&&!drag&&!wheeling&&!flight&&!details.open&&!reader.open&&!rights.open&&!reduce.matches?cursor:null
 const follow=1-Math.exp(-dt*12)
 const row=[]
 for(const [i,o] of items)if(Math.abs(i-center)>radius){o.el.remove();items.delete(i)}
 for(let i=center-radius;i<=center+radius;i++){
  const o=items.get(i)||create(i)
  const liftGoal=pointer&&pointer.slot===i?1:0
  o.lift=(o.lift||0)+(liftGoal-(o.lift||0))*follow
  if(Math.abs(o.lift-liftGoal)>.001)schedule()
  pose(o,i-pos)
  row.push(o)
 }
 // Keep the unexpanded spine track linear. Share expansion on both sides.
 // Keep the closed pitch exactly equal to the drag unit, including perspective.
 const gap=step-(row[0].width+row[row.length-1].width)/2
 const floor=Math.floor(pos), fraction=pos-floor, j=floor-(center-radius);
 const start=row.slice(0,j).reduce((sum,o)=>sum+o.width+gap,0)+row[j].width/2;
 const span=(row[j].width+(row[j+1]?.width||row[j].width))/2+gap;
 let x=innerWidth/2-start-fraction*span
 for(const o of row){
  if(o.drawWidth!==o.width){o.el.style.width=o.width+'px';o.drawWidth=o.width}
  const isCenter=o.i===center
  if(o.isCenter!==isCenter){o.el.tabIndex=isCenter?0:-1;o.isCenter=isCenter}
  const canOpen=isCenter&&!drag&&!wheeling&&!flight&&Math.abs(pos-target)<.01
  if(o.canOpen!==canOpen){o.el.dataset.openCursor=String(canOpen);o.canOpen=canOpen}
  const hop=(arrival&&arrival.slot===o.i)?Math.sin(Math.PI*clamp((now-arrival.time)/350,0,1))*Math.min(7,h*.022):0
  const y=40-h*.018*o.open-o.rise-hop,tx=Math.round(x*100)/100,ty=Math.round(y*100)/100
  if(o.drawX!==tx||o.drawY!==ty){o.el.style.translate=tx+'px '+ty+'px';o.drawX=tx;o.drawY=ty}
  const solidLeft=-o.lo-o.w/2
  if(o.solidLeft!==solidLeft){o.solid.style.left=solidLeft+'px';o.solidLeft=solidLeft}
  o.screenCenter=x+o.width/2
  x+=o.width+gap
 }
 metadata(center)
 if(pendingDetail!==null&&!flight&&!drag&&!wheeling&&Math.abs(pos-target)<.001){const i=pendingDetail;pendingDetail=null;requestAnimationFrame(()=>openDetail(i))}
 if(arrival||wheeling||flight||(!drag&&!wheeling&&pos!==target))schedule()
}
const materialImages=[...catalog.map((_,i)=>'assets/binding-'+i+'.jpg'),'assets/pulp.webp','assets/rub306.webp','assets/leaves.webp'].map(src=>{const img=new Image();img.src=src;return img})
const shelfBoot=Promise.allSettled([...catalog.filter((b,i)=>i===0||i===1||i===catalog.length-1).map(b=>b.img.decode()),...materialImages.map(img=>img.decode())]).then(()=>{
 resize();go(0);window.addEventListener('resize',resize)
 return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{document.body.classList.add('shelf-ready');resolve()})))
})
left.onclick=()=>{pendingDetail=null;go(target-1)};right.onclick=()=>{pendingDetail=null;go(target+1)}
shelf.onpointerdown=e=>{
 if(e.button||drag||!step||details.open||identity.open||rights.open||reader.open||document.body.classList.contains('intro-active'))return
 pendingDetail=null
 clearTimeout(timer);wheeling=false
 flight=null
 drag={id:e.pointerId,x:e.clientX,start:pos,began:e.timeStamp,time:e.timeStamp,slot:e.target.closest('.book')?.slotIndex}
 velocity=0;cursor=null
 shelf.setPointerCapture(e.pointerId)
}
shelf.onpointermove=e=>{
 if(!(h>0)||!Number.isFinite(e.clientY)||!Number.isFinite(e.clientX))return
 if(!drag){
  if(e.pointerType==='mouse'){const x=e.clientX,y=e.clientY;const top=shelf.getBoundingClientRect().top+40;let slot=null; if(y>top-16&&y<top+h+8){let best=Infinity;for(const o of items.values()){const dist=Math.abs(x-o.screenCenter);if(Number.isFinite(dist)&&dist<o.width/2+3&&dist<best){best=dist;slot=o.i}}}if(!cursor||cursor.slot!==slot){cursor={slot,x,y:0};schedule()}}
  return
 }
 if(drag.id!==e.pointerId)return
 const dx=drag.x-e.clientX
 if(!drag.moved&&Math.abs(dx)<(e.pointerType==='touch'?8:4))return
 info.classList.add("tracking")
 drag.moved=true
 pos=drag.start+dx/step*(e.pointerType==='touch'?.88:.85)
 drag.time=e.timeStamp
 schedule()
}
shelf.onpointerleave=()=>{cursor=null;schedule()}
shelf.onpointerup=shelf.onpointercancel=shelf.onlostpointercapture=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null
 info.classList.remove("tracking")
 const released=e.type==="pointerup"
 const sensitivity=e.pointerType==='touch'?.88:.85
 const dx=released?d.x-e.clientX:(pos-d.start)*step/sensitivity
 if(!d.moved&&Math.abs(dx)<(e.pointerType==='touch'?8:4)){
  if(released&&d.slot!=null)selectDetail(d.slot);else go(Math.round(pos))
  return
 }
 const travel=dx/step*sensitivity
 const end=d.start+travel
 const idle=Math.abs(end-pos)>.01?0:e.timeStamp-d.time
 pos=end
 // Average the whole stroke so compressed mouse events cannot launch a full loop.
 const speed=travel*1000/Math.max(110,e.timeStamp-d.began)
 velocity=released?clamp(speed,-10,10)*Math.exp(-idle/65):0
 const limit=Math.min(.35,Math.abs(travel)*.055)
 const coast=clamp(velocity*.035,-limit,limit)
 go(Math.round(end+coast))
}
onwheel=e=>{
 if(!step||reader.open||identity.open||rights.open||details.open||detailBusy||drag||document.body.classList.contains('intro-active')||e.ctrlKey||innerHeight<document.body.offsetHeight&&Math.abs(e.deltaY)>Math.abs(e.deltaX))return
 e.preventDefault()
 pendingDetail=null
 const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 if(!wheeling)wheelGoal=pos
 wheelGoal+=clamp(delta*(e.deltaMode===1?16:e.deltaMode===2?innerWidth:1)/step*.58,-2.2,2.2)
 flight=null;wheeling=true;velocity=0;target=Math.round(wheelGoal);schedule()
 clearTimeout(timer);timer=setTimeout(()=>go(Math.round(wheelGoal)),170)
}
const rights=document.getElementById('rights'),rightsOpen=document.getElementById('rights-open'),rightsClose=document.getElementById('rights-close')
rightsOpen.onclick=()=>{cursor=null;rights.showModal();rights.scrollTop=0;rightsClose.focus({preventScroll:true});routeAddress('rights.html','الحقوق والمصادر | وِرد')}
rightsClose.onclick=()=>rights.close()
rights.addEventListener('close',()=>{rightsOpen.focus({preventScroll:true});homeAddress()})
rights.querySelectorAll('.rights-nav a').forEach(a=>a.onclick=e=>{e.preventDefault();const target=rights.querySelector(a.getAttribute('href'));target?.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'})})
brand.onclick=()=>{identity.showModal();routeAddress('about.html','الهوية البصرية | وِرد')};identity.addEventListener('close',homeAddress)


let page=0, spreadNumber=0, readingBusy=false, largeMode=false, readerSwipe=null
const readerStage=document.getElementById('reader-stage'), readerSpread=document.getElementById('reader-spread')
const pageNumber=document.getElementById('page-number'), readFill=document.getElementById('reading-fill')
const jumpForm=document.getElementById('reader-jump-form'),readerDownload=document.getElementById('reader-download'),readerSave=document.getElementById('reader-save'),readerSaveStatus=document.getElementById('reader-save-status')
let currentReadPage=1
const fullPages=b=>b.pages.length===b.count
function pageURL(b,i,large=false){if(i<0||i>=b.pages.length)return null;return large&&fullPages(b)?'assets/'+idOf(b)+'-full/pages/'+String(i+1).padStart(2,'0')+'.webp':b.pages[i]}
function spreadIndices(s,n){
 if(s===0)return {left:null,right:0}
 const first=2*s-1
 return {right:first<n?first:null,left:first+1<n?first+1:null}
}
function maxSpread(b){return Math.ceil((b.pages.length-1)/2)}
function readSelected(){return detailBook||active}
// Restore positioned contents links for the same editions as the previous reader.
const readerContents = {"rawdat-al-uns":{"2":[{"title":"المقدمة","page":5,"top":15.0538,"height":3.629,"left":12.1569,"width":75.6863},{"title":"المقدمة","page":6,"top":18.8575,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الاستفتاح","page":7,"top":22.6613,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الشكر والحمد","page":7,"top":26.4651,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الهداية على الاستقامة","page":8,"top":30.2688,"height":3.629,"left":12.1569,"width":75.6863},{"title":"ابدأ يومك بهذا الدعاء","page":8,"top":34.0726,"height":3.629,"left":12.1569,"width":75.6863},{"title":"كرر هذا الدعاء دائمًا","page":8,"top":37.8763,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء التسخير","page":8,"top":41.6801,"height":3.629,"left":12.1569,"width":75.6863},{"title":"أفضل دعاء في جوف الليل كررها دائمًا","page":9,"top":45.4839,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء قضاء الدين","page":9,"top":49.2876,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء إذا ضاقت عليك الدنيا","page":9,"top":53.0914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لتغيير الحال لأفضل حال","page":10,"top":56.8952,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الهيبة والقبول وتسخير الخلائق","page":10,"top":60.6989,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء تسخير الأمور","page":11,"top":64.5027,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء في جوف الليل","page":11,"top":68.3065,"height":3.629,"left":12.1569,"width":75.6863},{"title":"ادعي لنفسك آخر الليل","page":12,"top":72.1102,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء التوفيق وتيسير الأمور","page":12,"top":75.914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء باسم الله الأعظم لتفريج الهم","page":12,"top":79.7177,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء باسم الله الأعظم لتفريج الهم","page":13,"top":83.5215,"height":3.629,"left":12.1569,"width":75.6863}],"3":[{"title":"أكثروا من هذا الدعاء","page":13,"top":15.0538,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء بين السجدتين","page":13,"top":18.8575,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء تيسير الأمور وتفريج الهم","page":14,"top":22.6613,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء تحصين النفس","page":14,"top":26.4651,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء تحصين النفس والضيق والهم","page":14,"top":30.2688,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الفرج عند الشدة","page":15,"top":34.0726,"height":3.629,"left":12.1569,"width":75.6863},{"title":"هذا الدعاء كرروه وأكثروا منه حين تتهاوى طاقتكم وحين تشعرون بالعجز","page":15,"top":37.8763,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الخوف","page":16,"top":41.6801,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الهم والحزن","page":16,"top":45.4839,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لإبعاد شر الناس","page":16,"top":49.2876,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الحمد والصبر على البلاء","page":17,"top":53.0914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الكرب","page":17,"top":56.8952,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الضيق","page":17,"top":60.6989,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء إن ضاقت عليك دنياك (يردد)","page":17,"top":64.5027,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء طلب العون من الله","page":18,"top":68.3065,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الكرب","page":18,"top":72.1102,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الكرب والهم وقضاء","page":18,"top":75.914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الرزق","page":19,"top":79.7177,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء قهر النفس والمرض","page":19,"top":83.5215,"height":3.629,"left":12.1569,"width":75.6863}],"4":[{"title":"دعاء الرزق","page":19,"top":15.0538,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء قبل النوم ضع يدك على قلبك وقل","page":20,"top":18.8575,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لقضاء حوائجكم","page":20,"top":22.6613,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء حفظ النعم","page":21,"top":26.4651,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الهم والضيق","page":21,"top":30.2688,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الأبناء","page":22,"top":34.0726,"height":3.629,"left":12.1569,"width":75.6863},{"title":"أدعية من القرآن الكريم","page":23,"top":37.8763,"height":3.629,"left":12.1569,"width":75.6863},{"title":"أدعية من القرآن الكريم","page":24,"top":41.6801,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء قبل النوم","page":25,"top":45.4839,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الحسد","page":25,"top":49.2876,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء الفجر","page":25,"top":53.0914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء التوبة","page":26,"top":56.8952,"height":3.629,"left":12.1569,"width":75.6863},{"title":"أجمل دعاء تنهي به يومك","page":26,"top":60.6989,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لأبي المتوفى","page":27,"top":64.5027,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لأمي المتوفاة","page":27,"top":68.3065,"height":3.629,"left":12.1569,"width":75.6863},{"title":"دعاء لجميع موتى المسلمين والمسلمات","page":27,"top":72.1102,"height":3.629,"left":12.1569,"width":75.6863},{"title":"الرقية الشرعية","page":28,"top":75.914,"height":3.629,"left":12.1569,"width":75.6863},{"title":"الرقية الشرعية","page":29,"top":79.7177,"height":3.629,"left":12.1569,"width":75.6863},{"title":"الخاتمة","page":30,"top":83.5215,"height":3.629,"left":12.1569,"width":75.6863}]},"al-iman-wal-yaqin":{"2":[{"title":"المقدمة","page":4,"top":22.4462,"height":4.0323,"left":8.4,"width":83.2},{"title":"أجمل دعاء أول اليوم وآخره","page":6,"top":27.2581,"height":4.0323,"left":8.4,"width":83.2},{"title":"فائدة قيام الليل","page":7,"top":32.0699,"height":4.0323,"left":8.4,"width":83.2},{"title":"أجمل ما قيل في قيام الليل","page":7,"top":36.8817,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء الفرج والسكينة","page":7,"top":41.6935,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء نيل محبة الله والقرب منه","page":8,"top":46.5054,"height":4.0323,"left":8.4,"width":83.2},{"title":"مفتاح الرحمة واليسر لكل أمر عسير","page":9,"top":51.3172,"height":4.0323,"left":8.4,"width":83.2},{"title":"نفحات من القلب","page":9,"top":56.129,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء اليقين بسعة العطاء","page":10,"top":60.9409,"height":4.0323,"left":8.4,"width":83.2},{"title":"وثيقة المحبة","page":11,"top":65.7527,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء جامع لأبنائك بدوام البركة والرضا","page":11,"top":70.5645,"height":4.0323,"left":8.4,"width":83.2},{"title":"سفينة الجبر والدعاء المستجاب","page":12,"top":75.3763,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء الثقة وتفويض الأمر لله","page":13,"top":80.1882,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء تفريج الهموم وسعة الرزق","page":15,"top":85.0,"height":4.0323,"left":8.4,"width":83.2}],"3":[{"title":"دعاء الاستجارة والتسليم لله","page":15,"top":22.4462,"height":4.0323,"left":8.4,"width":83.2},{"title":"تراتيل الرجاء المعلّقة بأبواب السماء","page":16,"top":27.2581,"height":4.0323,"left":8.4,"width":83.2},{"title":"ضياء القلوب في معيّة علّام الغيوب","page":17,"top":32.0699,"height":4.0323,"left":8.4,"width":83.2},{"title":"على أجنحة الدعاء بشارات خير تفوق التوقعات","page":18,"top":36.8817,"height":4.0323,"left":8.4,"width":83.2},{"title":"سفينة الاستغفار ورجاء القبول","page":19,"top":41.6935,"height":4.0323,"left":8.4,"width":83.2},{"title":"مناجاة الصابرين وبشائر الفرج","page":19,"top":46.5054,"height":4.0323,"left":8.4,"width":83.2},{"title":"مناجاة تحت زخّات المطر","page":21,"top":51.3172,"height":4.0323,"left":8.4,"width":83.2},{"title":"في رحاب التوكل وصلاح الحال","page":22,"top":56.129,"height":4.0323,"left":8.4,"width":83.2},{"title":"نفسيتك تعبت؟ قل","page":23,"top":60.9409,"height":4.0323,"left":8.4,"width":83.2},{"title":"الدعاء سكينة تطفئ وهج الغضب","page":23,"top":65.7527,"height":4.0323,"left":8.4,"width":83.2},{"title":"سكينة البيوت وألفة القلوب","page":24,"top":70.5645,"height":4.0323,"left":8.4,"width":83.2},{"title":"دعاء أحباب في جوار الكريم","page":24,"top":75.3763,"height":4.0323,"left":8.4,"width":83.2},{"title":"الخاتمة","page":26,"top":80.1882,"height":4.0323,"left":8.4,"width":83.2}]}}
function appendReaderContents(node,b,n){
 const entries=readerContents[b.id]?.[String(n)]||[]
 for(const entry of entries){
  const button=document.createElement('button')
  button.type='button';button.className='toc-page-link'
  button.setAttribute('aria-label',entry.title+'، الصفحة '+entry.page)
  button.title=entry.title
  for(const k of ['top','height','left','width'])button.style[k]=entry[k]+'%'
  button.addEventListener('click',e=>{e.stopPropagation();showSpread(spreadForPage(entry.page),true,entry.page)})
  node.append(button)
 }
}
function makePage(b,i,side,large=largeMode){
 const d=document.createElement('div');d.className='reader-page page-'+side
 if(i===null){d.classList.add('blank');d.setAttribute('aria-hidden','true');return d}
 const img=new Image();img.decoding="async";img.src=displayPageURL(b,i,large);img.alt=b.title+' · صفحة '+(i+1);img.draggable=false
 d.dataset.page=String(i+1);d.appendChild(img);appendReaderContents(d,b,i+1);return d
}
const decodedPages=new Map()
function cachedPage(b,i,large){return decodedPages.get(pageURL(b,i,large))}
function displayPageURL(b,i,large=largeMode){
 if(i===null)return null
 return large&&cachedPage(b,i,true)?.decoded?pageURL(b,i,true):pageURL(b,i,false)
}
function loadBookPage(b,i,large=largeMode,priority='high'){
 if(i===null||i<0||i>=b.pages.length)return Promise.resolve(true)
 const url=pageURL(b,i,large)
 if(decodedPages.has(url)){
  const v=decodedPages.get(url);decodedPages.delete(url);decodedPages.set(url,v)
  if(priority==='high'&&!v.decoded)v.img.fetchPriority='high'
  return v.ready
 }
 const img=new Image(),entry={img,ready:null,decoded:false};img.decoding='async';img.fetchPriority=priority;img.src=url
 entry.ready=img.decode().then(()=>{entry.decoded=true;return true}).catch(()=>{decodedPages.delete(url);return false})
 decodedPages.set(url,entry)
 while(decodedPages.size>16)decodedPages.delete(decodedPages.keys().next().value)
 return entry.ready
}
function prepareBookSpread(b,s,large=largeMode,priority='high'){
 const {left,right}=spreadIndices(s,b.pages.length)
 return Promise.all([loadBookPage(b,left,large,priority),loadBookPage(b,right,large,priority)]).then(x=>x.every(Boolean))
}
function nextPageWarm(b,s){
 // Page turns take priority. Only the adjacent spreads and current high-resolution pair are prepared.
 const n=s+1
 if(n<=maxSpread(b))prepareBookSpread(b,n,false,'low')
 if(s>0)prepareBookSpread(b,s-1,false,'low')
 prepareBookSpread(b,s,true,'low')
 if(largeMode&&n<=maxSpread(b))prepareBookSpread(b,n,true,'low')
}
let prefetchJob=0
function warmNearby(b,s){
 if(prefetchJob)clearTimeout(prefetchJob)
 prefetchJob=setTimeout(()=>{if(reader.open&&readSelected()===b&&spreadNumber===s)nextPageWarm(b,s)},65)
}
// Zoom never reconstructs the spread or blocks interaction. Already-decoded full-size pages
// replace the visible images atomically once ready, and stale requests cannot update another spread.
let upgradeToken=0
async function sharpenSpread(b,s,priority='high'){
 const token=++upgradeToken,pair=spreadIndices(s,b.pages.length)
 const targets=[['left',pair.left],['right',pair.right]]
 await Promise.all(targets.map(async([side,i])=>{
  if(i===null)return
  const node=readerSpread.querySelector('.page-'+side)
  if(!node||node.dataset.page!==String(i+1))return
  const url=pageURL(b,i,true)
  if(node.querySelector('img')?.getAttribute('src')===url)return
  if(!await loadBookPage(b,i,true,priority))return
  const image=cachedPage(b,i,true)?.img.cloneNode(false)||new Image()
  image.src=url;image.alt=b.title+' · صفحة '+(i+1);image.draggable=false
  try{await image.decode()}catch{return}
  if(token!==upgradeToken||!reader.open||!largeMode||readSelected()!==b||spreadNumber!==s||!node.isConnected||node.dataset.page!==String(i+1))return
  node.querySelector('img')?.replaceWith(image)
 }))
}
function getBookmark(b){
 try{const v=Number(localStorage.getItem('wird-bookmark:'+b.id));if(Number.isInteger(v)&&v>=1&&v<=b.pages.length)return v}catch{}
 return null
}
function savedPage(b){return getBookmark(b)??Math.min(2,b.pages.length)}
function updateBookmark(b){
 const saved=getBookmark(b),isHere=saved===currentReadPage
 readerSave.dataset.saved=String(isHere)
 readerSave.querySelector('span').textContent=isHere?'تم الحفظ':'حفظ الموضع'
 readerSave.setAttribute('aria-label',isHere?'الصفحة '+currentReadPage+' محفوظة':'حفظ الصفحة '+currentReadPage)
 readerSave.title=isHere?'تم حفظ الصفحة '+currentReadPage:saved?'الموضع المحفوظ: الصفحة '+saved:'حفظ موضع القراءة الحالي'
}
readerSave.onclick=()=>{
 if(readingBusy||!reader.open)return
 const b=readSelected()
 try{
  localStorage.setItem('wird-bookmark:'+b.id,String(currentReadPage))
  updateBookmark(b);readerSaveStatus.textContent='تم حفظ الصفحة '+currentReadPage
 }catch{
  readerSaveStatus.textContent='تعذر حفظ الموضع على هذا المتصفح'
  readerSave.querySelector('span').textContent='تعذر الحفظ'
 }
}
function spreadForPage(n){return n<=1?0:Math.floor(n/2)}
function resizeReader(){
 if(!reader.open)return
 const b=readSelected();if(!b)return
 const aspect=b.aspect
 const pw=Math.max(130,paper.clientWidth- (innerWidth<=620?16:40)),ph=Math.max(130,paper.clientHeight- (innerWidth<=620?44:72))
 const baseW=Math.min(pw,2*aspect*ph,1140)
 const factor=largeMode?(innerWidth<=620?2.15:1.5):1
 const w=Math.round(baseW*factor);const h=Math.round(w/(2*aspect))
 readerStage.style.setProperty('--spread-w',w+'px');readerStage.style.setProperty('--spread-h',h+'px')
 paper.style.setProperty('--spread-w',w+'px');paper.style.setProperty('--spread-h',h+'px')
 readerStage.style.height=largeMode?Math.max(ph,h)+'px':'100%'
}
function paintSpread(b,s){
 const pair=spreadIndices(s,b.pages.length)
 readerSpread.classList.toggle('cover-only',s===0)
 readerSpread.replaceChildren(makePage(b,pair.left,'left'),makePage(b,pair.right,'right'))
 if(s>0){const gutter=document.createElement('i');gutter.className='gutter';readerSpread.append(gutter)}
}
function updateReadMeta(b,s,requested=null){
 spreadNumber=s
 const pair=spreadIndices(s,b.pages.length);page=pair.right??0
 const label=s===0?'الغلاف · 1':pair.left===null?String(pair.right+1):(pair.right+1)+'–'+(pair.left+1)
 counter.replaceChildren();if(!fullPages(b))counter.append('معاينة · ');const bidi=document.createElement('bdi');bidi.dir='ltr';bidi.textContent=s===0?'1':label;counter.append(bidi,' من '+b.pages.length)
 const chosen=requested&&[pair.right===null?0:pair.right+1,pair.left===null?0:pair.left+1].includes(requested)?requested:page+1;currentReadPage=chosen;pageNumber.value=String(chosen);pageNumber.max=String(b.pages.length);updateBookmark(b)
 readFill.style.width=Math.min(100,100*((pair.left??pair.right??0)+1)/b.pages.length)+'%'
 prev.disabled=s===0;next.disabled=s>=maxSpread(b)
}
function renderSpread(b,s,requested=null){upgradeToken++;paintSpread(b,s);updateReadMeta(b,s,requested);resizeReader();if(largeMode)sharpenSpread(b,s);warmNearby(b,s)}
function twoFace(b,frontIndex,backIndex,forward){
 const leaf=document.createElement('div');leaf.className='turn-leaf '+(forward?'forward':'backward')
 for(const [index,back] of [[frontIndex,false],[backIndex,true]]){
  const f=document.createElement('div');f.className='turn-face'+(back?' backface':'')
  if(index!==null){const im=new Image();im.src=displayPageURL(b,index,largeMode);im.alt='';im.draggable=false;f.appendChild(im)}
  leaf.appendChild(f)
 }
 return leaf
}
async function showSpread(s,animate=true,requested=null){
 const b=readSelected();if(!b||readingBusy||s<0||s>maxSpread(b))return
 if(s===spreadNumber){if(requested)updateReadMeta(b,s,requested);return}
 readingBusy=true;reader.classList.add('reader-busy')
 const old=spreadNumber,forward=s>old
 const ok=await prepareBookSpread(b,s,false)
 if(!ok){readingBusy=false;reader.classList.remove("reader-busy");return}
 if(animate&&!reduce.matches&&Math.abs(s-old)===1&&old>0&&s>0){
  const a=spreadIndices(old,b.pages.length),z=spreadIndices(s,b.pages.length)
  const leaf=twoFace(b,forward?a.left:a.right,forward?z.right:z.left,forward)
  const oldLeft=readerSpread.querySelector('.page-left'),oldRight=readerSpread.querySelector('.page-right')
  if(forward)oldLeft.replaceWith(makePage(b,z.left,'left'));else oldRight.replaceWith(makePage(b,z.right,'right'))
  const shade=document.createElement('i');shade.className='turn-shade'
  readerSpread.append(shade,leaf)
  await Promise.all([animateOne(leaf,[{transform:'rotateY(0deg)'},{transform:'rotateY('+(forward?92:-92)+'deg)',offset:.48},{transform:'rotateY('+(forward?180:-180)+'deg)'}],{duration:680,easing:'cubic-bezier(.42,.05,.28,1)',fill:'forwards'}),animateOne(shade,[{opacity:0},{opacity:1,offset:.46},{opacity:0}],{duration:680,fill:'forwards'})])
 }
 else if(animate&&!reduce.matches&&(old===0||s===0)){
  if(old===0){renderSpread(b,s);await coverLeaf(b,true)}
  else{await coverLeaf(b,false)}
 }
 else if(animate&&!reduce.matches){await animateOne(readerSpread,[{opacity:1},{opacity:.55,offset:.5},{opacity:1}],{duration:240})}
 renderSpread(b,s,requested);readingBusy=false;reader.classList.remove('reader-busy')
}
async function coverLeaf(b,opening){
 if(reduce.matches||readerSpread.classList.contains('cover-only'))return
 const leaf=twoFace(b,0,null,true)
 readerSpread.appendChild(leaf)
 const range=opening?[0,180]:[180,0]
 await animateOne(leaf,[{transform:'rotateY('+range[0]+'deg)'},{transform:'rotateY('+range[1]+'deg)'}],{duration:570,easing:'cubic-bezier(.35,.04,.22,1)',fill:'forwards'})
 leaf.remove()
}
function fadeParts(nodes,from,to,duration=270){
 return Promise.all(nodes.map(n=>animateOne(n,[{opacity:from},{opacity:to}],{duration,easing:'ease-out',fill:'forwards'})))
}
function cancelParts(nodes){for(const n of nodes)n.getAnimations().forEach(a=>a.cancel())}

function quadOf(el){
 if(!el)return null
 if(el instanceof DOMRect||('width' in el&&!el.nodeType))return [[el.left,el.top],[el.right,el.top],[el.right,el.bottom],[el.left,el.bottom]]
 const anchors=[]
 for(const [x,y] of [[0,0],[100,0],[100,100],[0,100]]){
  const anchor=document.createElement('i');anchor.className='flight-anchor';anchor.style.left=x+'%';anchor.style.top=y+'%';anchors.push(anchor)
 }
 el.append(...anchors)
 const pts=anchors.map(anchor=>{const r=anchor.getBoundingClientRect();return [r.left,r.top]})
 anchors.forEach(anchor=>anchor.remove())
 if(!pts.every(p=>p.every(Number.isFinite))||Math.abs(pts[1][0]-pts[0][0])+Math.abs(pts[1][1]-pts[0][1])<1)return quadOf(el.getBoundingClientRect())
 return pts
}
function quadMatrix(q,w,h){
 const [p0,p1,p2,p3]=q,d1=[p1[0]-p2[0],p1[1]-p2[1]],d2=[p3[0]-p2[0],p3[1]-p2[1]],d3=[p0[0]-p1[0]+p2[0]-p3[0],p0[1]-p1[1]+p2[1]-p3[1]]
 const den=d1[0]*d2[1]-d2[0]*d1[1],g=Math.abs(den)<.00001?0:(d3[0]*d2[1]-d2[0]*d3[1])/den,k=Math.abs(den)<.00001?0:(d1[0]*d3[1]-d3[0]*d1[1])/den
 const a=(p1[0]-p0[0]+g*p1[0])/w,b=(p3[0]-p0[0]+k*p3[0])/h,d=(p1[1]-p0[1]+g*p1[1])/w,e=(p3[1]-p0[1]+k*p3[1])/h
 return 'matrix3d('+[a,d,0,g/w,b,e,0,k/h,0,0,1,0,p0[0],p0[1],0,1].join(',')+')'
}
function flyCover(host,b,from,to,duration=580,hold=0){
 if(!from||!to||reduce.matches)return Promise.resolve(null)
 const a=Array.isArray(from)?from:quadOf(from),z=Array.isArray(to)?to:quadOf(to)
 if(!a||!z)return Promise.resolve(null)
 const w=360,h=w/b.aspect
 const node=document.createElement('div');node.className='shared-cover';node.style.width=w+'px';node.style.height=h+'px';node.style.setProperty('--flight-print','url("'+b.cover+'")')
 node.style.transform=quadMatrix(a,w,h);host.appendChild(node)
 return new Promise(resolve=>{
  let start=null
  function frame(now){
   start??=now
   const u=clamp((now-start-hold)/duration,0,1),p=u*u*u*(10+u*(-15+6*u)),arc= Math.sin(Math.PI*p)*Math.min(18,innerHeight*.022)
   const q=a.map((v,i)=>[v[0]+(z[i][0]-v[0])*p,v[1]+(z[i][1]-v[1])*p-arc])
   node.style.transform=quadMatrix(q,w,h)
   if(u<1)requestAnimationFrame(frame);else resolve(node)
  }
  requestAnimationFrame(frame)
 })
}
async function openReader(requestedPage=null){
 const b=detailBook;if(!b||detailBusy||readingBusy)return
 readerSaveStatus.textContent=""
 readingBusy=true;reader.classList.add('reader-busy');largeMode=false;paper.classList.remove('large')
 zoom.textContent='تكبير ＋';zoom.setAttribute('aria-label','تكبير الصفحات')
 caption.textContent=b.title;document.getElementById('reader-author').textContent=b.writer
 readerDownload.hidden=!fullPages(b);if(fullPages(b))readerDownload.href='assets/'+idOf(b)+'-full/book.pdf';else readerDownload.removeAttribute('href')
 const resume=Number.isInteger(requestedPage)&&requestedPage>=1&&requestedPage<=b.pages.length?requestedPage:savedPage(b),first=spreadForPage(resume)
 detailRead.setAttribute("aria-busy","true");const ready=await prepareBookSpread(b,first,false);detailRead.removeAttribute("aria-busy")
 if(!ready){readingBusy=false;reader.classList.remove("reader-busy");return}
 prepareBookSpread(b,first,true,"low")
 const from=quadOf(detailArt);reader.showModal();renderSpread(b,first,resume)
 const wash=reader.querySelector('.reader-wash'),chrome=[reader.querySelector('.reader-head'),paper,reader.querySelector('.reader-controls'),reader.querySelector('.reader-jump')]
 if(!reduce.matches){
  chrome.forEach(n=>n.style.opacity='0');wash.style.opacity='0'
  const dest=quadOf(readerSpread.querySelector(first===0?'.page-right':'.page-left')||readerSpread)
  const flight=flyCover(reader,b,from,dest,560);detailCover.style.visibility='hidden'
  const [node]=await Promise.all([flight,fadeParts([wash],0,1,560)])
  wash.style.opacity='';cancelParts([wash]);chrome.forEach(n=>n.style.opacity='')
  const controls=chrome.filter(n=>n!==paper),turn=coverLeaf(b,true)
  node?.remove();detailCover.style.visibility=''
  await Promise.all([turn,fadeParts(controls,0,1,280)]);cancelParts(controls)
 }
 paper.classList.add('swipe-ready');readingBusy=false;reader.classList.remove('reader-busy');document.getElementById('reader-close').focus({preventScroll:true});bookAddress(b,true,Number.isInteger(requestedPage)?resume:null)
}
async function closePreview(){
 if(!reader.open||readingBusy)return
 readingBusy=true;reader.classList.add('reader-busy')
 const b=readSelected(),to=quadOf(detailArt)
 if(!reduce.matches&&b&&to){
  if(largeMode){largeMode=false;paper.classList.remove('large');renderSpread(b,spreadNumber,currentReadPage);paper.scrollTop=paper.scrollLeft=0}
  let leaf=null,from
  if(spreadNumber===0)from=quadOf(readerSpread.querySelector('.page-right'))
  else{
   leaf=twoFace(b,0,null,true);readerSpread.appendChild(leaf)
   await animateOne(leaf,[{transform:'rotateY(180deg)'},{transform:'rotateY(0deg)'}],{duration:490,easing:'cubic-bezier(.4,0,.22,1)',fill:'forwards'})
   from=quadOf(leaf.querySelector('.turn-face'))
  }
  const wash=reader.querySelector('.reader-wash'),chrome=[reader.querySelector('.reader-head'),reader.querySelector('.reader-controls'),reader.querySelector('.reader-jump')]
  detailCover.style.visibility='hidden'
  const flight=flyCover(reader,b,from,to,650,150)
  if(leaf)leaf.style.visibility='hidden'
  const veil=(async()=>{await fadeParts([...chrome,paper],1,0,150);await fadeParts([wash],1,0,450)})();
  const [node]=await Promise.all([flight,veil])
  detailCover.style.visibility='';reader.close();node?.remove();leaf?.remove();cancelParts([...chrome,paper,wash])
 } else reader.close()
 reader.classList.remove('closing-shared','reader-busy');readingBusy=false;detailRead.focus({preventScroll:true});if(b)bookAddress(b)
}

document.getElementById('reader-close').onclick=closePreview
reader.oncancel=e=>{e.preventDefault();closePreview()}
function toggleReaderZoom(side=null){
 if(readingBusy||!reader.open)return
 const b=readSelected(),pair=spreadIndices(spreadNumber,b.pages.length),requested=side?pair[side]:null,selected=requested!==null?requested+1:currentReadPage
 const focusSide=side||(pair.left!==null&&selected===pair.left+1?"left":"right")
 largeMode=!largeMode;paper.classList.toggle('large',largeMode)
 zoom.textContent=largeMode?'تصغير −':'تكبير +';zoom.setAttribute('aria-label',largeMode?'استعادة عرض الصفحتين':'تكبير الصفحات')
 updateReadMeta(b,spreadNumber,selected);resizeReader()
 paper.scrollTop=0;paper.scrollLeft=largeMode&&focusSide==='right'?Math.max(0,paper.scrollWidth-paper.clientWidth):0
 if(largeMode)sharpenSpread(b,spreadNumber);else upgradeToken++
}
zoom.onclick=()=>toggleReaderZoom()
prev.onclick=()=>showSpread(spreadNumber-1);next.onclick=()=>showSpread(spreadNumber+1)
jumpForm.onsubmit=e=>{e.preventDefault();const b=readSelected(),n=Math.max(1,Math.min(b.pages.length,Math.round(Number(pageNumber.value)||1)));showSpread(spreadForPage(n),true,n)}
paper.addEventListener('pointerdown',e=>{if(e.target.closest('.toc-page-link')){readerSwipe=null;return}if(!largeMode&&!readingBusy&&e.button===0)readerSwipe={x:e.clientX,y:e.clientY,id:e.pointerId,side:e.target.closest('.reader-page')?.classList.contains('page-left')?'left':e.target.closest('.reader-page')?'right':null}})
paper.addEventListener('pointerup',e=>{if(!readerSwipe||readerSwipe.id!==e.pointerId)return;const swipe=readerSwipe,dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;readerSwipe=null;if(!largeMode&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.25)showSpread(spreadNumber+(dx>0?1:-1));else if(!largeMode&&e.pointerType==='touch'&&Math.abs(dx)<8&&Math.abs(dy)<8&&swipe.side)toggleReaderZoom(swipe.side)})
paper.addEventListener('pointercancel',()=>readerSwipe=null)
onkeydown=e=>{
 if(identity.open||rights.open||details.open&&!reader.open||document.body.classList.contains('intro-active'))return
 if(e.target instanceof HTMLInputElement)return
 let d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
 if(d){e.preventDefault();pendingDetail=null;reader.open?showSpread(spreadNumber-d):go(target+d)}
 else if((e.key==='Enter'||e.key===' ')&&!reader.open&&document.activeElement?.classList.contains('book')){e.preventDefault();selectDetail(document.activeElement.slotIndex)}
}
window.addEventListener('resize',()=>{if(reader.open)resizeReader()})

const details=document.getElementById('details'), detailCover=document.getElementById('detail-cover'), detailArt=document.getElementById('detail-art'), detailRead=document.getElementById('detail-read'),detailClose=document.getElementById('detail-close')
const authorBio={
 'فتحية إبراهيم الشهري':'كاتبة كتابي «روضة الأنس في أدعية النفس» و«البحث عن الإيمان واليقين»، المتاحين ضمن إصدارات مكتبة وِرد.',
 'ابن القيم':'محمد بن أبي بكر ابن قيم الجوزية (691–751هـ)، عالم ومؤلف من أعلام التراث الإسلامي، تناول في مؤلفاته تزكية النفس وأعمال القلوب.',
 'ابن حزم':'علي بن أحمد بن سعيد ابن حزم الأندلسي (384–456هـ)، فقيه وأديب ومفكر أندلسي، من مؤلفاته «طوق الحمامة» و«الأخلاق والسير».',
 'الإمام النووي':'يحيى بن شرف النووي (631–676هـ)، عالم في الحديث والفقه الشافعي، ومن مؤلفاته «رياض الصالحين» و«شرح صحيح مسلم».'
}
const descriptions={
 'rawdat-al-uns':['كتاب في الدعاء ومناجاة الله، يجمع نصوصًا وجدانية تتناول السكينة والرجاء والقرب من الله.','#ad8654',''],
 'al-iman-wal-yaqin':['نصوص تأملية تتناول الإيمان واليقين، وتستحضر الرجاء والطمأنينة في لحظات الحيرة.','#435a76',''],
 'daa':['يتناول ابن القيم أثر الذنوب والمعاصي على القلب، وأسبابها وسبل التوبة والعلاج، في سياق البحث عن صلاح النفس.','#526b60','https://libraries.aub.edu.lb/blacklight/catalog/ark86073b3mv0m'],
 'mudawat':['تأملات في الأخلاق وتهذيب النفس، يجمع فيها ابن حزم خلاصة تجاربه وملاحظاته عن السلوك والعلاقات وطلب العلم.','#ad8654','https://www.loc.gov/item/2021666280/'],
 'fawaid':['مجموعة من الفوائد والتأملات في معاني القرآن والإيمان وأحوال النفس وأعمال القلوب، من كلام ابن القيم.','#435a76','https://hdl.handle.net/2333.1/sbcc2ksj'],
 'wabil':['يتناول منزلة ذكر الله وآثاره على القلب وفضائله، ويجمع جملة من الأذكار وأدعية المسلم.','#a14865','https://libraries.aub.edu.lb/blacklight/catalog/ark86073b3rz31']
}
let detailBook=null, detailBusy=false, pendingDetail=null, returnSlot=null
const idOf=b=>b.id
const field=(id,value)=>document.getElementById(id).textContent=value
const viewFor=b=>descriptions[idOf(b)]||['جزء من كتاب الأذكار للإمام النووي، جمع فيه الأذكار والأدعية المأثورة وما يتصل بها من آداب، مرتبة في أبواب تسهّل الرجوع إليها.','#ad8654','https://ar.wikisource.org/wiki/ملف:كتاب_الأذكار.pdf']
const detailArtThemes={
 'rawdat-al-uns':'#faf4e9','daa':'#edf3e9','mudawat':'#fbf0e6',
 'fawaid':'#f2f1e9','wabil':'#f5efeb','adhkar-01':'#f6f1e4',
 'adhkar-02':'#f6f1e4','adhkar-03':'#f6f1e4','adhkar-04':'#f6f1e4',
 'adhkar-05':'#f6f1e4','al-iman-wal-yaqin':'#e9eef0'
}
const detailArtCache=new Map()
function warmDetailArt(b){
 const id=idOf(b);if(!detailArtThemes[id])return
 if(!detailArtCache.has(id)){const img=new Image();img.src='assets/detail-art/'+id+'.webp';detailArtCache.set(id,img)}
 return detailArtCache.get(id)
}
const bookDigitalSources={"daa": "https://github.com/OpenITI/0775AH/blob/master/data/0751IbnQayyimJawziyya/0751IbnQayyimJawziyya.DaWaDawa/0751IbnQayyimJawziyya.DaWaDawa.Shamela0098093-ara1", "mudawat": "https://github.com/OpenITI/0475AH/blob/master/data/0456IbnHazm/0456IbnHazm.AkhlaqWaSiyar/0456IbnHazm.AkhlaqWaSiyar.Shamela0006874-ara1", "fawaid": "https://github.com/OpenITI/0775AH/blob/master/data/0751IbnQayyimJawziyya/0751IbnQayyimJawziyya.Fawaid/0751IbnQayyimJawziyya.Fawaid.JK000060-ara1", "wabil": "https://github.com/OpenITI/0775AH/blob/master/data/0751IbnQayyimJawziyya/0751IbnQayyimJawziyya.WabilSayyib/0751IbnQayyimJawziyya.WabilSayyib.Shamela0000216-ara1", "adhkar": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1", "adhkar-01": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1", "adhkar-02": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1", "adhkar-03": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1", "adhkar-04": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1", "adhkar-05": "https://github.com/OpenITI/0700AH/blob/master/data/0676Nawawi/0676Nawawi.Adhkar/0676Nawawi.Adhkar.JK001249-ara1"}
function setDetails(b){
 const [summary,accent]=viewFor(b),source=bookDigitalSources[b.id]||""
 detailBook=b
 const art=warmDetailArt(b),theme=detailArtThemes[idOf(b)]
 const firstSpread=spreadForPage(savedPage(b));prepareBookSpread(b,firstSpread,false).then(ok=>{if(ok&&detailBook===b)prepareBookSpread(b,firstSpread,true,"low")})
 details.dataset.art=idOf(b)
 details.style.setProperty('--detail-paper',theme||'#f8f5ef')
 details.style.setProperty('--detail-illustration',art?'url("'+art.src+'")':'none')
 details.style.setProperty('--book-accent',accent)
 detailCover.style.setProperty('--aspect',b.aspect)
 detailCover.style.setProperty('--detail-cloth',b.color)
 detailCover.style.setProperty('--detail-print','url("'+b.cover+'")')
 field('detail-category',b.writer===author?'كتابات فتحية الشهري':b.group.includes('1')?'الأدعية والأذكار':'التراث الإسلامي')
 field('detail-edition',b.writer===author?'من إصدارات مكتبة وِرد':'مختارات من التراث')
 field('detail-title',b.title);field('detail-author',b.writer);field('detail-pages',b.count+' صفحة')
 field('detail-summary',summary);field('detail-bio',authorBio[b.writer]||b.writer)
 field('detail-index',String(catalog.indexOf(b)+1).padStart(2,'0')+' / '+catalog.length)
 const a=document.getElementById('source-link');a.hidden=!source;if(source){a.href=source;a.textContent='المتن الرقمي'}else a.removeAttribute('href')
 details.scrollTop=0
}
function sheetClip(rect){
 if(!rect||rect.width<1)return 'inset(38% 40% 38% 40% round 6px)'
 const a=Math.max(0,rect.top),b=Math.max(0,innerWidth-rect.right),c=Math.max(0,innerHeight-rect.bottom),d=Math.max(0,rect.left)
 return 'inset('+a+'px '+b+'px '+c+'px '+d+'px round 6px)'
}
const fullClip='inset(0px 0px 0px 0px round 0px)'
function animateOne(el,frames,opts){const anim=el.animate(frames,opts);return anim.finished.catch(()=>{})}
async function openDetail(i){
 if(details.open||detailBusy||!items.has(i))return
 const o=items.get(i);detailBusy=true;returnSlot=i;pendingDetail=null;cursor=null
 if(!o.b.img.complete||!o.b.img.naturalWidth)await o.b.img.decode().catch(()=>{})
 const clip=sheetClip(o.front.getBoundingClientRect())
 setDetails(o.b);details.showModal();details.classList.add('transitioning')
 const copy=[...details.querySelectorAll('.detail-copy>*')]
 if(!reduce.matches){
  for(const n of copy)n.style.opacity='0'
  detailCover.style.opacity='0'
  await animateOne(details,[{clipPath:clip},{clipPath:fullClip}],{duration:440,easing:'cubic-bezier(.72,0,.18,1)',fill:'both'})
  details.getAnimations().forEach(a=>a.cancel())
  const textMotion=copy.map((n,j)=>{n.style.opacity='';return animateOne(n,[{opacity:0,transform:'translateY(19px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0 0)'}],{duration:390,delay:45*j,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})})
  detailCover.style.opacity=''
  await Promise.all([animateOne(detailCover,[{opacity:0,clipPath:'inset(0 0 100% 0 round 6px)',transform:'translateY(14px) rotateY(-24deg) rotateZ(-3deg)'},{opacity:1,clipPath:'inset(0 0 0 0 round 6px)',transform:'translateY(0) rotateY(-12deg) rotateZ(-1.6deg)'}],{duration:555,easing:'cubic-bezier(.19,1,.22,1)'}),...textMotion])
 }
 details.classList.remove('transitioning');detailBusy=false;detailClose.focus({preventScroll:true});bookAddress(o.b)
}
async function closeDetail(){
 if(!details.open||detailBusy||reader.open)return
 detailBusy=true;details.classList.add('transitioning')
 const o=items.get(returnSlot),from=quadOf(detailArt),dest=o?quadOf(o.front):null
 if(!reduce.matches&&o&&dest){
  const nodes=[details.querySelector('.detail-head'),details.querySelector('.detail-copy'),details.querySelector('.detail-footer')],wash=details.querySelector('.detail-wash')
  o.el.style.visibility='hidden'
  const flight=flyCover(details,detailBook,from,dest,620,125)
  detailCover.style.visibility='hidden'
  const veil=(async()=>{await fadeParts(nodes,1,0,135);await fadeParts([wash],1,0,465)})();
  const [node]=await Promise.all([flight,veil])
  o.el.style.visibility='';details.close();node?.remove();detailCover.style.visibility='';cancelParts([...nodes,wash])
 } else details.close()
 details.classList.remove('transitioning','closing-shared');detailBusy=false;o?.el.focus({preventScroll:true});schedule();homeAddress()
}
function selectDetail(i){
 if(details.open||detailBusy||identity.open||rights.open||reader.open)return
 if(!Number.isFinite(i))return
 if(Math.abs(pos-i)<.001&&!flight){openDetail(i);return}
 pendingDetail=null;go(i)
}
detailClose.onclick=closeDetail
details.oncancel=e=>{e.preventDefault();closeDetail()}
detailRead.onclick=openReader
const palette=[['#f8f5f9','ورق'],['#342835','حبر'],['#59334f','توت'],['#a14865','ورد'],['#526b60','مريمية'],['#ad8654','نحاس'],['#435a76','لازورد'],['#dfceb5','رمل']]
colors.innerHTML=palette.map(([c,n],i)=>'<span style="background:'+c+';color:'+(i===0||i===5||i===7?'#342835':'white')+'">'+n+'<b>'+c+'</b></span>').join('')



/* Pointer states use the actual selected book and native controls. */
function routeAddress(relative,title){
 try{const url=new URL(relative,APP_ROOT);if(location.href!==url.href)history.replaceState(null,'',url.href);document.title=title}catch{}
}
function bookAddress(b,read=false,page=null){routeAddress('book/'+b.id+'/'+(read?'?read=1'+(Number.isInteger(page)?'&page='+page:''):'') ,b.title+' | وِرد')}
function homeAddress(){routeAddress('./','وِرد | مكتبة رقمية عربية')}
const intro=document.getElementById('site-intro')
let introFinished=false
function finishIntro(){
 if(introFinished)return;introFinished=true
 intro?.getAnimations({subtree:true}).forEach(a=>a.cancel());intro.hidden=true;document.body.classList.remove('intro-active')
}
async function startIntro(){
 if(!intro||reduce.matches){finishIntro();return}
 document.body.classList.add('intro-active')
 const logo=intro.querySelector('.intro-lockup'),pages=intro.querySelector('.intro-paper-mark'),seam=intro.querySelector('.intro-seam')
 const leftPaper=intro.querySelector('.intro-left'),rightPaper=intro.querySelector('.intro-right'),scale=innerWidth<621?2.35:2.6
 const mark=logo.querySelector('.intro-mark')
 const rise=animateOne(logo,[{opacity:0,transform:'translate(-50%,-44%) scale(.86)'},{opacity:1,transform:'translate(-50%,-50%) scale('+scale+')',offset:1}],{duration:700,easing:'cubic-bezier(.19,1,.22,1)',fill:'forwards'})
 const fold=animateOne(pages,[{opacity:0,transform:'translate(-50%,-50%) scale(.72)'},{opacity:.92,transform:'translate(-50%,-50%) scale(1.05)',offset:.44},{opacity:0,transform:'translate(-50%,-50%) scale(1.21)'}],{duration:970,easing:'cubic-bezier(.2,.7,.2,1)',fill:'forwards'})
 await rise;if(introFinished)return
 await Promise.all([shelfBoot,new Promise(resolve=>{const end=performance.now()+440;function ready(now){if(now>=end||introFinished)resolve();else requestAnimationFrame(ready)}requestAnimationFrame(ready)})])
 if(introFinished)return
 const actual=document.querySelector('header strong').getBoundingClientRect(),x=actual.left+actual.width/2-innerWidth/2,y=actual.top+actual.height/2-innerHeight/2
 const animLogo=animateOne(logo,[{opacity:1,transform:'translate(-50%,-50%) scale('+scale+')'},{opacity:1,transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale(1)'}],{duration:940,easing:'cubic-bezier(.76,0,.2,1)',fill:'forwards'})
 const leftAnim=animateOne(leftPaper,[{transform:'translateX(0) rotateY(0deg)'},{transform:'translateX(-33%) rotateY(24deg)',offset:.48},{transform:'translateX(-107%) rotateY(7deg)'}],{duration:940,easing:'cubic-bezier(.66,0,.21,1)',fill:'forwards'})
 const rightAnim=animateOne(rightPaper,[{transform:'translateX(0) rotateY(0deg)'},{transform:'translateX(33%) rotateY(-24deg)',offset:.48},{transform:'translateX(107%) rotateY(-7deg)'}],{duration:940,easing:'cubic-bezier(.66,0,.21,1)',fill:'forwards'})
 const seamAnim=animateOne(seam,[{opacity:1},{opacity:0}],{duration:300,fill:'forwards'})
 for(const o of items.values()){const d=Math.min(5,Math.abs(o.i-target));o.el.animate([{transform:'translateY(13px)'},{transform:'translateY(0)'}],{duration:510,delay:230+d*38,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})}
 await Promise.all([animLogo,leftAnim,rightAnim,seamAnim,fold]);finishIntro()
}
async function enterRoute(){
 const route=document.body.dataset.route||'home',query=new URLSearchParams(location.search)
 if(route==='home'){startIntro();return}
 finishIntro();await shelfBoot
 if(route==='rights'){rightsOpen.click();return}
 if(route==='identity'){brand.click();return}
 const id=document.body.dataset.book,index=catalog.findIndex(b=>b.id===id)
 if(index<0)return
 // Settle the shelf at the requested title before running the approved opening transition.
 pos=target=index;flight=null;velocity=0;wheeling=false;schedule()
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 await openDetail(index)
 if(query.get('read')==='1'&&details.open){
  const n=Number(query.get('page'));await openReader(Number.isInteger(n)&&n>0?n:null)
 }
}
if(intro){intro.addEventListener('pointerdown',finishIntro);window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!introFinished)finishIntro()});window.addEventListener('pagehide',finishIntro);enterRoute()}
