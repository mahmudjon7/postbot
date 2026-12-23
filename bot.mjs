import {reason,canRetry} from './network.mjs'
import {settings} from './config.mjs'
const cfg=settings(process.env)
import {openBot} from './post.mjs'
import {setTimeout as sleep} from 'node:timers/promises'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const token=process.env.BOT_TOKEN
if(!token){console.error('BOT_TOKEN kerak. README.md faylini o‘qing.');process.exit(1)}
async function api(method,data={}){
 const res=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(method==='getUpdates'?45000:25000)})
 const body=await res.json()
 if(!body.ok)throw Object.assign(new Error(method),{code:body.error_code,wait:body.parameters?.retry_after})
 return body.result
}
let me
try{me=await api('getMe')}catch(err){console.error('getMe',reason(err));process.exit(1)}
mkdirSync('data',{recursive:true})
const bot=openBot('data/post.sqlite',cfg.inline && !!me.supports_inline_queries,cfg,me.username)
bot.sweep()
setInterval(()=>bot.sweep(),3600000).unref()
console.log('@'+me.username,'inline',cfg.inline && !!me.supports_inline_queries)
let next=0,stop=false
process.on('SIGTERM',()=>stop=true)
process.on('SIGINT',()=>stop=true)
async function send([method,data]){
 for(let i=0;i<3;i++){
  if(method==='sendMessage'||method==='sendPhoto'){
   const slot=Math.max(next,Date.now());next=slot+cfg.gap
   if(slot>Date.now())await sleep(slot-Date.now())
  }
  try{await api(method,data);return}
  catch(err){
   if(err.code===429){next=Math.max(next,Date.now()+1000*(err.wait||2));await sleep(1000*(err.wait||2));continue}
   console.error(method,reason(err),'attempt',i+1)
   if(canRetry(err) && i<2){await sleep(500*2**i);continue}
   return
  }
 }
 console.error('Telegram javob bermadi',method)
}
let backoff=500
while(!stop){
 try{
  const list=await api('getUpdates',{offset:bot.offset(),timeout:25,limit:cfg.batch,allowed_updates:['message','inline_query']})
  backoff=500
  if(!list.length)continue
  const chains=new Map()
  for(const update of list){
   const uid=update.message?.chat.id??update.inline_query?.from.id
   const replies=bot.handle(update)
   chains.set(uid,(chains.get(uid)||Promise.resolve()).then(async()=>{for(const item of replies)await send(item)}))
  }
  await Promise.all(chains.values())
  bot.ack(list.at(-1).update_id+1)
 }catch(err){
  console.error('Polling',reason(err))
  if([409,401].includes(err.code)){process.exitCode=1;break}
  await sleep(err.wait?err.wait*1000:backoff);backoff=Math.min(backoff*2,15000)
 }
}
bot.close()
