const connectErrors = new Set(['EAI_AGAIN','ENOTFOUND','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH','UND_ERR_CONNECT_TIMEOUT'])
export function reason(err){
 const code=err.cause?.code ?? err.cause?.errors?.[0]?.code ?? err.code ?? err.name
 return /^[A-Za-z0-9_]{1,48}$/.test(String(code)) ? String(code) : 'UnknownError'
}
export function canRetry(err){
 return connectErrors.has(reason(err)) || (err.code>=500 && err.code<=599)
}
