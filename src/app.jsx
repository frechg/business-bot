import React,{useEffect,useState,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {ArrowRight,ChevronRight,Check,Camera,Palette,Store,ShoppingBag,Mail,Copy,RotateCcw,X,ExternalLink,Ellipsis,Globe,Clock,Package,Plus,Send,BookOpen,CheckCircle2,Sparkle} from 'lucide-react'
import QR from 'qrcode'
import {products,sizes} from './catalog.js'
import {frame} from './store.js'
import './style.css'
import {CustomerShop} from './studio.jsx'
import {Workspace} from './workspace.jsx'
const id=location.pathname.match(/^\/shop\/([a-f0-9-]+)/)?.[1]
const boutique=location.pathname.match(/^\/boutique\/([a-f0-9-]{36})$/)?.[1]
const endpoint=boutique?'/api/boutique/'+boutique:id?'/api/shop/'+id:'/api/run'
async function get(data){const r=await fetch(endpoint,data?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}:{});const d=await r.json();if(!r.ok)throw Error(d.error||'Please try again.');return d}
function Sheet({title,close,children,wide=false}){
 const ref=useRef();useEffect(()=>{let el=ref.current;el.showModal();return()=>el.close()},[])
 return <dialog ref={ref} className={wide?'wide':''} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="sheet"><div className="bar"><strong>{title}</strong><button className="icon" aria-label="Close" onClick={close}><X/></button></div>{children}</div></dialog>
}
function Site({html,closed,select}){
 const ref=useRef();useEffect(()=>{function receive(e){if(e.source===ref.current?.contentWindow&&products.some(p=>p.id===e.data?.product))select(e.data.product)}window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)},[select])
 const doc=React.useMemo(()=>frame(html,closed,location.origin),[html,closed])
 return <iframe ref={ref} title="Marlow storefront" sandbox="allow-scripts" srcDoc={doc}/>
}
function Buyer({s,refresh}){
 const [pick,set]=useState(''),[name,N]=useState(''),[size,S]=useState('M'),[done,D]=useState(false),[err,E]=useState(''),[busy,B]=useState(false)
 let p=products.find(x=>x.id===pick)
 return <div className="buyer"><div className="banner">{s.closed?'Commissions full · ':''}Demo shop · No payment or shipment</div><Site html={s.html} closed={s.closed} select={x=>{if(!s.closed&&s.photos.includes(x)){set(x);E('')}}}/>
 {p&&<Sheet title={done?'Order received':'Your sweater'} close={()=>{set('');D(false)}}><div className="pad"><img className="thumb" src={'/'+p.id+'.jpg'}/><h2>{done?'Thank you, '+name+'!':p.name+' · $'+p.price}</h2><p>{p.color} · Made to order {done?'· Size '+size:''}</p>{done?<><p>Your demo order is in the maker’s queue. No payment was taken and nothing will ship.</p><button className="primary" onClick={()=>set('')}>Back to shop</button></>:<form onSubmit={async e=>{e.preventDefault();B(true);try{await get({product:pick,name,size});D(true);refresh()}catch(ex){E(ex.message);refresh()}finally{B(false)}}}><label>Size<select value={size} onChange={e=>S(e.target.value)}>{sizes.map(z=><option key={z}>{z}</option>)}</select></label><label>First name or nickname<input required maxLength="32" value={name} onChange={e=>N(e.target.value)}/></label><small>Visible to the demo owner. No payment or shipment.</small>{err&&<p role="alert">{err}</p>}<button className="primary" disabled={busy||s.closed}>Place demo order</button></form>}</div></Sheet>}</div>
}
function Row({icon:Icon,title,sub,on,done,delay=0,img}){let Tag=on?'button':'div';return <Tag className="row enter" style={{'--delay':delay+'ms'}} onClick={on}>{img?<img src={img}/>:<span className={'tile '+(done?'done':'')}><Icon/></span>}<span className="label"><b>{title}</b><small>{sub}</small></span>{on?<ChevronRight/>:done?<Check/>:null}</Tag>}
function Brand(){return <div className="brand"><div>Marlow</div><small>HAND KNIT TO ORDER</small><div className="palette">{['#fbf1dd','#c67a54','#6a3432','#302725'].map(c=><i key={c} style={{background:c}}/>)}</div></div>}
function Share({url}){const [qr,Q]=useState(''),[copied,C]=useState(false);useEffect(()=>{QR.toDataURL(url,{margin:1,width:224}).then(Q)},[url]);return <div className="pad center"><h2>Your shop is open</h2><p>Invite someone to place a demo order. Leave Work open to see it arrive.</p>{qr&&<img width="196" src={qr} alt="Shop QR code"/>}{/localhost|127\.0\.0\.1/.test(url)&&<p>Local preview. Open this link in another tab on this computer. For phone testing, use a hosted URL.</p>}<input aria-label="Shop address" readOnly value={url} onFocus={e=>e.target.select()}/><button className="primary" onClick={async()=>{try{await navigator.clipboard.writeText(url);C(true)}catch{document.querySelector('[aria-label="Shop address"]').select()}}}><Copy/>{copied?'Copied':'Copy shop link'}</button><a className="secondary" href={url} target="_blank" rel="noreferrer">Visit shop <ExternalLink/></a></div>}
function Brief(){return <><div className="hero"><img src="/coast.jpg" alt="A cream sweater on the coast"/><span>Made to order</span></div><div className="eyebrow">Your business brief</div><h1>A little knitwear studio</h1><p className="intro">Sell the sweaters you love to make. Start with one order at a time and aim for an extra $500 a month.</p><section className="terms"><Row icon={Clock} title="At your pace" sub="Ten hours a week. One open commission."/><Row icon={Camera} title="Your part" sub="Design, knit, photograph and pack each piece."/><Row icon={Sparkle} title="Claude’s part" sub="Set up the shop, promote it and look after customers."/><Row icon={CheckCircle2} title="Your call" sub="Approve the brand, launch and any spending."/></section></>}
function Owner({s,update,refresh}){
 const [panel,P]=useState(''),[ids,I]=useState(['cream','rust']),[busy,B]=useState(false),[err,E]=useState(''),[note,N]=useState(''),[ready,R]=useState(false)
 const lock=useRef(false),close=()=>P(''),url=location.origin+'/shop/'+s.id
 const {started,brand,photos,site,live,order}=s,photo=!!photos.length
 const stale=s.pending&&Date.now()-s.pending>100000
 useEffect(()=>{if(!started){R(false);return}const t=setTimeout(()=>R(true),Math.max(0,started+1800-Date.now()));return()=>clearTimeout(t)},[started])
 useEffect(()=>{if(order&&panel==='share')close()},[order])
 async function act(action,data={},next=''){
 if(lock.current)return
 lock.current=true;B(true);E('')
 try{const v=await get({action,version:s.version,...data});update(v);P(next);N('');if(action==='reset'){I(['cream','rust']);window.scrollTo(0,0)}if(action==='start')window.scrollTo(0,0)}
 catch(e){E(e.message);refresh()}finally{lock.current=false;B(false)}
 }
 useEffect(()=>{if(brand&&photo&&!site&&!s.pending&&!s.error&&!err&&!busy&&ready)act('generate')},[brand,photo,site,s.pending,s.error,err,busy,ready])
 const generating=!!s.pending&&!stale
 const p=products.find(x=>x.id===order?.product)
 const title=order?'Your first sale!':live?'Open for orders':site?'Ready to open':brand&&photo?'Making your shop':'Let’s open your studio'
 const desc=order?'Emma':live?'One commission is available. New orders will appear here.':site?'Take a look at your shop and launch post. You decide when to open.':brand&&photo?'Putting your collection and launch materials together.':'While your shop takes shape, here’s where you come in.'
 const issue=(err||s.error||stale)?<div className="error" role="alert">{err||s.error||'Generation was interrupted.'}{brand&&photo&&!live&&<><button className="secondary" onClick={()=>act('generate')}>Retry generation</button><button className="secondary" onClick={()=>act('sample')}>Use sample design</button></>}</div>:null
 return <main className="app"><header className="bar top"><span className="logo" aria-hidden="true"><i>✳</i></span><button className="icon" aria-label="Demo settings" onClick={()=>P('settings')}><Ellipsis/></button></header>
 {!started?<div className="enter"><Brief/><div className="sticky"><button className="primary" disabled={busy} onClick={()=>act('start')}>{busy?'Starting…':'Start my business'} <ArrowRight/></button><small>Demo · Nothing is published until you approve.</small></div></div>:
 <div className="work" key={s.id}><div className="eyebrow"><button onClick={()=>P('brief')}>{brand?'Marlow Knitwear':'Knitwear studio'} <ChevronRight/></button></div>
 <div aria-live="polite" key={title} className="enter"><h1>{title}</h1><p className="intro">{order?'You have an order from '+order.name+'. Your one knitting slot is now full.':desc}</p></div>
 {(!site&&!live||order)&&<h3>For you</h3>}
 {order?<article className="order enter"><img src={'/'+p.id+'.jpg'}/><div><div className="eyebrow">Order 001 · Size {order.size}</div><h2>Knit a {p.color} sweater for {order.name}</h2><small>{p.name} · ${p.price} · Demo order</small></div></article>:!site?<section className="box"><Row icon={Camera} done={photo} title={photo?'Photos added':'Add sweater photos'} sub={photo?photos.length+' selected':'Choose the pieces you want to sell'} on={photo?null:()=>P('photos')} delay={110}/>{ready&&<Row icon={Palette} done={brand} title={brand?'Brand approved':'Review your brand'} sub={brand?'Marlow Knitwear':'A name, wordmark and palette are ready'} on={brand?null:()=>P('brand')}/>}</section>:null}
 {site&&<article className="shopcard enter"><img src="/coast.jpg"/><div><span className="eyebrow">{live?(order?'Commissions full':'Shop live'):'Shop preview'}</span><h2>Marlow Knitwear</h2>{live?<><a className="secondary" href={url} target="_blank" rel="noreferrer">Visit shop <ExternalLink/></a>{!order&&<button className="primary" onClick={()=>P('share')}>Share your shop</button>}</>:<button className="primary" onClick={()=>P('review')}>Review and launch</button>}</div></article>}
 <h3>{order?'Handled for you':live?'Your studio':'Claude’s work'}</h3>
 <section className="box quiet">{order&&<Row icon={CheckCircle2} done title="Closed commissions" sub="I closed the shop to new orders so you can keep to one sweater at a time."/>}
 {!ready&&<Row icon={Palette} title="Preparing your brand" sub="Putting a visual direction together" delay={180}/>}
 <Row icon={Store} title={live?'Published your shop':site?'Built your shop':generating?'Designing your storefront':'Setting up your storefront'} sub={site?s.source:generating?'Writing the page and arranging your pieces':!brand&&!photo?'Waiting for your brand and photos':!brand?'Waiting for brand approval':!photo?'Waiting for your photos':'Preparing the collection'} done={!!site} delay={250}/>
 <Row icon={Send} title={site?'Launch post drafted':'Preparing your launch'} sub={site?'Ready to read · Nothing sent':brand?'Using the approved Marlow identity':'Copy will follow your brand direction'} on={site?()=>P('post'):null} delay={390}/>
 {order&&s.reply&&<Row icon={Mail} title="Rush request reviewed" sub="Reply drafted · Nothing sent" on={()=>P('reply')}/>}</section>
 {order&&!s.reply&&<button className="secondary" disabled={busy} onClick={()=>act('inquiry',{},'reply')}>{busy?'Preparing reply…':'Simulate a rush inquiry'}</button>}
 {generating&&<p className="status">Generating the shop. Keep this tab open.</p>}
 <footer>{s.mode==='Sample'?'Sample shop · Simulated setup':'Claude enabled · Setup time compressed'} · Demo orders only</footer></div>}
 {!panel&&issue}
 {panel&&<Sheet wide={panel==='review'} close={close} title={({brief:'Business brief',settings:'Demo settings',brand:'Your brand',photos:'Your collection',review:'Review your shop',share:'Share Marlow',post:'Launch post',reply:'Customer inquiry'})[panel]}>
 {panel==='brief'&&<div className="pad"><Brief/></div>}
 {panel==='settings'&&<div className="pad"><p>Generation · {s.mode}</p><p>The workflow and setup timing are scripted. The shop link and demo orders work across sessions on this server. No ads, messages or payments are sent.</p>{started&&<button className="secondary" onClick={()=>P('brief')}><BookOpen/>View brief</button>}<button className="secondary" onClick={()=>{if(!s.workspace||confirm('This also leaves your current Work plan and chats. Start fresh?'))act('reset')}}><RotateCcw/>Start a fresh demo</button></div>}
 {panel==='photos'&&<div className="pad"><h2>What would you like to sell?</h2><p>Choose from these sample photos for your first collection.</p><div className="photos">{products.map(x=><button key={x.id} aria-pressed={ids.includes(x.id)} onClick={()=>I(ids.includes(x.id)?ids.filter(v=>v!==x.id):[...ids,x.id])}><img src={'/'+x.id+'.jpg'}/><b>{ids.includes(x.id)?<Check/>:<Plus/>}{x.name}</b><small>{x.color} · ${x.price}</small></button>)}</div><button className="primary" disabled={!ids.length||busy} onClick={()=>act('photos',{ids})}>Use selected photos</button></div>}
 {panel==='brand'&&<div className="pad"><Brand/><h2>Marlow Knitwear</h2><p>A quiet serif wordmark and colors drawn from wool, clay and the coast. This direction will carry through to your shop and launch post.</p><button className="primary" disabled={busy} onClick={()=>act('brand')}>Approve brand</button></div>}
 {panel==='share'&&<Share url={url}/>}
 {panel==='post'&&<div className="pad"><p>{site.campaign}</p></div>}
 {panel==='reply'&&<div className="pad"><p>“Could you rush another sweater for Friday?”</p><h3>{s.replySource} · Unsent</h3><p>{s.reply}</p></div>}
 {panel==='review'&&<><Site html={site.html} closed={false} select={()=>N('Preview only. Ordering opens at launch.')}/><div className="pad"><small>{s.source} · Scroll inside the preview</small>{note&&<p role="status">{note}</p>}<h3>Launch post · Draft only</h3><p>{site.campaign}</p>{s.mode==='Sample'?<button className="secondary" disabled={busy} onClick={()=>act('sample',{tone:site.campaign.startsWith('I opened')?'classic':'personal'},'review')}>Try another sample design</button>:<form onSubmit={e=>{e.preventDefault();act('generate',{feedback:e.target.feedback.value},'review')}}><label>Ask Claude for a change<input name="feedback" required maxLength="450" placeholder="Make it feel more personal"/></label><button className="secondary" disabled={busy||generating}>{busy||generating?'Updating…':'Revise shop and post'}</button></form>}<button className="primary" disabled={busy||generating} onClick={()=>act('publish',{},'share')}>Launch my shop</button><small>Publishes a shareable demo page. No ads or payments.</small></div></>}
 {issue}</Sheet>}</main>
}
function App(){
 const [s,set]=useState(null),[error,E]=useState('');const epoch=useRef(0)
 function update(v){epoch.current++;set(old=>old?.id===v.id&&old.version>v.version?old:v)}
 async function refresh(){const n=epoch.current;try{let v=await get();if(n===epoch.current){set(v);E('')}}catch(e){E(e.message)}}
 useEffect(()=>{refresh();let t=setInterval(refresh,1800);window.addEventListener('focus',refresh);return()=>{clearInterval(t);window.removeEventListener('focus',refresh)}},[])
 return !s?<p className="pad">{error||'Opening the studio…'}</p>:boutique?<CustomerShop shop={s} send={get} refresh={refresh}/>:id?<Buyer s={s} refresh={refresh}/>:location.pathname==="/studio"?<><a className="returnLink" href="/">← Back to Work · Separate Marlow demo</a><Owner s={s} update={update} refresh={refresh}/></>:<Workspace s={s} send={get} update={update} refresh={refresh}/>
}
createRoot(document.getElementById('app')).render(<App/>)
