const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),money=n=>Number.isFinite(n)?(n/100).toLocaleString('fr-CA',{style:'currency',currency:'CAD'}):'—',fmt=n=>n==null?'':(n/100).toFixed(Number.isInteger(n)?2:4).replace('.',',')
const paths={truck:'M2 6h12v11H8M4 17H2V6m12 4h4l4 4v3h-2m-6 0h2M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',up:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',down:'M12 3v13m-5-5 5 5 5-5M3 15v5h18v-5',pen:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'}
const icon=k=>'<svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
function num(v,q=false){v=String(v).trim().replace(/[ $\u00a0\u202f]/g,'').replace(',','.');if(!v&&!q)return null;if(!(q?/^\d{1,6}$/:/^\d{1,6}(\.\d{1,2})?$/).test(v))throw Error('Quantité entière ou prix à deux décimales attendu (maximum 999 999).');return Math.round(+v*(q?1:100))}
function price(v){let a=num(v);if(a===0)throw Error('Laisse le prix vide si aucune offre n’est disponible.');return a}
function csv(list,file){let str=list.map(row=>row.map(v=>'"'+String(v).replace(/^([=+@-])/,"'$1").replaceAll('"','""')+'"').join(';')).join('\r\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+str],{type:'text/csv;charset=utf-8'}));a.download=file+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
function parse(s){
s=s.trim();let line=s.split(/\r?\n/)[0],sep=line.includes('\t')?'\t':line.includes(';')?';':',',q=false,f='',a=[],out=[]
for(let i=0;i<=s.length;i++){let c=s[i]??'\n';if(c==='"'){if(q&&s[i+1]==='"'){f+='"';i++}else q=!q}
else if(!q&&(c===sep||c==='\n')){a.push(f.trim());f='';if(c==='\n'){if(a.some(Boolean))out.push(a);a=[]}}else f+=c}
if(q||out.length<2)throw Error('Vérifie le fichier et sa ligne d’en-tête.');return out}
