import{m as Lt,h as At,f as Ce,S as Mt,r as Bt,g as qt,a as Tt,D as Pt,s as It,p as P,b as Ze,c as Qe,w as Ut,d as Je,e as Nt,C as Rt,i as Ft,j as zt,k as Re,l as Yt,n as Ht,o as Gt,q as et,t as jt,u as Ot,v as Kt,x as _t,y as pe,G as tt,z as st,A as nt,B as Vt,E as Wt,F as ot,H as Xt,I as Zt}from"./rng.hGsKJih7.js";const Qt={crimson:{name:"Crimson",color:"#d61f1f",short:"R"},jade:{name:"Cobalt",color:"#1546d4",short:"B"},ink:{name:"Ink",color:"#141822",short:"K"}},qe={red:{name:"Red Dragon",color:"#d61f1f",kanji:"中",short:"R"},green:{name:"Teal Dragon",color:"#0e8c82",kanji:"發",short:"T"},white:{name:"Slate Dragon",color:"#2c3a52",kanji:"白",short:"S"}},B={easy:{label:"Easy",suits:["crimson","jade"],dragons:["red"],columns:6,freeCells:3,cardCount:23,tagline:"1 Dragon · 23 tiles"},medium:{label:"Medium",suits:["crimson","jade","ink"],dragons:["red","green"],columns:7,freeCells:3,cardCount:36,tagline:"2 Dragons · 36 tiles"},hard:{label:"Hard",suits:["crimson","jade","ink"],dragons:["red","green","white"],columns:8,freeCells:3,cardCount:40,tagline:"3 Dragons · 40 tiles"}};function ve(t){return`YADS-DAILY-${t}`}function Jt(t){const s=B[t],o=[];let a=1;for(const l of s.suits)for(let e=1;e<=9;e++)o.push({id:a++,kind:"num",suit:l,rank:e});for(const l of s.dragons)for(let e=0;e<4;e++)o.push({id:a++,kind:"dragon",dragon:l});return o.push({id:a++,kind:"flower"}),o}function U(t,s){return t?t.kind!=="num"||s.kind!=="num"?!1:t.suit!==s.suit&&t.rank===s.rank+1:!0}function de(t,s){if(s<0||s>=t.length)return!1;if(s===t.length-1)return!0;for(let o=s;o<t.length-1;o++)if(!U(t[o],t[o+1]))return!1;return!0}function N(t,s){return s.kind==="flower"?!t.flowerCollected:s.kind!=="num"?!1:t.foundations[s.suit]+1===s.rank}function at(t,s){if(s.kind==="flower")return!t.flowerCollected;if(!N(t,s)||s.kind!=="num")return!1;if(s.rank<=2)return!0;const o=B[t.tier],a=Math.min(...o.suits.filter(l=>l!==s.suit).map(l=>t.foundations[l]));return s.rank<=a+1}function ze(t){return{tier:t.tier,columns:t.columns.map(s=>s.slice()),free:t.free.map(s=>s?{...s}:null),foundations:{...t.foundations},flowerCollected:t.flowerCollected,lockedDragons:{...t.lockedDragons}}}function Ge(t,s){let o=0;for(const a of t.columns){const l=a[a.length-1];l&&l.kind==="dragon"&&l.dragon===s&&o++}for(const a of t.free)a&&a.kind==="card"&&a.card.kind==="dragon"&&a.card.dragon===s&&o++;return o}function Te(t,s){if(t.lockedDragons[s]||Ge(t,s)!==4)return-1;for(let o=0;o<t.free.length;o++){const a=t.free[o];if(a&&a.kind==="card"&&a.card.kind==="dragon"&&a.card.dragon===s)return o}for(let o=0;o<t.free.length;o++)if(t.free[o]===null)return o;return-1}function G(t,s){return Te(t,s)!==-1}function Pe(t){const s=B[t.tier];if(!t.flowerCollected)return!1;for(const o of s.suits)if(t.foundations[o]<9)return!1;for(const o of s.dragons)if(!t.lockedDragons[o])return!1;return!0}function gt(t){for(let s=0;s<t.free.length;s++){const o=t.free[s];if(o&&o.kind==="card"&&at(t,o.card)){const a=o.card;return{card:a,from:{zone:"free",slot:s},toFoundation:a.kind==="flower"?"flower":a.kind==="num"?a.suit:"flower"}}}for(let s=0;s<t.columns.length;s++){const o=t.columns[s];if(o.length===0)continue;const a=o[o.length-1];if(at(t,a))return{card:a,from:{zone:"col",col:s,idx:o.length-1},toFoundation:a.kind==="flower"?"flower":a.kind==="num"?a.suit:"flower"}}return null}function mt(t){const s=gt(t);return s?(s.from.zone==="free"?t.free[s.from.slot]=null:t.columns[s.from.col].pop(),s.card.kind==="flower"?t.flowerCollected=!0:s.card.kind==="num"&&(t.foundations[s.card.suit]=s.card.rank),s):null}function te(t){let s=0;for(;mt(t);)s++;return s}function ke(t,s){const o=B[t.tier],a={tier:t.tier,columns:t.columns.map(l=>l.slice()),free:Array.from({length:o.freeCells},()=>null),foundations:{crimson:0,jade:0,ink:0},flowerCollected:!1,lockedDragons:{red:!1,green:!1,white:!1}};return s?.autoCollect!==!1&&te(a),a}function yt(t,s,o){const a=o?.autoCollect!==!1;if(s.t==="c2c"){const{from:l,idx:e,to:d}=s;if(l===d||l<0||l>=t.columns.length||d<0||d>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid column index"};const f=t.columns[l];if(!de(f,e))return{ok:!1,autoCollected:0,reason:"Not a movable descending run"};const g=t.columns[d];if(!U(g[g.length-1],f[e]))return{ok:!1,autoCollected:0,reason:"Target column cannot accept card"};const w=f.splice(e);return g.push(...w),{ok:!0,autoCollected:a?te(t):0}}if(s.t==="c2f"){const{from:l,slot:e}=s;if(l<0||l>=t.columns.length||e<0||e>=t.free.length)return{ok:!1,autoCollected:0,reason:"Invalid slot or column"};const d=t.columns[l];if(d.length===0||t.free[e]!==null)return{ok:!1,autoCollected:0,reason:"Empty source or occupied free cell"};const f=d.pop();return t.free[e]={kind:"card",card:f},{ok:!0,autoCollected:a?te(t):0}}if(s.t==="c2d"){const{from:l}=s;if(l<0||l>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid column"};const e=t.columns[l];if(e.length===0)return{ok:!1,autoCollected:0,reason:"Empty column"};const d=e[e.length-1];return N(t,d)?(e.pop(),d.kind==="flower"?t.flowerCollected=!0:d.kind==="num"&&(t.foundations[d.suit]=d.rank),{ok:!0,autoCollected:a?te(t):0}):{ok:!1,autoCollected:0,reason:"Card cannot go to foundation yet"}}if(s.t==="f2c"){const{slot:l,to:e}=s;if(l<0||l>=t.free.length||e<0||e>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid free slot or column"};const d=t.free[l];if(!d||d.kind!=="card")return{ok:!1,autoCollected:0,reason:"Free cell does not hold a movable card"};const f=t.columns[e];return U(f[f.length-1],d.card)?(t.free[l]=null,f.push(d.card),{ok:!0,autoCollected:a?te(t):0}):{ok:!1,autoCollected:0,reason:"Column cannot accept card"}}if(s.t==="f2d"){const{slot:l}=s;if(l<0||l>=t.free.length)return{ok:!1,autoCollected:0,reason:"Invalid free slot"};const e=t.free[l];if(!e||e.kind!=="card")return{ok:!1,autoCollected:0,reason:"Free cell empty or locked"};if(!N(t,e.card))return{ok:!1,autoCollected:0,reason:"Card cannot go to foundation yet"};const d=e.card;return t.free[l]=null,d.kind==="flower"?t.flowerCollected=!0:d.kind==="num"&&(t.foundations[d.suit]=d.rank),{ok:!0,autoCollected:a?te(t):0}}if(s.t==="lock"){if(!B[t.tier].dragons.includes(s.dragon))return{ok:!1,autoCollected:0,reason:"Dragon not active in this tier"};const e=Te(t,s.dragon);if(e===-1)return{ok:!1,autoCollected:0,reason:"Dragon set not ready to lock"};for(const f of t.columns){const g=f[f.length-1];g&&g.kind==="dragon"&&g.dragon===s.dragon&&f.pop()}for(let f=0;f<t.free.length;f++){const g=t.free[f];g&&g.kind==="card"&&g.card.kind==="dragon"&&g.card.dragon===s.dragon&&(t.free[f]=null)}return t.free[e]={kind:"locked",dragon:s.dragon},t.lockedDragons[s.dragon]=!0,{ok:!0,autoCollected:a?te(t):0,lockedDragon:s.dragon,lockedSlot:e}}return{ok:!1,autoCollected:0,reason:"Unknown action"}}function es(t){const s=B[t.tier];for(const a of s.dragons)if(G(t,a))return!0;const o=t.free.some(a=>a===null);for(let a=0;a<t.free.length;a++){const l=t.free[a];if(!(!l||l.kind!=="card")){if(N(t,l.card))return!0;for(let e=0;e<t.columns.length;e++)if(U(t.columns[e][t.columns[e].length-1],l.card))return!0}}for(let a=0;a<t.columns.length;a++){const l=t.columns[a];if(l.length===0)continue;if(o)return!0;const e=l[l.length-1];if(N(t,e))return!0;for(let d=l.length-1;d>=0&&de(l,d);d--)for(let f=0;f<t.columns.length;f++)if(f!==a&&!(t.columns[f].length===0&&d===0)&&U(t.columns[f][t.columns[f].length-1],l[d]))return!0}return!1}function ts(t){const s=B[t.tier],o=[];for(const l of s.dragons)G(t,l)&&o.push({t:"lock",dragon:l});for(let l=0;l<t.free.length;l++){const e=t.free[l];if(!e||e.kind!=="card")continue;N(t,e.card)&&o.push({t:"f2d",slot:l});let d=!1;for(let f=0;f<t.columns.length;f++){const g=t.columns[f];g.length===0?d||(o.push({t:"f2c",slot:l,to:f}),d=!0):U(g[g.length-1],e.card)&&o.push({t:"f2c",slot:l,to:f})}}const a=t.columns.findIndex(l=>l.length===0);for(let l=0;l<t.columns.length;l++){const e=t.columns[l];if(e.length===0)continue;const d=e[e.length-1];N(t,d)&&o.push({t:"c2d",from:l});let f=e.length-1;for(;f>0&&U(e[f-1],e[f]);)f--;for(let g=f;g<e.length;g++){const w=e[g];for(let L=0;L<t.columns.length;L++){if(L===l)continue;const q=t.columns[L];q.length===0?g>0&&g===f&&L===a&&o.push({t:"c2c",from:l,idx:g,to:L}):U(q[q.length-1],w)&&o.push({t:"c2c",from:l,idx:g,to:L})}}}if(o.length===0){const l=t.free.findIndex(e=>e===null);if(l!==-1)for(let e=0;e<t.columns.length;e++)t.columns[e].length>0&&o.push({t:"c2f",from:e,slot:l})}return o}function lt(t){return t.kind==="flower"?"F":t.kind==="dragon"?`D${t.dragon[0]}`:`${t.suit[0]}${t.rank}`}function it(t){const s=`${t.foundations.crimson}${t.foundations.jade}${t.foundations.ink}${t.flowerCollected?1:0}`,o=t.free.map(l=>l?l.kind==="locked"?`L${l.dragon[0]}`:lt(l.card):"_").sort().join(","),a=t.columns.map(l=>l.map(lt).join(".")).sort().join("|");return`${s}#${o}#${a}`}function rt(t){const s=B[t.tier];let o=0;for(const a of s.suits)o+=t.foundations[a]*40;t.flowerCollected&&(o+=25);for(const a of s.dragons)t.lockedDragons[a]?o+=160:o+=Ge(t,a)*18;for(const a of t.free)a===null&&(o+=22);for(const a of t.columns){a.length===0&&(o+=34);for(let l=0;l<a.length-1;l++)U(a[l],a[l+1])?o+=14:o-=6}return o}function ss(t){const s=B[t.tier],o=[];for(const e of s.dragons)if(G(t,e))return[{t:"lock",dragon:e}];for(let e=0;e<t.free.length;e++){const d=t.free[e];d&&d.kind==="card"&&N(t,d.card)&&o.push({t:"f2d",slot:e})}for(let e=0;e<t.columns.length;e++){const d=t.columns[e];d.length>0&&N(t,d[d.length-1])&&o.push({t:"c2d",from:e})}const a=t.columns.findIndex(e=>e.length===0),l=t.free.findIndex(e=>e===null);for(let e=0;e<t.free.length;e++){const d=t.free[e];if(!d||d.kind!=="card")continue;let f=!1;for(let g=0;g<t.columns.length;g++)t.columns[g].length!==0&&U(t.columns[g][t.columns[g].length-1],d.card)&&(o.push({t:"f2c",slot:e,to:g}),f=!0);!f&&a!==-1&&o.push({t:"f2c",slot:e,to:a})}for(let e=0;e<t.columns.length;e++){const d=t.columns[e];if(d.length===0)continue;let f=d.length-1;for(;f>0&&U(d[f-1],d[f]);)f--;for(let g=f;g<d.length;g++){const w=d[g];for(let L=0;L<t.columns.length;L++){if(L===e)continue;const q=t.columns[L];if(q.length===0){if(g===0||L!==a||g>f)continue;o.push({t:"c2c",from:e,idx:g,to:L})}else if(U(q[q.length-1],w)){if(g>0){const V=d[g-1],se=q[q.length-1];if(V.kind==="num"&&se.kind==="num"&&V.rank===se.rank&&g>f)continue}o.push({t:"c2c",from:e,idx:g,to:L})}}}}if(l!==-1)for(let e=0;e<t.columns.length;e++)t.columns[e].length!==0&&(t.columns[e].length===1&&a!==-1||o.push({t:"c2f",from:e,slot:l}));return o}function ns(t,s=1600){if(Pe(t))return 0;const o=new Set([it(t)]),a=[{state:ze(t),moves:0,priority:rt(t)}];let l=0;for(;a.length>0&&l<s;){let e=0;for(let g=1;g<a.length;g++)a[g].priority>a[e].priority&&(e=g);const d=a[e];a[e]=a[a.length-1],a.pop(),l++;const f=ss(d.state);for(const g of f){const w=ze(d.state);if(!yt(w,g).ok)continue;const q=d.moves+1;if(Pe(w))return q;const V=it(w);if(o.has(V))continue;o.add(V);const se=rt(w)-q*3;a.push({state:w,moves:q,priority:se}),a.length>420&&(a.sort((F,j)=>j.priority-F.priority),a.length=220)}}return null}function dt(t,s,o){const a=B[s],l=Lt(At(`${t}::${s}::a${o}`)),e=Jt(s);for(let f=e.length-1;f>0;f--){const g=Math.floor(l()*(f+1));[e[f],e[g]]=[e[g],e[f]]}const d=Array.from({length:a.columns},()=>[]);for(let f=0;f<e.length;f++)d[f%a.columns].push(e[f]);return d}function ct(t,s){const a=s==="easy"?700:s==="medium"?1400:1800;for(let d=0;d<48;d++){const f=dt(t,s,d),w=ke({tier:s,columns:f});if(Pe(w))continue;const L=ns(w,a);if(L!==null&&L>=(s==="easy"?6:12)){const q=Math.max(L,Math.round(L*1.15));return{seed:t,tier:s,columns:f,parMoves:q,solverMoves:L}}}const l=dt(t,s,0),e=s==="easy"?24:s==="medium"?44:58;return{seed:t,tier:s,columns:l,parMoves:e,solverMoves:e}}function os(t){const s=t.tier==="easy"?1e4:t.tier==="medium"?14e3:2e4,o=t.moves-t.parMoves,a=o<=0,l=a?3e3+Math.min(1200,Math.abs(o)*100):Math.max(0,Math.round(2800-o*110)),e=Math.max(0,1e3-t.undos*150-t.resets*300),d=Math.max(0,Math.round(1200-t.elapsedSec*3.5));return{total:s+l+e+d,base:s,efficiencyBonus:l,cleanBonus:e,speedBonus:d,isUnderPar:a}}function as(t){const s=B[t.tier],o=t.isDaily?`Y.A.D.S. Daily #${t.puzzleNumber} (${s.label})`:`Y.A.D.S. Free Play (${s.label})`,a=t.moves<=t.parMoves?"★ Under Par!":`Par ${t.parMoves}`,l=[o,`🐉 ${t.moves} moves (${a}) · ⏱ ${Ce(t.elapsedSec)}`,`🏆 ${t.score.toLocaleString()} pts`];if(t.isDaily&&t.dayCompletions){const e=t.dayCompletions,d=["easy","medium","hard"].map(f=>{const g=e[f];return g?g.moves<=g.optimal?`${B[f].label[0]} 🟩★`:`${B[f].label[0]} 🟩`:`${B[f].label[0]} ⬜`}).join(" · ");l.push(d)}return l.push("threetenlabs.com/yads"),l.join(`
`)}const ut="ttl_yads_free_session_v1",Fe="ttl_signed_in_hint_v1";function ft(t){return t==="medium"||t==="hard"?t:"easy"}class ls{constructor(s){this.signedInUser=null,this.selection=null,this.moveLog=[],this.undoStack=[],this.undos=0,this.resets=0,this.solved=!1,this.dailyPendingStart=!1,this.lockedCompletion=null,this.freeSolvedScore=null,this.freeSolvedSec=0,this.elapsedSec=0,this.dateKey=s.dateKey,this.store=s.store,this.local="localStorage"in s?s.localStorage??null:typeof localStorage<"u"?localStorage:null,this.session="sessionStorage"in s?s.sessionStorage??null:typeof sessionStorage<"u"?sessionStorage:null,this.now=s.now??(()=>Date.now()),this.studio=s.studio??new Mt({storage:this.local,now:this.now}),this.seedFactory=s.seedFactory??(()=>Bt("YADS"));const o=s.sharedSeed||null,a=o?null:this.loadSavedFreeSession(),l=this.readSessionHint();this.mode=o?"free":l?"daily":"free",this.tier=o?ft(s.sharedTier):this.mode==="daily"?this.pickInitialDailyTier():a?.tier??"easy";const e=this.mode==="daily"?ve(this.dateKey):o??a?.seed??this.seedFactory();this.deal=ct(e,this.tier),this.state=ke(this.deal),this.startMs=this.now(),this.loadDeal(e)}isDailyGated(){return this.mode==="daily"&&!this.signedInUser}isBoardBlocked(){return this.isDailyGated()||this.dailyPendingStart}startDailyAttempt(s){if(this.mode!=="daily"||!this.signedInUser||this.solved||!this.dailyPendingStart)return!1;const o=this.store.getOrStartWip(this.dateKey,this.tier);return this.dailyPendingStart=!1,this.startMs=o.startedAtMs,this.resets=o.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3)),s?.deferOpeningAutoCollect||te(this.state),!0}pickInitialDailyTier(){const s=this.store.getDayCompletions(this.dateKey);return s.easy?s.medium?"hard":"medium":"easy"}getDayCompletions(){return this.store.getDayCompletions(this.dateKey)}getStats(){return this.store.getStats()}getStudioState(){return this.studio.getState()}readSessionHint(){if(!this.local)return!1;try{return this.local.getItem(Fe)==="1"}catch{return!1}}writeSessionHint(s){if(this.local)try{s?this.local.setItem(Fe,"1"):this.local.removeItem(Fe)}catch{}}loadSavedFreeSession(){if(!this.session)return null;try{const s=this.session.getItem(ut);if(!s)return null;const o=JSON.parse(s);if(o.seed)return{seed:o.seed,tier:ft(o.tier)}}catch{}return null}saveFreeSession(s,o){if(this.session)try{this.session.setItem(ut,JSON.stringify({seed:s,tier:o}))}catch{}}makeClearedState(s){const o=B[s],a=Array.from({length:o.freeCells},(l,e)=>e<o.dragons.length?{kind:"locked",dragon:o.dragons[e]}:null);return{tier:s,columns:Array.from({length:o.columns},()=>[]),free:a,foundations:{crimson:o.suits.includes("crimson")?9:0,jade:o.suits.includes("jade")?9:0,ink:o.suits.includes("ink")?9:0},flowerCollected:!0,lockedDragons:{red:o.dragons.includes("red"),green:o.dragons.includes("green"),white:o.dragons.includes("white")}}}loadDeal(s){if(this.deal=ct(s,this.tier),this.state=ke(this.deal,{autoCollect:this.mode!=="free"}),this.selection=null,this.moveLog=[],this.undoStack=[],this.undos=0,this.freeSolvedScore=null,this.freeSolvedSec=0,this.mode==="daily")if(!!!(this.signedInUser||this.readSessionHint()))this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.elapsedSec=0,this.resets=0;else{const a=this.store.getCompletion(this.dateKey,this.tier);if(a)this.lockedCompletion=a,this.solved=!0,this.dailyPendingStart=!1,this.elapsedSec=a.elapsedSec,this.resets=a.resets,this.state=this.makeClearedState(this.tier);else if(this.signedInUser){this.lockedCompletion=null,this.solved=!1;const l=this.store.getWip(this.dateKey,this.tier);l?(this.dailyPendingStart=!1,this.startMs=l.startedAtMs,this.resets=l.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))):(this.dailyPendingStart=!0,this.state=ke(this.deal,{autoCollect:!1}),this.startMs=0,this.resets=0,this.elapsedSec=0)}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!this.store.getWip(this.dateKey,this.tier),this.dailyPendingStart&&(this.state=ke(this.deal,{autoCollect:!1})),this.elapsedSec=0,this.resets=0}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.resets=0,this.startMs=0,this.elapsedSec=0,this.saveFreeSession(this.deal.seed,this.tier)}setSignedInUser(s){const o=this.signedInUser?.uid??this.signedInUser?.name??null,a=s?.uid??s?.name??null;this.signedInUser=s,this.writeSessionHint(!!s),o!==a&&this.mode==="daily"&&this.loadDeal(ve(this.dateKey))}hydrateCloudCompletions(s){let o=!1;for(const a of["easy","medium","hard"]){const l=s[a];l&&!this.store.getCompletion(this.dateKey,a)&&(this.store.saveCompletion(l),o=!0)}o&&this.mode==="daily"&&this.loadDeal(ve(this.dateKey))}signInPreview(s,o="Helf"){this.setSignedInUser({uid:`test_${o}`,name:o,provider:s})}signOutPreview(){this.setSignedInUser(null)}setMode(s){if(s===this.mode)return!1;if(this.mode=s,s==="daily")this.tier=this.pickInitialDailyTier(),this.loadDeal(ve(this.dateKey));else{const o=this.loadSavedFreeSession();o?(this.tier=o.tier,this.loadDeal(o.seed)):this.loadDeal(this.seedFactory())}return!0}setTier(s){if(s===this.tier)return!1;this.tier=s;const o=this.mode==="daily"?ve(this.dateKey):this.seedFactory();return this.loadDeal(o),!0}dealNewFreeBoard(s){this.mode="free",this.loadDeal(s??this.seedFactory())}openDailyTier(s){this.mode="daily",this.tier=s??this.pickInitialDailyTier(),this.loadDeal(ve(this.dateKey))}selectColumnCard(s,o){if(this.solved||this.isBoardBlocked())return!1;const a=this.state.columns[s];return!a||!de(a,o)?!1:this.selection&&this.selection.zone==="col"&&this.selection.col===s&&this.selection.idx===o?(this.selection=null,!0):(this.selection={zone:"col",col:s,idx:o},!0)}selectFreeCell(s){if(this.solved||this.isBoardBlocked())return!1;const o=this.state.free[s];return!o||o.kind!=="card"?!1:this.selection&&this.selection.zone==="free"&&this.selection.slot===s?(this.selection=null,!0):(this.selection={zone:"free",slot:s},!0)}clearSelection(){this.selection=null}finalizeWinIfNeeded(){if(this.solved||!Pe(this.state))return{wonNow:!1,isUnderPar:!1,newlyEarned:[]};this.solved=!0,this.elapsedSec=this.startMs>0?Math.max(1,Math.floor((this.now()-this.startMs)/1e3)):1;const s=os({moves:this.moveLog.length,parMoves:this.deal.parMoves,elapsedSec:this.elapsedSec,undos:this.undos,resets:this.resets,tier:this.tier});let o=[];if(this.mode==="daily"){const a=!!this.store.getCompletion(this.dateKey,this.tier),l={dateKey:this.dateKey,tier:this.tier,moves:this.moveLog.length,optimal:this.deal.parMoves,elapsedSec:this.elapsedSec,resets:this.resets,score:s.total,completedAt:new Date(this.now()).toISOString()};if(this.store.saveCompletion(l),this.lockedCompletion=this.store.getCompletion(this.dateKey,this.tier)??l,!a){const e=this.store.getDayCompletions(this.dateKey),d=!!(e.easy&&e.medium&&e.hard);o=this.studio.recordDailyCompletion({gameId:"yads",dateKey:this.dateKey,tier:this.tier,moves:l.moves,optimal:l.optimal,elapsedSec:l.elapsedSec,resets:l.resets,undos:this.undos,isTripleSweep:d}).newlyEarned}}else this.freeSolvedScore=s.total,this.freeSolvedSec=this.elapsedSec;return{wonNow:!0,isUnderPar:s.isUnderPar,newlyEarned:o}}performAction(s,o){if(this.solved||this.isBoardBlocked())return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const a={state:ze(this.state),moveLog:this.moveLog.slice()},l=yt(this.state,s,{autoCollect:!o?.deferAutoCollect});if(!l.ok)return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};this.mode==="free"&&this.startMs===0&&(this.startMs=this.now()),this.undoStack.push(a),this.moveLog.push(s),this.selection=null;const e=this.finalizeWinIfNeeded();return{moved:!0,autoCollected:l.autoCollected,lockedDragon:l.lockedDragon,wonNow:e.wonNow,isUnderPar:e.isUnderPar,newlyEarned:e.newlyEarned}}peekNextAutoCollect(){return this.solved||this.isBoardBlocked()?null:gt(this.state)}stepAutoCollect(){if(this.solved||this.isBoardBlocked())return{step:null,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const s=mt(this.state);if(!s)return{step:null,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const o=this.finalizeWinIfNeeded();return{step:s,wonNow:o.wonNow,isUnderPar:o.isUnderPar,newlyEarned:o.newlyEarned}}quickMoveFromColumn(s,o,a){const l=this.state.columns[s];if(!l||!de(l,o))return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const e=o===l.length-1,d=l[o];if(e&&d.kind==="dragon"&&G(this.state,d.dragon))return this.performAction({t:"lock",dragon:d.dragon},a);if(e&&N(this.state,d))return this.performAction({t:"c2d",from:s},a);for(let g=0;g<this.state.columns.length;g++)if(!(g===s||this.state.columns[g].length===0)&&U(this.state.columns[g][this.state.columns[g].length-1],d))return this.performAction({t:"c2c",from:s,idx:o,to:g},a);if(e){const g=this.state.free.findIndex(w=>w===null);if(g!==-1)return this.performAction({t:"c2f",from:s,slot:g},a)}const f=this.state.columns.findIndex((g,w)=>w!==s&&g.length===0);return f!==-1&&o>0?this.performAction({t:"c2c",from:s,idx:o,to:f},a):{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]}}quickMoveFromFree(s,o){const a=this.state.free[s];if(!a||a.kind!=="card")return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};if(a.card.kind==="dragon"&&G(this.state,a.card.dragon))return this.performAction({t:"lock",dragon:a.card.dragon},o);if(N(this.state,a.card))return this.performAction({t:"f2d",slot:s},o);for(let e=0;e<this.state.columns.length;e++)if(this.state.columns[e].length!==0&&U(this.state.columns[e][this.state.columns[e].length-1],a.card))return this.performAction({t:"f2c",slot:s,to:e},o);const l=this.state.columns.findIndex(e=>e.length===0);return l!==-1?this.performAction({t:"f2c",slot:s,to:l},o):{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]}}lockDragon(s){return this.performAction({t:"lock",dragon:s})}undo(){if(this.solved||this.isBoardBlocked()||this.undoStack.length===0)return!1;const s=this.undoStack.pop();return this.state=s.state,this.moveLog=s.moveLog,this.undos+=1,this.selection=null,!0}restartSameDeal(){if(this.isBoardBlocked()||this.solved&&this.mode==="daily"||!this.solved&&this.moveLog.length===0)return!1;if(this.mode==="daily"){const s=this.store.incrementWipReset(this.dateKey,this.tier);this.resets=s.resets}else this.solved?(this.solved=!1,this.freeSolvedScore=null,this.freeSolvedSec=0,this.startMs=0,this.elapsedSec=0,this.resets=0,this.undos=0):this.resets+=1;return this.state=ke(this.deal,{autoCollect:this.mode!=="free"}),this.selection=null,this.moveLog=[],this.undoStack=[],!0}tickElapsed(){return!this.solved&&!this.isBoardBlocked()&&this.startMs>0&&(this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))),this.elapsedSec}isStuck(){return this.solved||this.isBoardBlocked()?!1:!es(this.state)}getValidDestinations(){const s=new Set,o=new Set;let a=!1;if(!this.selection||this.solved||this.isBoardBlocked())return{columns:s,freeSlots:o,foundation:a};if(this.selection.zone==="col"){const{col:l,idx:e}=this.selection,d=this.state.columns[l];if(!d||e>=d.length)return{columns:s,freeSlots:o,foundation:a};const f=d[e],g=e===d.length-1;if(g&&N(this.state,f)&&(a=!0),g)for(let w=0;w<this.state.free.length;w++)this.state.free[w]===null&&o.add(w);for(let w=0;w<this.state.columns.length;w++)w!==l&&U(this.state.columns[w][this.state.columns[w].length-1],f)&&s.add(w)}else{const l=this.state.free[this.selection.slot];if(!l||l.kind!=="card")return{columns:s,freeSlots:o,foundation:a};N(this.state,l.card)&&(a=!0);for(let e=0;e<this.state.columns.length;e++)U(this.state.columns[e][this.state.columns[e].length-1],l.card)&&s.add(e)}return{columns:s,freeSlots:o,foundation:a}}getLockableDragons(){return this.solved||this.isBoardBlocked()?[]:B[this.tier].dragons.filter(s=>G(this.state,s))}}const pt={crimson:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor"/></svg>',jade:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="6.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/></svg>',ink:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5L20.5 12L12 21.5L3.5 12L12 2.5Z"/><circle cx="12" cy="12" r="3.2" fill="#fbf8f0"/></svg>'},Ye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C16.2 3 19.5 6.1 19.5 10C19.5 12.7 17.5 14.8 14.9 15.5C17.5 16.7 18.8 18.8 17.9 21.2C15.8 20 13.7 19.4 12 19.4C10.3 19.4 8.2 20 6.1 21.2C5.2 18.8 6.5 16.7 9.1 15.5C6.5 14.8 4.5 12.7 4.5 10C4.5 6.1 7.8 3 12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.2" cy="9.6" r="1.4" fill="currentColor"/><circle cx="14.8" cy="9.6" r="1.4" fill="currentColor"/><path d="M8.5 13.2Q12 15.4 15.5 13.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',He='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.5C14.2 7.2 14.8 10.6 12 15C9.2 10.6 9.8 7.2 12 3.5Z"/><path fill="currentColor" opacity="0.82" d="M12 15C15 11.4 18.2 10 20.5 11.2C18.6 14.8 15.6 16.8 12 16.8C8.4 16.8 5.4 14.8 3.5 11.2C5.8 10 9 11.4 12 15Z"/><path d="M7.5 19.2H16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',is='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>';function re(t){if(t.kind==="flower")return`
      <div class="yc-head"><span class="yc-rank">✦</span><span class="yc-suit-sm">${He}</span></div>
      <div class="yc-mid">${He}</div>
      <div class="yc-foot">LOTUS</div>
    `;if(t.kind==="dragon"){const o=qe[t.dragon];return`
      <div class="yc-head"><span class="yc-rank">${o.kanji}</span><span class="yc-suit-sm">${Ye}</span></div>
      <div class="yc-mid">${Ye}</div>
      <div class="yc-foot">${o.short}</div>
    `}const s=pt[t.suit];return`
    <div class="yc-head"><span class="yc-rank">${t.rank}</span><span class="yc-suit-sm">${s}</span></div>
    <div class="yc-mid">${s}</div>
    <div class="yc-foot">${t.rank}</div>
  `}function $e(t){return t.kind==="flower"?"yads-card s-flower":t.kind==="dragon"?`yads-card is-dragon d-${t.dragon}`:`yads-card s-${t.suit}`}function rs(t){const s=new Pt("yads"),o=qt(),a=Tt(o),l=new URLSearchParams(window.location.search),e=new ls({dateKey:o,store:s,sharedSeed:l.get("seed"),sharedTier:l.get("tier")});let d=!1,f=!1,g=null,w=null,L=[],q=!0,V=!1,se=0,F=null,j=!1,z=!1,Ie=null,Y=!1,ne="",ce="robohash",Ee={},ue=!1,X=null,fe=!1,be="yads",oe=!1,ae=0,Z=!1,le=[],xe=null,Ue=!1,De=null,E=null,W=!1,he=0,Q=[],Se=null,Le=null;function je(){for(const n of Q)n.getAnimations?.().forEach(c=>c.cancel()),n.remove();Q=[]}function R(n=!1){const c=E!==null||W||Q.length>0;if(he++,E=null,W=!1,je(),!!c)if(n)m();else{t.querySelectorAll(".hint-src").forEach(r=>r.classList.remove("hint-src")),t.querySelectorAll(".hint-dst").forEach(r=>r.classList.remove("hint-dst"));const y=t.querySelector("#btnHint");y&&y.classList.remove("is-hinting")}}function vt(n){const c=[],y=r=>{const v=e.state.columns[r];if(v&&v.length>0){const h=t.querySelector(`[data-card-col="${r}"][data-card-idx="${v.length-1}"]`);if(h){const u=h.getBoundingClientRect(),b=Math.min(28,Math.max(18,u.height*.28));return new DOMRect(u.left,u.top+b,u.width,u.height)}}const S=t.querySelector(`[data-col="${r}"]`);if(!S)return null;const i=S.getBoundingClientRect();return new DOMRect(i.left+4,i.top+4,Math.max(40,i.width-8),Math.max(56,(i.width-8)*1.38))};if(n.t==="lock"){const r=Te(e.state,n.dragon),S=(r!==-1?t.querySelector(`[data-free-slot="${r}"]`):t.querySelector(`[data-lock-dragon="${n.dragon}"]`))?.getBoundingClientRect();if(S){for(let i=0;i<e.state.columns.length;i++){const h=e.state.columns[i],u=h[h.length-1];if(u&&u.kind==="dragon"&&u.dragon===n.dragon){const b=t.querySelector(`[data-card-col="${i}"][data-card-idx="${h.length-1}"]`);b&&c.push({cards:[u],fromRect:b.getBoundingClientRect(),toRect:S})}}for(let i=0;i<e.state.free.length;i++){const h=e.state.free[i];if(h&&h.kind==="card"&&h.card.kind==="dragon"&&h.card.dragon===n.dragon){const u=t.querySelector(`[data-free-card="${i}"]`);u&&c.push({cards:[h.card],fromRect:u.getBoundingClientRect(),toRect:S})}}}}else if(n.t==="c2c"){const r=e.state.columns[n.from],v=r?r.slice(n.idx):[],S=t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${n.idx}"]`),i=y(n.to);v.length>0&&S&&i&&c.push({cards:v,fromRect:S.getBoundingClientRect(),toRect:i})}else if(n.t==="c2f"){const r=e.state.columns[n.from],v=r?.[r.length-1],S=r?t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${r.length-1}"]`):null,i=t.querySelector(`[data-free-slot="${n.slot}"]`);v&&S&&i&&c.push({cards:[v],fromRect:S.getBoundingClientRect(),toRect:i.getBoundingClientRect()})}else if(n.t==="c2d"){const r=e.state.columns[n.from],v=r?.[r.length-1],S=r?t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${r.length-1}"]`):null,i=v?.kind==="flower"?"flower":v?.kind==="num"?v.suit:"flower",h=t.querySelector(`[data-foundation="${i}"]`);v&&S&&h&&c.push({cards:[v],fromRect:S.getBoundingClientRect(),toRect:h.getBoundingClientRect()})}else if(n.t==="f2c"){const r=e.state.free[n.slot],v=t.querySelector(`[data-free-card="${n.slot}"]`),S=y(n.to);r?.kind==="card"&&v&&S&&c.push({cards:[r.card],fromRect:v.getBoundingClientRect(),toRect:S})}else if(n.t==="f2d"){const r=e.state.free[n.slot],v=t.querySelector(`[data-free-card="${n.slot}"]`),S=r?.kind==="card"?r.card.kind==="flower"?"flower":r.card.kind==="num"?r.card.suit:"flower":"flower",i=t.querySelector(`[data-foundation="${S}"]`);r?.kind==="card"&&v&&i&&c.push({cards:[r.card],fromRect:v.getBoundingClientRect(),toRect:i.getBoundingClientRect()})}return{flights:c}}function kt(n,c){const{flights:y}=vt(n);if(y.length===0)return new Promise(v=>window.setTimeout(v,420));const r=y.map(({cards:v,fromRect:S,toRect:i})=>new Promise(h=>{if(c!==he){h();return}const u=document.createElement("div");u.className="yads-hint-ghost",u.style.left=`${S.left}px`,u.style.top=`${S.top}px`,u.style.width=`${S.width}px`,u.innerHTML=v.map((A,I)=>`<div class="${$e(A)}" style="${I>0?"margin-top: -66%;":""} height: ${S.height}px;">${re(A)}</div>`).join(""),document.body.appendChild(u),Q.push(u);const b=i.left-S.left,D=i.top-S.top;if(typeof u.animate=="function"){const A=u.animate([{transform:"translate(0px, 0px) scale(1)",opacity:1,offset:0},{transform:`translate(${b}px, ${D}px) scale(1.03)`,opacity:1,offset:.44},{transform:`translate(${b}px, ${D}px) scale(1)`,opacity:1,offset:.72},{transform:"translate(0px, 0px) scale(1)",opacity:1,offset:1}],{duration:1400,easing:"cubic-bezier(0.25, 0.9, 0.3, 1)",fill:"forwards"}),I=()=>{u.remove(),Q=Q.filter(J=>J!==u),h()};A.onfinish=I,A.oncancel=I}else window.setTimeout(()=>{u.remove(),Q=Q.filter(A=>A!==u),h()},900)}));return Promise.all(r).then(()=>{})}async function Oe(){if(e.solved||e.isBoardBlocked()||z)return;if(W){R(!0);return}const n=ts(e.state);if(n.length===0){R(!1),P.play("undo"),Se="No legal moves left — try Undo or Restart",Le!==null&&window.clearTimeout(Le),Le=window.setTimeout(()=>{Se=null,Le=null,m()},2400),m();return}const c=++he;W=!0,Se=null,P.play("select");for(let y=0;y<n.length;y++){if(c!==he||(E=n[y],m(),await kt(n[y],c),c!==he))return;y<n.length-1&&await new Promise(r=>window.setTimeout(r,240))}c===he&&(E=null,W=!1,je(),m())}let $=null;function bt(n){n.length!==0&&(le=[...le,...n],xe!==null&&window.clearTimeout(xe),xe=window.setTimeout(()=>{le=[],xe=null,m()},4600))}async function Ke(){if(e.startDailyAttempt({deferOpeningAutoCollect:!0})&&(P.play("tile"),Ue=!0,De!==null&&window.clearTimeout(De),De=window.setTimeout(()=>{Ue=!1,De=null;const n=document.getElementById("yadsClock");n&&n.classList.remove("timer-flash")},1150),m(),e.peekNextAutoCollect())){z=!0;try{await new Promise(n=>window.setTimeout(n,220)),await Me()}finally{z=!1,m()}}}async function _e(){if(!w)return;ne=w.name,ce=Zt(w.photoUrl),X=null,ue=!1,Y=!0,m();const n=await Promise.all(tt.map(async c=>[c,await ot(w.uid,c)]));Ee=Object.fromEntries(n),m()}async function ge(n=!1){const c=++se;q=!0,m();const y=await Ot({gameId:"yads",dateKey:o,tier:e.tier,currentUid:e.signedInUser?.uid??null,forceServer:n});c===se&&(L=y.entries,V=y.live,q=!1,m())}It(async(n,c)=>{if(d=c,w=n,e.setSignedInUser(n?{uid:n.uid,email:n.email,name:n.name,photoUrl:n.photoUrl,nameIsGenerated:n.nameIsGenerated,photoIsGenerated:n.photoIsGenerated,provider:n.provider}:null),n){const y=await _t(n.uid,"yads",o);e.hydrateCloudCompletions(y),!l.get("seed")&&e.mode==="free"&&e.moveLog.length===0&&e.setMode("daily")}else Y=!1;await ge()});function Ae(n,c){if(j=!0,P.play(n?"perfect":"win"),bt(c),e.mode==="daily"&&e.signedInUser?.uid){const y=e.tier;F="Posting verified score...",m(),Kt({gameId:"yads",dateKey:o,tier:y,movesLog:e.moveLog,elapsedSec:e.lockedCompletion?.elapsedSec??e.elapsedSec,undos:e.undos,resets:e.resets}).then(async r=>{F=r.ok?r.rank?`Posted to Daily Board · Rank #${r.rank}`:"Posted to Daily Board":`Saved locally (${r.error||"offline"})`,e.tier===y&&(await ge(!0),r.ok&&L.length===0&&window.setTimeout(()=>{e.tier===y&&ge(!0)},400))})}}function Ne(n){if(n.length===0||typeof document>"u")return Promise.resolve();const c=n.map(({card:y,fromRect:r,toRect:v,durationMs:S=260})=>new Promise(i=>{const h=document.createElement("div");h.className=`${$e(y)} yads-fly-card`,h.innerHTML=re(y),h.style.left=`${r.left}px`,h.style.top=`${r.top}px`,h.style.width=`${r.width}px`,h.style.height=`${r.height}px`,document.body.appendChild(h);const u=v.left-r.left,b=v.top-r.top,D=v.width/Math.max(1,r.width),A=v.height/Math.max(1,r.height);if(typeof h.animate=="function"){const I=h.animate([{transform:"translate(0px, 0px) scale(1)",opacity:1},{transform:`translate(${u}px, ${b}px) scale(${D}, ${A})`,opacity:.98}],{duration:S,easing:"cubic-bezier(0.22, 1, 0.36, 1)",fill:"forwards"});I.onfinish=()=>{h.remove(),i()},I.oncancel=()=>{h.remove(),i()}}else h.remove(),i()}));return Promise.all(c).then(()=>{})}async function Me(){for(;;){const n=e.peekNextAutoCollect();if(!n)break;const c=n.from.zone==="free"?`[data-free-card="${n.from.slot}"]`:`[data-card-col="${n.from.col}"][data-card-idx="${n.from.idx}"]`,y=t.querySelector(c),r=t.querySelector(`[data-foundation="${n.toFoundation}"]`),v=y?.getBoundingClientRect(),S=r?.getBoundingClientRect();await new Promise(h=>window.setTimeout(h,95));const i=e.stepAutoCollect();if(!i.step)break;if(m(),P.play("collect"),v&&S&&await Ne([{card:i.step.card,fromRect:v,toRect:S,durationMs:260}]),i.wonNow){Ae(i.isUnderPar,i.newlyEarned),m();break}}}async function H(n,c=!1){if(z)return;R();let y=[],r=-1,v=null;if(n.t==="lock"){r=Te(e.state,n.dragon);const h=(r!==-1?t.querySelector(`[data-free-slot="${r}"]`):null)?.getBoundingClientRect();if(h){for(let u=0;u<e.state.columns.length;u++){const b=e.state.columns[u],D=b[b.length-1];if(D&&D.kind==="dragon"&&D.dragon===n.dragon){const A=t.querySelector(`[data-card-col="${u}"][data-card-idx="${b.length-1}"]`);A&&y.push({card:D,fromRect:A.getBoundingClientRect(),toRect:h,durationMs:340})}}for(let u=0;u<e.state.free.length;u++){const b=e.state.free[u];if(b&&b.kind==="card"&&b.card.kind==="dragon"&&b.card.dragon===n.dragon){const D=t.querySelector(`[data-free-card="${u}"]`);D&&y.push({card:b.card,fromRect:D.getBoundingClientRect(),toRect:h,durationMs:340})}}}}else if(!c){let i=null,h=null,u=null;if(n.t==="c2c")u=e.state.columns[n.from]?.[n.idx]??null,i=t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${n.idx}"]`),h=t.querySelector(`[data-col="${n.to}"]`);else if(n.t==="c2f"){const b=e.state.columns[n.from];u=b?.[b.length-1]??null,i=b?t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${b.length-1}"]`):null,h=t.querySelector(`[data-free-slot="${n.slot}"]`)}else if(n.t==="c2d"){const b=e.state.columns[n.from];u=b?.[b.length-1]??null,i=b?t.querySelector(`[data-card-col="${n.from}"][data-card-idx="${b.length-1}"]`):null;const D=u?.kind==="flower"?"flower":u?.kind==="num"?u.suit:"flower";h=t.querySelector(`[data-foundation="${D}"]`)}else if(n.t==="f2c"){const b=e.state.free[n.slot];u=b?.kind==="card"?b.card:null,i=t.querySelector(`[data-free-card="${n.slot}"]`),h=t.querySelector(`[data-col="${n.to}"]`)}else if(n.t==="f2d"){const b=e.state.free[n.slot];u=b?.kind==="card"?b.card:null,i=t.querySelector(`[data-free-card="${n.slot}"]`);const D=u?.kind==="flower"?"flower":u?.kind==="num"?u.suit:"flower";h=t.querySelector(`[data-foundation="${D}"]`)}u&&i&&h&&(v={card:u,fromRect:i.getBoundingClientRect(),toRect:h.getBoundingClientRect(),durationMs:210})}const S=e.performAction(n,{deferAutoCollect:!0});if(S.moved){z=!0;try{S.lockedDragon?(P.play("gong"),Ie=r,m(),y.length>0&&await Ne(y),window.setTimeout(()=>{Ie=null},550)):(P.play(n.t==="c2d"||n.t==="f2d"?"collect":"tile"),m(),v&&await Ne([v])),S.wonNow?(Ae(S.isUnderPar,S.newlyEarned),m()):await Me()}finally{z=!1,m()}}}async function Ve(n,c,y=0){if(!z)if(n==="col"){const r=e.state.columns[c];if(!r||!de(r,y))return;const v=y===r.length-1,S=r[y];if(v&&S.kind==="dragon"&&G(e.state,S.dragon)){await H({t:"lock",dragon:S.dragon});return}const i=e.quickMoveFromColumn(c,y,{deferAutoCollect:!0});if(!i.moved)return;z=!0;try{P.play("tile"),m(),i.wonNow?(Ae(i.isUnderPar,i.newlyEarned),m()):await Me()}finally{z=!1,m()}}else{const r=e.state.free[c];if(r&&r.kind==="card"&&r.card.kind==="dragon"&&G(e.state,r.card.dragon)){await H({t:"lock",dragon:r.card.dragon});return}const v=e.quickMoveFromFree(c,{deferAutoCollect:!0});if(!v.moved)return;z=!0;try{P.play("tile"),m(),v.wonNow?(Ae(v.isUnderPar,v.newlyEarned),m()):await Me()}finally{z=!1,m()}}}function St(){if(!Y||!w)return"";const n=Ee[ce]||w.photoUrl;return`
      <div class="yads-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Labs Profile">
        <div class="yads-modal-card" style="max-width:440px;">
          <div class="yads-modal-head">
            <div>
              <span class="tag">Three Ten Labs Profile</span>
              <h2>Edit Handle &amp; Avatar</h2>
            </div>
            <button class="yd-btn" id="btnCloseProfile" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yads-profile-hero">
            ${n?`<img class="yads-profile-avatar-lg" src="${n}" alt="" width="64" height="64" referrerpolicy="no-referrer" />`:'<div class="yads-profile-avatar-lg"></div>'}
            <div>
              <div class="yads-profile-preview-name">${pe(ne||w.name)}</div>
              <div class="yads-profile-hint">Shared across Y.A.S.S., Y.A.R.P., and Y.A.D.S. leaderboards.</div>
            </div>
          </div>

          <label class="yads-field-label" for="inputProfileName">Leaderboard Handle</label>
          <div class="yads-name-row">
            <input
              id="inputProfileName"
              class="yads-text-input"
              type="text"
              maxlength="25"
              autocomplete="off"
              value="${pe(ne)}"
              placeholder="3–25 characters"
            />
            <button class="yd-btn" id="btnRandomHandle" type="button">Random</button>
          </div>
          ${X?`<div class="yads-field-error">${pe(X)}</div>`:'<div class="yads-field-note">3–25 characters. We never pull your real name or photo from Apple or Google.</div>'}

          <div class="yads-field-label" style="margin-top:14px;">Avatar Style</div>
          <div class="yads-avatar-grid">
            ${tt.map(c=>{const y=Ee[c]||"";return`
                <button
                  type="button"
                  class="yads-avatar-choice ${ce===c?"active":""}"
                  data-avatar-style="${c}"
                >
                  ${y?`<img src="${y}" alt="${st[c]}" width="48" height="48" referrerpolicy="no-referrer" />`:"<span>...</span>"}
                  <span>${st[c]}</span>
                </button>
              `}).join("")}
          </div>

          <div class="yads-profile-actions">
            <button class="yd-btn" id="btnCancelProfile" type="button">Cancel</button>
            <button class="yd-btn yd-btn-primary" id="btnSaveProfile" type="button" ${ue?"disabled":""}>
              ${ue?"Saving...":"Save Profile"}
            </button>
          </div>
        </div>
      </div>
    `}function wt(){if(!fe)return"";const n=e.getStudioState(),c=be==="yads"?Je("yads"):[...nt];return`
      <div class="yads-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yads-modal-card">
          <div class="yads-modal-head">
            <div>
              <span class="tag">Three Ten Trophy Cabinet · ${c.filter(r=>!!n.earnedIds[r.id]).length}/${c.length}</span>
              <h2>Achievements</h2>
            </div>
            <button class="yd-btn" id="btnCloseCabinet" style="padding:5px 10px;">Close</button>
          </div>
          <div class="yads-mode-tabs" style="margin-bottom:12px;">
            <button class="yads-mode-tab ${be==="yads"?"active":""}" id="cabTabYads">Y.A.D.S. + Studio</button>
            <button class="yads-mode-tab ${be==="all"?"active":""}" id="cabTabAll">All Three Ten (${nt.length})</button>
          </div>
          <div class="yads-ach-list">
            ${c.map(r=>{const v=!!n.earnedIds[r.id],S=r.scope==="studio"?"All Games":r.scope==="yarp"?"Y.A.R.P.":r.scope==="yads"?"Y.A.D.S.":"";return`
                  <div class="yads-ach-row ${v?"earned":"locked"}">
                    <div style="flex:none;display:inline-flex;">${Re(r,v,48)}</div>
                    <div>
                      <div class="yads-ach-name">
                        <span>${r.name}</span>
                        ${S?`<span class="yads-scope-pill">${S}</span>`:""}
                      </div>
                      <div class="yads-ach-desc">${v?r.flavor:r.criteria}</div>
                    </div>
                  </div>
                `}).join("")}
          </div>
        </div>
      </div>
    `}function $t(){if(le.length===0)return"";const n=le[0],c=le.length>1?` (+${le.length-1} more)`:"";return`
      <div class="yads-toast" role="status" aria-live="polite">
        <div style="flex:none;display:inline-flex;">${Re(n,!0,42)}</div>
        <div>
          <div class="yads-toast-kicker">Achievement Unlocked${c}</div>
          <div class="yads-toast-title">${n.name}</div>
          <div class="yads-toast-sub">${n.flavor}</div>
        </div>
      </div>
    `}function m(){const n=B[e.tier],c=e.getDayCompletions(),y=e.getStats(),r=e.getStudioState(),v=Je("yads"),S=e.getValidDestinations(),i=new Set(e.getLockableDragons()),h=e.isDailyGated(),u=e.dailyPendingStart&&!h,b=e.isBoardBlocked(),D=e.isStuck(),A=e.deal.parMoves,I=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,J=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.solved?e.freeSolvedSec:e.elapsedSec,ye=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,O=e.solved&&I<=A,ie=e.mode==="daily"&&e.signedInUser?c.easy?c.medium?c.hard?null:"hard":"medium":"easy":null;Nt({user:e.signedInUser?{name:e.signedInUser.name,photoUrl:e.signedInUser.photoUrl,nameIsGenerated:e.signedInUser.nameIsGenerated}:null,onSignIn:()=>{g=null,e.openDailyTier(),m()},onOpenProfile:()=>_e(),onSignOut:async()=>{await et()}});const ee=!!(e.signedInUser||!d&&e.mode==="daily"),K=ee?Object.values(c).filter(Boolean).length:0;t.innerHTML=`
      <div class="yads-head">
        <div class="yads-head-title">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${Z?"true":"false"}" title="Switch Three Ten Labs game">
              <img class="yads-head-icon" src="/img/yads/icon.svg" alt="Y.A.D.S. icon" width="46" height="46" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>03 / Daily Solitaire</span>
                <div class="ttl-switcher-title-row"><h1>Y.A.D.S.</h1>${Rt}</div>
              </div>
            </button>
            ${Ft("yads",Z)}
          </div>
          <p class="yads-subtitle">Yet Another Dragon Solitaire · Stack descending different colors, lock matching Dragons into Free Cells, and clear 1–9.</p>
        </div>
        <div class="yads-head-tools">
          <button class="yd-btn" id="btnOpenTutorial">? How to Play</button>
          ${e.mode==="free"?'<button class="yd-btn" id="btnNewFree">New Deal</button>':""}
          <button class="yd-btn" id="btnMute" aria-label="${P.isMuted()?"Unmute sound":"Mute sound"}" title="${P.isMuted()?"Sound off":"Sound on"}">${zt(P.isMuted())}</button>
        </div>
      </div>

      <div class="ttl-mobile-switcher" aria-label="Mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes" role="tablist">
            <button type="button" class="ttl-ms-mode ${e.mode==="daily"?"active":""}" data-mode="daily">${e.signedInUser?"":"🔒 "}Daily #${a}</button>
            <button type="button" class="ttl-ms-mode ${e.mode==="free"?"active":""}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${e.mode==="daily"?`Sweep ${K}/3`:`Seed ${e.deal.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${["easy","medium","hard"].map(k=>{const p=e.mode==="daily"&&ee?c[k]:null;return`
                <button type="button" class="ttl-ms-tier ${e.tier===k?"active":""} ${p?"done":""}" data-tier="${k}">
                  <span>${B[k].label}</span>
                  ${p?"<span>✓</span>":""}
                </button>
              `}).join("")}
        </div>
      </div>

      <div class="yads-shell">
        <section class="yads-stage" aria-label="Y.A.D.S. solitaire table">
          <div class="yads-goal-strip">
            <span><strong>Stack</strong> descending different colors · <strong>Expose 4</strong> matching Dragons to lock a Free Cell · <strong>Clear 1–9</strong></span>
          </div>

          <div class="yads-stage-bar">
            <div class="yads-metrics">
              <div class="yads-metric">
                <span class="yads-metric-label">Moves</span>
                <span class="yads-metric-val">${I}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Par</span>
                <span class="yads-metric-val gold">${A}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Time</span>
                <span class="yads-metric-val ${Ue?"timer-flash":""}" id="yadsClock">${Ce(J)}</span>
              </div>
            </div>
            <div class="yads-stage-actions">
              <button class="yd-stage-btn ${W?"is-hinting":""}" id="btnHint" ${e.solved||b?"disabled":""} title="${W?"Stop hint preview (Key H)":"Animate all available moves left to right (Key H)"}">${is} ${W?"Stop":"Hint"}</button>
              <button class="yd-stage-btn" id="btnUndo" ${e.solved||b||e.undoStack.length===0?"disabled":""}>↶ Undo</button>
              <button class="yd-stage-btn" id="btnRestart" ${b||e.solved&&e.mode==="daily"||e.moveLog.length===0&&!e.solved?"disabled":""}>↺ Restart</button>
            </div>
          </div>
          ${Se?`<div class="yads-hint-toast">${Se}</div>`:""}

          <div class="yads-table-body ${u||h&&d?"is-masked":""}">
            ${i.size>0&&!b&&!e.solved?Array.from(i).slice(0,1).map(k=>{const p=qe[k];return`
                        <div class="yads-dragon-banner">
                          <span><strong>4/4 ${p.name}s uncovered!</strong> Click Lock (or drag a Dragon onto the Lock button) to seal them into a Free Cell.</span>
                          <button class="yd-btn yd-btn-gold" data-lock-dragon="${k}" style="padding:5px 11px;font-size:0.78rem;">🔒 Lock ${p.kanji} ${p.name}s</button>
                        </div>
                      `}).join(""):""}
            <div class="yads-top-row ${n.suits.length===2?"suits-2":""}">
              ${e.state.free.map((k,p)=>{if(k&&k.kind==="locked"){const _=qe[k.dragon];return`
                      <div class="yads-slot locked ${Ie===p?"seal-flash":""}" data-free-slot="${p}" title="${_.name} set locked">
                        <div class="yads-locked-seal" style="color:#f6d58e;">
                          <div style="width:28px;height:28px;">${Ye}</div>
                          <span>${_.kanji} Locked</span>
                        </div>
                      </div>
                    `}const C=e.selection?.zone==="free"&&e.selection.slot===p,x=k?.kind==="card"&&k.card.kind==="dragon"&&i.has(k.card.dragon),T=E?.t==="f2c"&&E.slot===p||E?.t==="f2d"&&E.slot===p||E?.t==="lock"&&k?.kind==="card"&&k.card.kind==="dragon"&&k.card.dragon===E.dragon,M=E?.t==="c2f"&&E.slot===p;return`
                    <div class="yads-slot ${S.freeSlots.has(p)?"valid-dest":""} ${M?"hint-dst":""}" data-free-slot="${p}">
                      ${k&&k.kind==="card"?`<div class="${$e(k.card)} movable ${C?"selected":""} ${x?"dragon-ready":""} ${T?"hint-src":""}" data-free-card="${p}">${re(k.card)}</div>`:'<span class="yads-slot-label">Free</span>'}
                    </div>
                  `}).join("")}

              <div class="yads-dragon-panel">
                ${n.dragons.map(k=>{const p=qe[k],C=e.state.lockedDragons[k],x=!C&&G(e.state,k),T=C?4:Ge(e.state,k),M=E?.t==="lock"&&E.dragon===k;return`
                      <button
                        class="yads-dragon-btn d-${k} ${C?"done":x?"ready":""} ${M?"hint-dst":""}"
                        data-lock-dragon="${k}"
                        ${x&&!b?"":"disabled"}
                        title="${C?`${p.name} locked`:x?`Click to lock all 4 ${p.name}s into a Free Cell!`:`Expose all 4 ${p.name}s (${T}/4 exposed)`}"
                      >
                        <span>${p.kanji}</span>
                        <span>${C?"✓":x?"LOCK":`${T}/4`}</span>
                      </button>
                    `}).join("")}
              </div>

              <div class="yads-slot" data-foundation="flower" title="Lotus Flower sanctuary">
                ${e.state.flowerCollected?`<div class="yads-card s-flower unmovable">${re({kind:"flower"})}</div>`:`<span class="yads-slot-label"><span style="width:20px;height:20px;display:block;">${He}</span><span>Lotus</span></span>`}
              </div>

              ${n.suits.map(k=>{const p=e.state.foundations[k],C=Qt[k],x=S.foundation&&(()=>{const M=e.selection;if(!M)return!1;const _=M.zone==="col"?e.state.columns[M.col]?.[M.idx]:e.state.free[M.slot]?.kind==="card"?e.state.free[M.slot].card:null;return _?.kind==="num"&&_.suit===k})(),T=(()=>{if(E?.t==="c2d"){const M=e.state.columns[E.from],_=M?.[M.length-1];return _?.kind==="num"&&_.suit===k}if(E?.t==="f2d"){const M=e.state.free[E.slot];return M?.kind==="card"&&M.card.kind==="num"&&M.card.suit===k}return!1})();return`
                    <div class="yads-slot ${x?"valid-dest":""} ${T?"hint-dst":""}" data-foundation="${k}" title="${C.name} foundation (1–9)">
                      ${p>0?`<div class="yads-card s-${k} unmovable">${re({kind:"num",suit:k,rank:p})}</div>`:`<span class="yads-slot-label"><span style="width:22px;height:22px;display:block;">${pt[k]}</span><span>1–9</span></span>`}
                    </div>
                  `}).join("")}
            </div>

            <div class="yads-tableau cols-${n.columns}">
              ${e.state.columns.map((k,p)=>{const C=E?.t==="c2c"&&E.to===p||E?.t==="f2c"&&E.to===p;return`
                    <div class="yads-col ${S.columns.has(p)?"valid-dest":""} ${C?"hint-dst":""}" data-col="${p}">
                      ${k.map((x,T)=>{const M=!e.solved&&!b&&de(k,T),_=e.selection?.zone==="col"&&e.selection.col===p&&T>=e.selection.idx,Be=T===k.length-1,xt=Be&&x.kind==="dragon"&&i.has(x.dragon),Dt=E?.t==="c2c"&&E.from===p&&T>=E.idx||E?.t==="c2f"&&E.from===p&&Be||E?.t==="c2d"&&E.from===p&&Be||E?.t==="lock"&&Be&&x.kind==="dragon"&&x.dragon===E.dragon;return`
                            <div
                              class="${$e(x)} ${M?"movable":"unmovable"} ${_?"selected":""} ${xt?"dragon-ready":""} ${Dt?"hint-src":""}"
                              data-card-col="${p}"
                              data-card-idx="${T}"
                            >${re(x)}</div>
                          `}).join("")}
                    </div>
                  `}).join("")}
            </div>

            ${D?`<div class="yads-stuck-bar">
                     <span>No legal moves left on the table.</span>
                     <div style="display:flex;gap:6px;">
                       <button class="yd-stage-btn" id="btnUndoStuck">↶ Undo</button>
                       <button class="yd-stage-btn" id="btnRestartStuck">↺ Restart Deal</button>
                     </div>
                   </div>`:""}
          </div>

          ${h&&d?`
            <div class="yads-gate-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${a}</span>
                <h2>Sign in for the Daily</h2>
                <p>
                  Three guaranteed-winnable daily deals, one official clear per tier, ranked on the global board.
                  Sign in with your Three Ten / Y.A.S.S. account to carry your handle &amp; studio streak.
                </p>
                ${g?`<p style="color:#c83e2b;font-size:0.8rem;margin:-6px 0 12px;">${pe(g)}</p>`:""}
                <div class="yads-auth-stack">
                  <button class="yads-auth-btn yads-auth-apple" id="btnSignInApple" ${f?"disabled":""}>${f?"Signing in...":"Sign in with Apple"}</button>
                  <button class="yads-auth-btn yads-auth-google" id="btnSignInGoogle" ${f?"disabled":""}>${f?"Signing in...":"Sign in with Google"}</button>
                  <button class="yd-btn" id="btnGoFreeFromGate">Play Free Play without signing in</button>
                </div>
                <div class="yads-gate-foot">Free Play never requires an account. We never sell your data.</div>
              </div>
            </div>
          `:u&&d?`
            <div class="yads-start-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${a} · ${n.label}</span>
                <h2>Ready to deal?</h2>
                <p>
                  <strong>${n.tagline}</strong> · Guaranteed winnable (Par <strong>${A} moves</strong>).
                  The clock stays at <strong>0:00</strong> until you reveal the table.
                </p>
                <button class="yd-btn yd-btn-primary" id="btnStartDaily" style="width:100%;padding:12px 18px;font-size:0.95rem;">▶ Start ${n.label} Daily</button>
                <div class="yads-gate-foot">One official win locks in for today's leaderboard · Press Enter or click to begin</div>
              </div>
            </div>
          `:e.solved&&j?`
            <div class="yads-victory-overlay">
              <div class="yads-victory-box ${O?"perfect":""}">
                <span class="tag" style="color:${O?"#f6c963":"#6ee7b7"};">
                  ${O?"★ Table Cleared Under Par!":"Table Cleared!"}
                </span>
                <div class="yads-score-big">${ye.toLocaleString()} pts</div>
                <div class="yads-victory-meta">
                  <span>Moves ${I} (Par ${A})</span>
                  <span>Time ${Ce(J)}</span>
                </div>
                ${F&&e.mode==="daily"?`<div class="yads-victory-status">${pe(F)}</div>`:""}
                <div class="yads-victory-actions">
                  ${ie?`<button class="yd-btn yd-btn-gold" id="btnVictoryNextDaily">Play ${B[ie].label} →</button>`:e.mode==="free"?'<button class="yd-btn yd-btn-gold" id="btnVictoryNextFree">New Deal →</button>':""}
                  <button class="yd-dark-btn" id="btnVictoryCopy">Copy Result</button>
                  <button class="yd-dark-btn" id="btnDismissVictory">View Table</button>
                </div>
              </div>
            </div>
          `:""}
        </section>

        <aside class="yads-side">
          <div class="yads-card-panel ttl-desktop-only-switcher">
            <div class="yads-mode-tabs" role="tablist">
              <button class="yads-mode-tab ${e.mode==="daily"?"active":""}" data-mode="daily" role="tab">
                ${e.signedInUser?"":"🔒 "}Daily #${a}
              </button>
              <button class="yads-mode-tab ${e.mode==="free"?"active":""}" data-mode="free" role="tab">Free Play</button>
            </div>

            <div class="yads-tier-grid">
              ${["easy","medium","hard"].map(k=>{const p=!!(e.signedInUser||!d&&e.mode==="daily"),C=e.mode==="daily"&&p?c[k]:null,x=B[k],T=C?`✓ ${C.moves}m`:`${x.dragons.length} Dragon${x.dragons.length>1?"s":""}`;return`
                    <button class="yads-tier-btn ${e.tier===k?"active":""} ${C?"done":""}" data-tier="${k}">
                      <span class="yads-tier-name">${x.label}</span>
                      <span class="yads-tier-sub">${T}</span>
                    </button>
                  `}).join("")}
            </div>

            <div class="yads-daily-foot">
              ${e.mode==="daily"?`<span>Sweep: <strong>${e.signedInUser||!d?Object.values(c).filter(Boolean).length:0}/3</strong></span>
                     <span class="mono">Next in <strong id="yadsCountdown">${Ze(Qe())}</strong></span>`:`<span class="mono">Seed: <strong>${e.deal.seed}</strong></span>
                     <span>Guaranteed winnable</span>`}
            </div>
          </div>

          ${e.solved?`
            <div class="yads-card-panel yads-result-card ${O?"perfect":""}">
              <span class="tag" style="color:${O?"#f6c963":"#6ee7b7"};">
                ${O?"★ Table Cleared Under Par!":"Table Cleared!"}
              </span>
              <div class="yads-score-big">${ye.toLocaleString()} pts</div>
              <div class="yads-result-meta">
                <span>Moves: ${I} (Par ${A})</span>
                <span>Time: ${Ce(J)}</span>
              </div>
              ${F&&e.mode==="daily"?`<div style="font-size:0.76rem;color:#93c5fd;margin:-4px 0 10px;">${F}</div>`:""}
              <div class="yads-result-actions">
                <button class="yd-btn yd-btn-gold" id="btnCopyShare">Copy Result</button>
                ${ie?`<button class="yd-dark-btn" id="btnNextDaily">Play ${B[ie].label} →</button>`:e.mode==="free"?`<button class="yd-dark-btn" id="btnRestartFree">↺ Replay Deal</button>
                         <button class="yd-dark-btn" id="btnNextFree">New Deal →</button>`:""}
              </div>
            </div>
          `:""}

          ${e.mode==="daily"?`
          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Daily #${a} · ${n.label}</h3>
              <span class="tag">${V?`Global · ${Vt()}`:"Offline"}</span>
            </div>
            <div class="yads-lb-list">
              ${q?'<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">Loading standings...</p>':V?L.length===0?`<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">No clears on today's ${n.label} table yet—be the first!</p>`:L.map(k=>`
                          <div class="yads-lb-row ${k.isCurrentUser?"me":""}">
                            <div class="yads-lb-rank ${k.rank<=3?`r${k.rank}`:""}">${k.rank}</div>
                            <div class="yads-lb-player">
                              ${k.avatar?`<img class="yads-lb-avatar" src="${k.avatar}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`:""}
                              <div>
                                <div class="yads-lb-name-line">
                                  <span>${pe(k.displayName)}</span>
                                  ${k.isCreator?'<span class="yads-creator-pill">Creator</span>':""}
                                </div>
                                <div class="yads-lb-detail">${k.detail}</div>
                              </div>
                            </div>
                            <div class="yads-lb-score">${k.score.toLocaleString()}</div>
                          </div>
                        `).join(""):'<p style="margin:4px 0;font-size:0.82rem;color:var(--muted);">Deploy <code>functions:puzzles</code> to post live standings.</p>'}
            </div>
          </div>`:`
          <div class="yads-card-panel ttl-free-hook">
            <div class="yads-card-head" style="margin-bottom:2px;">
              <h3>Free Play (Unranked)</h3>
              <span class="tag">Seed ${e.deal.seed}</span>
            </div>
            <p>Practice unlimited guaranteed-winnable tables at your own pace. Ready to compete? <strong>Daily #${a}</strong> has 3 ranked tiers (${K}/3 done).</p>
            <div class="ttl-free-hook-actions">
              <button class="yd-btn yd-btn-primary" data-mode="daily">Play Daily #${a} →</button>
              <button class="yd-btn" id="btnShareLink">Copy Challenge Link</button>
            </div>
          </div>`}

          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Your Daily Stats</h3>
              <button class="yd-btn" id="btnOpenCabinet" style="padding:4px 9px;font-size:0.74rem;">
                Badges ${v.filter(k=>!!r.earnedIds[k.id]).length}/${v.length}
              </button>
            </div>
            <div class="yads-stats-grid">
              <div class="yads-stat-cell"><div class="yads-stat-num">${r.currentStreak}</div><div class="yads-stat-lbl">Studio Streak</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${y.totalSolved}</div><div class="yads-stat-lbl">Cleared</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${y.perfectSolves}</div><div class="yads-stat-lbl">Under Par</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${y.tripleSweeps}</div><div class="yads-stat-lbl">Sweeps</div></div>
            </div>
            <div class="yads-token-strip" id="tokenStrip" title="Click to open Three Ten Trophy Cabinet">
              ${v.slice(0,6).map(k=>{const p=!!r.earnedIds[k.id];return`<span class="yads-mini-token" title="${k.name}: ${p?k.flavor:k.criteria}">${Re(k,p,38)}</span>`}).join("")}
            </div>
          </div>

          <div class="yads-card-panel">
            <details class="yads-rules">
              <summary>How to play Y.A.D.S. <span>+</span></summary>
              <p>
                <strong>Stacking:</strong> Drag or click numbered tiles (1–9) onto a higher tile of a <strong>different suit color</strong>
                (e.g. Jade 6 onto Crimson 7 or Ink 7). Valid alternating runs move together.<br /><br />
                <strong>Dragons:</strong> Dragon tiles cannot be stacked on anything. Once all <strong>4 matching Dragons</strong> are uncovered
                and a Free Cell is empty (or holds one), click the glowing <strong>LOCK</strong> button to seal all 4 permanently into one Free Cell.<br /><br />
                <strong>Tip:</strong> Double-click any tile to quick-place it, or press <code>Z</code> to undo. Every deal is solver-verified winnable!
              </p>
            </details>
          </div>
        </aside>
      </div>
      ${wt()}
      ${St()}
      ${Yt({gameId:"yads",open:oe,step:ae})}
      ${$t()}
    `,Ct()}function we(){$?.ghostEl&&$.ghostEl.remove(),document.querySelectorAll(".yads-drag-ghost").forEach(n=>n.remove()),t.querySelectorAll(".dragging-source").forEach(n=>n.classList.remove("dragging-source")),t.querySelectorAll(".drop-hover").forEach(n=>n.classList.remove("drop-hover")),t.querySelectorAll(".drop-target-active").forEach(n=>n.classList.remove("drop-target-active")),$=null}function me(){if(!$)return;const n=$.active;we(),n&&(e.clearSelection(),m())}function Ct(){t.querySelectorAll("[data-card-col]").forEach(i=>{const h=Number(i.dataset.cardCol),u=Number(i.dataset.cardIdx);i.addEventListener("dblclick",b=>{b.stopPropagation(),!(e.solved||e.isBoardBlocked())&&Ve("col",h,u)}),i.addEventListener("contextmenu",b=>{b.preventDefault(),me()}),i.addEventListener("pointerdown",b=>{if(b.button!==0||(b.stopPropagation(),R(!1),we(),e.solved||e.isBoardBlocked()))return;if(e.selection&&!(e.selection.zone==="col"&&e.selection.col===h)&&e.getValidDestinations().columns.has(h)){e.selection.zone==="col"?H({t:"c2c",from:e.selection.col,idx:e.selection.idx,to:h}):H({t:"f2c",slot:e.selection.slot,to:h});return}const D=e.state.columns[h];if(!D||!de(D,u))return;const A=i.getBoundingClientRect();$={pointerId:b.pointerId,zone:"col",col:h,idx:u,slot:-1,cards:D.slice(u),startX:b.clientX,startY:b.clientY,offsetX:b.clientX-A.left,offsetY:b.clientY-A.top,width:A.width,active:!1,ghostEl:null}})}),t.querySelectorAll("[data-free-card]").forEach(i=>{const h=Number(i.dataset.freeCard);i.addEventListener("dblclick",u=>{u.stopPropagation(),!(e.solved||e.isBoardBlocked())&&Ve("free",h)}),i.addEventListener("contextmenu",u=>{u.preventDefault(),me()}),i.addEventListener("pointerdown",u=>{if(u.button!==0||(u.stopPropagation(),R(!1),we(),e.solved||e.isBoardBlocked()))return;const b=e.state.free[h];if(!b||b.kind!=="card")return;const D=i.getBoundingClientRect();$={pointerId:u.pointerId,zone:"free",col:-1,idx:-1,slot:h,cards:[b.card],startX:u.clientX,startY:u.clientY,offsetX:u.clientX-D.left,offsetY:u.clientY-D.top,width:D.width,active:!1,ghostEl:null}})}),t.querySelectorAll("[data-col]").forEach(i=>{const h=Number(i.dataset.col);i.addEventListener("click",()=>{if(!(!e.selection||e.solved||e.isBoardBlocked()))if(e.selection.zone==="col"){if(e.selection.col===h){e.clearSelection(),m();return}H({t:"c2c",from:e.selection.col,idx:e.selection.idx,to:h})}else H({t:"f2c",slot:e.selection.slot,to:h})})}),t.querySelectorAll("[data-free-slot]").forEach(i=>{const h=Number(i.dataset.freeSlot);i.addEventListener("click",()=>{if(!(!e.selection||e.solved||e.isBoardBlocked())&&e.selection.zone==="col"){const u=e.state.columns[e.selection.col];u&&e.selection.idx===u.length-1&&H({t:"c2f",from:e.selection.col,slot:h})}})}),t.querySelectorAll("[data-foundation]").forEach(i=>{i.addEventListener("click",()=>{!e.selection||e.solved||e.isBoardBlocked()||(e.selection.zone==="col"?H({t:"c2d",from:e.selection.col}):H({t:"f2d",slot:e.selection.slot}))})}),t.querySelectorAll("[data-lock-dragon]").forEach(i=>{i.addEventListener("click",()=>{H({t:"lock",dragon:i.dataset.lockDragon})})});const n=()=>{R(),e.undo()&&(P.play("undo"),m())},c=()=>{R(),e.restartSameDeal()&&(P.play("undo"),m())};t.querySelector("#btnHint")?.addEventListener("click",Oe),t.querySelector("#btnUndo")?.addEventListener("click",n),t.querySelector("#btnUndoStuck")?.addEventListener("click",n),t.querySelector("#btnRestart")?.addEventListener("click",c),t.querySelector("#btnRestartStuck")?.addEventListener("click",c),t.querySelector("#btnRestartFree")?.addEventListener("click",c),t.querySelector("#btnStartDaily")?.addEventListener("click",Ke),t.querySelector("#btnGameSwitcher")?.addEventListener("click",i=>{i.stopPropagation(),Z=!Z,m()}),t.querySelector("#btnMute")?.addEventListener("click",()=>{P.toggleMute(),m()}),t.querySelector("#btnQuickSignIn")?.addEventListener("click",()=>{g=null,e.openDailyTier(),m()}),t.querySelector("#btnSignInApple")?.addEventListener("click",async()=>{f=!0,g=null,m();try{await Ht()}catch(i){g=i instanceof Error?i.message:"Apple sign-in failed."}finally{f=!1,m()}}),t.querySelector("#btnSignInGoogle")?.addEventListener("click",async()=>{f=!0,g=null,m();try{await Gt()}catch(i){g=i instanceof Error?i.message:"Google sign-in failed."}finally{f=!1,m()}}),t.querySelector("#btnSignOut")?.addEventListener("click",async()=>{await et()}),t.querySelector("#btnGoFreeFromGate")?.addEventListener("click",()=>{e.setMode("free"),m()}),t.querySelector("#btnOpenProfile")?.addEventListener("click",()=>_e()),t.querySelector("#btnCloseProfile")?.addEventListener("click",()=>{Y=!1,m()}),t.querySelector("#btnCancelProfile")?.addEventListener("click",()=>{Y=!1,m()}),t.querySelector("#profileBackdrop")?.addEventListener("click",i=>{i.target.id==="profileBackdrop"&&(Y=!1,m())}),t.querySelector("#inputProfileName")?.addEventListener("input",i=>{ne=i.target.value,X=null;const h=t.querySelector(".yads-profile-preview-name");h&&(h.textContent=ne.trim()||w?.name||"")}),t.querySelector("#btnRandomHandle")?.addEventListener("click",()=>{ne=jt(),X=null,m()}),t.querySelectorAll("[data-avatar-style]").forEach(i=>{i.addEventListener("click",()=>{ce=i.dataset.avatarStyle,m()})}),t.querySelector("#btnSaveProfile")?.addEventListener("click",async()=>{if(!w||ue)return;const i=Wt(ne);if(!i.ok){X=i.error,m();return}ue=!0,X=null,m();try{const h=Ee[ce]||await ot(w.uid,ce),u=await Xt(w,{name:i.value,photoUrl:h});w=u,e.setSignedInUser({uid:u.uid,email:u.email,name:u.name,photoUrl:u.photoUrl,nameIsGenerated:u.nameIsGenerated,photoIsGenerated:u.photoIsGenerated,provider:u.provider}),Y=!1,m()}catch(h){X=h instanceof Error?h.message:"Unable to save profile."}finally{ue=!1,m()}}),t.querySelector("#btnOpenTutorial")?.addEventListener("click",()=>{ae=0,oe=!0,m()}),t.querySelector("#btnCloseTutorial")?.addEventListener("click",()=>{oe=!1,m()}),t.querySelector("#btnTutDone")?.addEventListener("click",()=>{oe=!1,m()}),t.querySelector("#btnTutPrev")?.addEventListener("click",()=>{ae=Math.max(0,ae-1),m()}),t.querySelector("#btnTutNext")?.addEventListener("click",()=>{ae=Math.min(2,ae+1),m()}),t.querySelectorAll("[data-tut-step]").forEach(i=>{i.addEventListener("click",()=>{ae=Number(i.dataset.tutStep),m()})}),t.querySelector("#tutorialBackdrop")?.addEventListener("click",i=>{i.target.id==="tutorialBackdrop"&&(oe=!1,m())}),t.querySelectorAll("[data-mode]").forEach(i=>{i.addEventListener("click",()=>{R(!1),i.dataset.mode==="daily"?e.setMode("daily")&&(F=null,j=!1,window.history.replaceState({},"","/yads/"),m(),ge(!0)):e.setMode("free")&&(j=!1,m())})}),t.querySelectorAll("[data-tier]").forEach(i=>{i.addEventListener("click",()=>{R(!1),e.setTier(i.dataset.tier)&&(F=null,j=!1,m(),ge(!0))})});const y=()=>{j=!1,e.dealNewFreeBoard(),m()};t.querySelector("#btnNewFree")?.addEventListener("click",y),t.querySelector("#btnNextFree")?.addEventListener("click",y),t.querySelector("#btnVictoryNextFree")?.addEventListener("click",y);const r=()=>{j=!1,F=null,e.openDailyTier(),m(),ge(!0)};t.querySelector("#btnNextDaily")?.addEventListener("click",r),t.querySelector("#btnVictoryNextDaily")?.addEventListener("click",r),t.querySelector("#btnDismissVictory")?.addEventListener("click",()=>{j=!1,m()}),t.querySelector("#btnShareLink")?.addEventListener("click",i=>{const h=`${window.location.origin}/yads/?seed=${encodeURIComponent(e.deal.seed)}&tier=${e.tier}`;navigator.clipboard?.writeText(h),i.currentTarget.textContent="✓ Link Copied"});const v=i=>{const h=e.getDayCompletions(),u=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,b=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.freeSolvedSec,D=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,A=as({isDaily:e.mode==="daily",puzzleNumber:a,tier:e.tier,moves:u,parMoves:e.deal.parMoves,elapsedSec:b,score:D,dayCompletions:h});navigator.clipboard?.writeText(A),i.currentTarget.textContent="✓ Copied!"};t.querySelector("#btnCopyShare")?.addEventListener("click",v),t.querySelector("#btnVictoryCopy")?.addEventListener("click",v);const S=()=>{fe=!0,m()};t.querySelector("#btnOpenCabinet")?.addEventListener("click",S),t.querySelector("#tokenStrip")?.addEventListener("click",S),t.querySelector("#btnCloseCabinet")?.addEventListener("click",()=>{fe=!1,m()}),t.querySelector("#cabinetBackdrop")?.addEventListener("click",i=>{i.target.id==="cabinetBackdrop"&&(fe=!1,m())}),t.querySelector("#cabTabYads")?.addEventListener("click",()=>{be="yads",m()}),t.querySelector("#cabTabAll")?.addEventListener("click",()=>{be="all",m()})}window.addEventListener("click",n=>{Z&&!n.target?.closest(".ttl-switcher-wrap")&&(Z=!1,m())});function We(n,c){const y=Math.min(n.right,c.right)-Math.max(n.left,c.left),r=Math.min(n.bottom,c.bottom)-Math.max(n.top,c.top);return y>0&&r>0?y*r:0}function Et(n,c,y){const r=n<y.left?y.left-n:n>y.right?n-y.right:0,v=c<y.top?y.top-c:c>y.bottom?c-y.bottom:0;return Math.hypot(r,v)}function Xe(n,c,y){const r=Math.max(88,Math.min(130,n.width*1.38)),v=c-n.offsetX,S=y-n.offsetY,i={left:v,top:S,right:v+n.width,bottom:S+r},h=12,u={left:i.left-h,top:i.top-h,right:i.right+h,bottom:i.bottom+h},b=(i.left+i.right)/2,D=(i.top+i.bottom)/2,A=t.querySelector(".yads-tableau")?.getBoundingClientRect(),I=A?A.bottom+36:0,J=n.zone==="col"?t.querySelector(`[data-col="${n.col}"]`):t.querySelector(`[data-free-slot="${n.slot}"]`);let ye=0;if(J){const p=J.getBoundingClientRect(),C={left:p.left,top:p.top,right:p.right,bottom:n.zone==="col"&&I?Math.max(p.bottom,I):p.bottom};ye=We(i,C)}const O=e.getValidDestinations(),ie=[],ee=(p,C,x,T=!1)=>{if(!p)return;const M=p.getBoundingClientRect();ie.push({action:C,el:p,priority:x,box:{left:M.left-6,top:M.top-6,right:M.right+6,bottom:T&&I?Math.max(M.bottom+12,I):M.bottom+10}})};if(n.cards.length===1&&n.cards[0].kind==="dragon"){const p=n.cards[0].dragon;if(G(e.state,p)){ee(t.querySelector(`[data-lock-dragon="${p}"]`),{t:"lock",dragon:p},3);for(let C=0;C<e.state.free.length;C++){const x=e.state.free[C];x?.kind==="card"&&x.card.kind==="dragon"&&x.card.dragon===p&&ee(t.querySelector(`[data-free-slot="${C}"]`),{t:"lock",dragon:p},3)}}}if(O.foundation&&n.cards.length===1){const p=n.cards[0],C=p.kind==="flower"?"flower":p.kind==="num"?p.suit:null;if(C){const x=n.zone==="col"?{t:"c2d",from:n.col}:{t:"f2d",slot:n.slot};ee(t.querySelector(`[data-foundation="${C}"]`),x,2)}}n.zone==="col"&&n.cards.length===1&&O.freeSlots.forEach(p=>{ee(t.querySelector(`[data-free-slot="${p}"]`),{t:"c2f",from:n.col,slot:p},1)}),O.columns.forEach(p=>{if(n.zone==="col"&&p===n.col)return;const C=n.zone==="col"?{t:"c2c",from:n.col,idx:n.idx,to:p}:{t:"f2c",slot:n.slot,to:p};ee(t.querySelector(`[data-col="${p}"]`),C,2,!0)});let K=null;const k=Math.max(1,n.width*r);for(const p of ie){const C=We(u,p.box),x=Et(b,D,p.box);if(C<=0&&x>38)continue;const T=C>0?C/k+p.priority*.04-x*5e-4:.001*(38-x)/38;(!K||T>K.score)&&(K={action:p.action,el:p.el,score:T,overlap:C})}return!K||ye>k*.62&&K.overlap<ye*.5?null:{action:K.action,el:K.el}}window.addEventListener("pointermove",n=>{if(!$||n.pointerId!==$.pointerId)return;if(n.pointerType==="mouse"&&n.buttons===0){me();return}const c=Math.hypot(n.clientX-$.startX,n.clientY-$.startY);if(!$.active&&c>=7){if($.active=!0,$.zone==="col"){e.selection={zone:"col",col:$.col,idx:$.idx};for(let v=$.idx;v<e.state.columns[$.col].length;v++)t.querySelector(`[data-card-col="${$.col}"][data-card-idx="${v}"]`)?.classList.add("dragging-source")}else e.selection={zone:"free",slot:$.slot},t.querySelector(`[data-free-card="${$.slot}"]`)?.classList.add("dragging-source");const y=e.getValidDestinations();y.columns.forEach(v=>t.querySelector(`[data-col="${v}"]`)?.classList.add("valid-dest")),y.freeSlots.forEach(v=>t.querySelector(`[data-free-slot="${v}"]`)?.classList.add("valid-dest")),$.cards.length===1&&$.cards[0].kind==="dragon"&&G(e.state,$.cards[0].dragon)&&t.querySelector(`[data-lock-dragon="${$.cards[0].dragon}"]`)?.classList.add("drop-hover");const r=document.createElement("div");r.className="yads-drag-ghost",r.style.width=`${$.width}px`,r.innerHTML=$.cards.map(v=>`<div class="${$e(v)}">${re(v)}</div>`).join(""),document.body.appendChild(r),$.ghostEl=r}if($.active&&$.ghostEl){$.ghostEl.style.left=`${n.clientX-$.offsetX}px`,$.ghostEl.style.top=`${n.clientY-$.offsetY}px`;const y=Xe($,n.clientX,n.clientY);t.querySelectorAll(".drop-target-active").forEach(r=>{r!==y?.el&&r.classList.remove("drop-target-active")}),y&&y.el.classList.add("drop-target-active")}}),window.addEventListener("pointerup",n=>{if(!$||n.pointerId!==$.pointerId)return;const c=$;if(!c.active){we(),(c.zone==="col"?e.selectColumnCard(c.col,c.idx):e.selectFreeCell(c.slot))&&(P.play("select"),m());return}const y=Xe(c,n.clientX,n.clientY);if(we(),y){H(y.action,!0);return}e.clearSelection(),m()}),window.addEventListener("pointercancel",n=>{$&&n.pointerId===$.pointerId&&me()}),window.addEventListener("blur",me),document.addEventListener("visibilitychange",()=>{document.hidden&&me()}),window.addEventListener("keydown",n=>{if(n.target?.tagName==="INPUT"){n.key==="Escape"&&Y&&(Y=!1,m());return}if(Z&&n.key==="Escape"){Z=!1,m();return}if(oe&&n.key==="Escape"){oe=!1,m();return}if(Y&&n.key==="Escape"){Y=!1,m();return}if(fe&&n.key==="Escape"){fe=!1,m();return}if(e.dailyPendingStart&&!e.isDailyGated()&&d){(n.key==="Enter"||n.key===" ")&&(n.preventDefault(),Ke());return}if(e.isBoardBlocked())return;const c=n.key.toLowerCase();c==="h"?Oe():c==="z"?(R(!1),e.undo()&&(P.play("undo"),m())):c==="r"?(R(!1),e.restartSameDeal()&&(P.play("undo"),m())):n.key==="Escape"&&(W||E?R(!0):e.selection&&(e.clearSelection(),m()))}),window.setInterval(()=>{const n=e.tickElapsed(),c=document.getElementById("yadsClock");c&&!e.solved&&!e.isBoardBlocked()&&(c.textContent=Ce(n));const y=document.getElementById("yadsCountdown");y&&(y.textContent=Ze(Qe()))},500),Ut({mountedDateKey:o,isMidAttempt:()=>!e.solved&&!e.isBoardBlocked()&&e.moveLog.length>0}),m()}const ht=document.getElementById("yads-root");ht&&rs(ht);
