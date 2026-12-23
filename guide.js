export function startGuide(places, setPhoto){
const $ = s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const modal=$('#restaurant'), viewport=$('#viewport'), atlas=$('#atlas')
const panels=[$('#city'),$('#arts')], views=['map','directory']
let photo=0, selected=0, view='map', scale=1, prevFocus, area='all', hasParent=false
const title=document.title
const zone={all:()=>true,west:p=>+p.n<=2,dt:p=>+p.n>2,arts:p=>p.area==='Arts District'}
function element(tag,attrs={},text){
 const el=document.createElement(tag)
 for (const [key,val] of Object.entries(attrs)) el.setAttribute(key,val)
 if (text!=null) el.textContent=text
 return el
}
function external(url,txt){return element('a',{href:url,target:'_blank',rel:'noopener noreferrer'},txt)}
const hash=p=>'#'+p.slug
function locate(a,x,y){a.style.setProperty('--x',x);a.style.setProperty('--y',y);return a}
function choose(sel,test){$$(sel).forEach(el=>el.setAttribute('aria-pressed',test(el)))}
function addPlace(p){
 const pin=p.pin, panel=panels[pin.panel]
 const tile=locate(element('a',{class:'tile spot','data-number':p.n,href:hash(p),'aria-label':p.name+' · '+p.style+' · '+p.area}),pin.cx,pin.cy)
 const words=element('span',{class:'caption'}), name=element('strong',{},p.name)
 words.append(name,element('span',{},p.style))
 const thumbnail=element('img',{alt:'',draggable:false})
 setPhoto(thumbnail,p.photos[0].thumb)
 tile.append(thumbnail,words)
 panel.append(tile)
 function target(x,y,cl){
  const button=locate(element('a',{class:'spot hit '+cl,href:hash(p),'aria-hidden':'true',title:p.name,tabindex:-1}),x,y)
  button.onmouseenter=()=>tile.classList.add('active')
  button.onmouseleave=()=>tile.classList.remove('active')
  panel.append(button)
 }
 target(pin.nx,pin.ny,'number')
 if(+p.n<8)target(pin.x,pin.y,'dot')
 const entry=element('a',{href:hash(p),class:'entry'})
 const meta=element('div',{class:'metadata'})
 meta.append(element('h3',{},p.name),element('span',{},p.area))
 entry.append(element('img',{alt:'',loading:'lazy',width:700,height:390}),meta,element('div',{class:'style'},p.style),element('p',{},p.hook))
 setPhoto(entry.querySelector('img'),p.photos[0].thumb)
 $('#entries').append(entry)
}
places.forEach(addPlace)
function switchGallery(n){
 photo=n
 for(const sel of ['.tile img','.entry img'])$$(sel).forEach((img,i)=>{setPhoto(img,places[i].photos[n].thumb)})
 choose('[data-photo]',b=>Number(b.dataset.photo)===n)
}
$$('[data-photo]').forEach(b=>b.onclick=()=>switchGallery(+b.dataset.photo))
$$('[data-zone]').forEach(b=>b.onclick=()=>{
 area=b.dataset.zone;choose('[data-zone]',btn=>btn===b)
 $$('.entry').forEach((card,i)=>{card.hidden=!zone[area](places[i])})
})
function setTheme(light){
 document.documentElement.dataset.theme=light?'light':'dark'
 const label=light?'Use dark mode':'Use light mode'
 $('#theme').setAttribute('aria-label',label);$('#theme').title=label
 $('#theme use').setAttribute('href',light?'#moon':'#sun')
}
$('#theme').onclick=()=>setTheme(document.documentElement.dataset.theme!=='light')
function shot(n){
 const ph=places[selected].photos[n],f=$('#feature')
 f.alt=ph.alt;setPhoto(f,ph.file);f.dataset.kind=n
 $('#credit').href=ph.source;$('#credit').textContent=ph.credit
 choose('[data-shot]',b=>+b.dataset.shot===n)
}
$$('[data-shot]').forEach(b=>b.onclick=()=>shot(+b.dataset.shot))
function fold(name,rows){
 const d=element('details'),body=element('div')
 d.append(element('summary',{},name))
 for(const row of rows)body.append(typeof row==='string'?element('p',{},row):row)
 d.append(body);return d
}
function openPlace(i){
 selected=i
 const p=places[i]
 document.title=p.name+' · '+title
 $('#restaurant-name').textContent=p.name
 $('#area').textContent=p.area
 $('#style').textContent=p.style
 $('#pitch').textContent=p.hook
 $('address').textContent=p.addr
 shot(photo)
 const menuLabel=p.key==='cam'?'Website':'Menu'
 $('#actions').replaceChildren(external(p.book,'Reserve'),external(p.menu,menuLabel),external(p.maps,'Google Maps'),external(p.apple,'Apple Maps'))
 const sources=element('p',{class:'links'})
 sources.append(external(p.review,'Guide'),external(p.site,'Restaurant'))
 if(p.other)sources.append(external(p.other,'Details'))
 if(p.geo!==p.review&&p.geo!==p.site)sources.append(external(p.geo,'Location'))
 const credits=p.photos.map((img,j)=>external(img.source,(j?'Food · ':'Room · ')+img.credit))
 $('#folds').replaceChildren(fold('What to order',p.suggest),fold('Planning dinner',[p.plan]),fold('Sources and photos',['Menu notes from December 22, 2026. Check current prices when booking.',sources,...credits]))
 const pool=visiblePlaces()
 $('#count').textContent=(pool.indexOf(p)+1)+' / '+pool.length
 if(!modal.open){prevFocus=document.activeElement;modal.showModal()}
 modal.scrollTop=0;$('.details-pane').scrollTop=0
}
const visiblePlaces=()=>view==='map'?places:places.filter(zone[area])
function step(dir){
 const pool=visiblePlaces(),next=pool[(pool.indexOf(places[selected])+pool.length+dir)%pool.length]
 history.replaceState(history.state,'',hash(next))
 openPlace(places.indexOf(next))
}
function dismiss(){
 if(hasParent){history.back();return}
 history.replaceState(null,'','#'+view);route()
}
function route(){
 const id=location.hash.slice(1),i=places.findIndex(p=>p.slug===id)
 if(i>=0){
  if(view==='directory'&&!zone[area](places[i]))$('[data-zone="all"]').click()
  openPlace(i);return
 }
 if(modal.open){modal.close();prevFocus?.focus({preventScroll:true})}
 hasParent=false
 const dest=views.includes(id)?id:'map'
 if(dest!==view)window.scrollTo(0,0)
 view=dest
 $('#map').hidden=view!=='map';$('#directory').hidden=view==='map'
 document.title=title
 $$('nav a').forEach(a=>{if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 hasParent=places.some(p=>hash(p)===a.hash)
 history.pushState(null,'',a.hash);route()
})
window.addEventListener('popstate',route)
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
$('#close').onclick=dismiss
modal.oncancel=e=>{e.preventDefault();dismiss()}
modal.onclick=e=>{if(e.target===modal)dismiss()}
modal.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}}
function zoom(n,focus){
 const x=(viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth,y=(viewport.scrollTop+viewport.clientHeight/2)/viewport.scrollHeight
 scale=Math.max(1,Math.min(4,n))
 atlas.style.setProperty('--scale',scale)
 viewport.classList.toggle('zoomed',scale>1)
 viewport.scrollTo(scale===1?0:x*viewport.scrollWidth-viewport.clientWidth/2,scale===1?0:y*viewport.scrollHeight-viewport.clientHeight/2)
 if(focus){
  const box=focus.getBoundingClientRect(),v=viewport.getBoundingClientRect()
  viewport.scrollBy(box.x-v.x+(box.width-v.width)/2,box.y-v.y+(box.height-v.height)/2)
 }
}
$('#larger').onclick=()=>zoom(scale*1.35)
$('#smaller').onclick=()=>zoom(scale/1.35)
$('#fit').onclick=()=>zoom(1)
$('#detail-area').onclick=()=>{
 if(matchMedia('(max-width: 1030px)').matches){zoom(1);$('#arts').scrollIntoView({block:'center'})}
 else zoom(1.4,$('#arts'))
}
let start
viewport.onpointerdown=e=>{
 if(scale===1||e.pointerType==='touch'||e.button!==0||e.target.closest('a,button'))return
 start=[e.clientX,e.clientY,viewport.scrollLeft,viewport.scrollTop];viewport.setPointerCapture(e.pointerId)
}
viewport.onpointermove=e=>{if(start)viewport.scrollTo(start[2]+start[0]-e.clientX,start[3]+start[1]-e.clientY)}
viewport.onlostpointercapture=()=>{start=null}
$('#arts').addEventListener('click',e=>{
 if(e.target.closest('a'))return
 const r=$('#arts').getBoundingClientRect(),x=(e.clientX-r.x)/r.width*840,y=(e.clientY-r.y)/r.height*1150
 const dist=p=>Math.hypot(x-p.pin.x,y-p.pin.y)
 const nearest=places.slice(-2).sort((a,b)=>dist(a)-dist(b))[0]
 if(dist(nearest)<24)document.querySelector('.tile[href="'+hash(nearest)+'"]').click()
})
route()
}
