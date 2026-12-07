import {parse,serialize} from 'parse5'
import {products} from './catalog.js'
import seed from './seed.json' with {type:'json'}
const tags=new Set('html head body title style main header footer section article aside div span p h1 h2 h3 h4 em strong small b i br hr ul ol li dl dt dd figure figcaption img button blockquote address nav text'.split(' '))
// Generated code is data. Keep presentation only. Embed it in a unique-origin
// sandbox. Only the host's small, nonce-authorized selection bridge can run.
export function clean(html,ids){
 if(typeof html!=='string'||html.length>65000)throw Error('Invalid site')
 const doc=parse(html), found=new Set()
 function visit(n){
 n.childNodes=(n.childNodes||[]).filter(c=>{
 if(c.nodeName==='#text')return true
 if(!tags.has(c.tagName))return false
 c.attrs=c.attrs.filter(a=>['class','style','id','alt','lang','aria-label','data-order','width','height'].includes(a.name)||(a.name==='src'&&/^\/(coast|cream|rust)\.jpg$/.test(a.value)))
 if(c.tagName==='button'){let id=c.attrs.find(a=>a.name==='data-order')?.value;if(!ids.includes(id))return false;found.add(id)}
 visit(c);return true
 })
 }visit(doc)
 if(ids.some(x=>!found.has(x)))throw Error('Missing product controls')
 return serialize(doc)
}
export function sample(ids,tone='classic'){
 if(ids.length===2&&tone==='classic'&&seed.html)return {html:clean(seed.html,ids),campaign:seed.campaign}
 let personal=tone==='personal'
 return {campaign:personal?'I opened my little knitwear studio today. I make each sweater myself, one order at a time.':'Introducing Marlow. Small runs of hand-knit sweaters, made one at a time.',
 html:clean(`<style>*{box-sizing:border-box}body{margin:0;background:#fcfaf6;color:#382c26;text-align:center;font-family:Georgia}header{font-size:36px;padding:19px;letter-spacing:-2px}section{position:relative}img{width:100%;display:block;object-fit:cover}section img{height:clamp(300px,55vh,600px)}h1{position:absolute;bottom:0;color:white;text-shadow:0 1px 17px #332516;font-weight:400;font-size:clamp(36px,6vw,82px);width:100%;letter-spacing:-.04em}p{line-height:1.6;padding:15px 28px}main{display:flex;gap:16px;justify-content:center;max-width:980px;margin:auto;padding:0 16px 50px}article{flex:1;max-width:500px}h2{font-weight:400;margin-bottom:6px}button{display:block;background:#412b25;color:white;border:none;padding:14px;margin:16px auto;width:100%;cursor:pointer;font-size:15px}</style><header>Marlow</header><section><img src="/coast.jpg" alt="Hand knit sweater by the sea"><h1>${personal?'From my hands to yours':'The first collection'}</h1></section><p>${personal?'I knit every piece myself. When you order, yours is the only sweater on my needles.':'Hand knit to order, one sweater at a time.'}</p><main>${products.filter(p=>ids.includes(p.id)).map(p=>`<article><img src="/${p.id}.jpg" alt="${p.color} sweater"><h2>${p.name}</h2>${p.color} · $${p.price}<button data-order="${p.id}">Choose size</button></article>`).join('')}</main>`,ids)}
}
export function frame(html,closed,origin){
 const nonce=crypto.randomUUID()
 const meta=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${origin}; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1">`
 const script=`<script nonce="${nonce}">for(const b of document.querySelectorAll('button[data-order]')){if(${!!closed}){b.disabled=true;b.textContent='Commissions full'}else b.onclick=()=>parent.postMessage({product:b.dataset.order},'*')}<\/script>`
 return '<!doctype html>'+html.replace('<head>','<head>'+meta).replace('</body>',script+'</body>')
}
