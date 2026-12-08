import * as A from "../web/profile-data.js"; import * as B from "../supabase/functions/survey/score.js";
for(let n=0;n<500;n++){const a=A.ITEMS.map(()=>{const x=[0,1,2,3].sort(()=>Math.random()-.5);return{m:x[0],l:x[1]}});if(JSON.stringify(A.score(a))!==JSON.stringify(B.score(a)))throw "mismatch"}console.log("parity ok")
