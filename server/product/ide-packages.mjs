import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
// Audited release-lock assets from Pyodide 314.0.8. Wheels retain upstream license
// metadata. No arbitrary package URLs, remote installs or external runtime requests.
export const packageChoices=Object.freeze(['packaging','python-dateutil','attrs','pytz']);
export const packageAssets=Object.freeze({
 'packaging-26.1-py3-none-any.whl':'565acbbea54da30348b6d68b6a54373e6f777987db9f1db6966b4b3a5060d303',
 'six-1.17.0-py2.py3-none-any.whl':'228c50f73aa7addf2c2ccf2979c256802a59ab69cad8152b31b9443cc8140f42',
 'python_dateutil-2.9.0.post0-py2.py3-none-any.whl':'9b13365edf9c188f570baf9c540bbb3029ada2a2dacb9694b3659941693ee9e5',
 'attrs-26.1.0-py3-none-any.whl':'0506ebb8e46c83017941a7239eecb2f74420d332cf1f341bddc43a217ab0bb66',
 'pytz-2026.1.post1-py2.py3-none-any.whl':'b8249d6450146e0b61e6d710dc02ebb35a904796c4c2f97fe87d4ac5872db36a'
});
const buffers=new Map();
export async function servePackageAsset(name,method){
 if(!Object.hasOwn(packageAssets,name))return null;
 if(!['GET','HEAD'].includes(method))return new Response('',{status:405});
 try{
  let bytes=buffers.get(name);if(!bytes){bytes=await readFile(new URL('./wheels/'+name,import.meta.url));if(bytes.length>1048576||createHash('sha256').update(bytes).digest('hex')!==packageAssets[name])throw Error('Package digest mismatch');buffers.set(name,bytes)}
  return new Response(method==='HEAD'?null:bytes,{headers:{'Content-Type':'application/zip','Content-Length':String(bytes.length),'Access-Control-Allow-Origin':'*','Cross-Origin-Resource-Policy':'cross-origin','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('',{status:503})}
}
