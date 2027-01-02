import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePaddleCatalog,paddleCatalogDigest} from '../server/v2/paddle-catalog.mjs';
const input={releaseId:'release-x',runtimeRevision:1,policyRevision:0,taxInclusive:false,plans:[{id:'v2-11111111-1111-4111-8111-111111111111',name:'Example curriculum',revision:3,amountMinor:1200,currency:'USD',durationDays:45}]};
test('Paddle catalog is a strict bounded public-plan projection',()=>{
 const c=normalizePaddleCatalog(input);assert.ok(c);assert.deepEqual(c,input);assert.equal(paddleCatalogDigest(c),'6bbe68bce3e3493d87aa555497f99abf878d17b21ee7b431a6edd465340a2a64');
 assert.equal(normalizePaddleCatalog({...input,plans:[{...input.plans[0],uid:'private'}]}),null);
 assert.equal(normalizePaddleCatalog({...input,plans:[input.plans[0],input.plans[0]]}),null);
 assert.equal(normalizePaddleCatalog({...input,plans:[{...input.plans[0],amountMinor:0}]}),null);
 assert.equal(normalizePaddleCatalog({...input,plans:[{...input.plans[0],currency:'MAD'}]}),null);
 assert.notEqual(paddleCatalogDigest(normalizePaddleCatalog({...input,plans:[{...input.plans[0],durationDays:46}]})),paddleCatalogDigest(c));
});
