const merchants=['Lumen','Independent Electric Supply','Maple Electric Supply']
const origins=['https://www.lumen.ca','https://shop.iesupply.ca','https://mapleelectricsupply.ca']
merchants.push(...["Canada Breakers", "Covalin", "Jenco Canada", "LED Warehouse", "Trades Pro Supply", "Mississauga Hardware", "Aurora Industry"])
origins.push(...["https://www.canadabreakers.ca", "https://covalin.ca", "https://www.jencocanada.ca", "https://www.ledwarehouse.ca", "https://tradesprosupply.ca", "https://www.mississaugahardware.com", "https://auroraindustry.com"])
const lexicon=['disjoncteur disjoncteurs breaker breakers','fil wire fils cable cables','prise outlet receptacle prises outlets receptacles','interrupteur switch interrupteurs switches','gradateur dimmer','boite boitier box boxes','eclairage lumiere light lighting luminaire','encastre recessed','plaque plate wallplate cover','tuyau tube conduit','marette wirenut','panneau panel loadcentre','connecteur connector raccord','coude elbow','rouge red','jaune yellow','blanc blanche white','noir noire black','vert green','bleu blue','unipolaire simple single','bipolaire double','chauffage heater','vis screw','ventilateur fan','borne terminal','outils tool','perceuse drill','ruban tape','fusible fuse','del led','contacteur contactor','relais relay','pince pliers','minuterie timer','transformateur transformer','ddft gfci','inviolable resistant','metallique steel metal','chargeur charger'].map(v=>v.split(' '))
const groups=new Map(lexicon.flatMap(a=>a.map(w=>[w,a])))
let catalogue=new Map(),byURL=new Map(),displayed=[],waiting=true,pending=0,errors=0,successes=0,requestID=0,delay,last='',limit=25,page=1,moreLumen=false,received=0
const keyText=s=>fold(s).replace(/(\d+)\s*(?:amperes?|amps?|a)\b/g,'$1a').replace(/(\d+)\s*(?:metres?|m)\b/g,'$1m').replace(/(\d)\s*[-x/]\s*(\d)/g,'$1/$2').replace(/[^a-z0-9/]+/g,' ').trim()
function maker(s){
 const b=compact(s).replace(/breaker$|electric(al)?$|canada$|inc$/g,'')
 return ({siemensite:'siemens',sqaured:'schneider',squared:'schneider',iberville:'abb',abbiberville:'abb',klein:'kleintools',milwaukeetool:'milwaukee',stelprodesign:'stelpro'})[b]||b
}
const sameBrand=(a,b)=>maker(a)&&maker(a)===maker(b)
function validPic(s){return /^https:\/\/(cdn\.shopify\.com|cdn-e\.soneparcanada\.io)\//.test(s)}
function picture(s){return esc(validPic(s)?s:'photos/'+s+'.webp')}
function idFrom(p){return p.model||p.ref}
function prepare(p){
 const model=idFrom(p)
 p.words=keyText([p.title,model,p.brand,p.unit,...Object.keys(p.offers)].join(' '))
 p.code=compact(model)
 const k=p.code+'|'+maker(p.brand)+'|'+p.unit
 catalogue.set(k+'|'+p.ref,p)
 for(let [n,a] of Object.entries(p.offers))if(!a[2])byURL.set(a[1],p)
}
const byModel=new Map()
function remember(p){
 prepare(p)
 let k=p.code+'|'+maker(p.brand)
 if(!byModel.has(k))byModel.set(k,[])
 if(!byModel.get(k).includes(p))byModel.get(k).push(p)
}
function ingest(rows,time=0){
 for(let [i,ref,brand,title,unit,amount,path,img] of rows){
 if(/_recon$| · Reconditioned| · Refurbished/i.test(ref+' '+title)||!origins[i]||typeof path!=='string'||!/^\/(fr\/produits|products)\//.test(path)||!ref||!(amount>0)||!Number.isFinite(amount))continue
 let n=merchants[i],url=origins[i]+path,price=Math.round(amount*1000000)/10000
 if([4,5,6,7,8].includes(i)){
 const b=title.match(/^(Siemens|Schneider Electric|Leviton|Klein Tools|Eaton|Lutron|Milwaukee|Hubbell|Iberville)\b/i)
 if(b)brand=b[1]
 if(i===5)ref=ref.replace(/-(SINGLE|DOUBLE) POLE$/i,'')
 if(i===6&&/^Siemens Q[0-9]+ /i.test(title))ref=title.split(' ')[1]
 if(i===8&&/^Milwaukee /i.test(title))ref=ref.replace(/^MIL(W)?-/i,'')
 }
 const model=ref.trim(),norm=compact(model)
 if(!norm||model in Object.prototype)continue
 let unitName=({M:'mètre',PI:'pied',CH:'unité',PK:'paquet',WEB:'article'})[unit]||unit
 const batch=/\b(?:\d+\s*[- ]?(?:packs?|pks?|pcs|pieces|count|units?|box)|packs? of|paquets?|rouleau|spool|roll of|reel|lot de|par metre|per (?:m|foot|ft)|sold by|box of)\b/i.test(title)
 let p=byURL.get(url)
 if(p&&batch&&p.unit==='unité'&&/\d+\s*[- ]?(?:packs?|pcs|pieces)\b/i.test(title))continue
 if(!p&&[4,5,6].includes(i)&&/NMD90/i.test(title)&&!/alumin|per metre|per meter/i.test(title)){
 const gauge=title.match(/\b(1[024]|8)\/([23])(?:CU|\b)/i)?.[0]?.replace(/cu/i,'')
 const size=title.match(/\b(40|75|150)\s?m\b/i)?.[1]
 const color=/\bred\b/i.test(title)?'rouge':/\bblue\b/i.test(title)?'bleu':''
 if(gauge&&size){
 unitName=size+' m'
 let base=products.find(x=>x.title.startsWith('Câble NMD90 '+gauge)&&x.unit===unitName&&(color?x.title.includes(color):!/rouge|bleu/.test(x.title)))
 if(base&&!base.offers[n]){
 base.offers[n]=[price,url,brand+' · '+gauge+' · '+unitName]
 byURL.set(url,base)
 if(validPic(img))base.photos.push([img,url,n,money(price)+' / '+unitName])
 if(time){base.live??={};base.live[n]=time}
 continue
 }
 }
 }
 if(!p&&/per (meter|metre)/i.test(title))unitName='mètre'
 if(!p&&batch&&unitName==='article'&&/pack|paquet|pcs/i.test(title))unitName='paquet'

 if(p&&path.includes("?variant=")&&p.offers[n]?.[1]!==url)p=null
 if(!p&&!batch&&['unité','article'].includes(unitName)&&!model.startsWith('ID-')&&/\d/.test(model)&&brand){
  p=byModel.get(norm+'|'+maker(brand))?.find(x=>!x.batch&&['article','unité'].includes(x.unit)&&!x.offers[n]&&fold(idFrom(x))===fold(model)&&!(/BC2104-LLE$/i.test(model)&&/2-Gang/i.test(title)))
 }
 if(p&&i===0&&unit==='M'&&/^\d+ m$/.test(p.unit))price*=parseInt(p.unit)
 else if(p&&i===0&&p.unit!==unitName&&!(p.unit==='article'&&unit==='CH'))continue
 if(!p&&i===1&&model.toUpperCase()==='BC2104-LLE'&&/2-Gang/i.test(title)){
 const box=products.find(x=>x.ref==='BC2104-LLE')
 if(box){box.offers[n]=[price,url,'Description 2 sections · à vérifier'];continue}
 }
 if(!p){
 p={title,brand,ref:model,unit:unitName,offers:{},photos:[],batch,extended:true}
 if(catalogue.has(norm+'|'+maker(brand)+'|'+unitName+'|'+model)){p.model=model;p.ref=model+' · '+n+' '+catalogue.size}
 remember(p)
 }
 if(p.live?.[n]&&!time||p.offers[n]&&!time&&!p.extended)continue
 if(p.offers[n]?.[2])continue
 p.offers[n]=[price,url]
 byURL.set(url,p)
 if(time){if(p.unavailable)delete p.unavailable[n];p.hit=requestID;p.live??={};p.live[n]=time}
 const photo=p.photos.find(x=>x[2]===n),label=money(Math.round(price+1e-6))+' / '+p.unit
 if(photo)photo[3]=label
 else if(validPic(img))p.photos.push([img,url,n,label])
 }
}
function stamp(p,n){
 const t=p.live?.[n]
 if(!t)return ''
 const d=new Date(t)
 return (Date.now()-t<300000?'Consulté à ':'Relevé le '+d.toLocaleDateString('fr-CA',{timeZone:'America/Toronto'})+' à ')+clock(d).time
}
function findProducts(q){
 const code=compact(q),words=keyText(q).split(' ').filter(w=>w&&!['pour','de','du','un','une','des','en','la','le','les','a','avec','et'].includes(w))
 if(!words.length)return []
 const scored=[]
 const prior=rank(q),old=all()
 for(let i of prior)scored.push([old[i],compact(old[i].ref)===code?1500:75+Math.min(Object.keys(old[i].offers).length,6)*20])
 const previous=new Set(prior.map(i=>old[i]))
 for(let p of catalogue.values()){
 if(previous.has(p))continue
 let score=0
 if(p.code===code&&(!q.includes('/')||idFrom(p).includes('/')))score=1400
 else if(code.length>=3&&p.code.startsWith(code)&&!q.includes('/'))score=230
 else{
 for(let w of words){
 const numeric=/^\d/.test(w)
 const synonyms=groups.get(w)||[w]
 if(numeric?!(' '+p.words+' ').includes(' '+w+' '):!synonyms.some(t=>p.words.includes(t))){score=-1;break}
 score+=p.words.includes(w)?15:10
 }
 }
 if(score===-1&&p.hit===requestID&&q===last&&words.every(w=>!/^\d/.test(w)||(' '+p.words+' ').includes(' '+w+' ')))score=1
 if(score>0)scored.push([p,score+(p.live&&Object.values(p.live).some(t=>Date.now()-t<60000)?50:0)+Math.min(5,Object.keys(p.offers).length)*18+(p.offers.Lumen?8:0)])
 }
 return scored.sort((a,b)=>b[1]-a[1]).map(a=>a[0])
}
function statusLine(){
 if(pending)return 'Consultation des fournisseurs…'
 if(!last)return waiting?'Chargement du catalogue…':''
 return [received?received+' offres reçues en direct':successes?'Aucun nouveau prix retourné':'',errors?errors+' site'+(errors>1?'s':'')+' sans réponse exploitable':'',waiting?'Chargement du catalogue…':''].filter(Boolean).join(' · ')
}
let multiOnly=false
function multiplePrices(p){
 return Object.entries(p.offers).filter(([n,a])=>a[0]>0&&!a[2]&&!p.unavailable?.[n]&&!state.excluded.includes(n)).length>1
}
function drawResults(){
 let q=$('query').value.trim()
 if(!q){$('results').innerHTML='';displayed=[];return}
 if(q.length<2){displayed=[];$('results').innerHTML='<div class=pad>Entre au moins deux caractères.</div>';return}
 const full=findProducts(q),multi=full.filter(multiplePrices)
 let matches=multiOnly?multi:full
 const filter=(multi.length||multiOnly)?'<label class=toggle><input type=checkbox '+(multiOnly?'checked':'')+' onchange="multiOnly=this.checked;limit=25;drawResults()">Même modèle, plusieurs prix ('+multi.length+')</label>':''
 displayed=matches.slice(0,limit)
 $('results').innerHTML='<div class="searchNote"><b>'+matches.length.toLocaleString('fr-CA')+' résultat'+(matches.length>1?'s':'')+'</b> '+esc(statusLine())+filter+'</div><div class=matches>'+displayed.map((p,i)=>{

 return '<button onclick="selectMatch('+i+')" class=match>'+photo(p)+'<span><b>'+esc(p.title)+'</b><small>'+esc([p.brand,idFrom(p),p.unit].filter(Boolean).join(' · '))+'</small>'+quotedRange(p)+'</span>'+icon('next')+'</button>'
 }).join('')+(matches.length>limit?'<button class=pad onclick="limit+=40;drawResults()">Afficher plus de résultats</button>':'')+(moreLumen&&!pending?'<button class=pad onclick="lookup(false,true)">Page suivante chez Lumen</button>':'')+'</div>'+(!matches.length&&(pending||waiting)?'<div class=skeleton aria-hidden=true></div>':'')+(multiOnly&&!matches.length?'<div class=pad>Décoche le filtre pour voir aussi les modèles avec un seul tarif.</div>':!matches.length&&!pending&&!waiting?'<div class=pad>Essaie le numéro du fabricant ou un nom plus court. '+external('https://www.lumen.ca/fr/recherche/'+encodeURIComponent(q),'Chercher chez Lumen')+'</div>':'')
}
function selectMatch(i){
 const p=displayed[i]
 if(!p)return
 let j=all().indexOf(p)
 if(j<0){
 if(all().some(x=>x.ref===p.ref)){p.model=p.ref;p.ref+=' · '+p.brand+' '+state.extra.length}
 state.extra.push(p);j=all().length-1
 }
 choose(j)
}
function translate(q,toEnglish){
 return keyText(q).split(' ').map(w=>{
 let g=groups.get(w)
 if(!g)return w
 if(!toEnglish)return g[0]
 return ({prise:'receptacle',disjoncteur:'breaker',fil:'wire',eclairage:'light',boite:'box',plaque:'wallplate',blanc:'white',noir:'black',interrupteur:'switch',tuyau:'conduit'})[g[0]]||g.at(-1)
 }).join(' ')
}
async function lookup(detail=false,more=false){
 clearTimeout(delay)
 const p=detail?all()[chosen]:null
 if(detail&&!p)return
 const q=p?(p.title.startsWith('Câble NMD90')?'NMD90 '+p.title.split(' ')[2]+' '+p.unit:idFrom(p).startsWith('ID-')?p.title.slice(0,80):idFrom(p)):$('query').value.trim()
 if(q.length<2)return
 const ticket=++requestID
 if(!more){page=1;moreLumen=false;received=0;successes=0;errors=0}else page++
 last=q
 const targets=merchants.map((_,i)=>i).filter(i=>(!more||!i)&&!state.excluded.includes(merchants[i]))
 pending=targets.length
 if(detail)productBoard(p);else drawResults()
 await Promise.all(targets.map(async i=>{
 try{
 const n=merchants[i]
 const known=p?.offers[n]
 const path=known&&i>0?new URL(known[1]):null
 const direct=path&&path.origin===origins[i]&&path.pathname.match(/\/products\/([\w-]+)$/)
 const tail=direct?'&handle='+encodeURIComponent(direct[1])+'&variant='+(path.searchParams.get('variant')||''):''
 const term=p||/^[a-zA-Z]*\d[\w./-]*$/.test(q)?q:translate(q,!!i)
 const url='/api/search?supplier='+i+'&page='+page+'&q='+encodeURIComponent(term)+tail
 const response=await fetch(url,{signal:AbortSignal.timeout(14000),cache:'no-store'})
 if(!response.ok)throw Error()
 const res=await response.json()
 if(ticket!==requestID)return
 if(res.direct&&known){
 known[0]=res.direct.price
 p.live??={};p.live[n]=res.time;p.unavailable??={};p.unavailable[n]=!res.direct.available
 let pic=p.photos.find(x=>x[2]===n)
 if(pic)pic[3]=money(known[0])+' / '+p.unit
 received++;successes++;return
 }
 if(!i)moreLumen=res.data.length>=20
 ingest(res.data,res.time);successes++;received+=res.data.length
 }catch{if(ticket===requestID)errors++}
 finally{if(ticket===requestID){
 pending--
 if(detail&&p===all()[chosen]&&!modal.open&&!orders){productBoard(p);if(!pending)save()}
 else if(!detail&&(!pending||pending===5))drawResults()
 }}
 }))
}
function refreshLine(p){
 let names=merchants.filter(n=>stamp(p,n)&&!state.excluded.includes(n))
 return '<div class="searchNote quoteFoot"><span>'+esc(pending?'Vérification du prix en cours…':(names.length?'Prix actualisés à '+clock(new Date(Math.max(...names.map(n=>p.live[n])))).time:'Prix enregistrés')+(errors?' · '+errors+' sans réponse':''))+'</span>'+(ready()&&offerList.length?'<button type=button onclick="enterPrice()">Saisir un prix</button>':'')+'<button type=button onclick="lookup(true)" '+(pending?'disabled':'')+'>Actualiser</button></div>'
}
function beginSearch(){
 editing=-1;draft=1;notice=''
 requestID++;clearTimeout(delay);pending=0;last='';limit=25;moreLumen=false;chosen=-1;multiOnly=false
 if($('query').value.trim().length>=2){pending=1;delay=setTimeout(()=>lookup(),600)}
 render()
}
function initSearch(){
 for(const p of all()){delete p.hit;remember(p)}
 Promise.allSettled(['/stock.json','/more.json'].map(path=>fetch(path).then(r=>r.json()))).then(parts=>{
 for(const part of parts)if(part.status==='fulfilled'&&Array.isArray(part.value))ingest(part.value)
 }).finally(()=>{waiting=false;if($('query').value.trim())drawResults();else render()})
}
