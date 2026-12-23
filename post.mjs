import {settings} from './config.mjs'
const defaults=settings()
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'

const letters = Object.fromEntries([... 'абвгдеёжзийклмнопрстуфхцчшщыэюяёўқғҳ'].map((c,i)=>[c,'a b v g d e yo j z i y k l m n o p r s t u f x ts ch sh sh i e yu ya yo o q g h'.split(' ')[i]]))
const adult = /18(?:\s*\+|\s*plus)|🔞|porn|xxx|onlyfans|yalang.?och|intim.?xizmat|erotik|sex.?chat|jinsiy.?xizmat|seks.?video|kattalar.?uchun|escort|eskort|nud[eе]s|hentai|порно|секс|эротик|интим/i
const scam = /1xbet|mostbet|melbet|uzum.?bet|kazino|casino|qimor|betting|stavka.?tik|pul(?:ni|ingizni)?.{0,18}(?:ikki|2).?baravar|kafolatlangan.?daromad|narkotik|kokain|героин|казино|наркотик/i
const other = /xristian|hristian|nasroniy|masihiy|christian|church|cherkov|injil|bible|isomasih|jesus|i[is]sus|budd|hindui|induizm|yahudiy|jewish|katolik|pravoslav|protestant|krishna|иегов|христ|церков|будд|иудаизм/i
const recruit = /qo.?shil|qabul.?qil|o.?ting|o.?tish|keling|chaqir|targ.?ib|da.?vat|iymon.?keltir|ergash|sajda|ibodat|join|convert|follow|become|прими|вступ|приход|обрати|переход|присоедин/i
export function blocked(input,cfg=defaults){
  const raw=input.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu,'')
  const latin=raw.replace(/[а-яёўқғҳ]/g,c=>letters[c]??'')
  const forms=[raw,latin, ...[raw,latin].map(s=>s.replace(/[^\p{L}\d+]/gu,''))]
  return forms.some(s=>cfg.words.some(word=>s.includes(word))||cfg.adult&&adult.test(s)||cfg.scam&&scam.test(s)||cfg.religion&&/missionerlik|missionary|миссионер/.test(s)) ||
    (cfg.religion&&forms.some(s=>other.test(s)) && forms.some(s=>recruit.test(s)))
}
export function link(s){
  const m=/^(?:@|(?:https?:\/\/)?t\.me\/)([a-z][a-z0-9_]{4,31})\/?$/i.exec(s)
  if(!m||/^(share|proxy|socks|login|addstickers|joinchat|confirmphone|invoice|boost|giftcode|contact|addlist|resolve|iv|addemoji|addtheme|setlanguage|telegram|instantview)$/i.test(m[1]))return null
  return 'https://t.me/'+m[1]
}
const newPostButton='📝 Post tayyorlash'
const menu={keyboard:[[{text:newPostButton}]],resize_keyboard:true,is_persistent:true,one_time_keyboard:false}
const prompts=['Post matnini yuboring ✍️','Kanal yoki bot havolasini yuboring. Masalan, @tabrikora_bot','Tugma nomini yozing. Masalan, «Botga kirish»']
const keyboard=(url,label)=>({inline_keyboard:[[{text:label,url}]]})
const preview={is_disabled:true}
export function openBot(path,inline=true,cfg=defaults,username='PostBezaBot'){
 const footer='\n\n⚡ @'+username+' orqali tayyorlandi'
 const db=new DatabaseSync(path)
 db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; CREATE TABLE IF NOT EXISTS draft(uid INTEGER PRIMARY KEY,body TEXT,url TEXT,ts INTEGER); CREATE TABLE IF NOT EXISTS post(id TEXT PRIMARY KEY,uid INTEGER,body TEXT,url TEXT,label TEXT,ts INTEGER); CREATE INDEX IF NOT EXISTS age ON post(ts); CREATE TABLE IF NOT EXISTS cursor(n INTEGER PRIMARY KEY)')
 const q=s=>db.prepare(s)
 for(const table of ['draft','post']){
  if(!q('PRAGMA table_info('+table+')').all().some(c=>c.name==='photo'))db.exec('ALTER TABLE '+table+' ADD COLUMN photo TEXT')
 }
 const get=q('SELECT * FROM draft WHERE uid=?'),clear=q('DELETE FROM draft WHERE uid=?'),save=q('INSERT OR REPLACE INTO draft(uid,body,url,ts,photo) VALUES(?,?,?,?,?)')
 const add=q('INSERT INTO post(id,uid,body,url,label,ts,photo) VALUES(?,?,?,?,?,?,?)'),find=q('SELECT * FROM post WHERE id=? AND uid=? AND ts>?')
 const {draftMs,postMs}=cfg
 function sweep(){db.prepare('DELETE FROM draft WHERE ts<?').run(Date.now()-draftMs);db.prepare('DELETE FROM post WHERE ts<?').run(Date.now()-postMs)}
 function handle(update){
  const iq=update.inline_query,now=Date.now()
  if(iq && (!inline || !cfg.inline))return []
  if(iq){
    const p=find.get(iq.query.trim(),iq.from.id,now-postMs)
    const results=[]
    if(p&&!blocked([p.body,p.url,p.label].join(' '),cfg)){
      const base={id:p.id,title:'Postni yuborish',description:p.body.slice(0,90),reply_markup:keyboard(p.url,p.label)}
      if(p.photo)results.push({...base,type:'photo',photo_file_id:p.photo,caption:p.body+footer})
      else results.push({...base,type:'article',input_message_content:{message_text:p.body.length+footer.length<=4096?p.body+footer:p.body,link_preview_options:preview}})
    }
    return [['answerInlineQuery',{inline_query_id:iq.id,is_personal:true,cache_time:0,results}]]
  }
  const m=update.message
  if(!m||m.chat.type!=='private'||m.from?.is_bot)return []
  const uid=m.chat.id,s=(m.text??m.caption??'').trim(),photo=m.photo?.at(-1)?.file_id,out=[]
  const say=(text,reply_markup=menu)=>out.push(['sendMessage',{chat_id:uid,text,link_preview_options:preview,reply_markup}])
  if(!s&&!photo)return []
  if(m.text&&(s===newPostButton||/^\/(start|new|cancel)(@\w+)?$/i.test(s))){clear.run(uid);say(s.startsWith('/cancel')?'Bekor qilindi. Yangi post uchun «Post tayyorlash» tugmasini bosing.':'🖼 Avval post uchun rasm yuboring. Rasmsiz davom etish uchun /skip ni bosing.');return out}
  let p=get.get(uid)
  if(p&&p.ts<now-draftMs){clear.run(uid);p=null}
  if(blocked([p?.body,p?.url,s].filter(Boolean).join(' '),cfg)){clear.run(uid);return []}
  if(m.text==='/skip'&&!p?.body){clear.run(uid);say(prompts[0]);return out}
  if(photo){
    if(m.media_group_id){say('Bitta rasm yuboring.');return out}
    save.run(uid,null,null,now,photo)
    if(!s){say(prompts[0]);return out}
    p=get.get(uid)
  }
  if(!p?.body){
    const limit=(p?.photo?1024:4096)-footer.length
    if(s.length>limit||/(?:https?:|www\.|t\.me\/|@\w{4,}|[\w-]+\.[a-z]{2,}\b)/i.test(s)||(m.entities??m.caption_entities)?.some(z=>['text_link','url','mention'].includes(z.type)))say('Matnni havolasiz, '+limit+' belgigacha yuboring.')
    else {save.run(uid,s,null,now,p?.photo??null);say(prompts[1])}
  }else if(!p.url){
    const url=link(s)
    if(!url)say('Ochiq Telegram manzilini yuboring. Masalan, https://t.me/tabrikora_bot')
    else {save.run(uid,p.body,url,now,p.photo);say(prompts[2])}
  }else if(s.length>48||/[\r\n]|https?:|t\.me\/|@\w/i.test(s))say('Tugma nomini bir qatorda, 48 belgigacha yozing.')
  else{
    const id=randomUUID()
    if(inline && cfg.inline)add.run(id,uid,p.body,p.url,s,now,p.photo)
    clear.run(uid)
    const text=p.body+footer
    const reply_markup=keyboard(p.url,s)
    if(p.photo)out.push(['sendPhoto',{chat_id:uid,photo:p.photo,caption:text,reply_markup}])
    else say(text,reply_markup)
    if(inline && cfg.inline)say('Post tayyor. Ulashish uchun chatni tanlang, so‘ng postni bosing. Yangi post uchun «Post tayyorlash» tugmasini bosing.',{inline_keyboard:[[{text:'Ulashish ↗',switch_inline_query_chosen_chat:{query:id,allow_user_chats:true,allow_group_chats:true,allow_channel_chats:true}}]]})
  }
  return out
 }
 return {handle,sweep,close:()=>db.close(),offset:()=>q('SELECT n FROM cursor').get()?.n,ack:n=>db.exec('DELETE FROM cursor; INSERT INTO cursor VALUES('+Number(n)+')')}
}

