export function settings(env={}){
 function flag(k){
  const v=(env[k]??'true').trim().toLowerCase()
  if(!['true','false','1','0'].includes(v))throw Error(k+' uchun true yoki false kiriting')
  return v==='true'||v==='1'
 }
 function num(k,d,min,max){
  const v=Number(env[k]??d)
  if(!Number.isInteger(v)||v<min||v>max)throw Error(k+' uchun '+min+' dan '+max+' gacha butun son kiriting')
  return v
 }
 return {
  adult:flag('BLOCK_ADULT'),scam:flag('BLOCK_SCAM'),religion:flag('BLOCK_MISSIONARY'),
  inline:flag('INLINE_SHARE'),
  words:(env.BLOCK_WORDS??'').normalize('NFKC').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean),
  gap:Math.ceil(1000/num('MESSAGES_PER_SECOND',24,1,30)),
  batch:num('POLL_BATCH',50,1,100),
  draftMs:num('DRAFT_HOURS',24,1,8760)*3600000,
  postMs:num('POST_DAYS',30,1,3650)*86400000
 }
}
