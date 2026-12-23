Object.assign(paths,{pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',shop:'M4 11v10h16V11M2 8l2-5h16l2 5a3.33 3.33 0 0 1-6.66 0 3.34 3.34 0 0 1-6.68 0A3.33 3.33 0 0 1 2 8M9 21v-7h6v7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M5 19 19 5',link:'M8 5h11v11M19 5 5 19',check:'M4 12l5 5L20 6',next:'M9 5l7 7-7 7',phone:'M6 3H3c0 10 8 18 18 18v-5l-5-2-2 2-6-6 2-2-2-5z',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',gps:'M12 1v5m0 12v5M1 12h5m12 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0'})
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
const brands=['Lumen','Guillevin','Franklin Empire','Westburne','RONA','Home Depot','Canac','Maple Electric Supply','Independent Electric Supply']
const assets=['l.png','g.svg','f.png','w.png','rona.png','hd.png','canac.png','m.png','ies.png']
const sites=['https://www.lumen.ca/fr/','https://www.guillevin.com/fr','https://franklinempire.com/fr/','https://www.westburne.ca/cwr/','https://www.rona.ca/fr','https://www.homedepot.ca/fr/accueil.html','https://www.canac.ca/','https://mapleelectricsupply.ca/','https://shop.iesupply.ca/']
brands.push(...merchants.slice(3))
sites.push(...origins.slice(3))
assets.push(...merchants.slice(3).map((n,i)=>'store'+i+'.png'))
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const state=get('calibre4')||{where:null,method:'pick',vendors:brands.slice(),extra:[],private:{},cart:{},checks:{},fees:{},excluded:[],manual:{},sub:{},radius:40}
for(const name of merchants.slice(3))if(!state.vendors.includes(name))state.vendors.push(name)
state.zones??={}
state.branch??={}
const modal=$('modal'),personal=()=>$('mode').value==='real',shipping=()=>state.method==='ship',all=()=>[...products,...state.extra]
let chosen=-1,orders=false,offerList=[]
function save(){try{localStorage.setItem('calibre4',JSON.stringify(state));$('status').textContent='Enregistré dans ce navigateur. Prix indicatifs en $ CA, hors taxes.'}catch{$('status').textContent='Sauvegarde locale indisponible. Les changements risquent d’être perdus.'}}
function popup(title,body,fn,label='Enregistrer'){
 $('title').textContent=title;$('fields').innerHTML=body;$('err').textContent='';$('submit').textContent=label;$('submit').hidden=!fn
 $('form').onsubmit=e=>{e.preventDefault();try{if(fn&&fn()===false)return;modal.close();render()}catch(e){$('err').textContent=e.message}}
 if(!modal.open)modal.showModal()
}
const fold=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const compact=t=>fold(t).replace(/[^a-z0-9]/g,'')
const clean=t=>fold(t).replace(/(\d+)\s+(\d)\b(?=\s|$)/g,'$1/$2').replace(/(\d+)\s*[-x/]\s*(\d+)/g,'$1/$2').replace(/(\d+)\s*(amperes?|amps?|a|metres?|m)\b/g,(_,n,u)=>n+u[0]).replace(/[^a-z0-9/]+/g,' ').split(' ').filter(w=>w&&!['un','une','des','du','le','la','les','pour','de','en','a','et','avec','je','veux','cherche','d','electrique','electriques'].includes(w)).map(w=>w.replace(/s$/,''))
const terms=['prise receptacle outlet duplex tr decora 15a 125v blanche blanc','plaque cache cover decora simple 1 gang blanche blanc visless','switch interrupteur commutateur unipolaire simple blanc','plaque cache cover decora simple 1 gang blanche blanc standard','plaque cover 2 gang double blanche blanc','plaque cover 3 gang triple blanche blanc']
function aliases(p,i){
 let a=terms[i]||''
 if(i>=6&&i<=10)a='fil fils cable romex nmd nmd90 rouleau cuivre loomex southwire '+(i===7||i===10?'jaune':'blanc')
 if(i===11||i===15||i===16)a='cover plaque blanc decora'
 if(i===12)a='switch interrupteur 3 way trois voies blanc'
 if(i===13||i===14)a='prise duplex receptacle outlet tr blanc blanche'
 if(i===17||i===18)a='dimmer gradateur variateur lumiere del led'
 if(i>=19&&i<=21)a='boite box metal metallique abb '+p.ref.replace(/^BC/,'')
 if(i===22)a='breaker disjoncteur 1 pole simple siemens'
 if(p.title.startsWith('Câble'))a+=' fil cable romex nmd nmd90 rouleau cuivre'
 if(p.title.startsWith('Disjoncteur'))a+=' breaker'
 if(p.title.startsWith('Prise'))a+=' receptacle outlet'
 if(p.title.startsWith('Interrupteur'))a+=' switch'
 if(p.title.startsWith('Boîte'))a+=' boite box abb metal metallique'
 if(p.title.startsWith('Gradateur'))a+=' dimmer variateur'
 if(p.title.startsWith('Plaque'))a+=' cover cache'
 if(p.title.includes('cuisinière'))a+=' poele'
 return a
}
function distance(a,b){
 let t=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){let r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(t[j]+1,r[j-1]+1,t[j-1]+(a[i-1]===b[j-1]?0:1));t=r}
 return t[b.length]
}
function rank(query){
 let q=compact(query),tokens=clean(query.replace(/\b(du|des|le|la|un|une|les|de|pour|filage)\b/gi,w=>w.toLowerCase()==='filage'?'fil':' '))
 if(!q)return []
 const exact=all().findIndex(p=>compact(p.ref)===q);if(exact!==-1)return [exact]
 return all().map((p,i)=>{
 let ref=compact(p.ref),words=clean([p.ref,p.title,p.brand,p.unit,aliases(p,i)].join(' '))
 if(ref===q)return [i,999]
 if(q.length>=3&&!query.includes('/')&&!/^\d+[am]$/.test(q)&&ref.includes(q))return [i,500]
 let score=0
 for(let t of tokens){
 if(/^\d+([/]\d+|m|a)?$/.test(t)){
 if(t.includes('/')&&!words.includes(t))return [i,0]
 if(!words.includes(t)&&!words.some(w=>w===t+'a'||w===t+'m')&&(!/^\d+$/.test(t)||!ref.includes(t)))return [i,0]
 score+=10;continue}
 if(words.includes(t))score+=10
 else if(words.some(w=>w.startsWith(t))||ref.includes(t))score+=6
 else if(t.length>=4&&words.some(w=>Math.abs(w.length-t.length)<=2&&distance(w,t)<=(t.length>=7?2:1)))score+=5
 else return [i,0]
 }
 return [i,score]
 }).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
}
function brand(n){
 let i=brands.indexOf(n)
 if(i>=9)return '<span class=merchant><img alt="" src="'+assets[i]+'">'+esc(n)+'</span>'
 return i<0?'<b>'+esc(n)+'</b>':'<img alt="'+esc(n)+'" class="mark b'+i+'" src="'+assets[i]+'">'+(i>=4&&i<=6?'<b>'+esc(n)+'</b>':'')
}
function photo(p){return p.photos.length?'<img loading="lazy" referrerpolicy="no-referrer" src="'+picture(p.photos[0][0])+'" alt="">':icon('shop')}
function dest(){return [state.method,state.where?.label||''].join('|')}
function day(){return clock().iso}
function km(a,b,c,d){let r=Math.PI/180;return 12742*Math.asin(Math.sqrt(Math.sin((a-c)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((b-d)*r/2)**2))}
function near(){
 if(!state.where)return []
 let {lat,lng}=state.where
 return stores.map(s=>[...s,km(lat,lng,s[2],s[3])]).filter(s=>s[7]<=state.radius).sort((a,b)=>a[7]-b[7])
}
function selectMode(m){state.method=m;render();if(!state.where||shipping()&&!state.where.post)locate()}
const ready=()=>state.where&&(!shipping()||state.where.post)
function locate(){
 popup(shipping()?'Adresse de livraison':'Magasins à proximité',`<p>${shipping()?'Entre le code postal complet de la destination au Québec. La confirmation de l’adresse exacte se fait chez le marchand.':'Entre une ville ou un code postal du Québec. Les distances sont approximatives.'}</p><label>${shipping()?'Code postal':'Ville ou code postal'}<input id=place autocomplete=postal-code value="${esc(state.where?.post||(!shipping()&&state.where?.label)||'')}" placeholder="${shipping()?'J1L 2X1':'Sherbrooke ou J1L 2X1'}" list=towns></label><datalist id=towns>${[...new Set(stores.map(s=>s[1]))].map(v=>'<option value="'+esc(v)+'"></option>').join('')}</datalist>${shipping()?'':'<div class=line><button type=button onclick="gps()">'+icon('gps')+' Ma position</button><select id=radius aria-label="Rayon">'+[10,25,40,75,150].map(n=>'<option '+(state.radius===n?'selected':'')+' value="'+n+'">'+n+' km</option>').join('')+'</select></div>'}<small>La localisation est conservée dans ce navigateur. Les liens externes ouvrent le site du marchand.</small>`,()=>{
 let label=$('place').value.trim(),code=label.toUpperCase().replace(/\s/g,''),post='',lat,lng
 if(!label)throw Error('Indique un lieu.')
 if(/^[GHJ]\d[ABCEGHJKLMNPRSTVWXYZ](\d[ABCEGHJKLMNPRSTVWXYZ]\d)?$/.test(code)&&regions[code.slice(0,3)]){
 let r=regions[code.slice(0,3)];lat=r[1];lng=r[2];post=code.length===6?code.slice(0,3)+' '+code.slice(3):'';label=post||code
 }else if(!shipping()){
 if(label==='Ma position'&&state.where?.label===label){lat=state.where.lat;lng=state.where.lng}
 else{let a=stores.filter(s=>fold(s[1])===fold(label));if(a.length){lat=a.reduce((x,s)=>x+s[2],0)/a.length;lng=a.reduce((x,s)=>x+s[3],0)/a.length;label=a[0][1]}
 else{let r=Object.values(regions).find(r=>fold(r[0])===fold(label));if(!r)throw Error('Ville inconnue. Essaie le code postal.');lat=r[1];lng=r[2]}}
 }
 if(shipping()&&!post)throw Error('Code postal québécois complet requis. Vérifie le secteur.')
 if(!shipping())state.radius=+$('radius').value
 state.where={label,lat,lng,post}
 },'Utiliser ce lieu')
}
function gps(){
 if(!navigator.geolocation){$('err').textContent='GPS indisponible. Indique ton code postal.';return}
 $('err').textContent='Recherche de ta position…'
 navigator.geolocation.getCurrentPosition(({coords})=>{if(!modal.open||!$('radius')||shipping())return;state.where={label:'Ma position',lat:+coords.latitude.toFixed(3),lng:+coords.longitude.toFixed(3),post:''};state.radius=+$('radius').value;modal.close();render()},()=>{$('err').textContent='Position indisponible. Indique ta ville ou ton code postal.'},{timeout:9000})
}
const external=(url,label)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ${icon('link')}</a>`
function deliveryRules(n){
 if(zone(n)===false)return 'Hors zone selon tes secteurs'
 if(zone(n)===true)return 'Dans la zone de livraison que tu as saisie'
 if(n==='Lumen')return 'Canada · exclusions régionales possibles'
 if(n==='Maple Electric Supply')return 'Québec · admissibilité à vérifier au panier'
 if(n==='Independent Electric Supply')return 'Service au Québec à vérifier auprès du marchand'
 return 'Vérifier le code postal sur la fiche du marchand'
}
function relevant(p,n){
 let ref=compact(p.ref);return p.title.startsWith('Câble')?p.title+' '+p.unit:ref.length?p.brand+' '+p.ref:p.title
}
function branchFor(n){
 const rows=near().filter(x=>x[0]===n)
 return rows.find(s=>s[4]===state.branch[n])||rows[0]
}
function zone(n){
 const prefixes=state.zones[n]
 if(!shipping()||!prefixes?.length||!state.where?.post)return null
 return prefixes.some(t=>state.where.post.replace(' ','').startsWith(t))
}
function changeBranch(n){
 let list=near().filter(x=>x[0]===n)
 popup(n,'<p>Les distances sont estimées à partir du secteur postal, de la ville ou du GPS.</p><label>Succursale<select id=branch>'+list.map((s,i)=>'<option value="'+i+'" '+(s[4]===branchFor(n)[4]?'selected':'')+'>'+esc(s[4])+' · '+Math.round(s[7])+' km</option>').join('')+'</select></label>',()=>state.branch[n]=list[+$('branch').value][4])
}
function zones(){
 popup('Zones de livraison','<p>Si un marchand te fournit ses secteurs desservis, inscris leurs préfixes ou codes postaux complets, séparés par des virgules. Calibre exclura ses offres en dehors de ces secteurs. Laisse vide si la couverture est inconnue.</p>'+state.vendors.map((n,i)=>'<label>'+esc(n)+'<input id="z'+i+'" placeholder="J1L, J1N, J1H 1A1" value="'+esc((state.zones[n]||[]).join(', '))+'"></label>').join(''),()=>{
 let zones={}
 state.vendors.forEach((n,i)=>{
 let a=$('z'+i).value.toUpperCase().split(/[,;]+/).map(t=>t.replace(/\s/g,'')).filter(Boolean)
 if(a.some(t=>!regions[t.slice(0,3)]||!/^([GHJ]\d[A-Z])(\d[ABCEGHJKLMNPRSTVWXYZ]\d)?$/.test(t)))throw Error('Vérifie les secteurs pour '+n)
 zones[n]=a
 })
 state.zones=zones
 })
}
function context(n,store){return [dest(),state.where?.lat,state.where?.lng,n,shipping()?'':store?.[4]||''].join('|')}
function key(p,n,store){return [context(n,store),p.ref,$('mode').value,day()].join('|')}
function fee(n){return shipping()?state.fees[context(n)]:0}
const quote=(p,n)=>state.private[JSON.stringify([p.ref,n])]
function offers(p,qty=1){
 let list=[]
 for(let n of state.vendors){
 if(state.excluded.includes(n))continue
 let matches=shipping()?[]:near().filter(s=>s[0]===n)
 for(let store of matches.length?matches:[null]){
 let pub=p.offers[n],mine=personal()?quote(p,n):null,k=key(p,n,store),custom=state.manual[k],check=state.checks[k]
 let saved=!personal()&&state.lastPrice?.[JSON.stringify([p.ref,n,store?.[4]||'',state.method])];if(custom==null&&saved&&!pub)custom=saved.amount
 let open=store?opening(store):null,stock=shipping()?null:check?.stock??null,short=stock!=null&&stock<qty
 if(!shipping()&&!store&&brands.includes(n)&&!mine&&!custom&&!check&&!personal())continue
 if(!shipping()&&!store&&brands.includes(n)&&!mine)pub=null
 let price=custom??mine??pub?.[0],variant=!!pub?.[2],confirmed=check?.ok==='yes'&&check.qty>=qty&&check.price===price
 let inactive=!!(shipping()&&p.unavailable?.[n])||!!open?.closed||short||zone(n)===false||check?.ok==='no'
 let url=pub?.[1]||p.photos.find(x=>x[2]===n)?.[1]||sites[brands.indexOf(n)]
 let terms=encodeURIComponent(relevant(p,n))
 if(!pub&&['Guillevin','Franklin Empire','Westburne','Lumen','Maple Electric Supply','Independent Electric Supply'].includes(n))url='https://www.google.ca/search?q='+encodeURIComponent('site:'+sites[brands.indexOf(n)].split('/')[2]+' "'+p.ref+'" '+p.brand+' prix')
 if(!pub&&brands.indexOf(n)>=9)url=sites[brands.indexOf(n)]+'/search?q='+terms
 if(!pub&&n==='Home Depot')url='https://www.homedepot.ca/search?q='+terms
 if(!pub&&n==='RONA')url='https://www.rona.ca/fr/recherche?query='+terms
 if(!pub&&n==='Canac')url='https://www.canac.ca/fr/catalogsearch/result/?q='+terms
 let status=inactive?'Indisponible':confirmed?(shipping()?'Livraison confirmée par toi':'Cueillette confirmée par toi'):(shipping()?'Livraison à vérifier':'Stock du jour à vérifier')
 list.push({id:store?n+'|'+store[4]:n,n,stock,short,when:check?.when,open,price,savedOn:state.manual[k]==null&&custom?saved?.date:null,variant,confirmed,inactive,store,status,url,pub,mine,custom})
 }
 }
 return list.sort((a,b)=>Number(b.price!=null)-Number(a.price!=null)||(a.price??Infinity)-(b.price??Infinity))
}
function setTab(v){
 if(!v&&!orders)return switchScreen(false)
 orders=v;showBasket()
}
function render(){
 save();$('compare').classList.toggle('active',!orders);$('orders').classList.toggle('active',orders);$('work').hidden=false
 $('ship').classList.toggle('on',shipping());$('pick').classList.toggle('on',!shipping());$('fees').hidden=!shipping()
 $('loc').innerHTML=icon('pin')+esc(ready()?state.where.label+(shipping()?'':' · '+state.radius+' km'):shipping()?'Code postal requis':'Choisir un lieu')
 $('pageTitle').textContent='Comparer les prix'
 $('logistics').hidden=false
 $('mode').hidden=false;recentSearches()
 const p=chosen>=0?all()[chosen]:null
 productHeader(p)
 if(p)productBoard(p)
 else $('summary').innerHTML=''
 results();showBasket()
}
function results(){drawResults()}
$('query').oninput=beginSearch
$('query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(displayed.length===1)selectMatch(0);else lookup()}}
function choose(i,line=-1){
 remember();editing=line;draft=line<0?1:state.materials[line].qty;notice=""
 clearTimeout(delay);requestID++;pending=0;chosen=i;$('query').value='';$('query').blur();orders=false;render();if(!modal.open&&Object.keys(all()[i].offers).length)lookup(true)
 $('productHeader').scrollIntoView({block:'start',behavior:'instant'})
}
function enterPrice(){
 if(!ready()){locate();return}
 popup('Saisir un prix','<label>Fournisseur<select id=manualStore>'+offerList.map((o,i)=>'<option value="'+i+'">'+esc(o.n+(o.store?' · '+o.store[4]:''))+'</option>').join('')+'</select></label>',()=>{
  verify(Number($('manualStore').value));return false
 },'Continuer')
}
function gallery(){
 let p=all()[chosen]
 popup(p.title,`<p>${esc(p.ref)} · ${esc(p.unit)}</p><div class=gallery>${p.photos.map(([pic,url,n,t])=>`<a href="${esc(url)}" target=_blank rel=noopener><img src="${picture(pic)}" alt="${esc(n)}">${esc(n)} ${icon('link')}<small>${esc(t)}</small></a>`).join('')||'Article personnel sans photo'}</div>`)
}
function verify(j){
 const p=all()[chosen],o=offerList[j],n=o.n,k=key(p,n,o.store),q=draft,old=state.checks[k]
 popup(n,`<p>${esc(p.title)} · ${q} × ${esc(p.unit)}<br>${shipping()?'Livraison à ':'Cueillette aujourd’hui à '}${esc(state.where.label)} ${o.store?' · '+esc(o.store[4]):''}</p>
 ${o.url?external(o.url,'Fiche du marchand'):''}<p>Ces renseignements sont facultatifs.</p>
 ${stockForm(p,o,old)}
 <label>Disponibilité pour cette quantité<select id=availability><option value=maybe>À vérifier</option><option value=yes>J’ai confirmé ${shipping()?'la livraison à cette adresse':'le ramassage aujourd’hui'}</option><option value=no>Indisponible à ce lieu</option></select></label>
 <label>Prix par ${esc(p.unit)} en $ CA<input id=manual inputmode=decimal placeholder="${o.price?fmt(o.price):'Prix à saisir'}" value="${fmt(o.custom??o.mine)}"></label>
 ${personal()?'<small>Ce tarif personnel remplace le prix public pour cette référence. Laisse vide pour utiliser le prix public.</small>':''}
 ${shipping()?'<label>Frais pour toute la commande chez ce fournisseur<input id=freight inputmode=decimal placeholder="Inconnus" value="'+fmt(fee(n))+'"></label>':''}
`,()=>{
 let val=$('manual').value.trim(),amount=val===fmt(o.custom??o.mine)?(o.custom??o.mine):price(val),ok=$('availability').value,delivery=shipping()?num($('freight').value):0
 let stock=shipping()||!$('stock').value.trim()?null:num($('stock').value,true)
 if(ok==='yes'&&stock!=null&&stock<q)throw Error('La quantité disponible est inférieure à la demande.')
 if(ok==='yes'&&o.store&&opening(o.store).closed)throw Error('Cette succursale est fermée pour la journée.')
 if(k!==key(p,n,o.store))throw Error('La date a changé. Ferme la fiche et recommence la vérification.')
 if(ok==='yes'&&zone(n)===false)throw Error('Le lieu est hors de tes zones de livraison. Corrige les secteurs dans Fournisseurs.')
 if(ok==='yes'&&!(amount||o.pub?.[0]))throw Error('Indique le prix confirmé.')
 if(ok==='yes'&&delivery==null)throw Error('Indique les frais confirmés, même si le montant est zéro.')
 if(shipping())state.fees[context(n)]=delivery

 if(personal()){state.private[JSON.stringify([p.ref,n])]=amount??null;delete state.manual[k]}else {
 state.manual[k]=amount??null
 state.lastPrice??={}
 const id=JSON.stringify([p.ref,n,o.store?.[4]||'',state.method])
 if(!amount)delete state.lastPrice[id]
 else if(!o.savedOn||amount!==o.custom)state.lastPrice[id]={amount,date:day()}
 }
 state.checks[k]={ok,stock,when:stock===old?.stock?old?.when:clock().time,qty:q,price:amount??o.pub?.[0]}
 })
 $('availability').value=old?.ok==='no'?'no':o.confirmed?'yes':'maybe'
}
function suppliers(){
 popup('Fournisseurs',`<button type=button onclick="zones()">Zones de livraison</button><p>Choisis les marchands à comparer. ${shipping()?'Frais fixes en $ par commande pour ce lieu. Laisse vide si inconnus.':'En cueillette, le rayon choisi filtre les succursales répertoriées.'}</p>`+state.vendors.map((n,i)=>`<div class="line vendorLine"><label class=toggle><input type=checkbox id="v${i}" ${state.excluded.includes(n)?'':'checked'}>${esc(n)}</label>${shipping()&&ready()?'<input class=freight id="f'+i+'" aria-label="Livraison '+esc(n)+'" placeholder="Frais" value="'+fmt(fee(n))+'">':''}</div>`).join('')+'<label>Ajouter un fournisseur ou une quincaillerie locale<input id=newVendor maxlength=60 placeholder="Nom et succursale"></label><small>Un fournisseur ajouté est disponible dans les deux modes. Ouvre ensuite la fiche d’un article pour saisir son prix et sa disponibilité.</small>',()=>{
 let name=$('newVendor').value.trim(),hidden=state.vendors.filter((n,i)=>!$('v'+i).checked),charges=state.vendors.map((n,i)=>$('f'+i)?num($('f'+i).value):undefined)
 if(name&&state.vendors.some(n=>fold(n)===fold(name)))throw Error('Ce fournisseur est déjà dans la liste.')
 if(hidden.length===state.vendors.length&&!name)throw Error('Choisis au moins un fournisseur.')
 if(name&&state.vendors.length>=24)throw Error('Maximum de 24 fournisseurs par comparaison.')
 charges.forEach((a,i)=>{if(a!==undefined)state.fees[context(state.vendors[i])]=a})
 state.excluded=hidden;if(name)state.vendors.push(name)
 })
}
function custom(){
 popup('Nouvel article','<label>Référence commune<input id=newCode required maxlength=50></label><label>Nom du produit<input id=newTitle required maxlength=100 value="'+esc($('query').value)+'"></label><label>Format<input id=newUnit value="unité" required maxlength=40></label><label>Marque<input id=newBrand maxlength=40></label><p>Cet article sera ajouté à la recherche. Renseigne ensuite les prix des fournisseurs.</p>',()=>{
 let ref=$('newCode').value.trim(),title=$('newTitle').value.trim(),unit=$('newUnit').value.trim()
 if(!compact(ref)||!title||!unit||all().some(p=>compact(p.ref)===compact(ref))||ref in Object.prototype)throw Error('Vérifie la référence unique et les champs requis.')
 state.extra.push({ref,title,unit,brand:$('newBrand').value.trim(),photos:[],offers:{}})
 editing=-1;draft=1;chosen=all().length-1;$('query').value='';$('mode').value='real'
 })
}
const columns=['Référence','Description','Format','Quantité']
function putRows(rows,vendors,legacy=false){
 let next=JSON.parse(JSON.stringify(state)),seen=new Set()
 for(let name of vendors)if(!next.vendors.includes(name))next.vendors.push(name)
 if(next.vendors.length>24)throw Error('Limite de 24 fournisseurs.')
 for(let [ref,title,unit,q,...values] of rows){
 let code=compact(ref)
 if(!code||!title||!unit||seen.has(code)||ref in Object.prototype)throw Error('Référence vide ou dupliquée, description ou format manquant.')
 seen.add(code)
 let p=[...products,...next.extra].find(p=>compact(p.ref)===code)
 if(p&&fold(p.unit)!==fold(unit))throw Error('Format incompatible pour '+ref+' · '+p.unit+' attendu.')
 if(!p){p={ref,title,unit,brand:'',offers:{},photos:[]};next.extra.push(p)}
 if(q!=='')next.cart[p.ref]=num(q,true)
 values.forEach((v,i)=>{if(v!==''&&v!=null){
 let value=legacy?v:Number(v.replace(/[ $\u00a0\u202f]/g,'').replace(',','.'))*100
 if(!Number.isFinite(value)||value<=0||value>99999999)throw Error('Prix invalide pour '+ref)
 next.private[JSON.stringify([p.ref,vendors[i]])]=Math.round(value*100)/100
 }})
 }
 Object.assign(state,next)
}
$('mode').onchange=()=>{render()}
if(!get('calibre4')){
 let previous=get('vp1catalog')
 if(previous?.rows)for(let [code,,,qty] of previous.rows)if(products.some(p=>p.ref===code)&&qty>0)state.cart[code]=qty
 let old=get('vp1real')
 if(old?.rows?.length)try{putRows(old.rows,brands.slice(0,4),true)}catch{}
}
initMaterials()
render()
initSearch()

let tick=clock()
function updateTime(){
 let current=clock()
 if(modal.open||document.activeElement?.classList?.contains('qty'))return
 if(tick.minutes!==current.minutes||tick.iso!==current.iso){tick=current;render()}
}
setInterval(updateTime,15000)
document.addEventListener('visibilitychange',updateTime)
modal.addEventListener('close',()=>{updateTime();if(chosen>=0&&!orders)productBoard(all()[chosen])})
