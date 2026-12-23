const drawerEl=$('drawer')
drawerEl.addEventListener('cancel',e=>{e.preventDefault();setTab(false)})
drawerEl.addEventListener('click',e=>{if(e.target===drawerEl&&e.clientX<drawerEl.getBoundingClientRect().left)setTab(false)})
function remember(){
 const q=$('query').value.trim()
 if(q.length>=2)state.recent=[q,...(state.recent||[]).filter(t=>fold(t)!==fold(q))].slice(0,4)
}
function recentSearches(){
 const home=chosen<0&&!$('query').value
 $('desk').classList.toggle('home',home)
 $('recent').innerHTML=home&&state.recent?.length?'<span>Récentes</span>'+state.recent.map((q,i)=>'<button onclick="repeatQuery('+i+')">'+esc(q)+'</button>').join('')+'<button aria-label="Effacer les recherches récentes" onclick="state.recent=[];save();recentSearches()">'+icon('close')+'</button>':''
}
function repeatQuery(i){$('query').value=state.recent[i];beginSearch()}
function pulseAdded(){
 $('orders').classList.add('pulse')
 setTimeout(()=>{$('orders').classList.remove('pulse')
 for(const b of document.querySelectorAll('.selectPrice.added')){
 b.innerHTML=icon('plus')+'<span>Ajouter</span>';b.disabled=false;b.classList.remove('added')
 }},800)
}
const stopKey=x=>JSON.stringify([x.n,x.method,x.place])
// A full plan only uses the same model and the selected fulfilment context.
function alternatives(x){
 const p=all().find(p=>p.ref===x.ref)
 if(!p||!x.n||x.method==='ship'&&(!shipping()||x.place!==(state.where?.post||''))||x.method==='pick'&&shipping())return []
 const prev=[$('mode').value,draft,offerList]
 try{
  $('mode').value=x.channel||'catalog';draft=x.qty
  const rows=productQuotes(p),out=[]
  for(const r of rows){
   if(p.unavailable?.[r.n]||zone(r.n)===false)continue
   if(x.variant?r.other!==x.description:!!r.other)continue
   for(const o of r.options||[null]){
    if(o?.inactive)continue
    const item=makeLine(p,o?{...r,price:o.price,store:o.store,url:o.url}:r,o,x.qty)
    if(x.method==='pick'&&item.method!=='pick'||x.method==='web'&&item.method==='ship')continue
    out.push(item)
   }
  }
  return out.sort((a,b)=>lineCost(a)-lineCost(b)||Number(b.n===x.n)-Number(a.n===x.n))
 }finally{[$('mode').value,draft,offerList]=prev}
}
function optionsFor(rows,priceOnly=false){
 if(!rows.length||rows.some(r=>!r.length))return [null,null,null]
 function plan(lines){
  return {lines,count:new Set(lines.map(stopKey)).size,cost:lines.reduce((t,x)=>t+lineCost(x),0)}
 }
 const cheap=plan(rows.map(r=>r[0]))
 if(priceOnly)return [cheap]
 let few=cheap,one=null
 for(const k of new Set(rows[0].map(stopKey))){
  const lines=rows.map(r=>r.find(x=>stopKey(x)===k))
  if(lines.every(Boolean)){const a=plan(lines);if(!one||a.cost<one.cost)one=a}
 }
 if(one)return [cheap,one,one]
 // Search store covers, branching only on a still-uncovered product.
 const seen=new Set()
 function visit(keys){
  if(keys.size>few.count||seen.size>=5000)return
  const id=JSON.stringify([...keys].sort())
  if(seen.has(id))return
  seen.add(id)
  const lines=rows.map(r=>r.find(x=>keys.has(stopKey(x))))
  const missing=rows.filter((_,i)=>!lines[i]).sort((a,b)=>a.length-b.length)[0]
  if(!missing){
   const a=plan(lines)
   if(a.count<few.count||a.count===few.count&&a.cost<few.cost)few=a
  }else if(keys.size<few.count)for(const x of missing)visit(new Set([...keys,stopKey(x)]))
 }
 if(cheap.count>2&&!one)visit(new Set())
 return [cheap,few,one]
}
const titles=['Meilleur prix trouvé','Moins de fournisseurs','Tout au même endroit']
function plans(){
 const rows=state.materials.map(alternatives)
 if(state.materials.some(x=>x.method==='ship')&&state.materials.some(x=>x.method!=='ship'))return [null,null,null]
 const local=rows.map(r=>r.filter(x=>x.method!=='web'&&x.place))
 const cheap=optionsFor(rows,true)[0]
 const [,few,one]=optionsFor(local)
 return [cheap,few,one]
}
function planHTML(){
 const base=totals().goods,ps=plans()
 const saving=ps[0]?base-ps[0].cost:0
 return '<section class="card optimizer"><h2>Optimiser mes achats</h2>'+(saving>0?'<p class=potential>Jusqu’à '+money(saving)+' de moins sur le matériel</p>':saving<0?'<p>Ton total enregistré est inférieur de '+money(-saving)+' au meilleur prix trouvé.</p>':'')+ps.map((p,i)=>'<button '+(!p?'disabled':'onclick="previewPlan('+i+')"')+'><span>'+(!i||shipping()?titles[i]:i===1?'Moins de déplacements':titles[i])+'<small>'+(p?(p.count===1?esc(p.lines[0].n):p.count+' points d’achat'):'Aucune combinaison complète')+'</small></span>'+(p?'<b>'+money(p.cost)+'</b>'+icon('next'):'')+'</button>').join('')+'<small>Même référence ou variante, avant taxes et livraison. Utilise le même mode de réception pour toute la liste. Les deux dernières options exigent une succursale ou une destination. Vérifie le stock avant de partir.</small></section>'
}
function previewPlan(i){
 const p=plans()[i]
 if(!p)return
 const before=totals().goods,diff=before-p.cost
 popup(i===1&&!shipping()?'Moins de déplacements':titles[i],p.lines.map(x=>'<p><b>'+x.qty+' × '+esc(x.title)+'</b><br>'+esc(x.n)+' · '+money(lineCost(x))+'<small>'+esc(x.place||'Web')+' · '+esc(warning(x))+'</small></p>').join('')+'<h2>'+money(p.cost)+' avant frais et taxes</h2><p>'+(!diff?'Même coût de matériel':money(Math.abs(diff))+(diff>0?' de moins':' de plus'))+' par rapport à ta liste.</p>',()=>{
 state.materials=p.lines;notice='Liste mise à jour'
 },'Appliquer à ma liste')
}
