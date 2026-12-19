import {createDecipheriv} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const hex=process.env.COURSE_KEY||''
if(!/^[0-9a-f]{64}$/i.test(hex))throw Error('Set COURSE_KEY to the separate 64-character curriculum key')
const file=readFileSync(new URL('../academy.enc',import.meta.url))
const decipher=createDecipheriv('aes-256-gcm',Buffer.from(hex,'hex'),file.subarray(0,12))
decipher.setAuthTag(file.subarray(12,28))
const bytes=Buffer.concat([decipher.update(file.subarray(28)),decipher.final()])
export default JSON.parse(gunzipSync(bytes))
