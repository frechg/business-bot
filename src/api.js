import {receive,storefront,currentLaunchCopy} from './launch.js'
import {actions,runReady,workspace} from './planning.js'
import {products,sizes,brief,prompt} from './catalog.js'
import {clean,sample} from './store.js'
const json=(obj,status=200,headers={})=>Response.json(obj,{status,headers:{'cache-control':'no-store',...headers}})
const fail=(s,m)=>json({error:m},s)
const fresh=()=>({id:crypto.randomUUID(),started:false,brand:false,photos:[],live:false,order:null,version:0})
// Bound the whole incoming payload, leaving room for text alongside a compressed photo.
export const maxRequestLength=1024*1024
export function modelMode(env){return env.ANTHROPIC_API_KEY?'API':env.localClaude?'Local Claude':'Sample'}
async function ask(env,input,image,schema,timeout=85000){
 if(image){if(typeof image!=='string'||image.length>550000||!/^[A-Za-z0-9+/]+=*$/.test(image))throw Error("Invalid image");input=[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:image}},{type:"text",text:input}]}
 let raw
 if(env.ANTHROPIC_API_KEY){
 const body={
   model:env.ANTHROPIC_MODEL||'claude-sonnet-4-6',
   max_tokens:16000,
   messages:[{role:'user',content:input}]
 }
 if(schema)body.output_config={format:{type:'json_schema',schema}}
 // Only repeat the model request, never the owner's action. Share one deadline.
 const signal=AbortSignal.timeout(timeout)
 const send=()=>fetch('https://api.anthropic.com/v1/messages',{
   method:'POST',
   headers:{'x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},
   body:JSON.stringify(body),signal
 })
 let r=await send()
 if([429,500,502,503,504,529].includes(r.status)){
   const delay=Number(r.headers.get('retry-after')??(r.status===429?10:1))
   if(delay>=0 && delay<=15){
     await r.body?.cancel()
     await new Promise(resolve=>setTimeout(resolve,delay*1000))
     r=await send()
   }
 }
 if(!r.ok)throw Object.assign(Error('Claude request failed'),{status:r.status})
 let result=await r.json()
 // Never save partial JSON. Ask once for a complete, more compact response
 // within the original deadline, without replaying any business action.
 if(result.stop_reason==='max_tokens'){
   body.system='Your previous answer exceeded the output budget. Return a complete response in the requested format. Use concise wording, preserve decisions and required facts, and omit repetition.'
   r=await send()
   if(!r.ok)throw Object.assign(Error('Claude request failed'),{status:r.status})
   result=await r.json()
 }
 if(result.stop_reason==='max_tokens')throw Object.assign(Error('Incomplete response'),{code:'truncated'})
 raw=result.content.filter(x=>x.type==='text').map(x=>x.text).join('')
 }else if(env.localClaude)raw=await env.localClaude(input)
 else throw Error('No model configured')
 return JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1))
}
export async function api(req,env){
 const db=env.DB,url=new URL(req.url),path=url.pathname
 const token=req.headers.get('cookie')?.match(/(?:^|; *)owner=([a-f0-9-]{36})(?:;|$)/)?.[1]
 const post=req.method==='POST'
 if(!post&&req.method!=='GET')return fail(405,'Method')
 if(post&&(req.headers.get('origin')&&new URL(req.headers.get('origin')).host!==url.host||!req.headers.get('content-type')?.startsWith('application/json')))return fail(403,'Invalid request')
 let data={}
 if(post){let raw=await req.text();if(raw.length>maxRequestLength)return fail(413,'Too long');try{data=JSON.parse(raw)}catch{return fail(400,'Invalid input')}}
 await db.prepare('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY,owner TEXT UNIQUE,version INTEGER,state TEXT)').run()
 const boutique=path.match(/^\/api\/boutique\/([a-f0-9-]{36})$/)
 if(boutique){
   const row=await db.prepare("SELECT state FROM runs WHERE json_extract(state,'$.workspace.shopKey')=?").bind(boutique[1]).first()
   if(!row)return fail(404,'Shop unavailable')
   const s=JSON.parse(row.state),w=s.workspace
   if(!w.journey||!w.live)return fail(404,'Shop not open')
   if(!post)return json(storefront(w))
   if(!receive(w,data))return fail(409,'Check the order or refresh to see availability.')
   const v=s.version++
   const result=await db.prepare('UPDATE runs SET state=?,version=? WHERE id=? AND version=?').bind(JSON.stringify(s),s.version,s.id,v).run()
   if(!result.meta.changes)return fail(409,'Availability changed. Refresh and try again.')
   void runReady(db,s.id,(...args)=>ask(env,...args)).catch(()=>console.warn('Confirmation interrupted'))
   return json({ok:true})
 }
 const shop=path.match(/^\/api\/shop\/([a-f0-9-]+)$/)
 if(!shop&&path!=='/api/run')return fail(404,'Missing')
 const row=await db.prepare(shop?'SELECT state FROM runs WHERE id=?':'SELECT state FROM runs WHERE owner=?').bind(shop?shop[1]:token||'').first()
 const view=({savedPlans=[],...s})=>shop?{photos:s.photos,html:s.site.html,closed:!!s.order}:{...s,workspace:currentLaunchCopy(s.workspace),mode:modelMode(env),savedPlans:savedPlans.map(w=>({title:w.brief.title,count:w.tasks.length}))}
 if(!shop&&(!row||data.action==='reset')){
 if(post&&data.action!=='reset')return fail(409,'Refresh your demo.')
 const secret=crypto.randomUUID(),s=fresh()
 await db.prepare('INSERT INTO runs VALUES(?,?,?,?)').bind(s.id,secret,0,JSON.stringify(s)).run()
 return json(view(s),200,{'set-cookie':'owner='+secret+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800'+(url.protocol==='https:'?'; Secure':'')})
 }
 if(!row)return fail(404,'Shop unavailable')
 const s=JSON.parse(row.state)
 if(shop&&!s.live)return fail(404,'This shop is not open yet.')
 if(!post)return json(view(s))
 const conflict=()=>fail(409,shop?'Commissions are full.':'The business changed. Please refresh.')
 const save=async()=>{const v=s.version++;let result=await db.prepare('UPDATE runs SET state=?,version=? WHERE id=? AND version=?').bind(JSON.stringify(s),s.version,s.id,v).run();return result.meta.changes===1}
 if(shop){
 if(s.order)return conflict()
 let name=typeof data.name==='string'?data.name.trim():''
 if(!name||name.length>120||!sizes.includes(data.size)||!s.photos.includes(data.product))return fail(400,'Choose a sweater, size and first name.')
 s.order={name,size:data.size,product:data.product}
 return await save()?json({ok:true}):conflict()
 }
 if(data.version!==s.version)return conflict()
 const a=data.action
 if(actions.includes(a))return workspace({db,s,data,ask:(...args)=>ask(env,...args),sample:modelMode(env)==='Sample',save,view,fail,json})
 if(a==='start'&&!s.started)s.started=Date.now()
 else if(a==='brand'&&s.started&&!s.brand)s.brand=true
 else if(a==='photos'&&s.started&&!s.photos.length&&Array.isArray(data.ids)&&data.ids.length&&data.ids.length<=2&&data.ids.every(id=>products.some(p=>p.id===id)))s.photos=[...new Set(data.ids)]
 else if(a==='publish'&&s.site&&!s.live)s.live=true
 else if(a==='sample'&&s.brand&&s.photos.length&&!s.live){s.site=sample(s.photos,data.tone);s.source='Sample design';delete s.error;delete s.pending}
 else if(a==='inquiry'&&s.order&&!s.reply){
 s.reply='Thanks for asking! My one knitting slot is full, so I can’t promise a rush order. Would you like a note when I reopen?';s.replySource='Sample reply'
 if(modelMode(env)!=='Sample')try{const result=await ask(env,'Return JSON {"reply":"short customer reply"}. '+brief+' My only slot is taken. Someone asks “Can you rush a second sweater for Friday?” Decline the rush order warmly. No promises, no private details.');if(typeof result.reply==='string'&&result.reply.trim()){s.reply=result.reply;s.replySource='Claude draft'}}catch{}
 }
 else if(a==='generate'&&s.brand&&s.photos.length&&!s.live){
 if(s.pending&&Date.now()-s.pending<100000)return conflict()
 const feedback=String(data.feedback||'')
 s.pending=Date.now();delete s.error
 if(!await save())return conflict()
 try{
 if(modelMode(env)==='Sample'){s.site=sample(s.photos,feedback?'personal':'classic');s.source='Sample design'}
 else{
 const result=await ask(env,prompt(s.photos,feedback,s.site?.html))
 if(typeof result.campaign!=='string')throw Error('Missing campaign')
 s.site={html:clean(result.html,s.photos),campaign:result.campaign};s.source='Generated by Claude'
 }
 }catch(e){s.error=e.message.startsWith('Claude API returned')?e.message:'Generation unavailable. Retry or use the sample design.'}
 delete s.pending
 }else return fail(400,'That step is unavailable.')
 return await save()?json(view(s)):conflict()
}
