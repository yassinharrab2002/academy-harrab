import test from 'node:test';import assert from 'node:assert/strict';
import {validSlug,profileRepository,normalizeDeveloperProfile,emptyDeveloperProfile,publicDeveloperProfile} from '../server/product/developer-profile.mjs';
import {renderPrivateCareer,renderPublicCareer,careerScript} from '../server/product/developer-profile-ui.mjs';
const privateBody={...emptyDeveloperProfile(),slug:'learn-python',displayName:'Student',headline:'Learning Python',bio:'Hello',skills:['Python'],projects:[{id:'',title:'Project',summary:'A test',url:'https://github.com/example/demo',public:false}],githubUsername:'example'};
test('profile is private by default, strict shape rejects another identity, malformed or reserved slug, unsafe repository links',()=>{
 const empty=emptyDeveloperProfile();assert.equal(empty.isPublic,false);assert.match(normalizeDeveloperProfile(privateBody).projects[0].id,/^[a-f0-9-]{36}$/);
 assert.equal(validSlug('admin'),false);assert.equal(validSlug('a--b'),false);assert.equal(validSlug('learn-python'),true);
 for(const value of ['javascript:alert(1)','https://github.com.evil.test/a/b','https://a:b@github.com/a/b','https://github.com/a/b?token=x','http://github.com/a/b','https://github.com/a/b#x'])assert.throws(()=>profileRepository(value));
 assert.throws(()=>normalizeDeveloperProfile({...privateBody,uid:'someone-else'}));assert.throws(()=>normalizeDeveloperProfile({...privateBody,isPublic:true,slug:''}));assert.throws(()=>normalizeDeveloperProfile({...privateBody,skills:Array(13).fill('X')}));
});
test('public route only selects published projection, validates certificate link and omits UID, email, private items',async()=>{
 let sql,args;const db={prepare(q){sql=q;return {bind(...a){args=a;return this},async first(){return {slug:'learn-python',display_name:'Student',headline:'Hi',bio:'Test',skills:['Python'],projects:[{title:'Public',summary:'Summary',url:'javascript:evil'}],github_username:'',certificate_token:'bad',email:'private@example.org',uid:'private'}}}}};
 const p=await publicDeveloperProfile(db,'learn-python');assert.equal(args[0],'learn-python');assert.match(sql,/p\.is_public=true/);assert.match(sql,/u\.blocked=0/);assert.match(sql,/j\.value->>'public'='true'/);assert.match(sql,/CASE WHEN p\.show_certificate/);assert.equal(p.certificate,null);assert.equal(p.projects[0].url,'');assert.doesNotMatch(JSON.stringify(p),/private@example|\"uid\"/);
 assert.equal(await publicDeveloperProfile(db,'admin'),null);
});
test('private editor requires explicit public consent, highly bounded portfolio and honest self-declared link',()=>{
 const p=emptyDeveloperProfile(),h=renderPrivateCareer(p,{completed:0,total:372,assessment:{passedUnits:0}},'en');
 assert.match(h,/profile starts private/);assert.match(h,/name="isPublic"/);assert.doesNotMatch(h,/name="isPublic" checked/);assert.match(h,/not a verified GitHub account connection/);assert.match(careerScript,/window\.confirm/);assert.match(careerScript,/credentials: 'same-origin'|credentials:'same-origin'/);assert.doesNotMatch(careerScript,/innerHTML|eval\(/);new Function(careerScript);
 const pub=renderPublicCareer({slug:'learn-python',displayName:'<img onerror=alert(1)>',headline:'Test',bio:'',skills:['Python'],projects:[],githubUsername:'',certificate:null},'en');
 assert.match(pub,/&lt;img onerror=alert\(1\)&gt;/);assert.doesNotMatch(pub,/<img onerror|data-career-form|password|github.com\/undefined/);assert.match(pub,/noindex,nofollow/);
});
