import{h as Ge,m as nt,g as Re,a as Oe,D as lt,S as ot,J as rt,s as dt,p as A,f as ue,b as Te,c as Le,w as ct,e as pt,q as ht,C as ut,i as yt,j as ft,l as bt,v as vt,y as _,k as Ae,n as mt,o as gt,u as St,x as wt,d as $t,A as Ne,G as De,F as Ie,H as kt,I as Ct}from"./rng.hGsKJih7.js";const te={easy:{tier:"easy",label:"Easy",shortLabel:"5×5",size:5,waypoints:6,walls:5,parSec:45,baseScore:6e3,cleanBonus:3e3,speedBonus:1500,desc:"5×5 grid · 6 waypoints"},medium:{tier:"medium",label:"Medium",shortLabel:"6×6",size:6,waypoints:8,walls:9,parSec:75,baseScore:1e4,cleanBonus:4500,speedBonus:2e3,desc:"6×6 grid · 8 waypoints"},hard:{tier:"hard",label:"Hard",shortLabel:"7×7",size:7,waypoints:10,walls:14,parSec:120,baseScore:15e3,cleanBonus:6e3,speedBonus:2500,desc:"7×7 grid · 10 waypoints"}};function Fe(s){return Ge(`yapp-daily-v1:${s}`)}function j(s,t){return s<t?`${s}-${t}`:`${t}-${s}`}function ye(s){const t=new Set;for(const[a,i]of s)t.add(j(a,i));return t}function Ke(s,t,a){const i=Math.floor(s/a),o=s%a,y=Math.floor(t/a),p=t%a;return Math.abs(i-y)+Math.abs(o-p)===1}function ke(s,t){const a=Math.floor(s/t),i=s%t,o=[];return a>0&&o.push((a-1)*t+i),a<t-1&&o.push((a+1)*t+i),i>0&&o.push(a*t+(i-1)),i<t-1&&o.push(a*t+(i+1)),o}function xt(s,t){const a=s*s,i=[];for(let p=0;p<s;p++)if(p%2===0)for(let h=0;h<s;h++)i.push(p*s+h);else for(let h=s-1;h>=0;h--)i.push(p*s+h);const o=new Int16Array(a);for(let p=0;p<a;p++)o[i[p]]=p;const y=a*24;for(let p=0;p<y;p++)if(t()<.5){const e=i[0],u=ke(e,s).filter(E=>E!==i[1]);if(u.length===0)continue;const g=u[Math.floor(t()*u.length)],v=o[g];let f=0,w=v-1;for(;f<w;){const E=i[f];i[f]=i[w],i[w]=E,o[i[f]]=f,o[i[w]]=w,f++,w--}}else{const e=i[a-1],u=ke(e,s).filter(E=>E!==i[a-2]);if(u.length===0)continue;const g=u[Math.floor(t()*u.length)];let f=o[g]+1,w=a-1;for(;f<w;){const E=i[f];i[f]=i[w],i[w]=E,o[i[f]]=f,o[i[w]]=w,f++,w--}}return t()<.5&&i.reverse(),i}function _e(s,t,a){if(t<=0||t>=s.length-1)return!1;const i=s[t-1],o=s[t],y=s[t+1],p=Math.floor(o/a)-Math.floor(i/a),h=o%a-i%a,e=Math.floor(y/a)-Math.floor(o/a),u=y%a-o%a;return p!==e||h!==u}function Et(s,t){let a=0;for(let i=1;i<s.length-1;i++)_e(s,i,t)&&a++;return a}function qe(s,t,a){const i=te[t],o=i.size,y=o*o,p=nt(Ge(`yapp:${t}:${s}:${a}`)),h=xt(o,p),e=new Int16Array(y);for(let b=0;b<y;b++)e[h[b]]=b;const u=i.waypoints,g=new Set([0,y-1]),v=[0];for(let b=1;b<u-1;b++){const S=Math.round(b*(y-1)/(u-1));let M=S,P=-1e9;const N=o>=7?2:1;for(let Y=-N;Y<=N;Y++){const L=S+Y;if(L<=1||L>=y-2||g.has(L)||g.has(L-1)||g.has(L+1))continue;const O=_e(h,L,o)?2.4:0,z=Math.abs(Y)*.65,m=O-z+p()*.3;m>P&&(P=m,M=L)}g.add(M),v.push(M)}v.push(y-1),v.sort((b,S)=>b-S);const f=v.map((b,S)=>({num:S+1,cell:h[b]})),w=new Set;for(let b=0;b<y-1;b++)w.add(j(h[b],h[b+1]));const E=[];for(let b=0;b<o;b++)for(let S=0;S<o;S++){const M=b*o+S;if(S+1<o){const P=M+1;if(!w.has(j(M,P))){const N=Math.abs(e[M]-e[P]);E.push({a:M,b:P,score:N+p()*3.5})}}if(b+1<o){const P=M+o;if(!w.has(j(M,P))){const N=Math.abs(e[M]-e[P]);E.push({a:M,b:P,score:N+p()*3.5})}}}E.sort((b,S)=>S.score-b.score);const I=new Uint8Array(y),B=[];for(const b of E){if(B.length>=i.walls)break;I[b.a]>=2||I[b.b]>=2||(B.push([b.a,b.b]),I[b.a]++,I[b.b]++)}if(B.length<i.walls){const b=ye(B);for(const S of E){if(B.length>=i.walls)break;b.has(j(S.a,S.b))||(B.push([S.a,S.b]),b.add(j(S.a,S.b)))}}const C=Et(h,o),x=Math.floor(h[0]/o),V=h[0]%o,T=x>0&&x<o-1&&V>0&&V<o-1?2.5:0,Q=C+T+B.length*.4;return{board:{seed:s,tier:t,size:o,totalCells:y,waypoints:f,walls:B,solution:h},quality:Q}}function We(s,t){let a=qe(s,t,0);for(let i=1;i<4;i++){const o=qe(s,t,i);o.quality>a.quality&&(a=o)}return a.board}function Ue(s,t){if(!Array.isArray(t)||t.length===0)return{valid:!1,solved:!1,reason:"Empty path"};if(t.length!==s.totalCells)return{valid:!1,solved:!1,reason:"Path does not cover every cell"};const a=ye(s.walls),i=new Map;for(const h of s.waypoints)i.set(h.cell,h.num);const o=new Uint8Array(s.totalCells);let y=1;for(let h=0;h<t.length;h++){const e=t[h];if(!Number.isInteger(e)||e<0||e>=s.totalCells)return{valid:!1,solved:!1,reason:`Invalid cell index at step ${h}`};if(o[e])return{valid:!1,solved:!1,reason:`Revisited cell ${e}`};if(o[e]=1,h>0){const g=t[h-1];if(!Ke(g,e,s.size))return{valid:!1,solved:!1,reason:`Non-adjacent step ${g} -> ${e}`};if(a.has(j(g,e)))return{valid:!1,solved:!1,reason:`Wall crossed between ${g} and ${e}`}}const u=i.get(e);if(u!==void 0){if(u!==y)return{valid:!1,solved:!1,reason:`Visited waypoint ${u} out of order (expected ${y})`};y++}}if(t[0]!==s.waypoints[0].cell)return{valid:!1,solved:!1,reason:"Path must start on waypoint 1"};const p=s.waypoints[s.waypoints.length-1];return t[t.length-1]!==p.cell?{valid:!1,solved:!1,reason:`Path must end on waypoint ${p.num}`}:y!==s.waypoints.length+1?{valid:!1,solved:!1,reason:"Missing waypoints"}:{valid:!0,solved:!0}}function je(s,t){const a=new Map;for(const o of s.waypoints)a.set(o.cell,o.num);let i=0;for(const o of t){const y=a.get(o);y!==void 0&&y===i+1&&(i=y)}return i+1}function Mt(s,t){if(t.length===0||t.length>=s.totalCells)return[];const a=t[t.length-1],i=s.waypoints[s.waypoints.length-1].cell;if(a===i)return[];const o=ye(s.walls),y=new Set(t),p=new Map;for(const v of s.waypoints)p.set(v.cell,v.num);const h=je(s,t),e=s.waypoints.length,u=ke(a,s.size).sort((v,f)=>v-f),g=[];for(const v of u){if(y.has(v)||o.has(j(a,v)))continue;const f=p.get(v);f!==void 0&&(f!==h||f===e&&t.length+1<s.totalCells)||g.push(v)}return g}function Ye(s){const t=te[s.tier],a=Math.max(1,Math.floor(s.elapsedSec)),i=Math.max(0,Math.floor(s.backtracks)),o=Math.max(0,Math.floor(s.resets)),y=i===0&&o===0,p=i*180+o*450,h=Math.max(0,t.cleanBonus-p),e=Math.max(8,Math.floor(t.parSec*.45)),u=Math.max(0,a-e),g=t.speedBonus/(t.parSec*2.2),v=Math.max(0,Math.round(t.speedBonus-u*g));return{total:t.baseScore+h+v,base:t.baseScore,cleanBonus:h,speedBonus:v,flawless:y}}function Bt(s){const t=te[s.tier],a=s.backtracks===0&&s.resets===0?" · Flawless ★":"";return[s.mode==="daily"?`Y.A.P.P. Daily #${s.puzzleNumber} (${t.label} ${t.shortLabel})`:`Y.A.P.P. Free Play (${t.label} ${t.shortLabel} · #${s.seed})`,`⚡ ${s.elapsedText}${a} · ${s.score.toLocaleString()} pts`,"🟦🟧🟨 Continuous Path Cleared","threetenlabs.com/yapp"].join(`
`)}const ze="yapp_free_session_v1",Se="ttl_signed_in_hint_v1",we="yapp_daily_started_v1";class Pt{constructor(t={}){this.signedInUser=null,this.authResolved=!1,this.path=[],this.backtracks=0,this.resets=0,this.startedAtMs=0,this.elapsedSec=0,this.solved=!1,this.dailyPendingStart=!1,this.lockedCompletion=null,this.earlyFinishNotice=!1,this.now=t.now??(()=>Date.now()),this.dateKey=t.dateKey??Re(new Date(this.now())),this.puzzleNumber=Oe(this.dateKey),this.storage=t&&"storage"in t?t.storage??null:typeof localStorage<"u"?localStorage:null,this.session=t&&"session"in t?t.session??null:typeof sessionStorage<"u"?sessionStorage:null,this.dailyStore=new lt("yapp",{storage:this.storage,now:this.now}),this.studioStore=new ot({storage:this.storage,now:this.now});const a=Math.floor(this.now()%899999)+1e5;this.freeSeeds={easy:a+13,medium:a+29,hard:a+47},this.tier=t.initialTier??"easy";const i=this.readSignInHint(),o=this.loadFreeSession();t.urlSeed&&Number.isFinite(t.urlSeed)&&t.urlSeed>0?(this.mode="free",this.freeSeeds[this.tier]=Math.floor(t.urlSeed)):t.initialMode?this.mode=t.initialMode:i?this.mode="daily":o?(this.mode="free",this.tier=o.tier,this.freeSeeds[o.tier]=o.seed):this.mode="daily",this.board=this.buildActiveBoard(),this.wallSet=ye(this.board.walls),this.wpByCell=this.buildWaypointMap(this.board),this.loadBoardState(!1),this.mode==="free"&&!t.urlSeed&&o&&o.tier===this.tier&&o.seed===this.board.seed&&this.restoreFreeSnapshot(o)}buildWaypointMap(t){const a=new Map;for(const i of t.waypoints)a.set(i.cell,i.num);return a}readSignInHint(){if(!this.storage)return!1;try{return this.storage.getItem(Se)==="1"}catch{return!1}}writeSignInHint(t){if(this.storage)try{t?this.storage.setItem(Se,"1"):this.storage.removeItem(Se)}catch{}}dailyStartKey(t=this.tier){return`${this.dateKey}:${t}`}readDailyStartMs(t=this.tier){if(!this.storage)return null;try{const a=this.storage.getItem(we);if(!a)return null;const o=JSON.parse(a)[this.dailyStartKey(t)];return typeof o=="number"&&Number.isFinite(o)?o:null}catch{return null}}writeDailyStartMs(t,a=this.tier){if(this.storage)try{const i=this.storage.getItem(we),o=i?JSON.parse(i):{};o[this.dailyStartKey(a)]=t,this.storage.setItem(we,JSON.stringify(o))}catch{}}loadFreeSession(){if(!this.session)return null;try{const t=this.session.getItem(ze);if(!t)return null;const a=JSON.parse(t);return(a.tier==="easy"||a.tier==="medium"||a.tier==="hard")&&typeof a.seed=="number"&&Array.isArray(a.path)?{tier:a.tier,seed:a.seed,path:a.path.filter(i=>Number.isInteger(i)),backtracks:a.backtracks??0,resets:a.resets??0,elapsedSec:a.elapsedSec??0,solved:!!a.solved}:null}catch{return null}}saveFreeSession(){if(!(!this.session||this.mode!=="free"))try{const t={tier:this.tier,seed:this.board.seed,path:this.path.slice(),backtracks:this.backtracks,resets:this.resets,elapsedSec:this.elapsedSec,solved:this.solved};this.session.setItem(ze,JSON.stringify(t))}catch{}}restoreFreeSnapshot(t){t.path.length>0&&t.path[0]===this.board.waypoints[0].cell&&(this.path=t.path.slice()),this.backtracks=t.backtracks,this.resets=t.resets,this.elapsedSec=t.elapsedSec,this.startedAtMs=this.now()-t.elapsedSec*1e3,this.solved=t.solved&&Ue(this.board,this.path).solved}buildActiveBoard(){const t=this.mode==="daily"?Fe(this.dateKey):this.freeSeeds[this.tier];return We(t,this.tier)}loadBoardState(t=!1){this.board=this.buildActiveBoard(),this.wallSet=ye(this.board.walls),this.wpByCell=this.buildWaypointMap(this.board),this.earlyFinishNotice=!1;const a=this.mode==="daily"?this.dailyStore.getCompletion(this.dateKey,this.tier):null;if(a&&(this.signedInUser||!this.authResolved)){this.lockedCompletion=a,this.solved=!0,this.dailyPendingStart=!1,this.backtracks=a.moves,this.resets=a.resets,this.elapsedSec=a.elapsedSec,this.path=Array.isArray(a.finalPath)&&a.finalPath.length===this.board.totalCells?a.finalPath.slice():this.board.solution.slice();return}if(this.lockedCompletion=null,this.path=[this.board.waypoints[0].cell],this.backtracks=0,this.resets=0,this.solved=!1,this.mode==="daily"){const i=this.readDailyStartMs(this.tier);i!==null&&this.signedInUser?(this.dailyPendingStart=!1,this.startedAtMs=i,this.elapsedSec=Math.max(0,Math.floor((this.now()-i)/1e3))):(this.dailyPendingStart=!0,this.startedAtMs=0,this.elapsedSec=0)}else{if(this.dailyPendingStart=!1,this.startedAtMs=0,this.elapsedSec=0,t){const i=this.loadFreeSession();i&&i.tier===this.tier&&i.seed===this.board.seed&&this.restoreFreeSnapshot(i)}this.saveFreeSession()}}isDailyGated(){return this.mode==="daily"&&!this.signedInUser}isBoardBlocked(){return this.isDailyGated()||this.mode==="daily"&&this.dailyPendingStart}startDailyAttempt(){if(this.mode!=="daily"||!this.signedInUser||!this.dailyPendingStart||this.solved)return!1;const t=this.readDailyStartMs(this.tier),a=t??this.now();return t===null&&this.writeDailyStartMs(a,this.tier),this.dailyPendingStart=!1,this.startedAtMs=a,this.elapsedSec=Math.max(0,Math.floor((this.now()-a)/1e3)),!0}setSignedInUser(t){const a=this.signedInUser?.uid??null,i=t?.uid??null;this.authResolved=!0,this.signedInUser=t,this.writeSignInHint(!!t),a!==i&&this.mode==="daily"&&this.loadBoardState(!1)}hydrateCloudCompletions(t){let a=!1;for(const i of["easy","medium","hard"]){const o=t[i];o&&(this.dailyStore.getCompletion(this.dateKey,i)||(this.dailyStore.saveCompletion(o),this.mode==="daily"&&this.tier===i&&(a=!0)))}a&&this.loadBoardState(!1)}setMode(t){return t===this.mode?!1:(this.mode=t,this.loadBoardState(t==="free"),!0)}openDailyTier(t){this.mode="daily",t&&(this.tier=t),this.loadBoardState(!1)}setTier(t){return t===this.tier?!1:(this.tier=t,this.loadBoardState(this.mode==="free"),!0)}newFreePuzzle(){this.mode="free",this.freeSeeds[this.tier]=(this.freeSeeds[this.tier]*1664525+1013904223>>>0)%899999+1e5,this.loadBoardState(!1)}clearPath(){return this.isBoardBlocked()||this.mode==="daily"&&this.lockedCompletion||this.path.length<=1&&!this.solved?!1:(this.solved?(this.resets=0,this.backtracks=0,this.startedAtMs=0,this.elapsedSec=0,this.solved=!1):this.resets+=1,this.path=[this.board.waypoints[0].cell],this.earlyFinishNotice=!1,this.saveFreeSession(),!0)}undoStep(){return this.solved||this.isBoardBlocked()||this.path.length<=1?!1:(this.path.pop(),this.backtracks+=1,this.earlyFinishNotice=!1,this.saveFreeSession(),!0)}tickElapsed(){return!this.solved&&!this.isBoardBlocked()&&this.startedAtMs>0&&(this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startedAtMs)/1e3))),this.elapsedSec}getNextExpectedWaypoint(){return je(this.board,this.path)}getLegalNextCells(){return this.solved||this.isBoardBlocked()?[]:Mt(this.board,this.path)}getYesterdaySolution(){const t=rt(this.dateKey),a=We(Fe(t),this.tier);return{dateKey:t,board:a}}stepTo(t,a){const i={changed:!1,action:"noop",wonNow:!1,newlyEarned:[]};if(this.solved||this.isBoardBlocked()||t<0||t>=this.board.totalCells)return i;const o=this.path[this.path.length-1];if(t===o)return i;if(this.path.length>=2&&t===this.path[this.path.length-2])return this.path.pop(),this.backtracks+=1,this.earlyFinishNotice=!1,this.saveFreeSession(),{changed:!0,action:"retract",wonNow:!1,newlyEarned:[]};const y=this.path.indexOf(t);if(y!==-1)return a?.allowTrim?(this.path=this.path.slice(0,y+1),this.backtracks+=1,this.earlyFinishNotice=!1,this.saveFreeSession(),{changed:!0,action:"trim",wonNow:!1,newlyEarned:[]}):i;if(Ke(o,t,this.board.size))return this.tryAdvanceSingle(t);if(a?.allowCornerBridge){const p=this.board.size,h=Math.floor(o/p),e=o%p,u=Math.floor(t/p),g=t%p;if(Math.abs(h-u)===1&&Math.abs(e-g)===1){const v=h*p+g,f=u*p+e,w=B=>{if(this.path.includes(B)||this.wallSet.has(j(o,B))||this.wallSet.has(j(B,t)))return!1;const C=this.getNextExpectedWaypoint(),x=this.wpByCell.get(B);if(x!==void 0&&x!==C)return!1;const V=x===C?C+1:C,T=this.wpByCell.get(t);return!(T!==void 0&&T!==V)},E=w(v),I=w(f);if(E!==I){const B=E?v:f,C=this.tryAdvanceSingle(B);return C.changed&&!C.wonNow?this.tryAdvanceSingle(t):C}}}return i}tryAdvanceSingle(t){const a={changed:!1,action:"noop",wonNow:!1,newlyEarned:[]},i=this.path[this.path.length-1];if(this.wallSet.has(j(i,t)))return a;const o=this.board.waypoints[this.board.waypoints.length-1];if(i===o.cell)return a;const y=this.getNextExpectedWaypoint(),p=this.wpByCell.get(t);if(p!==void 0&&p!==y)return{changed:!1,action:"blocked_waypoint",wonNow:!1,newlyEarned:[]};this.mode==="free"&&this.startedAtMs===0&&(this.startedAtMs=this.now()),this.path.push(t);const h=p===o.num;return this.path.length===this.board.totalCells&&h&&Ue(this.board,this.path).solved?(this.earlyFinishNotice=!1,this.finalizeWin(p)):h&&this.path.length<this.board.totalCells?(this.earlyFinishNotice=!0,this.saveFreeSession(),{changed:!0,action:"early_finish",hitWaypoint:p,wonNow:!1,newlyEarned:[]}):(this.earlyFinishNotice=!1,this.saveFreeSession(),{changed:!0,action:"advance",hitWaypoint:p,wonNow:!1,newlyEarned:[]})}finalizeWin(t){this.solved=!0,this.tickElapsed();const a=Math.max(1,this.elapsedSec),i=Ye({elapsedSec:a,backtracks:this.backtracks,resets:this.resets,tier:this.tier});let o=[];if(this.mode==="daily"&&this.signedInUser&&!this.lockedCompletion){const y={dateKey:this.dateKey,tier:this.tier,moves:this.backtracks,optimal:0,elapsedSec:a,resets:this.resets,score:i.total,completedAt:new Date(this.now()).toISOString(),finalPath:this.path.slice()};this.dailyStore.saveCompletion(y),this.lockedCompletion=y;const p=this.getSweepCount()===3;o=this.studioStore.recordDailyCompletion({gameId:"yapp",dateKey:this.dateKey,tier:this.tier,moves:this.backtracks,optimal:0,elapsedSec:a,resets:this.resets,undos:this.backtracks,isTripleSweep:p}).newlyEarned}return this.saveFreeSession(),{changed:!0,action:"advance",hitWaypoint:t,wonNow:!0,flawless:i.flawless,newlyEarned:o}}getScorePreview(){const t=this.lockedCompletion?.elapsedSec??Math.max(1,this.elapsedSec),a=this.lockedCompletion?.moves??this.backtracks,i=this.lockedCompletion?.resets??this.resets;return Ye({elapsedSec:t,backtracks:a,resets:i,tier:this.tier})}getStudioState(){return this.studioStore.getState()}getDayCompletions(){return this.dailyStore.getDayCompletions(this.dateKey)}getSweepCount(){const t=this.dailyStore.getDayCompletions(this.dateKey);return(t.easy?1:0)+(t.medium?1:0)+(t.hard?1:0)}getNextUnfinishedDailyTier(){const t=this.getDayCompletions();for(const a of["easy","medium","hard"])if(!t[a])return a;return null}getSpec(){return te[this.tier]}}const Tt='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>';function Ce(s,t){const a=Math.floor(s/t);return{x:s%t*100+50,y:a*100+50}}function Lt(s,t){return s.length===0?"":s.map((a,i)=>{const{x:o,y}=Ce(a,t);return`${i===0?"M":"L"} ${o} ${y}`}).join(" ")}function $e(s){const{board:t,path:a,solved:i,nextExpectedWp:o,hintCell:y,blockedCell:p,interactive:h,gradId:e}=s,u=t.size,g=u*100,v=7,f=100-v*2,w=u>=7?14:16,E=new Set(a),I=a[a.length-1]??-1,B=new Map;for(const m of t.waypoints)B.set(m.cell,m.num);const C=t.waypoints.length,x=u>=7?38:u===6?42:46,V=x+14,T=Math.max(8,Math.round(x*.24)),Q=u>=7?26:28,b=u>=7?26:28,S=u>=7?12:13,M=[];for(let m=0;m<t.totalCells;m++){const D=Math.floor(m/u),F=m%u,H=["yapp-cell-rect",E.has(m)?"visited":"",m===I&&!i?"head":"",y===m?"hint-target":"",p===m?"blocked-flash":""].filter(Boolean).join(" ");M.push(`<rect class="${H}" x="${F*100+v}" y="${D*100+v}" width="${f}" height="${f}" rx="${w}" ${h?`data-cell="${m}"`:""} />`)}const P=Lt(a,u),N=a.length>=2?`
        <path class="yapp-ribbon-glow" d="${P}" stroke-width="${V}" />
        <path class="yapp-ribbon-core ${i?"is-solved":""}" d="${P}" stroke="url(#${e})" stroke-width="${x}" />
        <path class="yapp-ribbon-sheen" d="${P}" stroke-width="${T}" />
      `:"";let Y="";if(!i&&I>=0){const m=Ce(I,u);Y=`<circle class="yapp-head-halo" cx="${m.x}" cy="${m.y}" r="${Q+9}" />`}const L=t.walls.map(([m,D])=>{const F=Math.floor(m/u),H=m%u;if(D-m===1){const K=(H+1)*100,ie=F*100+8,ne=(F+1)*100-8;return`
          <line class="yapp-wall-shadow" x1="${K}" y1="${ie}" x2="${K}" y2="${ne}" stroke-width="${S+6}" />
          <line class="yapp-wall-bar" x1="${K}" y1="${ie}" x2="${K}" y2="${ne}" stroke-width="${S}" />
        `}const q=(F+1)*100,W=H*100+8,Z=(H+1)*100-8;return`
        <line class="yapp-wall-shadow" x1="${W}" y1="${q}" x2="${Z}" y2="${q}" stroke-width="${S+6}" />
        <line class="yapp-wall-bar" x1="${W}" y1="${q}" x2="${Z}" y2="${q}" stroke-width="${S}" />
      `}).join(""),O=t.waypoints.map(m=>{const{x:D,y:F}=Ce(m.cell,u),H=E.has(m.cell),q=!i&&m.num===o,W=m.num===C;return`
        <g>
          <circle class="${["yapp-wp-circle",i?"solved-node":H?"visited":q?"next-target":"",W&&!i?"final-goal":""].filter(Boolean).join(" ")}" cx="${D}" cy="${F}" r="${Q}" />
          <text class="${`yapp-wp-text ${i?"solved-node":""}`}" x="${D}" y="${F}" font-size="${b}">${m.num}</text>
        </g>
      `}).join(""),z=h?Array.from({length:t.totalCells},(m,D)=>{const F=Math.floor(D/u);return`<rect x="${D%u*100}" y="${F*100}" width="100" height="100" fill="transparent" data-hit-cell="${D}" />`}).join(""):"";return`
    <svg class="yapp-svg" viewBox="0 0 ${g} ${g}" role="img" aria-label="Y.A.P.P. ${u} by ${u} continuous path puzzle">
      <defs>
        <linearGradient id="${e}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ea580c" />
          <stop offset="52%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#fde047" />
        </linearGradient>
      </defs>
      <g class="yapp-layer-cells">${M.join("")}</g>
      <g class="yapp-layer-ribbon">${N}</g>
      <g class="yapp-layer-head">${Y}</g>
      <g class="yapp-layer-walls">${L}</g>
      <g class="yapp-layer-nodes">${O}</g>
      ${z?`<g class="yapp-layer-hits">${z}</g>`:""}
    </svg>
  `}function At(s){const t=new URLSearchParams(window.location.search),a=t.get("seed"),i=t.get("tier"),o=i==="easy"||i==="medium"||i==="hard"?i:"easy",y=a?Number(a):null,p=Re(),h=Oe(p),e=new Pt({dateKey:p,initialTier:o,urlSeed:y&&Number.isFinite(y)&&y>0?y:null});let u=!1,g=!1,v=null,f=null,w=[],E=!1,I=!0,B=0,C=null,x=!1,V=!1,T=!1,Q="",b="robohash",S={},M=!1,P=null,N=!1,Y="yapp",L=!1,O=0,z=!1,m=[],D=null,F=!1,H=null,q=null,W=!1,Z=0,K=null,ie=null,ne=null,fe=null,ce=!1,G=1,le=null,J=!1,ee=-1;function oe(){le!==null&&(window.clearInterval(le),le=null)}function U(l=!1){const d=q!==null||W;Z++,q=null,W=!1,d&&(l?r():(s.querySelectorAll(".hint-target").forEach(n=>n.classList.remove("hint-target")),s.querySelector("#btnHint")?.classList.remove("is-hinting")))}async function xe(){if(e.solved||e.isBoardBlocked())return;if(W){U(!0);return}const l=e.getLegalNextCells();if(l.length===0){A.play("undo"),K="Dead end from here — drag back or tap an earlier square to re-route.",ie!==null&&window.clearTimeout(ie),ie=window.setTimeout(()=>{K=null,ie=null,r()},2800),r();return}const d=++Z;W=!0,K=null,A.play("select");for(let n=0;n<l.length;n++)if(d!==Z||(q=l[n],r(),await new Promise(c=>window.setTimeout(c,950)),d!==Z))return;d===Z&&(q=null,W=!1,r())}function Ve(l){l.length!==0&&(m=[...m,...l],D!==null&&window.clearTimeout(D),D=window.setTimeout(()=>{m=[],D=null,r()},4600))}function Ee(){e.startDailyAttempt()&&(A.play("select"),F=!0,H!==null&&window.clearTimeout(H),H=window.setTimeout(()=>{F=!1,H=null,document.getElementById("yappClock")?.classList.remove("timer-flash")},1150),r())}async function Je(){if(!f)return;Q=f.name,b=Ct(f.photoUrl),P=null,M=!1,T=!0,r();const l=await Promise.all(De.map(async d=>[d,await Ie(f.uid,d)]));S=Object.fromEntries(l),r()}async function pe(l=!1){const d=++B;I=!0,r();const n=await St({gameId:"yapp",dateKey:p,tier:e.tier,currentUid:e.signedInUser?.uid??null,forceServer:l});d===B&&(w=n.entries,E=n.live,I=!1,r())}dt(async(l,d)=>{if(u=d,f=l,e.setSignedInUser(l?{uid:l.uid,email:l.email,name:l.name,photoUrl:l.photoUrl,nameIsGenerated:l.nameIsGenerated,photoIsGenerated:l.photoIsGenerated,provider:l.provider}:null),l){const n=await wt(l.uid,"yapp",p);e.hydrateCloudCompletions(n),!t.get("seed")&&e.mode==="free"&&e.path.length<=1&&e.setMode("daily")}else T=!1;await pe()});function Xe(l,d){if(J=!1,ee=-1,x=!0,A.play(l?"perfect":"win"),Ve(d),e.mode==="daily"&&e.signedInUser?.uid){const n=e.tier;C="Posting verified score...",r(),vt({gameId:"yapp",dateKey:p,tier:n,movesLog:e.path.slice(),elapsedSec:e.lockedCompletion?.elapsedSec??e.elapsedSec,undos:e.backtracks,resets:e.resets}).then(async c=>{C=c.ok?c.alreadyLocked?"Official Daily already recorded.":`Posted to Daily Board${c.rank?` · Rank #${c.rank}`:""}`:`Saved locally (${c.error??"offline"})`,await pe(!0)})}}function re(l,d){U(!1);const n=e.stepTo(l,d);if(!n.changed){n.action==="blocked_waypoint"&&(A.play("undo"),ne=l,fe!==null&&window.clearTimeout(fe),fe=window.setTimeout(()=>{ne=null,fe=null,me()},380),me());return}if(n.wonNow){Xe(!!n.flawless,n.newlyEarned),r();return}n.action==="retract"||n.action==="trim"?A.play("retract"):n.hitWaypoint!==void 0?A.playWaypoint(n.hitWaypoint):A.play("step"),J?me():r()}function me(){const l=s.querySelector("#yappBoardWrap");if(!l){r();return}const d=l.querySelector(".yapp-svg");if(d){const ae=$e({board:e.board,path:e.path,solved:e.solved,nextExpectedWp:e.getNextExpectedWaypoint(),hintCell:q,blockedCell:ne,interactive:!e.solved&&!e.isBoardBlocked(),gradId:"yappRibbonGrad"}),de=document.createElement("template");de.innerHTML=ae.trim();const ve=de.content.firstElementChild;ve&&d.replaceWith(ve)}const n=s.querySelector("#yappCellsVal");n&&(n.textContent=`${e.path.length}/${e.board.totalCells}`);const c=s.querySelector("#yappTrimsVal");c&&(c.textContent=String(e.backtracks));const $=s.querySelector("#yappProgressFill");if($){const ae=Math.round(e.path.length/e.board.totalCells*100);$.style.width=`${ae}%`}const k=s.querySelector("#yappNoticeSlot");if(k){const ae=e.board.totalCells-e.path.length,de=e.earlyFinishNotice?`Fill all ${ae} remaining ${ae===1?"square":"squares"} before finishing on #${e.board.waypoints.length} — drag back to re-route.`:K??"";k.innerHTML=de?`<div class="yapp-notice-pill">${de}</div>`:""}const R=s.querySelector("#btnUndo");R&&(R.disabled=e.solved||e.isBoardBlocked()||e.path.length<=1);const se=s.querySelector("#btnClear");se&&(se.disabled=e.isBoardBlocked()||e.solved&&e.mode==="daily"||e.path.length<=1&&!e.solved)}function Me(l,d){const n=s.querySelector("#yappBoardWrap .yapp-svg");if(!n)return null;const c=n.getBoundingClientRect();if(c.width<=0||c.height<=0)return null;const $=(l-c.left)/c.width,k=(d-c.top)/c.height;if($<0||$>=1||k<0||k>=1)return null;const R=Math.floor($*e.board.size),se=Math.floor(k*e.board.size);return R<0||R>=e.board.size||se<0||se>=e.board.size?null:se*e.board.size+R}function Qe(){if(!N)return"";const l=e.getStudioState(),d=Y==="yapp"?$t("yapp"):Ne;return`
      <div class="yapp-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yapp-modal-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <span class="tag">Three Ten Trophy Cabinet</span>
              <h2 style="margin:4px 0 0;font-size:1.25rem;">${d.filter(c=>!!l.earnedIds[c.id]).length}/${d.length} Earned · ${l.currentStreak}-day Studio Streak</h2>
            </div>
            <button type="button" class="yp-pill" id="btnCloseCabinet" aria-label="Close achievements">✕</button>
          </div>
          <div class="yp-mode-tabs" style="margin-top:14px;">
            <button type="button" class="yp-mode-tab ${Y==="yapp"?"active":""}" id="cabTabYapp">Y.A.P.P. & Studio</button>
            <button type="button" class="yp-mode-tab ${Y==="all"?"active":""}" id="cabTabAll">All Three Ten (${Ne.length})</button>
          </div>
          <div class="yapp-cab-grid">
            ${d.map(c=>{const $=!!l.earnedIds[c.id];return`
                  <div class="yapp-cab-item ${$?"earned":""}">
                    ${Ae(c,$,54)}
                    <div class="yapp-cab-name">${_(c.name)}</div>
                    <div class="yapp-cab-desc">${_($?c.flavor:c.criteria)}</div>
                  </div>
                `}).join("")}
          </div>
        </div>
      </div>
    `}function Ze(){return!T||!f?"":`
      <div class="yapp-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Profile">
        <div class="yapp-modal-card" style="max-width:440px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;">
            <div>
              <span class="tag">Shared Account</span>
              <h2 style="margin:4px 0 0;font-size:1.2rem;">Edit Leaderboard Profile</h2>
            </div>
            <button type="button" class="yp-pill" id="btnCloseProfile" aria-label="Close profile">✕</button>
          </div>
          <label style="display:block;font-size:0.82rem;font-weight:700;margin-bottom:6px;" for="yappHandleInput">Leaderboard Name</label>
          <input id="yappHandleInput" type="text" maxlength="25" value="${_(Q)}" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--line-strong);font-size:0.95rem;margin-bottom:4px;" />
          <div style="font-size:0.78rem;color:var(--muted);margin-bottom:14px;">Shared across Y.A.S.S., Y.A.R.P., Y.A.D.S., and Y.A.P.P. leaderboards.</div>

          <div style="font-size:0.82rem;font-weight:700;margin-bottom:8px;">Avatar Style</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">
            ${De.map(l=>{const d=S[l]??f.photoUrl,n=b===l;return`
                <button type="button" data-avatar-style="${l}" style="padding:8px 6px;border-radius:12px;border:2px solid ${n?"#101b33":"var(--line)"};background:${n?"#fef9c3":"var(--paper-2)"};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;">
                  <img src="${_(d)}" alt="${l}" width="44" height="44" style="border-radius:50%;" />
                  <span style="font-size:0.7rem;font-weight:700;text-transform:capitalize;">${l}</span>
                </button>
              `}).join("")}
          </div>

          ${P?`<div style="color:#b91c1c;font-size:0.82rem;font-weight:700;margin-bottom:10px;">${_(P)}</div>`:""}
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="yp-pill" id="btnCancelProfile">Cancel</button>
            <button type="button" class="yp-btn yp-btn-amber" id="btnSaveProfile" ${M?"disabled":""}>${M?"Saving...":"Save Profile"}</button>
          </div>
        </div>
      </div>
    `}function et(){return m.length===0?"":`
      <div class="yapp-toast-stack" aria-live="polite">
        ${m.map(l=>`
              <div class="yapp-toast">
                ${Ae(l,!0,40)}
                <div>
                  <div style="font-size:0.68rem;font-family:var(--font-mono);color:#fde047;text-transform:uppercase;letter-spacing:0.1em;font-weight:800;">Achievement Unlocked</div>
                  <div style="font-weight:800;font-size:0.9rem;">${_(l.name)}</div>
                </div>
              </div>
            `).join("")}
      </div>
    `}function tt(){const l=e.isDailyGated(),d=e.mode==="daily"&&!l&&u&&e.dailyPendingStart&&!e.solved,n=e.getSpec();if(l&&u)return`
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">Official Daily #${h}</div>
            <h3>Sign in for the Daily Board</h3>
            <p>Daily scores lock on your first solve and share your Y.A.S.S. handle &amp; avatar across all Three Ten leaderboards.</p>
            ${v?`<div style="color:#fca5a5;font-size:0.8rem;margin-bottom:10px;">${_(v)}</div>`:""}
            <div class="yapp-overlay-actions" style="flex-direction:column;">
              <button type="button" class="yp-btn yp-btn-dark" id="btnSignInApple" ${g?"disabled":""}>Sign in with Apple</button>
              <button type="button" class="yp-btn yp-btn-light" id="btnSignInGoogle" ${g?"disabled":""}>Sign in with Google</button>
              <button type="button" class="yp-btn" id="btnSwitchFreeGate">Play Free Practice Instead</button>
            </div>
          </div>
        </div>
      `;if(d)return`
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">Daily #${h} · ${n.label} ${n.shortLabel}</div>
            <h3>Ready to trace?</h3>
            <p>${n.waypoints} waypoints · ${n.walls} barrier walls. Your clock holds at 0:00 until you start.</p>
            <div class="yapp-overlay-actions">
              <button type="button" class="yp-btn yp-btn-amber" id="btnStartDaily" style="width:100%;padding:12px 18px;font-size:0.95rem;">Start ${n.label} Daily →</button>
            </div>
          </div>
        </div>
      `;if(e.solved&&x){const c=e.getScorePreview(),$=e.lockedCompletion?.elapsedSec??e.elapsedSec,k=e.lockedCompletion?.moves??e.backtracks,R=e.mode==="daily"?e.getNextUnfinishedDailyTier():null;return`
        <div class="yapp-board-overlay">
          <div class="yapp-overlay-card">
            <div class="yapp-overlay-kicker">${c.flawless?"★ FLAWLESS SINGLE STROKE!":"CIRCUIT COMPLETE!"}</div>
            <div class="yapp-overlay-score">${c.total.toLocaleString()} pts</div>
            <div class="yapp-overlay-meta">
              Time ${ue($)} · ${k===0?"0 Trims":`${k} ${k===1?"Trim":"Trims"}`}
            </div>
            ${C?`<div class="yapp-overlay-status">${_(C)}</div>`:""}
            <div class="yapp-overlay-actions">
              ${e.mode==="daily"&&R?`<button type="button" class="yp-btn yp-btn-amber" id="btnNextDaily">Play ${te[R].label} →</button>`:e.mode==="free"?'<button type="button" class="yp-btn yp-btn-amber" id="btnNewFreeWin">Next Board →</button>':""}
              <button type="button" class="yp-btn" id="btnCopyShare">${V?"Copied!":"Copy Result"}</button>
              <button type="button" class="yp-btn" id="btnDismissVictory">View Board</button>
            </div>
          </div>
        </div>
      `}return""}function st(){if(e.mode!=="daily")return"";const l=e.getYesterdaySolution(),d=te[e.tier],n=l.board.solution.slice(0,Math.max(1,Math.min(G,l.board.totalCells)));return`
      <div class="yp-card">
        <div class="yp-card-head" style="margin-bottom:${ce?"8px":"0"};">
          <div>
            <h2>Yesterday’s Solution</h2>
            <div style="font-size:0.76rem;color:var(--muted);">${l.dateKey} · ${d.label} ${d.shortLabel}</div>
          </div>
          <button type="button" class="yp-pill" id="btnToggleYest">${ce?"Hide":"Replay"}</button>
        </div>
        ${ce?`
              <div class="yp-yest-box">
                <div class="yp-yest-svg-wrap">
                  ${$e({board:l.board,path:n,solved:n.length===l.board.totalCells,nextExpectedWp:l.board.waypoints.length+1,hintCell:null,blockedCell:null,interactive:!1,gradId:"yappYestGrad"})}
                </div>
                <div class="yp-yest-controls">
                  <button type="button" class="yp-stage-btn" id="btnYestPlay">${le!==null?"⏸ Pause":"▶ Play"}</button>
                  <span style="font-family:var(--font-mono);font-size:0.75rem;color:#cbd5e1;">${n.length}/${l.board.totalCells}</span>
                  <button type="button" class="yp-stage-btn" id="btnYestFull">Full</button>
                </div>
              </div>
            `:""}
      </div>
    `}function at(){if(e.mode==="free")return`
        <div class="yp-card yp-free-hook">
          <div style="font-family:var(--font-mono);font-size:0.68rem;letter-spacing:0.12em;text-transform:uppercase;color:#fbbf24;font-weight:800;">Free Play · Unranked</div>
          <h2 style="margin:4px 0 0;font-size:1.05rem;color:#fff;">Ready for Daily #${h}?</h2>
          <p>Practice unlimited random boards here — then switch to Official Daily to compete on today’s global leaderboard.</p>
          <button type="button" class="yp-btn yp-btn-amber" id="btnHookToDaily" style="width:100%;">Play Daily #${h} →</button>
        </div>
      `;const l=e.getSpec();return`
      <div class="yp-card">
        <div class="yp-card-head">
          <div>
            <h2>Daily Standings</h2>
            <div style="font-size:0.76rem;color:var(--muted);">Daily #${h} · ${l.label} ${l.shortLabel}</div>
          </div>
          <span class="tag">${E?"Live":"Local"}</span>
        </div>
        ${I?'<div style="font-size:0.84rem;color:var(--muted);padding:12px 0;text-align:center;">Loading standings...</div>':w.length===0?`<div style="font-size:0.84rem;color:var(--muted);padding:12px 0;text-align:center;">No verified clears on ${l.label} yet today — claim Rank #1!</div>`:`
                <div class="yp-lb-list">
                  ${w.slice(0,12).map(d=>`
                        <div class="yp-lb-row ${d.isCurrentUser?"is-me":""}">
                          <div class="yp-lb-rank">#${d.rank}</div>
                          <img class="yp-lb-avatar" src="${_(d.avatar||"/img/yapp/icon.svg")}" alt="" width="28" height="28" />
                          <div style="min-width:0;">
                            <div class="yp-lb-name">${_(d.displayName)}${d.isCreator?'<span class="yp-creator-tag">LAB</span>':""}</div>
                            <div class="yp-lb-detail">${_(d.detail)}</div>
                          </div>
                          <div class="yp-lb-score">${d.score.toLocaleString()}</div>
                        </div>
                      `).join("")}
                </div>
              `}
      </div>
    `}function r(){pt({user:f?{name:f.name,photoUrl:f.photoUrl,nameIsGenerated:f.nameIsGenerated}:null,onOpenProfile:Je,onSignIn:()=>{v=null,e.openDailyTier(),r()},onSignOut:async()=>{await ht(),C=null,x=!1,r()}});const l=e.getSpec(),d=e.getDayCompletions(),n=e.getSweepCount(),c=e.getStudioState(),$=!!(e.signedInUser||!u),k=e.isBoardBlocked(),R=e.isDailyGated(),se=e.mode==="daily"&&!R&&u&&e.dailyPendingStart&&!e.solved,ae=e.lockedCompletion?.elapsedSec??e.elapsedSec,de=e.lockedCompletion?.moves??e.backtracks,ve=Math.round(e.path.length/e.board.totalCells*100),Be=e.board.totalCells-e.path.length,Pe=e.earlyFinishNotice?`Fill all ${Be} remaining ${Be===1?"square":"squares"} before finishing on #${e.board.waypoints.length} — drag back to re-route.`:K??"";s.innerHTML=`
      <header class="yapp-header">
        <div class="yapp-brand">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${z?"true":"false"}" title="Switch Three Ten Labs game">
              <img class="yapp-brand-icon" src="/img/yapp/icon.svg" alt="Y.A.P.P." width="52" height="52" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>04 / Daily Path Puzzle</span>
                <h1 class="ttl-switcher-title">Y.A.P.P. ${ut}</h1>
              </div>
            </button>
            ${yt("yapp",z)}
          </div>
          <p>Yet Another Path Puzzle · Trace one continuous line through 1–${l.waypoints}, dodge walls, and fill every square.</p>
        </div>

        <div class="yapp-header-actions">
          <button type="button" class="yp-pill" id="btnOpenTutorial" title="Animated How to Play guide">? <span class="yp-pill-label">How to Play</span></button>
          <button type="button" class="yp-pill" id="btnOpenCabinet" title="Three Ten Achievements">🏆 <span>${Object.keys(c.earnedIds).length}</span></button>
          <button type="button" class="yp-pill" id="btnMute" aria-label="${A.isMuted()?"Unmute sound":"Mute sound"}" title="${A.isMuted()?"Unmute sound":"Mute sound"}">
            ${ft(A.isMuted())}
          </button>
        </div>
      </header>

      <!-- Mobile Above-the-Board Mode & Difficulty Switcher (shown <= 960px) -->
      <div class="ttl-mobile-switch" aria-label="Puzzle mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes">
            <button type="button" class="ttl-ms-mode ${e.mode==="daily"?"active":""}" data-mode="daily">${e.signedInUser?"":"🔒 "}Daily #${h}</button>
            <button type="button" class="ttl-ms-mode ${e.mode==="free"?"active":""}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${e.mode==="daily"?`Sweep ${n}/3`:`Seed ${e.board.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${["easy","medium","hard"].map(X=>{const he=e.mode==="daily"&&$?d[X]:null;return`
                <button type="button" class="ttl-ms-tier ${e.tier===X?"active":""} ${he?"done":""}" data-tier="${X}">
                  <span>${te[X].label}</span>
                  ${he?"<span>✓</span>":`<span style="opacity:0.7;">${te[X].shortLabel}</span>`}
                </button>
              `}).join("")}
        </div>
      </div>

      <div class="yapp-shell">
        <section class="yapp-stage" aria-label="Y.A.P.P. continuous path puzzle board">
          <div class="yapp-goal-strip">
            <span><strong>Trace 1 → ${l.waypoints}</strong> in order · <strong>Fill every square</strong> · <strong>Drag back</strong> anytime to erase</span>
          </div>

          <div class="yapp-stage-bar">
            <div class="yapp-metrics">
              <div class="yapp-metric">
                <span class="yapp-metric-label">Cells</span>
                <span class="yapp-metric-val amber" id="yappCellsVal">${e.path.length}/${e.board.totalCells}</span>
              </div>
              <div class="yapp-metric">
                <span class="yapp-metric-label">Trims</span>
                <span class="yapp-metric-val" id="yappTrimsVal">${de}</span>
              </div>
              <div class="yapp-metric">
                <span class="yapp-metric-label">Time</span>
                <span class="yapp-metric-val ${F?"timer-flash":""}" id="yappClock">${ue(ae)}</span>
              </div>
            </div>
            <div class="yapp-stage-actions">
              <button type="button" class="yp-stage-btn ${W?"is-hinting":""}" id="btnHint" ${e.solved||k?"disabled":""} title="${W?"Stop hint (Key H)":"Highlight legal next squares (Key H)"}">${Tt} ${W?"Stop":"Hint"}</button>
              <button type="button" class="yp-stage-btn" id="btnUndo" ${e.solved||k||e.path.length<=1?"disabled":""}>↶ Step</button>
              <button type="button" class="yp-stage-btn" id="btnClear" ${k||e.solved&&e.mode==="daily"||e.path.length<=1&&!e.solved?"disabled":""}>↺ Clear</button>
            </div>
          </div>

          <div id="yappNoticeSlot">${Pe?`<div class="yapp-notice-pill">${Pe}</div>`:""}</div>

          <div class="yapp-board-wrap ${se||R&&u?"is-masked":""}" id="yappBoardWrap">
            ${$e({board:e.board,path:e.path,solved:e.solved,nextExpectedWp:e.getNextExpectedWaypoint(),hintCell:q,blockedCell:ne,interactive:!e.solved&&!k,gradId:"yappRibbonGrad"})}
            ${tt()}
          </div>

          <div class="yapp-progress-bar" aria-hidden="true">
            <div class="yapp-progress-fill" id="yappProgressFill" style="width:${ve}%;"></div>
          </div>

          <div class="yapp-board-foot">
            <span>Drag across squares · Tap earlier square to trim · Arrow keys / WASD</span>
            ${e.solved&&!x?'<button type="button" class="yp-stage-btn" id="btnShowResult">Show Score Summary</button>':e.mode==="free"?'<button type="button" class="yp-stage-btn" id="btnNewFreeFoot">New Free Board →</button>':`<span>Next Daily in <strong id="yappCountdown" style="color:#fde68a;font-family:var(--font-mono);">${Te(Le())}</strong></span>`}
          </div>
        </section>

        <aside class="yapp-side">
          <div class="yp-card yp-card-mode-desktop">
            <div class="yp-mode-tabs">
              <button type="button" class="yp-mode-tab ${e.mode==="daily"?"active":""}" data-mode="daily">${e.signedInUser?"":"🔒 "}Daily #${h}</button>
              <button type="button" class="yp-mode-tab ${e.mode==="free"?"active":""}" data-mode="free">Free Play</button>
            </div>

            <div class="yp-tier-grid">
              ${["easy","medium","hard"].map(X=>{const he=te[X],ge=e.mode==="daily"&&$?d[X]:null;return`
                    <button type="button" class="yp-tier-btn ${e.tier===X?"active":""} ${ge?"done":""}" data-tier="${X}">
                      <span class="yp-tier-name">${he.label}</span>
                      <span class="yp-tier-sub">${ge?`✓ ${ue(ge.elapsedSec)}`:he.shortLabel}</span>
                    </button>
                  `}).join("")}
            </div>

            <div class="yp-meta-row">
              ${e.mode==="daily"?`<span>Daily Sweep <strong>${n}/3</strong></span><span>Streak <strong>${c.currentStreak}d</strong></span>`:`<span>Seed <strong>#${e.board.seed}</strong></span><button type="button" class="yp-pill" id="btnNewFreeSide" style="padding:4px 10px;font-size:0.76rem;">New Board</button>`}
            </div>
          </div>

          ${at()}
          ${st()}
        </aside>
      </div>

      ${Qe()}
      ${Ze()}
      ${bt({gameId:"yapp",open:L,step:O})}
      ${et()}
    `,it()}function it(){const l=s.querySelector("#yappBoardWrap");l&&(l.addEventListener("contextmenu",n=>{n.preventDefault(),J=!1,ee=-1}),l.addEventListener("pointerdown",n=>{if(n.button!==0||e.solved||e.isBoardBlocked())return;const c=Me(n.clientX,n.clientY);if(c===null)return;n.preventDefault(),U(!1);const $=e.path[e.path.length-1],k=e.path.indexOf(c);c===$?(J=!0,ee=n.pointerId):k!==-1?(J=!0,ee=n.pointerId,re(c,{allowTrim:!0})):(J=!0,ee=n.pointerId,re(c,{allowTrim:!1,allowCornerBridge:!0}))})),s.querySelector("#btnHint")?.addEventListener("click",xe),s.querySelector("#btnUndo")?.addEventListener("click",()=>{U(!1),e.undoStep()&&(A.play("retract"),r())}),s.querySelector("#btnClear")?.addEventListener("click",()=>{U(!1),e.clearPath()&&(A.play("undo"),r())}),s.querySelector("#btnStartDaily")?.addEventListener("click",Ee),s.querySelector("#btnShowResult")?.addEventListener("click",()=>{x=!0,r()}),s.querySelector("#btnDismissVictory")?.addEventListener("click",()=>{x=!1,r()}),s.querySelector("#btnNextDaily")?.addEventListener("click",()=>{const n=e.getNextUnfinishedDailyTier();n&&(U(!1),C=null,x=!1,e.setTier(n),r(),pe(!0))});const d=()=>{U(!1),C=null,x=!1,e.newFreePuzzle(),window.history.replaceState({},"","/yapp/"),r()};s.querySelector("#btnNewFreeWin")?.addEventListener("click",d),s.querySelector("#btnNewFreeFoot")?.addEventListener("click",d),s.querySelector("#btnNewFreeSide")?.addEventListener("click",d),s.querySelector("#btnCopyShare")?.addEventListener("click",async()=>{const n=e.getScorePreview(),c=e.lockedCompletion?.elapsedSec??e.elapsedSec,$=e.lockedCompletion?.moves??e.backtracks,k=Bt({puzzleNumber:h,tier:e.tier,mode:e.mode,seed:e.board.seed,elapsedText:ue(c),backtracks:$,resets:e.lockedCompletion?.resets??e.resets,score:n.total});try{await navigator.clipboard.writeText(k),V=!0,r(),window.setTimeout(()=>{V=!1,r()},1800)}catch{}}),s.querySelectorAll("[data-mode]").forEach(n=>{n.addEventListener("click",()=>{U(!1),oe(),n.dataset.mode==="daily"?e.setMode("daily")&&(C=null,x=!1,window.history.replaceState({},"","/yapp/"),r(),pe(!0)):e.setMode("free")&&(x=!1,r())})}),s.querySelectorAll("[data-tier]").forEach(n=>{n.addEventListener("click",()=>{U(!1),oe(),G=1,e.setTier(n.dataset.tier)&&(C=null,x=!1,r(),e.mode==="daily"&&pe(!0))})}),s.querySelector("#btnHookToDaily")?.addEventListener("click",()=>{U(!1),e.openDailyTier(),C=null,x=!1,r(),pe(!0)}),s.querySelector("#btnSwitchFreeGate")?.addEventListener("click",()=>{U(!1),e.setMode("free"),r()}),s.querySelector("#btnToggleYest")?.addEventListener("click",()=>{if(ce=!ce,oe(),ce){G=1;const n=e.getYesterdaySolution().board.totalCells;le=window.setInterval(()=>{G++,G>=n&&(G=n,oe()),r()},120)}r()}),s.querySelector("#btnYestPlay")?.addEventListener("click",()=>{if(le!==null){oe(),r();return}const n=e.getYesterdaySolution().board.totalCells;G>=n&&(G=1),le=window.setInterval(()=>{G++,G>=n&&(G=n,oe()),r()},120),r()}),s.querySelector("#btnYestFull")?.addEventListener("click",()=>{oe(),G=e.getYesterdaySolution().board.totalCells,r()}),s.querySelector("#btnGameSwitcher")?.addEventListener("click",n=>{n.stopPropagation(),z=!z,r()}),s.querySelector("#btnMute")?.addEventListener("click",()=>{A.toggleMute(),r()}),s.querySelector("#btnOpenTutorial")?.addEventListener("click",()=>{O=0,L=!0,r()}),s.querySelector("#btnCloseTutorial")?.addEventListener("click",()=>{L=!1,r()}),s.querySelector("#btnTutDone")?.addEventListener("click",()=>{L=!1,r()}),s.querySelector("#btnTutPrev")?.addEventListener("click",()=>{O=Math.max(0,O-1),r()}),s.querySelector("#btnTutNext")?.addEventListener("click",()=>{O=Math.min(2,O+1),r()}),s.querySelectorAll("[data-tut-step]").forEach(n=>{n.addEventListener("click",()=>{O=Number(n.dataset.tutStep),r()})}),s.querySelector("#tutorialBackdrop")?.addEventListener("click",n=>{n.target.id==="tutorialBackdrop"&&(L=!1,r())}),s.querySelector("#btnOpenCabinet")?.addEventListener("click",()=>{N=!0,r()}),s.querySelector("#btnCloseCabinet")?.addEventListener("click",()=>{N=!1,r()}),s.querySelector("#cabinetBackdrop")?.addEventListener("click",n=>{n.target.id==="cabinetBackdrop"&&(N=!1,r())}),s.querySelector("#cabTabYapp")?.addEventListener("click",()=>{Y="yapp",r()}),s.querySelector("#cabTabAll")?.addEventListener("click",()=>{Y="all",r()}),s.querySelector("#btnSignInApple")?.addEventListener("click",async()=>{g=!0,v=null,r();try{await mt()}catch(n){v=n instanceof Error?n.message:"Apple sign-in cancelled."}finally{g=!1,r()}}),s.querySelector("#btnSignInGoogle")?.addEventListener("click",async()=>{g=!0,v=null,r();try{await gt()}catch(n){v=n instanceof Error?n.message:"Google sign-in cancelled."}finally{g=!1,r()}}),s.querySelector("#btnCloseProfile")?.addEventListener("click",()=>{T=!1,r()}),s.querySelector("#btnCancelProfile")?.addEventListener("click",()=>{T=!1,r()}),s.querySelector("#profileBackdrop")?.addEventListener("click",n=>{n.target.id==="profileBackdrop"&&(T=!1,r())}),s.querySelector("#yappHandleInput")?.addEventListener("input",n=>{Q=n.target.value}),s.querySelectorAll("[data-avatar-style]").forEach(n=>{n.addEventListener("click",()=>{b=n.dataset.avatarStyle,r()})}),s.querySelector("#btnSaveProfile")?.addEventListener("click",async()=>{if(f){M=!0,P=null,r();try{const n=S[b]??await Ie(f.uid,b),c=await kt(f,{name:Q,photoUrl:n});f=c,e.setSignedInUser({uid:c.uid,email:c.email,name:c.name,photoUrl:c.photoUrl,nameIsGenerated:c.nameIsGenerated,photoIsGenerated:c.photoIsGenerated,provider:c.provider}),T=!1,r()}catch(n){P=n instanceof Error?n.message:"Unable to save profile."}finally{M=!1,r()}}})}window.addEventListener("pointermove",l=>{if(!J||l.pointerId!==ee)return;if(l.pointerType==="mouse"&&l.buttons===0){J=!1,ee=-1;return}const d=Me(l.clientX,l.clientY);d!==null&&re(d,{allowTrim:!1,allowCornerBridge:!0})});const be=l=>{l&&l.pointerId!==ee||J&&(J=!1,ee=-1)};window.addEventListener("pointerup",be),window.addEventListener("pointercancel",be),window.addEventListener("blur",()=>be()),document.addEventListener("visibilitychange",()=>{document.hidden&&be()}),window.addEventListener("click",l=>{z&&!l.target?.closest(".ttl-switcher-wrap")&&(z=!1,r())}),window.addEventListener("keydown",l=>{if(l.target?.tagName==="INPUT"){l.key==="Escape"&&T&&(T=!1,r());return}if(z&&l.key==="Escape"){z=!1,r();return}if(L&&l.key==="Escape"){L=!1,r();return}if(T&&l.key==="Escape"){T=!1,r();return}if(N&&l.key==="Escape"){N=!1,r();return}if(e.dailyPendingStart&&!e.isDailyGated()&&u){(l.key==="Enter"||l.key===" ")&&(l.preventDefault(),Ee());return}if(e.isBoardBlocked())return;const d=l.key.toLowerCase(),n=e.path[e.path.length-1],c=e.board.size,$=Math.floor(n/c),k=n%c;l.key==="ArrowUp"||d==="w"?(l.preventDefault(),$>0&&re(($-1)*c+k)):l.key==="ArrowDown"||d==="s"?(l.preventDefault(),$<c-1&&re(($+1)*c+k)):l.key==="ArrowLeft"||d==="a"?(l.preventDefault(),k>0&&re($*c+(k-1))):l.key==="ArrowRight"||d==="d"?(l.preventDefault(),k<c-1&&re($*c+(k+1))):d==="h"?xe():d==="z"||l.key==="Backspace"?(U(!1),e.undoStep()&&(A.play("retract"),r())):d==="r"?(U(!1),e.clearPath()&&(A.play("undo"),r())):l.key==="Escape"&&(W||q!==null)&&U(!0)}),window.setInterval(()=>{const l=e.tickElapsed(),d=document.getElementById("yappClock");d&&!e.solved&&!e.isBoardBlocked()&&(d.textContent=ue(l));const n=document.getElementById("yappCountdown");n&&(n.textContent=Te(Le()))},500),ct({mountedDateKey:p,isMidAttempt:()=>!e.solved&&!e.isBoardBlocked()&&e.path.length>1}),r()}const He=document.getElementById("yapp-app");He&&At(He);
