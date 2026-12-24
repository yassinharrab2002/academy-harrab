// Navigation only: authorization is still enforced at every destination.
const privatePages=new Set([
 '/learn','/account','/admin','/dashboard','/notifications','/achievements',
 '/help','/settings','/admin/overview','/admin/analytics','/admin/certificates',
 '/study','/exams','/roadmap','/portfolio','/library','/reference','/certificates'
])
const returnPages=new Set(['/','/courses','/about',...privatePages])
const paramsByPage={'/reference':['id'],'/library':['q']}
const fallback='/dashboard'
export const isPrivatePage=path=>privatePages.has(path)

// Only recognized, same-host browser pages can be used as a destination.
// Never return to endpoints, credentials, auth forms, callback or logout URLs.
export function safeReturnPath(value,origin){
 if(typeof value!=='string'||value.length>1500||!/^\/(?!\/)/.test(value)||/[\x00-\x1f\x7f\\]/.test(value))return null
 try{
  const u=new URL(value,origin)
  if(u.origin!==origin||u.username||u.password||!returnPages.has(u.pathname)||u.pathname!==value.split(/[?#]/,1)[0])return null
  const allowed=new Set(['lang',...(Object.hasOwn(paramsByPage,u.pathname)?paramsByPage[u.pathname]:[])])
  const search=new URLSearchParams()
  for(const [key,val] of u.searchParams){
   if(!allowed.has(key)||search.has(key)||/[\x00-\x1f\x7f]/.test(val))continue
   if(key==='lang'&&!['ar','en'].includes(val))continue
   if(key==='id'&&!/^[0-9]{1,4}$/.test(val))continue
   if(key==='q'&&val.length>200)continue
   search.set(key,val)
  }
  const query=search.toString(),hash=/^#[A-Za-z0-9_-]{1,100}$/.test(u.hash)?u.hash:''
  return u.pathname+(query?'?'+query:'')+hash
 }catch{return null}
}
export function returnDestination(req,withReferrer=false){
 const url=new URL(req.url),explicit=url.searchParams.getAll('next')
 if(explicit.length)return explicit.length===1?(safeReturnPath(explicit[0],url.origin)||fallback):fallback
 if(withReferrer){
  try{
   const ref=new URL(req.headers.get('referer')||'')
   if(ref.origin===url.origin&&!ref.username&&!ref.password){
    return safeReturnPath(ref.pathname+ref.search+ref.hash,url.origin)||fallback
   }
  }catch{}
 }
 return fallback
}
export function authPath(kind,next,lang){
 const q=new URLSearchParams({next})
 if(['ar','en'].includes(lang))q.set('lang',lang)
 return '/'+kind+'?'+q.toString()
}
export function loginLocation(req){
 const url=new URL(req.url)
 return authPath('login',safeReturnPath(url.pathname+url.search,url.origin)||fallback,url.searchParams.get('lang'))
}
