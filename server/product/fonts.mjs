import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {Readable} from 'node:stream';
const prefix='/academy-fonts/v1/';
const paths=Object.freeze({
 'inter.woff2':'@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
 'plex-arabic-400.woff2':'@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2',
 'plex-arabic-600.woff2':'@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2',
 'plex-arabic-700.woff2':'@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-700-normal.woff2',
 'jetbrains.woff2':'@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'
});
export function fontFile(path){if(!path.startsWith(prefix))return null;const name=path.slice(prefix.length);return Object.hasOwn(paths,name)?paths[name]:null}
export async function serveFont(path,method){
 if(!path.startsWith('/academy-fonts/'))return null;
 if(!['GET','HEAD'].includes(method))return new Response('',{status:405});
 const file=fontFile(path);if(!file)return new Response('',{status:404});
 const location=new URL('../../node_modules/'+file,import.meta.url);
 try{const info=await stat(location);if(!info.isFile()||info.size<1||info.size>256*1024)return new Response('',{status:503});return new Response(method==='HEAD'?null:Readable.toWeb(createReadStream(location)),{headers:{'content-type':'font/woff2','content-length':String(info.size),'cache-control':'public,max-age=31536000,immutable','x-content-type-options':'nosniff'}})}catch{return new Response('',{status:503})}
}
