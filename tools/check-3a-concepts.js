#!/usr/bin/env node
/* node tools/check-3a-concepts.js : the CHEM 3A concept questions stay inside Dr. Dan's 3A Ch 7
   (exo/endo, sign of q, q = mcΔT, q = nΔH, phase changes). State functions, ΔE = q + w, work, bomb and
   coffee-cup calorimeters, reversing ΔH and ΔHf° are CHEM 1A only (batch 3 gating, 2026-12-09).
   Pulls the concept bank out of identify() in index.html and checks:
   1. every title in ONLY_1A_CONCEPTS names a real concept item;
   2. no concept left for 3A mentions a CHEM 1A-only idea;
   3. CHEM 1A still gets every concept (the filter is 3A-only). */
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
const a=src.indexOf('const concepts=['),b=src.indexOf('];',a);if(a<0||b<0){console.log('FAIL concept bank not found');process.exit(1)}
const concepts=Function('return '+src.slice(a+'const concepts='.length,b+1))();
const m=/const ONLY_1A_CONCEPTS=(\[[^\]]*\])/.exec(src);if(!m){console.log('FAIL ONLY_1A_CONCEPTS not found');process.exit(1)}
const only1A=JSON.parse(m[1].replace(/'/g,'"'));
const titles=concepts.map(c=>c[0]);
for(const t of only1A)if(!titles.includes(t))bad('ONLY_1A_CONCEPTS names a missing item: '+t);
const kept=concepts.filter(c=>!only1A.includes(c[0]));
const ONE_A=/ΔE|ΔU|q\s*\+\s*w|\bwork\b|\bw\b|state function|calorimeter|bomb|Hess|ΔHf|formation|reverse reaction|Reversing|isolated/i;
for(const c of kept){const text=[c[0],c[1],c[2],...c[3],c[4]].join(' ');if(ONE_A.test(text))bad('3A concept mentions a CHEM 1A idea: '+c[0])}
if(!/const c=course==='1A'\?draw\('concepts',concepts\):draw\('concepts-3a',concepts\.filter\(x=>!ONLY_1A_CONCEPTS\.includes\(x\[0\]\)\)\);/.test(src))bad('the 3A filter is not wired into identify()');
console.log(fails?`${fails} failure(s)`:`OK: ${kept.length} concept items for CHEM 3A, ${only1A.length} CHEM 1A-only items kept out of the 3A view (CHEM 1A gets all ${concepts.length})`);
process.exit(fails?1:0);
