const localTime = new Intl.DateTimeFormat('fr-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const dateLabel=new Intl.DateTimeFormat('fr-CA',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
function clock(now=new Date()){
 const t=Object.fromEntries(localTime.formatToParts(now).map(v=>[v.type,v.value]))
 return {iso:[t.year,t.month,t.day].join('-'),minutes:Number(t.hour)*60+Number(t.minute),time:t.hour+' h '+t.minute}
}
function formatTime(min){
 return Math.floor(min/60)+' h'+(min%60?' '+String(min%60).padStart(2,'0'):'')
}
function isoOffset(iso,i){
 const d=new Date(iso+'T12:00:00Z')
 d.setUTCDate(d.getUTCDate()+i)
 return d.toISOString().slice(0,10)
}
function scheduleAt(s,iso){
 const schedule=s&&schedules[s[4]]
 if(!schedule)return {}
 let [week,exceptions,source]=schedule
 const dow=new Date(iso+'T12:00:00Z').getUTCDay()
 const special=Object.hasOwn(exceptions,iso)
 const holiday=['01-01','01-02','06-24','07-01','12-24','12-25','12-26','12-31'].includes(iso.slice(5))||['2027-03-26','2027-03-28','2027-03-29','2027-05-24','2027-09-06','2027-10-11'].includes(iso)
 let slots=special?exceptions[iso]:holiday?null:week[dow]
 return {slots,special,source,holiday}
}
function scheduleText(slots){
 return !slots?'Horaire à vérifier':slots.length?slots.map(([a,b])=>formatTime(a)+' – '+formatTime(b)).join(' et '):'Fermé'
}
function opening(store,now=clock()){
 const data=scheduleAt(store,now.iso),slots=data.slots
 const text=scheduleText(slots)
 if(!slots)return {label:data.holiday?'Horaire férié à vérifier':'Heures à vérifier',unknown:true,text}
 const active=slots.find(([a,b])=>a<=now.minutes&&now.minutes<b)
 const later=slots.find(([a])=>a>now.minutes)
 let label=active?'Ouvert jusqu’à '+formatTime(active[1]):later?(slots[0]===later?'Ouvre à ':'Rouvre à ')+formatTime(later[0]):slots.length?'Fermé pour aujourd’hui':'Fermé aujourd’hui'
 return {label,text,closed:!active&&!later,active:!!active,special:data.special,source:data.source}
}
const route=store=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(store[4]+', Canada')
function hoursDialog(j){
 const store=offerList[j].store,now=clock()
 let rows=''
 for(let i=0;i<8;i++){
  let date=isoOffset(now.iso,i),h=scheduleAt(store,date)
  rows+='<div class="dayRow"><span>'+dateLabel.format(new Date(date+'T12:00:00Z'))+(h.special?'<small>Horaire spécial</small>':'')+'</span><b>'+scheduleText(h.slots)+'</b></div>'
 }
 popup(store[0]+' · '+store[1],'<p>'+esc(store[4])+'</p><div class=links>'+external(route(store),'Itinéraire')+external(store[6],'Site du marchand')+'</div><div class=week>'+rows+'</div><small>Heure du Québec. Relevé du 21 décembre 2026 · '+(scheduleAt(store,now.iso).source==='annuaire'?'annuaire local':'site du marchand')+'. Les heures de cueillette peuvent différer des heures d’ouverture.</small>')
}
function stockLabel(o){
 if(o.stock==null)return 'Quantité inconnue'
 if(o.stock===0)return 'Rupture de stock'
 return o.stock+' en stock'+(o.short?' · quantité insuffisante':'')
}
function stockForm(p,o,old){
 if(shipping())return ''
 return `<label>Quantité en succursale · ${esc(p.unit)}<input type=number min=0 max=999999 step=1 id=stock inputmode=numeric value="${old?.stock??''}" placeholder="Inconnue"></label><small>Inscris le nombre indiqué pour cette adresse, en ${esc(p.unit)}. Un champ vide signifie que la quantité est inconnue. Zéro indique une rupture.</small>
 <details class=stockPaste><summary>Lire une quantité copiée du marchand</summary><textarea id=pasteStock placeholder="Colle la ligne de cette succursale"></textarea><button type=button onclick="readStock()">Lire la quantité</button><small id=feedback></small></details>`
}
function readStock(){
 let text=fold($('pasteStock').value),values=[]
 for(let m of text.matchAll(/(?:^|[^\d.,])(\d{1,6})\s*(?:unites?\s*)?(?:en stock|en magasin|disponibles?|in stock|available)\b|(?:en stock|in stock|quantite disponible|stock disponible)\s*[:=]\s*(\d{1,6})\b/g))values.push(Number(m[1]??m[2]))
 if(/rupture de stock|out of stock/.test(text))values.push(0)
 if(values.length!==1){$('feedback').textContent='Copie une seule ligne avec le nombre et la mention « en stock » ou saisis la quantité.';return}
 $('stock').value=values[0];$('feedback').textContent='Quantité détectée · '+values[0]+'. Vérifie le produit, le format et l’adresse avant d’enregistrer.'
}
function webQuotes(p){
 return Object.entries(p.offers).filter(([n,a])=>a[0]>0&&!state.excluded.includes(n)).sort((a,b)=>a[1][0]-b[1][0])
}
function quotedRange(p){
 const rows=webQuotes(p).filter(([n])=>!p.unavailable?.[n]).map(([n,a])=>[n,personal()&&quote(p,n)||a[0]]).sort((a,b)=>a[1]-b[1])
 if(!rows.length)return ''
 const tags=rows.slice(0,3).map(([n,a])=>esc(n.replace('Independent Electric Supply','IES').replace('Maple Electric Supply','Maple'))+' '+money(Math.round(a+1e-6)))
 return '<small class=quoteRange>'+tags.join(' · ')+(rows.length>3?' · +'+(rows.length-3):'')+'</small>'
}
function productQuotes(p){
 const byName=new Map()
 offerList=ready()?offers(p,draft):[]
 for(const [n,[price,url,other]] of webQuotes(p))byName.set(n,{n,price,url,other})
 if(personal())for(const n of state.vendors){
  const price=quote(p,n)
  if(price&&!state.excluded.includes(n))byName.set(n,{...byName.get(n),n,price,mine:true})
 }
 const groups=new Map()
 for(const o of offerList){
  if(!(o.price>0))continue
  if(!groups.has(o.n))groups.set(o.n,[])
  groups.get(o.n).push(o)
 }
 for(const [n,options] of groups){
  const o=options.find(x=>x.store&&x.store[4]===state.branch[n])||options[0]
  byName.set(n,{n,price:o.price,url:o.url,other:o.pub?.[2],store:o.store,branch:!!o.custom,mine:o.mine,offer:o,options})
 }
 return [...byName.values()].sort((a,b)=>a.price-b.price)
}
function selectStore(j,index){
 const r=displayedQuotes[j]
 state.branch[r.n]=r.options[index].store[4]
 save();productBoard(all()[chosen])
}
function quoteMeta(r,j){
 const o=r.offer
 if(!o)return ''
 const i=offerList.indexOf(o)
 let location=''
 if(o.store){
  const address=x=>esc(x.store[4])+' · '+Math.round(x.store[7])+' km'
  location=r.options.length>1?'<select aria-label="Succursale '+esc(r.n)+'" onchange="selectStore('+j+',this.value)">'+r.options.map((x,k)=>'<option value="'+k+'" '+(x===o?'selected':'')+'>'+address(x)+' · '+money(Math.round(x.price*draft+1e-6))+'</option>').join('')+'</select>':'<small>'+address(o)+'</small>'
  location+='<div class=inlineTools><button onclick="hoursDialog('+i+')">'+esc(o.open.label)+'</button>'+external(route(o.store),'Itinéraire')+'</div>'
 }
 const status=o.store?(o.stock!=null?stockLabel(o):o.confirmed?'Stock confirmé':'Stock à préciser'):o.inactive?'Indisponible':o.confirmed?'Livraison confirmée':'Détails'
 return location+'<button class=offerInfo onclick="verify('+i+')" aria-label="Détails de '+esc(r.n)+'">'+esc(status)+' '+icon('edit')+'</button>'
}
function productBoard(p){
 const expanded=new Set(Array.from(document.querySelectorAll('details.moreInfo[open]'),el=>el.dataset.vendor))
 const q=draft,rows=productQuotes(p)
 displayedQuotes=rows
 const available=rows.filter(a=>!p.unavailable?.[a.n])
 const top=available[0],cost=v=>money(Math.round(v*q+1e-6))
 const description=top?available.length+' fournisseur'+(available.length>1?'s':'')+' · '+top.n:'Prix à vérifier'
 const delta=available.length>1?Math.round(available.at(-1).price*q+1e-6)-Math.round(top.price*q+1e-6):0
 let html=''
 for(const [j,r] of rows.entries()){
  const label=r.branch?'Saisie locale':r.mine?'Mon prix':p.unavailable?.[r.n]?'Indisponible en ligne':stamp(p,r.n)||'Relevé du 21 déc.'
  const model=r.other||[p.brand,idFrom(p)].filter(Boolean).join(' ')
  const note=!shipping()&&!r.store?'Web':shipping()&&fee(r.n)!=null?'Livraison '+money(fee(r.n)):''
  const caption=[model,note,label].filter(Boolean).join(' · ')
  const name=r.url?external(r.url,r.n):esc(r.n)
  const action=editing>=0?'Choisir':'Ajouter'
  const meta=quoteMeta(r,j)
  html+='<div class="priceOffer '+(r===top&&available.length>1?'lowest':'')+'"><span class=logo>'+brand(r.n)+'</span><div class=offerName><b>'+name+'</b>'+(r===top&&available.length>1?'<span class=bestTag>Prix le plus bas</span>':'')+'<small>'+esc(caption)+'</small>'+(meta?'<details class=moreInfo data-vendor="'+esc(r.n)+'" '+(expanded.has(r.n)?'open':'')+'><summary>'+esc(r.offer.status)+'</summary>'+meta+'</details>':'')+'</div><div class=offerBuy><strong>'+cost(r.price)+'</strong>'+(q>1?'<small>'+money(Math.round(r.price+1e-6))+' / '+esc(p.unit)+'</small>':'')+'<button class=selectPrice aria-label="'+(editing>=0?'Choisir ':'Ajouter chez ')+esc(r.n)+'" onclick="pickQuote('+j+')">'+icon(editing>=0?'check':'plus')+'<span>'+action+'</span></button></div></div>'
 }
 $('summary').innerHTML='<section class="summary card priceBoard"><div class=balance><button class=showPic aria-label="Voir les photos" onclick="gallery()">'+photo(p)+'</button><div class=eyebrow>PRIX LE PLUS BAS</div><div class=amount>'+(top?cost(top.price):'—')+'</div><div class=gain>'+esc(description)+'</div><div class=meta>'+q+' × '+esc(p.unit)+' · Hors taxes et livraison</div>'+(delta?'<div class=diff>'+money(delta)+' d’écart entre les prix</div>':'')+'</div><div class=ledger>'+(html||'<div class=pad>Aucun montant disponible pour le moment.</div>')+refreshLine(p)+'</div></section>'
}
