import {test} from 'node:test'
import assert from 'node:assert/strict'
import {openBot,blocked,link} from './post.mjs'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const path=join(mkdtempSync(join(tmpdir(),'post-test-')),'db')
let bot=openBot(path)
const msg=(text,id=1,type='private')=>bot.handle({message:{chat:{type,id},text}})
test('filtr',()=>{
 for(const s of ['18+','p.o.r.n.o','казино','1xbet','Xristianlikni qabul qiling','Христианликка ўтинг','join our church','🔞'])assert.ok(blocked(s),s)
 for(const s of ['Islom haqida kanalga qo‘shiling','Dinlar tarixi va xristianlik','Tabrikora botiga keling'])assert.ok(!blocked(s),s)
})
test('manzillar',()=>{
 for(const s of ['https://t.me/tester?foo','https://t.me.evil/foo','@x','https://example.org','t.me/share'])assert.equal(link(s),null)
 assert.equal(link('@tabrikora_bot'),'https://t.me/tabrikora_bot')
})
test('jim turish va qayta boshlash',()=>{
 assert.deepEqual(msg('Salom',3,'group'),[])
 assert.deepEqual(msg('18+'),[])
 msg('Salom');assert.deepEqual(msg('@casinoUz'),[])
 msg('Salom');msg('@tabrikora_bot');assert.deepEqual(msg('porno'),[])
 assert.match(msg('Yangi')[0][1].text,/havola/)
 msg('/cancel')
})
test('mustaqil suhbatlar, saqlash va ulashish',()=>{
 msg('/start');msg('Birinchi');msg('Ikkinchi',2);msg('@tabrikora_bot')
 bot.ack(123);bot.close();bot=openBot(path);assert.equal(bot.offset(),123)
 const [[,post],[,share]]=msg('Kirish')
 assert.equal(post.text,'Birinchi\n\n⚡ @PostBezaBot orqali tayyorlandi')
 assert.equal(post.reply_markup.inline_keyboard[0][0].url,'https://t.me/tabrikora_bot')
 const query=share.reply_markup.inline_keyboard[0][0].switch_inline_query_chosen_chat.query
 const inline=id=>bot.handle({inline_query:{id:'a',from:{id},query}})[0][1].results
 assert.equal(inline(2).length,0);assert.equal(inline(1)[0].input_message_content.message_text,post.text)
 msg('@kanalim',2);assert.equal(msg('Ko‘rish',2)[0][1].text.split('\n')[0],'Ikkinchi')
 bot.sweep();bot.close()
})
test('1000 mahalliy suhbat',()=>{
 bot=openBot(':memory:',false)
 for(let j=1;j<=1000;j++){msg('Salom '+j,j);msg('@tabrikora_bot',j);assert.equal(msg('Kirish',j)[0][1].text.split('\n')[0],'Salom '+j)}
 bot.close()
})

import {settings} from './config.mjs'
test('env filtrlari va limitlari',()=>{
 const cfg=settings({BLOCK_ADULT:'false',BLOCK_SCAM:'0',BLOCK_MISSIONARY:'false',BLOCK_WORDS:'spam123, yomon reklama',MESSAGES_PER_SECOND:'10',POLL_BATCH:'7',INLINE_SHARE:'false',DRAFT_HOURS:'2',POST_DAYS:'3'})
 assert.equal(cfg.gap,100);assert.equal(cfg.batch,7)
 assert.equal(cfg.draftMs,7200000);assert.equal(cfg.postMs,259200000)
 assert.equal(blocked('18+ casino join our church',cfg),false)
 assert.throws(()=>settings({BLOCK_ADULT:'abc'}))
 assert.throws(()=>settings({POLL_BATCH:'0'}))
 bot=openBot(':memory:',true,cfg)
 assert.deepEqual(msg('SPAM123'),[])
 assert.deepEqual(msg('Yomon reklama'),[])
 msg('Salom');msg('@tabrikora_bot');assert.equal(msg('Kirish').length,1)
 bot.close()
})

import {reason,canRetry} from './network.mjs'
test('network diagnostics and safe retries',()=>{
 const err={message:'private URL',cause:{code:'UND_ERR_CONNECT_TIMEOUT'}}
 assert.equal(reason(err),'UND_ERR_CONNECT_TIMEOUT')
 assert.ok(canRetry(err))
 assert.ok(canRetry({cause:{code:'EAI_AGAIN'}}))
 assert.ok(!canRetry({name:'TimeoutError'}))
 assert.ok(!canRetry({cause:{code:'ECONNRESET'}}))
 assert.equal(reason({message:'private URL',name:'SyntaxError'}),'SyntaxError')
 assert.equal(reason({code:'https://private'}),'UnknownError')
})

test('rasm, imzo, ulashish va filtr',()=>{
 bot=openBot(':memory:',true,settings(),'PostBezaBot')
 const pic=caption=>bot.handle({message:{chat:{id:1,type:'private'},photo:[{file_id:'small'},{file_id:'large'}],caption}})
 assert.match(msg('/start')[0][1].text,/rasm/)
 assert.match(pic()[0][1].text,/matn/)
 assert.match(msg('a'.repeat(1024))[0][1].text,/belgigacha/)
 msg('Sarlavha');msg('@kanalim')
 const [[method,p],[,share]]=msg('Ko‘rish')
 assert.equal(method,'sendPhoto');assert.equal(p.photo,'large')
 assert.equal(p.caption,'Sarlavha\n\n⚡ @PostBezaBot orqali tayyorlandi')
 const query=share.reply_markup.inline_keyboard[0][0].switch_inline_query_chosen_chat.query
 const item=bot.handle({inline_query:{id:'abc',query,from:{id:1}}})[0][1].results[0]
 assert.equal(item.type,'photo');assert.equal(item.caption,p.caption)
 assert.equal(item.photo_file_id,p.photo);assert.deepEqual(item.reply_markup,p.reply_markup)
 assert.deepEqual(pic('18+'),[])
 assert.match(pic('Yangilik')[0][1].text,/havola/)
 msg('/new');pic();msg('/skip');msg('Oddiy');msg('@kanalim')
 assert.equal(msg('Bosish')[0][0],'sendMessage')
 bot.close()
})

test('Doimiy menyu va yangi post',()=>{
 bot=openBot(':memory:',false)
 const menu=msg('/start')[0][1].reply_markup
 assert.equal(menu.is_persistent,true)
 const button=menu.keyboard[0][0].text
 assert.equal(button,'📝 Post tayyorlash')
 msg('Eski matn');msg('@kanalim')
 assert.match(msg(button)[0][1].text,/rasm/)
 msg('/skip');msg('Yangi matn');msg('@kanalim')
 const post=msg('Kirish')[0][1]
 assert.match(post.text,/^Yangi matn/)
 assert.equal(post.reply_markup.inline_keyboard[0][0].text,'Kirish')
 assert.match(msg(button)[0][1].text,/rasm/)
 bot.close()
})
