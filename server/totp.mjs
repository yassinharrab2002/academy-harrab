import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function base32(bytes){
 let bits=0,value=0,out=''
 for(const byte of bytes){value=(value<<8)|byte;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5}}
 if(bits)out+=alphabet[(value<<(5-bits))&31]
 return out
}
export function newSecret(){return randomBytes(20).toString('hex')}
export function codeAt(secret,step,digits=6){
 if(!/^[a-f0-9]{40}$/.test(secret)||!Number.isSafeInteger(step)||step<0)throw Error('Invalid TOTP input')
 const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step))
 const mac=createHmac('sha1',Buffer.from(secret,'hex')).update(counter).digest()
 const offset=mac[mac.length-1]&15
 return String((mac.readUInt32BE(offset)&0x7fffffff)%10**digits).padStart(digits,'0')
}
export function verifyCode(secret,code,last=-1,now=Date.now()){
 if(!/^[0-9]{6}$/.test(code)||! /^[a-f0-9]{40}$/.test(secret))return null
 const step=Math.floor(now/30000)
 for(const candidate of [step,step-1,step+1]){
 if(candidate<=last||candidate<0)continue
 if(timingSafeEqual(Buffer.from(codeAt(secret,candidate)),Buffer.from(code)))return candidate
 }
 return null
}
export function enrollmentURI(secret,email){
 return 'otpauth://totp/'+encodeURIComponent('Academy Harrab:'+email)+'?secret='+base32(Buffer.from(secret,'hex'))+'&issuer=Academy%20Harrab&algorithm=SHA1&digits=6&period=30'
}
