// The chosen quote stays attached to its line, even if a later search refreshes prices.
let draft=1, editing=-1, displayedQuotes=[], notice=''
const lineCost=x=>Math.round(x.price*x.qty+1e-6)
function initMaterials(){
 if(!Array.isArray(state.materials)){
  state.materials=Object.entries(state.cart||{}).flatMap(([ref,qty])=>{
   const p=all().find(x=>x.ref===ref)
   return p&&qty>0?[{ref,qty,n:'',price:null,title:p.title,unit:p.unit,pic:p.photos[0]?.[0]}]:[]
  })
 }
}
function switchScreen(showList){
 requestID++;clearTimeout(delay);pending=0;chosen=-1;editing=-1;draft=1;notice=''
 $('query').value='';orders=showList;render();window.scrollTo(0,0)
 if(!showList)$('query').focus({preventScroll:true})
}
function stepper(v,i=-1){
 const label=i<0?'Quantité à ajouter':'Quantité de '+state.materials[i].title
 return '<div class=step><button type=button aria-label="Diminuer la quantité" '+(v<=1?'disabled':'')+' onclick="adjust('+i+',-1)">'+icon('minus')+'</button><input type=number min=1 max=999999 step=1 class=qty aria-label="'+esc(label)+'" inputmode=numeric value="'+v+'" onfocus="this.select()" oninput="typedQty('+i+',this)" onblur="this.value=currentQty('+i+')" onkeydown="if(event.key===\'Enter\')this.blur()"><button type=button aria-label="Augmenter la quantité" onclick="adjust('+i+',1)">'+icon('plus')+'</button></div>'
}
function currentQty(i){return i<0?draft:state.materials[i]?.qty||1}
function typedQty(i,field){
 const v=Number(field.value)
 if(!Number.isInteger(v)||v<1||v>999999)return
 field.previousElementSibling.disabled=v<=1
 if(i<0){
  draft=v
  const p=all()[chosen]
  if(p){productBoard(p)}
 }else{
  state.materials[i].qty=v;save();refreshTotals()
 }
}
function adjust(i,step){
 const v=Math.max(1,Math.min(999999,currentQty(i)+step))
 if(i<0)draft=v
 else state.materials[i].qty=v
 render()
}
function productHeader(p){
 $('productHeader').innerHTML=p?'<section class="card line pickHead"><button class=product onclick="gallery()">'+photo(p)+'<span><b>'+esc(p.title)+'</b><small>'+esc([p.brand,idFrom(p),p.unit].filter(Boolean).join(' · '))+'</small></span></button><div class=actions><span>Quantité</span>'+stepper(draft)+'<button aria-label="Fermer la fiche" onclick="switchScreen(false)">'+icon('close')+'</button></div></section>':''
}
function pickQuote(j){
 const r=displayedQuotes[j],p=all()[chosen]
 if(!p||!r)return
 const btn=document.querySelectorAll('.selectPrice')[j]
 if(btn){btn.innerHTML=icon('check');btn.disabled=true;btn.classList.add('added')}
 commitLine(p,r,r.offer)
}
function makeLine(p,r,o,qty){
 const method=shipping()?'ship':r.store?'pick':'web'
 const description=r.other||[p.brand,idFrom(p)].filter(Boolean).join(' · ')
 const exactPhoto=p.photos.find(x=>x[2]===r.n)?.[0]
 const img=exactPhoto||p.photos[0]?.[0]
 const entry={ref:p.ref,n:r.n,qty,price:r.price,title:p.title,unit:p.unit,pic:img,illustration:!!r.other&&!exactPhoto,description,variant:!!r.other,
  url:r.url,method,place:method==='ship'?state.where?.post||'':r.store?.[4]||'',date:day(),
  checkKey:o?key(p,r.n,o.store):null,freightKey:method==='ship'&&ready()?context(r.n):null,
  channel:personal()?'real':'catalog',unavailable:!!p.unavailable?.[r.n],outside:shipping()&&zone(r.n)===false}
 return entry
}
function commitLine(p,r,o){commitEntry(makeLine(p,r,o,draft))}
function commitEntry(entry){
 const list=state.materials
 const equal=list.findIndex((x,i)=>i!==editing&&['ref','n','place','method','channel','price','description'].every(k=>x[k]===entry[k]))
 if(equal>=0&&entry.qty+list[equal].qty<=999999){
  entry.qty+=list[equal].qty;list[equal]=entry
  if(editing>=0)list.splice(editing,1)
 }else if(editing>=0)list[editing]=entry
 else list.push(entry)
 const changed=editing>=0
 if(changed)switchScreen(true)
 else {save();pulseAdded()}
 notice=(changed?'Choix mis à jour':'Ajouté')+' · '+entry.title+' chez '+entry.n
 showBasket()
}
function editLine(i){
 const line=state.materials[i],idx=all().findIndex(p=>p.ref===line.ref)
 if(idx<0)return
 if(line.channel)$('mode').value=line.channel
 if(line.method==='ship'||line.method==='pick')state.method=line.method
 choose(idx,i)
}
function removeLine(i){
 state.materials.splice(i,1);notice='';render()
}
function clearMaterials(){
 popup('Vider la liste de matériel ?','<p>Tes tarifs et tes fournisseurs seront conservés.</p>',()=>{state.materials=[];notice=''},'Vider la liste')
}
function materialGroups(){
 const out=new Map()
 state.materials.forEach((x,i)=>{
  const k=JSON.stringify([x.n,x.method,x.place,x.freightKey])
  if(!out.has(k))out.set(k,{n:x.n,method:x.method,place:x.place,freightKey:x.freightKey,lines:[],subtotal:0})
  const g=out.get(k);g.lines.push(i);g.subtotal+=lineCost(x)
 })
 return [...out.values()]
}
function totals(){
 const sets=materialGroups(),goods=sets.reduce((a,g)=>a+g.subtotal,0)
 let freight=0,unknown=false
 for(const g of sets){
  if(g.method==='web'||!g.n)unknown=true
  if(g.method!=='ship')continue
  const rate=g.freightKey?state.fees[g.freightKey]:null
  if(rate==null)unknown=true
  else freight+=rate
 }
 return {sets,goods,freight,unknown}
}
function warning(x){
 if(!x.n)return 'Choisis un fournisseur'
 if(x.unavailable||x.outside)return 'Indisponible · revoir le choix'
 const check=x.date===day()&&state.checks[x.checkKey]
 if(check?.ok==='no')return 'Indisponible à cet endroit'
 if(x.method==='pick'){
  const store=stores.find(s=>s[0]===x.n&&s[4]===x.place)
  if(store&&opening(store).closed)return 'Fermé pour aujourd’hui'
  if(check?.stock!=null&&check.stock<x.qty)return 'Stock insuffisant'
 }
 if(check?.ok==='yes'&&check.qty>=x.qty&&check.price===x.price)return 'Disponibilité confirmée'
 return x.method==='ship'?'Livraison à vérifier':x.method==='pick'?'Stock à vérifier':'Mode de réception à vérifier'
}
function saving(x){
 if(!x.n||x.variant)return ''
 const p=all().find(p=>p.ref===x.ref)
 if(!p)return ''
 const deal=webQuotes(p).filter(([n,a])=>n!==x.n&&!a[2]&&!p.unavailable?.[n]&&!(x.method==='ship'&&shipping()&&zone(n)===false)).map(([n,a])=>[n,x.channel==='real'&&quote(p,n)||a[0]]).sort((a,b)=>a[1]-b[1])[0]
 if(!deal)return ''
 const diff=lineCost(x)-Math.round(deal[1]*x.qty+1e-6)
 return diff>0?money(diff)+' de moins chez '+deal[0]+' avant frais':''
}
function listLine(i){
 const x=state.materials[i]
 const img=x.pic?'<img loading=lazy referrerpolicy="no-referrer" src="'+picture(x.pic)+'" alt="">':icon('shop')
 return '<div class=materialRow><div class=listThumb>'+img+'</div><div class=lineName><b>'+esc(x.title)+'</b><small>'+esc(x.description||x.ref)+(x.illustration?' · Photo indicative':'')+'</small><small>'+(x.price?money(Math.round(x.price+1e-6))+' / '+esc(x.unit)+' · ':'')+'<span id="availability'+i+'">'+esc(warning(x))+'</span></small><div class=links><button class=text onclick="editLine('+i+')">'+(x.n?'Changer de fournisseur':'Choisir le fournisseur')+'</button>'+(x.url?external(x.url,'Fiche produit'):'')+'</div><span class=saveHint id="saveHint'+i+'">'+esc(saving(x))+'</span></div>'+stepper(x.qty,i)+'<b class=extended id="cost'+i+'">'+(x.price?money(lineCost(x)):'—')+'</b><button class=remove aria-label="Retirer '+esc(x.title)+'" onclick="removeLine('+i+')">'+icon('close')+'</button></div>'
}
function totalText(t){
 return '<div><small>Total estimé avant taxes</small><b>'+money(t.goods+t.freight)+'</b><small>Matériel '+money(t.goods)+(t.freight?' · Livraison '+money(t.freight):'')+(t.unknown?' · Frais ou prix à confirmer en sus':'')+'</small></div>'
}
function refreshTotals(){
 const t=totals()
 $('grandTotal').innerHTML=totalText(t)
 $('plans').innerHTML=planHTML()
 t.sets.forEach((g,j)=>{
  $('subtotal'+j).textContent=g.n?money(g.subtotal):'—'
  for(const i of g.lines){
   const x=state.materials[i]
   $('cost'+i).textContent=x.price?money(lineCost(x)):'—'
   $('availability'+i).textContent=warning(x)
   $('saveHint'+i).textContent=saving(x)
  }
 })
}
function showBasket(){
 const t=totals(),count=state.materials.length
 if(!count)$('mini').innerHTML=''
 $('orders').innerHTML='Ma liste'+(count?' <span class=badge>'+count+'</span>':'')
 const drawer=$('drawer')
 if(orders&&!drawer.open)drawer.showModal()
 if(!orders&&drawer.open)drawer.close()
 const countText=count+' article'+(count>1?'s':'')
 const feedback=notice?'<span class=feedback>'+icon('check')+esc(notice)+'</span>':''
 if(!orders){
  $('mini').innerHTML=count?'<section class="card miniList"><div>'+feedback+'<b>Ma liste · '+countText+' · '+money(t.goods+t.freight)+'</b></div><button class=seeList onclick="setTab(true)">Voir ma liste '+icon('next')+'</button></section>':''
  return
 }
 if(!count){$('basket').innerHTML='<section class="card emptyList"><h2>Ta liste est vide</h2><p>Recherche un produit et ajoute-le chez le fournisseur de ton choix.</p><button class=primary onclick="switchScreen(false)">Rechercher un produit</button></section>';return}
 $('basket').innerHTML=feedback+'<section class="card listTotal"><div id=grandTotal>'+totalText(t)+'</div><button class=primary onclick="switchScreen(false)">'+icon('plus')+' Ajouter un produit</button></section>'+t.sets.map((g,j)=>{
  const where=g.method==='pick'?'Cueillette · '+g.place:g.method==='ship'?'Livraison · '+(g.place||'Code postal à préciser'):'Achat en ligne'
  return '<section class="card storeBlock"><div class=storeHead><div class=logo>'+(g.n?brand(g.n):icon('shop'))+'</div><div><h2>'+esc(g.n||'À compléter')+'</h2><small>'+esc(g.n?where:'Ancien panier')+'</small></div><div><small>Matériel</small><b id="subtotal'+j+'">'+(g.n?money(g.subtotal):'—')+'</b></div></div>'+g.lines.map(listLine).join('')+'</section>'
 }).join('')+'<div id=plans>'+planHTML()+'</div><div class="line listFoot"><small>Prix conservés lors de l’ajout. Les suggestions ne modifient pas tes choix.</small><button onclick="clearMaterials()">Vider la liste</button></div>'
}
