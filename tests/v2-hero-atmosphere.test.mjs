import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {academyHeroBackdrop,academyHeroMotionControl,academyHeroAtmosphereCSS} from '../server/hero-atmosphere.mjs';
test('Academy hero uses the exact official cloud outline, accessible local motion and learning symbols',()=>{
 const design=readFileSync(new URL('../server/academy-design.mjs',import.meta.url),'utf8');
 const source=design.match(/<path d=\\?"([^"\\]+)\\?"/)?.[1];
 assert.ok(source); assert.ok(academyHeroBackdrop.includes(source));
 assert.match(academyHeroBackdrop,/aria-hidden="true" focusable="false"/); assert.match(academyHeroBackdrop,/hc-hero-node/); assert.match(academyHeroBackdrop,/hc-hero-backdrop--compact/); assert.match(academyHeroAtmosphereCSS,/:dir\(rtl\)/); assert.match(academyHeroAtmosphereCSS,/max-width:767px/);
 assert.match(academyHeroMotionControl('en'),/Pause background motion/); assert.match(academyHeroMotionControl('ar'),/إيقاف حركة الخلفية/);
 assert.match(academyHeroAtmosphereCSS,/prefers-reduced-motion:no-preference/); assert.match(academyHeroAtmosphereCSS,/animation-play-state:paused/);
 assert.doesNotMatch(academyHeroAtmosphereCSS,/@import|url\(/);
 assert.match(design,/academyHeroBackdrop\+'/);
});
