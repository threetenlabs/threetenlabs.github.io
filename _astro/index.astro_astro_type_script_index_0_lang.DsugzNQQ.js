import{m as Et,h as xt,f as ke,S as Dt,r as Lt,g as At,a as Bt,D as Mt,s as Tt,p as T,b as We,c as Xe,d as Ze,e as Pt,C as qt,i as It,j as Ut,k as Ie,l as Nt,n as Rt,o as Ft,q as Qe,t as zt,u as Ht,v as Yt,w as Gt,x as fe,G as Je,y as et,A as tt,z as jt,B as Kt,E as st,F as Ot,H as _t}from"./rng.C2fXFXPy.js";const Vt={crimson:{name:"Crimson",color:"#d61f1f",short:"R"},jade:{name:"Cobalt",color:"#1546d4",short:"B"},ink:{name:"Ink",color:"#141822",short:"K"}},De={red:{name:"Red Dragon",color:"#d61f1f",kanji:"中",short:"R"},green:{name:"Teal Dragon",color:"#0e8c82",kanji:"發",short:"T"},white:{name:"Slate Dragon",color:"#2c3a52",kanji:"白",short:"S"}},L={easy:{label:"Easy",suits:["crimson","jade"],dragons:["red"],columns:6,freeCells:3,cardCount:23,tagline:"1 Dragon · 23 tiles"},medium:{label:"Medium",suits:["crimson","jade","ink"],dragons:["red","green"],columns:7,freeCells:3,cardCount:36,tagline:"2 Dragons · 36 tiles"},hard:{label:"Hard",suits:["crimson","jade","ink"],dragons:["red","green","white"],columns:8,freeCells:3,cardCount:40,tagline:"3 Dragons · 40 tiles"}};function he(t){return`YADS-DAILY-${t}`}function Wt(t){const s=L[t],n=[];let l=1;for(const a of s.suits)for(let e=1;e<=9;e++)n.push({id:l++,kind:"num",suit:a,rank:e});for(const a of s.dragons)for(let e=0;e<4;e++)n.push({id:l++,kind:"dragon",dragon:a});return n.push({id:l++,kind:"flower"}),n}function q(t,s){return t?t.kind!=="num"||s.kind!=="num"?!1:t.suit!==s.suit&&t.rank===s.rank+1:!0}function oe(t,s){if(s<0||s>=t.length)return!1;if(s===t.length-1)return!0;for(let n=s;n<t.length-1;n++)if(!q(t[n],t[n+1]))return!1;return!0}function N(t,s){return s.kind==="flower"?!t.flowerCollected:s.kind!=="num"?!1:t.foundations[s.suit]+1===s.rank}function nt(t,s){if(s.kind==="flower")return!t.flowerCollected;if(!N(t,s)||s.kind!=="num")return!1;if(s.rank<=2)return!0;const n=L[t.tier],l=Math.min(...n.suits.filter(a=>a!==s.suit).map(a=>t.foundations[a]));return s.rank<=l+1}function Ne(t){return{tier:t.tier,columns:t.columns.map(s=>s.slice()),free:t.free.map(s=>s?{...s}:null),foundations:{...t.foundations},flowerCollected:t.flowerCollected,lockedDragons:{...t.lockedDragons}}}function ze(t,s){let n=0;for(const l of t.columns){const a=l[l.length-1];a&&a.kind==="dragon"&&a.dragon===s&&n++}for(const l of t.free)l&&l.kind==="card"&&l.card.kind==="dragon"&&l.card.dragon===s&&n++;return n}function Ae(t,s){if(t.lockedDragons[s]||ze(t,s)!==4)return-1;for(let n=0;n<t.free.length;n++){const l=t.free[n];if(l&&l.kind==="card"&&l.card.kind==="dragon"&&l.card.dragon===s)return n}for(let n=0;n<t.free.length;n++)if(t.free[n]===null)return n;return-1}function z(t,s){return Ae(t,s)!==-1}function Be(t){const s=L[t.tier];if(!t.flowerCollected)return!1;for(const n of s.suits)if(t.foundations[n]<9)return!1;for(const n of s.dragons)if(!t.lockedDragons[n])return!1;return!0}function ft(t){for(let s=0;s<t.free.length;s++){const n=t.free[s];if(n&&n.kind==="card"&&nt(t,n.card)){const l=n.card;return{card:l,from:{zone:"free",slot:s},toFoundation:l.kind==="flower"?"flower":l.kind==="num"?l.suit:"flower"}}}for(let s=0;s<t.columns.length;s++){const n=t.columns[s];if(n.length===0)continue;const l=n[n.length-1];if(nt(t,l))return{card:l,from:{zone:"col",col:s,idx:n.length-1},toFoundation:l.kind==="flower"?"flower":l.kind==="num"?l.suit:"flower"}}return null}function ht(t){const s=ft(t);return s?(s.from.zone==="free"?t.free[s.from.slot]=null:t.columns[s.from.col].pop(),s.card.kind==="flower"?t.flowerCollected=!0:s.card.kind==="num"&&(t.foundations[s.card.suit]=s.card.rank),s):null}function ne(t){let s=0;for(;ht(t);)s++;return s}function Le(t,s){const n=L[t.tier],l={tier:t.tier,columns:t.columns.map(a=>a.slice()),free:Array.from({length:n.freeCells},()=>null),foundations:{crimson:0,jade:0,ink:0},flowerCollected:!1,lockedDragons:{red:!1,green:!1,white:!1}};return ne(l),l}function gt(t,s,n){const l=n?.autoCollect!==!1;if(s.t==="c2c"){const{from:a,idx:e,to:c}=s;if(a===c||a<0||a>=t.columns.length||c<0||c>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid column index"};const h=t.columns[a];if(!oe(h,e))return{ok:!1,autoCollected:0,reason:"Not a movable descending run"};const g=t.columns[c];if(!q(g[g.length-1],h[e]))return{ok:!1,autoCollected:0,reason:"Target column cannot accept card"};const S=h.splice(e);return g.push(...S),{ok:!0,autoCollected:l?ne(t):0}}if(s.t==="c2f"){const{from:a,slot:e}=s;if(a<0||a>=t.columns.length||e<0||e>=t.free.length)return{ok:!1,autoCollected:0,reason:"Invalid slot or column"};const c=t.columns[a];if(c.length===0||t.free[e]!==null)return{ok:!1,autoCollected:0,reason:"Empty source or occupied free cell"};const h=c.pop();return t.free[e]={kind:"card",card:h},{ok:!0,autoCollected:l?ne(t):0}}if(s.t==="c2d"){const{from:a}=s;if(a<0||a>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid column"};const e=t.columns[a];if(e.length===0)return{ok:!1,autoCollected:0,reason:"Empty column"};const c=e[e.length-1];return N(t,c)?(e.pop(),c.kind==="flower"?t.flowerCollected=!0:c.kind==="num"&&(t.foundations[c.suit]=c.rank),{ok:!0,autoCollected:l?ne(t):0}):{ok:!1,autoCollected:0,reason:"Card cannot go to foundation yet"}}if(s.t==="f2c"){const{slot:a,to:e}=s;if(a<0||a>=t.free.length||e<0||e>=t.columns.length)return{ok:!1,autoCollected:0,reason:"Invalid free slot or column"};const c=t.free[a];if(!c||c.kind!=="card")return{ok:!1,autoCollected:0,reason:"Free cell does not hold a movable card"};const h=t.columns[e];return q(h[h.length-1],c.card)?(t.free[a]=null,h.push(c.card),{ok:!0,autoCollected:l?ne(t):0}):{ok:!1,autoCollected:0,reason:"Column cannot accept card"}}if(s.t==="f2d"){const{slot:a}=s;if(a<0||a>=t.free.length)return{ok:!1,autoCollected:0,reason:"Invalid free slot"};const e=t.free[a];if(!e||e.kind!=="card")return{ok:!1,autoCollected:0,reason:"Free cell empty or locked"};if(!N(t,e.card))return{ok:!1,autoCollected:0,reason:"Card cannot go to foundation yet"};const c=e.card;return t.free[a]=null,c.kind==="flower"?t.flowerCollected=!0:c.kind==="num"&&(t.foundations[c.suit]=c.rank),{ok:!0,autoCollected:l?ne(t):0}}if(s.t==="lock"){if(!L[t.tier].dragons.includes(s.dragon))return{ok:!1,autoCollected:0,reason:"Dragon not active in this tier"};const e=Ae(t,s.dragon);if(e===-1)return{ok:!1,autoCollected:0,reason:"Dragon set not ready to lock"};for(const h of t.columns){const g=h[h.length-1];g&&g.kind==="dragon"&&g.dragon===s.dragon&&h.pop()}for(let h=0;h<t.free.length;h++){const g=t.free[h];g&&g.kind==="card"&&g.card.kind==="dragon"&&g.card.dragon===s.dragon&&(t.free[h]=null)}return t.free[e]={kind:"locked",dragon:s.dragon},t.lockedDragons[s.dragon]=!0,{ok:!0,autoCollected:l?ne(t):0,lockedDragon:s.dragon,lockedSlot:e}}return{ok:!1,autoCollected:0,reason:"Unknown action"}}function Xt(t){const s=L[t.tier];for(const l of s.dragons)if(z(t,l))return!0;const n=t.free.some(l=>l===null);for(let l=0;l<t.free.length;l++){const a=t.free[l];if(!(!a||a.kind!=="card")){if(N(t,a.card))return!0;for(let e=0;e<t.columns.length;e++)if(q(t.columns[e][t.columns[e].length-1],a.card))return!0}}for(let l=0;l<t.columns.length;l++){const a=t.columns[l];if(a.length===0)continue;if(n)return!0;const e=a[a.length-1];if(N(t,e))return!0;for(let c=a.length-1;c>=0&&oe(a,c);c--)for(let h=0;h<t.columns.length;h++)if(h!==l&&!(t.columns[h].length===0&&c===0)&&q(t.columns[h][t.columns[h].length-1],a[c]))return!0}return!1}function Zt(t){const s=L[t.tier],n=[];for(const a of s.dragons)z(t,a)&&n.push({t:"lock",dragon:a});for(let a=0;a<t.free.length;a++){const e=t.free[a];if(!e||e.kind!=="card")continue;N(t,e.card)&&n.push({t:"f2d",slot:a});let c=!1;for(let h=0;h<t.columns.length;h++){const g=t.columns[h];g.length===0?c||(n.push({t:"f2c",slot:a,to:h}),c=!0):q(g[g.length-1],e.card)&&n.push({t:"f2c",slot:a,to:h})}}const l=t.columns.findIndex(a=>a.length===0);for(let a=0;a<t.columns.length;a++){const e=t.columns[a];if(e.length===0)continue;const c=e[e.length-1];N(t,c)&&n.push({t:"c2d",from:a});let h=e.length-1;for(;h>0&&q(e[h-1],e[h]);)h--;for(let g=h;g<e.length;g++){const S=e[g];for(let E=0;E<t.columns.length;E++){if(E===a)continue;const A=t.columns[E];A.length===0?g>0&&g===h&&E===l&&n.push({t:"c2c",from:a,idx:g,to:E}):q(A[A.length-1],S)&&n.push({t:"c2c",from:a,idx:g,to:E})}}}if(n.length===0){const a=t.free.findIndex(e=>e===null);if(a!==-1)for(let e=0;e<t.columns.length;e++)t.columns[e].length>0&&n.push({t:"c2f",from:e,slot:a})}return n}function ot(t){return t.kind==="flower"?"F":t.kind==="dragon"?`D${t.dragon[0]}`:`${t.suit[0]}${t.rank}`}function lt(t){const s=`${t.foundations.crimson}${t.foundations.jade}${t.foundations.ink}${t.flowerCollected?1:0}`,n=t.free.map(a=>a?a.kind==="locked"?`L${a.dragon[0]}`:ot(a.card):"_").sort().join(","),l=t.columns.map(a=>a.map(ot).join(".")).sort().join("|");return`${s}#${n}#${l}`}function at(t){const s=L[t.tier];let n=0;for(const l of s.suits)n+=t.foundations[l]*40;t.flowerCollected&&(n+=25);for(const l of s.dragons)t.lockedDragons[l]?n+=160:n+=ze(t,l)*18;for(const l of t.free)l===null&&(n+=22);for(const l of t.columns){l.length===0&&(n+=34);for(let a=0;a<l.length-1;a++)q(l[a],l[a+1])?n+=14:n-=6}return n}function Qt(t){const s=L[t.tier],n=[];for(const e of s.dragons)if(z(t,e))return[{t:"lock",dragon:e}];for(let e=0;e<t.free.length;e++){const c=t.free[e];c&&c.kind==="card"&&N(t,c.card)&&n.push({t:"f2d",slot:e})}for(let e=0;e<t.columns.length;e++){const c=t.columns[e];c.length>0&&N(t,c[c.length-1])&&n.push({t:"c2d",from:e})}const l=t.columns.findIndex(e=>e.length===0),a=t.free.findIndex(e=>e===null);for(let e=0;e<t.free.length;e++){const c=t.free[e];if(!c||c.kind!=="card")continue;let h=!1;for(let g=0;g<t.columns.length;g++)t.columns[g].length!==0&&q(t.columns[g][t.columns[g].length-1],c.card)&&(n.push({t:"f2c",slot:e,to:g}),h=!0);!h&&l!==-1&&n.push({t:"f2c",slot:e,to:l})}for(let e=0;e<t.columns.length;e++){const c=t.columns[e];if(c.length===0)continue;let h=c.length-1;for(;h>0&&q(c[h-1],c[h]);)h--;for(let g=h;g<c.length;g++){const S=c[g];for(let E=0;E<t.columns.length;E++){if(E===e)continue;const A=t.columns[E];if(A.length===0){if(g===0||E!==l||g>h)continue;n.push({t:"c2c",from:e,idx:g,to:E})}else if(q(A[A.length-1],S)){if(g>0){const K=c[g-1],Z=A[A.length-1];if(K.kind==="num"&&Z.kind==="num"&&K.rank===Z.rank&&g>h)continue}n.push({t:"c2c",from:e,idx:g,to:E})}}}}if(a!==-1)for(let e=0;e<t.columns.length;e++)t.columns[e].length!==0&&(t.columns[e].length===1&&l!==-1||n.push({t:"c2f",from:e,slot:a}));return n}function Jt(t,s=1600){if(Be(t))return 0;const n=new Set([lt(t)]),l=[{state:Ne(t),moves:0,priority:at(t)}];let a=0;for(;l.length>0&&a<s;){let e=0;for(let g=1;g<l.length;g++)l[g].priority>l[e].priority&&(e=g);const c=l[e];l[e]=l[l.length-1],l.pop(),a++;const h=Qt(c.state);for(const g of h){const S=Ne(c.state);if(!gt(S,g).ok)continue;const A=c.moves+1;if(Be(S))return A;const K=lt(S);if(n.has(K))continue;n.add(K);const Z=at(S)-A*3;l.push({state:S,moves:A,priority:Z}),l.length>420&&(l.sort((H,G)=>G.priority-H.priority),l.length=220)}}return null}function it(t,s,n){const l=L[s],a=Et(xt(`${t}::${s}::a${n}`)),e=Wt(s);for(let h=e.length-1;h>0;h--){const g=Math.floor(a()*(h+1));[e[h],e[g]]=[e[g],e[h]]}const c=Array.from({length:l.columns},()=>[]);for(let h=0;h<e.length;h++)c[h%l.columns].push(e[h]);return c}function rt(t,s){const l=s==="easy"?700:s==="medium"?1400:1800;for(let c=0;c<48;c++){const h=it(t,s,c),S=Le({tier:s,columns:h});if(Be(S))continue;const E=Jt(S,l);if(E!==null&&E>=(s==="easy"?6:12)){const A=Math.max(E,Math.round(E*1.15));return{seed:t,tier:s,columns:h,parMoves:A,solverMoves:E}}}const a=it(t,s,0),e=s==="easy"?24:s==="medium"?44:58;return{seed:t,tier:s,columns:a,parMoves:e,solverMoves:e}}function es(t){const s=t.tier==="easy"?1e4:t.tier==="medium"?14e3:2e4,n=t.moves-t.parMoves,l=n<=0,a=l?3e3+Math.min(1200,Math.abs(n)*100):Math.max(0,Math.round(2800-n*110)),e=Math.max(0,1e3-t.undos*150-t.resets*300),c=Math.max(0,Math.round(1200-t.elapsedSec*3.5));return{total:s+a+e+c,base:s,efficiencyBonus:a,cleanBonus:e,speedBonus:c,isUnderPar:l}}function ts(t){const s=L[t.tier],n=t.isDaily?`Y.A.D.S. Daily #${t.puzzleNumber} (${s.label})`:`Y.A.D.S. Free Play (${s.label})`,l=t.moves<=t.parMoves?"★ Under Par!":`Par ${t.parMoves}`,a=[n,`🐉 ${t.moves} moves (${l}) · ⏱ ${ke(t.elapsedSec)}`,`🏆 ${t.score.toLocaleString()} pts`];if(t.isDaily&&t.dayCompletions){const e=t.dayCompletions,c=["easy","medium","hard"].map(h=>{const g=e[h];return g?g.moves<=g.optimal?`${L[h].label[0]} 🟩★`:`${L[h].label[0]} 🟩`:`${L[h].label[0]} ⬜`}).join(" · ");a.push(c)}return a.push("threetenlabs.com/yads"),a.join(`
`)}const dt="ttl_yads_free_session_v1",Ue="ttl_signed_in_hint_v1";function ct(t){return t==="medium"||t==="hard"?t:"easy"}class ss{constructor(s){this.signedInUser=null,this.selection=null,this.moveLog=[],this.undoStack=[],this.undos=0,this.resets=0,this.solved=!1,this.dailyPendingStart=!1,this.lockedCompletion=null,this.freeSolvedScore=null,this.freeSolvedSec=0,this.elapsedSec=0,this.dateKey=s.dateKey,this.store=s.store,this.local="localStorage"in s?s.localStorage??null:typeof localStorage<"u"?localStorage:null,this.session="sessionStorage"in s?s.sessionStorage??null:typeof sessionStorage<"u"?sessionStorage:null,this.now=s.now??(()=>Date.now()),this.studio=s.studio??new Dt({storage:this.local,now:this.now}),this.seedFactory=s.seedFactory??(()=>Lt("YADS"));const n=s.sharedSeed||null,l=n?null:this.loadSavedFreeSession(),a=this.readSessionHint();this.mode=n?"free":a?"daily":"free",this.tier=n?ct(s.sharedTier):this.mode==="daily"?this.pickInitialDailyTier():l?.tier??"easy";const e=this.mode==="daily"?he(this.dateKey):n??l?.seed??this.seedFactory();this.deal=rt(e,this.tier),this.state=Le(this.deal),this.startMs=this.now(),this.loadDeal(e)}isDailyGated(){return this.mode==="daily"&&!this.signedInUser}isBoardBlocked(){return this.isDailyGated()||this.dailyPendingStart}startDailyAttempt(){if(this.mode!=="daily"||!this.signedInUser||this.solved||!this.dailyPendingStart)return!1;const s=this.store.getOrStartWip(this.dateKey,this.tier);return this.dailyPendingStart=!1,this.startMs=s.startedAtMs,this.resets=s.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3)),!0}pickInitialDailyTier(){const s=this.store.getDayCompletions(this.dateKey);return s.easy?s.medium?"hard":"medium":"easy"}getDayCompletions(){return this.store.getDayCompletions(this.dateKey)}getStats(){return this.store.getStats()}getStudioState(){return this.studio.getState()}readSessionHint(){if(!this.local)return!1;try{return this.local.getItem(Ue)==="1"}catch{return!1}}writeSessionHint(s){if(this.local)try{s?this.local.setItem(Ue,"1"):this.local.removeItem(Ue)}catch{}}loadSavedFreeSession(){if(!this.session)return null;try{const s=this.session.getItem(dt);if(!s)return null;const n=JSON.parse(s);if(n.seed)return{seed:n.seed,tier:ct(n.tier)}}catch{}return null}saveFreeSession(s,n){if(this.session)try{this.session.setItem(dt,JSON.stringify({seed:s,tier:n}))}catch{}}makeClearedState(s){const n=L[s],l=Array.from({length:n.freeCells},(a,e)=>e<n.dragons.length?{kind:"locked",dragon:n.dragons[e]}:null);return{tier:s,columns:Array.from({length:n.columns},()=>[]),free:l,foundations:{crimson:n.suits.includes("crimson")?9:0,jade:n.suits.includes("jade")?9:0,ink:n.suits.includes("ink")?9:0},flowerCollected:!0,lockedDragons:{red:n.dragons.includes("red"),green:n.dragons.includes("green"),white:n.dragons.includes("white")}}}loadDeal(s){if(this.deal=rt(s,this.tier),this.state=Le(this.deal),this.selection=null,this.moveLog=[],this.undoStack=[],this.undos=0,this.freeSolvedScore=null,this.freeSolvedSec=0,this.mode==="daily")if(!!!(this.signedInUser||this.readSessionHint()))this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.elapsedSec=0,this.resets=0;else{const l=this.store.getCompletion(this.dateKey,this.tier);if(l)this.lockedCompletion=l,this.solved=!0,this.dailyPendingStart=!1,this.elapsedSec=l.elapsedSec,this.resets=l.resets,this.state=this.makeClearedState(this.tier);else if(this.signedInUser){this.lockedCompletion=null,this.solved=!1;const a=this.store.getWip(this.dateKey,this.tier);a?(this.dailyPendingStart=!1,this.startMs=a.startedAtMs,this.resets=a.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))):(this.dailyPendingStart=!0,this.startMs=this.now(),this.resets=0,this.elapsedSec=0)}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!this.store.getWip(this.dateKey,this.tier),this.elapsedSec=0,this.resets=0}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.resets=0,this.startMs=this.now(),this.elapsedSec=0,this.saveFreeSession(this.deal.seed,this.tier)}setSignedInUser(s){const n=this.signedInUser?.uid??this.signedInUser?.name??null,l=s?.uid??s?.name??null;this.signedInUser=s,this.writeSessionHint(!!s),n!==l&&this.mode==="daily"&&this.loadDeal(he(this.dateKey))}hydrateCloudCompletions(s){let n=!1;for(const l of["easy","medium","hard"]){const a=s[l];a&&!this.store.getCompletion(this.dateKey,l)&&(this.store.saveCompletion(a),n=!0)}n&&this.mode==="daily"&&this.loadDeal(he(this.dateKey))}signInPreview(s,n="Helf"){this.setSignedInUser({uid:`test_${n}`,name:n,provider:s})}signOutPreview(){this.setSignedInUser(null)}setMode(s){if(s===this.mode)return!1;if(this.mode=s,s==="daily")this.tier=this.pickInitialDailyTier(),this.loadDeal(he(this.dateKey));else{const n=this.loadSavedFreeSession();n?(this.tier=n.tier,this.loadDeal(n.seed)):this.loadDeal(this.seedFactory())}return!0}setTier(s){if(s===this.tier)return!1;this.tier=s;const n=this.mode==="daily"?he(this.dateKey):this.seedFactory();return this.loadDeal(n),!0}dealNewFreeBoard(s){this.mode="free",this.loadDeal(s??this.seedFactory())}openDailyTier(s){this.mode="daily",this.tier=s??this.pickInitialDailyTier(),this.loadDeal(he(this.dateKey))}selectColumnCard(s,n){if(this.solved||this.isBoardBlocked())return!1;const l=this.state.columns[s];return!l||!oe(l,n)?!1:this.selection&&this.selection.zone==="col"&&this.selection.col===s&&this.selection.idx===n?(this.selection=null,!0):(this.selection={zone:"col",col:s,idx:n},!0)}selectFreeCell(s){if(this.solved||this.isBoardBlocked())return!1;const n=this.state.free[s];return!n||n.kind!=="card"?!1:this.selection&&this.selection.zone==="free"&&this.selection.slot===s?(this.selection=null,!0):(this.selection={zone:"free",slot:s},!0)}clearSelection(){this.selection=null}finalizeWinIfNeeded(){if(this.solved||!Be(this.state))return{wonNow:!1,isUnderPar:!1,newlyEarned:[]};this.solved=!0,this.elapsedSec=Math.max(1,Math.floor((this.now()-this.startMs)/1e3));const s=es({moves:this.moveLog.length,parMoves:this.deal.parMoves,elapsedSec:this.elapsedSec,undos:this.undos,resets:this.resets,tier:this.tier});let n=[];if(this.mode==="daily"){const l=!!this.store.getCompletion(this.dateKey,this.tier),a={dateKey:this.dateKey,tier:this.tier,moves:this.moveLog.length,optimal:this.deal.parMoves,elapsedSec:this.elapsedSec,resets:this.resets,score:s.total,completedAt:new Date(this.now()).toISOString()};if(this.store.saveCompletion(a),this.lockedCompletion=this.store.getCompletion(this.dateKey,this.tier)??a,!l){const e=this.store.getDayCompletions(this.dateKey),c=!!(e.easy&&e.medium&&e.hard);n=this.studio.recordDailyCompletion({gameId:"yads",dateKey:this.dateKey,tier:this.tier,moves:a.moves,optimal:a.optimal,elapsedSec:a.elapsedSec,resets:a.resets,undos:this.undos,isTripleSweep:c}).newlyEarned}}else this.freeSolvedScore=s.total,this.freeSolvedSec=this.elapsedSec;return{wonNow:!0,isUnderPar:s.isUnderPar,newlyEarned:n}}performAction(s,n){if(this.solved||this.isBoardBlocked())return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const l={state:Ne(this.state),moveLog:this.moveLog.slice()},a=gt(this.state,s,{autoCollect:!n?.deferAutoCollect});if(!a.ok)return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};this.undoStack.push(l),this.moveLog.push(s),this.selection=null;const e=this.finalizeWinIfNeeded();return{moved:!0,autoCollected:a.autoCollected,lockedDragon:a.lockedDragon,wonNow:e.wonNow,isUnderPar:e.isUnderPar,newlyEarned:e.newlyEarned}}peekNextAutoCollect(){return this.solved||this.isBoardBlocked()?null:ft(this.state)}stepAutoCollect(){if(this.solved||this.isBoardBlocked())return{step:null,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const s=ht(this.state);if(!s)return{step:null,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const n=this.finalizeWinIfNeeded();return{step:s,wonNow:n.wonNow,isUnderPar:n.isUnderPar,newlyEarned:n.newlyEarned}}quickMoveFromColumn(s,n,l){const a=this.state.columns[s];if(!a||!oe(a,n))return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};const e=n===a.length-1,c=a[n];if(e&&c.kind==="dragon"&&z(this.state,c.dragon))return this.performAction({t:"lock",dragon:c.dragon},l);if(e&&N(this.state,c))return this.performAction({t:"c2d",from:s},l);for(let g=0;g<this.state.columns.length;g++)if(!(g===s||this.state.columns[g].length===0)&&q(this.state.columns[g][this.state.columns[g].length-1],c))return this.performAction({t:"c2c",from:s,idx:n,to:g},l);if(e){const g=this.state.free.findIndex(S=>S===null);if(g!==-1)return this.performAction({t:"c2f",from:s,slot:g},l)}const h=this.state.columns.findIndex((g,S)=>S!==s&&g.length===0);return h!==-1&&n>0?this.performAction({t:"c2c",from:s,idx:n,to:h},l):{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]}}quickMoveFromFree(s,n){const l=this.state.free[s];if(!l||l.kind!=="card")return{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]};if(l.card.kind==="dragon"&&z(this.state,l.card.dragon))return this.performAction({t:"lock",dragon:l.card.dragon},n);if(N(this.state,l.card))return this.performAction({t:"f2d",slot:s},n);for(let e=0;e<this.state.columns.length;e++)if(this.state.columns[e].length!==0&&q(this.state.columns[e][this.state.columns[e].length-1],l.card))return this.performAction({t:"f2c",slot:s,to:e},n);const a=this.state.columns.findIndex(e=>e.length===0);return a!==-1?this.performAction({t:"f2c",slot:s,to:a},n):{moved:!1,autoCollected:0,wonNow:!1,isUnderPar:!1,newlyEarned:[]}}lockDragon(s){return this.performAction({t:"lock",dragon:s})}undo(){if(this.solved||this.isBoardBlocked()||this.undoStack.length===0)return!1;const s=this.undoStack.pop();return this.state=s.state,this.moveLog=s.moveLog,this.undos+=1,this.selection=null,!0}restartSameDeal(){if(this.isBoardBlocked()||this.solved&&this.mode==="daily"||!this.solved&&this.moveLog.length===0)return!1;if(this.mode==="daily"){const s=this.store.incrementWipReset(this.dateKey,this.tier);this.resets=s.resets}else this.solved?(this.solved=!1,this.freeSolvedScore=null,this.freeSolvedSec=0,this.startMs=this.now(),this.elapsedSec=0,this.resets=0,this.undos=0):this.resets+=1;return this.state=Le(this.deal),this.selection=null,this.moveLog=[],this.undoStack=[],!0}tickElapsed(){return!this.solved&&!this.isBoardBlocked()&&(this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))),this.elapsedSec}isStuck(){return this.solved||this.isBoardBlocked()?!1:!Xt(this.state)}getValidDestinations(){const s=new Set,n=new Set;let l=!1;if(!this.selection||this.solved||this.isBoardBlocked())return{columns:s,freeSlots:n,foundation:l};if(this.selection.zone==="col"){const{col:a,idx:e}=this.selection,c=this.state.columns[a];if(!c||e>=c.length)return{columns:s,freeSlots:n,foundation:l};const h=c[e],g=e===c.length-1;if(g&&N(this.state,h)&&(l=!0),g)for(let S=0;S<this.state.free.length;S++)this.state.free[S]===null&&n.add(S);for(let S=0;S<this.state.columns.length;S++)S!==a&&q(this.state.columns[S][this.state.columns[S].length-1],h)&&s.add(S)}else{const a=this.state.free[this.selection.slot];if(!a||a.kind!=="card")return{columns:s,freeSlots:n,foundation:l};N(this.state,a.card)&&(l=!0);for(let e=0;e<this.state.columns.length;e++)q(this.state.columns[e][this.state.columns[e].length-1],a.card)&&s.add(e)}return{columns:s,freeSlots:n,foundation:l}}getLockableDragons(){return this.solved||this.isBoardBlocked()?[]:L[this.tier].dragons.filter(s=>z(this.state,s))}}const mt={crimson:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor"/></svg>',jade:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="6.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3.5" width="4" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13" width="4" height="7.5" rx="2" fill="currentColor"/></svg>',ink:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5L20.5 12L12 21.5L3.5 12L12 2.5Z"/><circle cx="12" cy="12" r="3.2" fill="#fbf8f0"/></svg>'},Re='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C16.2 3 19.5 6.1 19.5 10C19.5 12.7 17.5 14.8 14.9 15.5C17.5 16.7 18.8 18.8 17.9 21.2C15.8 20 13.7 19.4 12 19.4C10.3 19.4 8.2 20 6.1 21.2C5.2 18.8 6.5 16.7 9.1 15.5C6.5 14.8 4.5 12.7 4.5 10C4.5 6.1 7.8 3 12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9.2" cy="9.6" r="1.4" fill="currentColor"/><circle cx="14.8" cy="9.6" r="1.4" fill="currentColor"/><path d="M8.5 13.2Q12 15.4 15.5 13.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',Fe='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.5C14.2 7.2 14.8 10.6 12 15C9.2 10.6 9.8 7.2 12 3.5Z"/><path fill="currentColor" opacity="0.82" d="M12 15C15 11.4 18.2 10 20.5 11.2C18.6 14.8 15.6 16.8 12 16.8C8.4 16.8 5.4 14.8 3.5 11.2C5.8 10 9 11.4 12 15Z"/><path d="M7.5 19.2H16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',ns='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/></svg>';function se(t){if(t.kind==="flower")return`
      <div class="yc-head"><span class="yc-rank">✦</span><span class="yc-suit-sm">${Fe}</span></div>
      <div class="yc-mid">${Fe}</div>
      <div class="yc-foot">LOTUS</div>
    `;if(t.kind==="dragon"){const n=De[t.dragon];return`
      <div class="yc-head"><span class="yc-rank">${n.kanji}</span><span class="yc-suit-sm">${Re}</span></div>
      <div class="yc-mid">${Re}</div>
      <div class="yc-foot">${n.short}</div>
    `}const s=mt[t.suit];return`
    <div class="yc-head"><span class="yc-rank">${t.rank}</span><span class="yc-suit-sm">${s}</span></div>
    <div class="yc-mid">${s}</div>
    <div class="yc-foot">${t.rank}</div>
  `}function ve(t){return t.kind==="flower"?"yads-card s-flower":t.kind==="dragon"?`yads-card is-dragon d-${t.dragon}`:`yads-card s-${t.suit}`}function os(t){const s=new Mt("yads"),n=At(),l=Bt(n),a=new URLSearchParams(window.location.search),e=new ss({dateKey:n,store:s,sharedSeed:a.get("seed"),sharedTier:a.get("tier")});let c=!1,h=!1,g=null,S=null,E=[],A=!0,K=!1,Z=0,H=null,G=!1,O=!1,Me=null,Y=!1,Q="",le="robohash",be={},ae=!1,V=null,ie=!1,ge="yads",J=!1,ee=0,W=!1,te=[],Se=null,Te=!1,we=null,C=null,_=!1,re=0,X=[],me=null,$e=null;function He(){for(const o of X)o.getAnimations?.().forEach(r=>r.cancel()),o.remove();X=[]}function R(o=!1){const r=C!==null||_||X.length>0;if(re++,C=null,_=!1,He(),!!r)if(o)m();else{t.querySelectorAll(".hint-src").forEach(d=>d.classList.remove("hint-src")),t.querySelectorAll(".hint-dst").forEach(d=>d.classList.remove("hint-dst"));const v=t.querySelector("#btnHint");v&&v.classList.remove("is-hinting")}}function yt(o){const r=[],v=d=>{const y=e.state.columns[d];if(y&&y.length>0){const u=t.querySelector(`[data-card-col="${d}"][data-card-idx="${y.length-1}"]`);if(u){const f=u.getBoundingClientRect(),k=Math.min(28,Math.max(18,f.height*.28));return new DOMRect(f.left,f.top+k,f.width,f.height)}}const b=t.querySelector(`[data-col="${d}"]`);if(!b)return null;const i=b.getBoundingClientRect();return new DOMRect(i.left+4,i.top+4,Math.max(40,i.width-8),Math.max(56,(i.width-8)*1.38))};if(o.t==="lock"){const d=Ae(e.state,o.dragon),b=(d!==-1?t.querySelector(`[data-free-slot="${d}"]`):t.querySelector(`[data-lock-dragon="${o.dragon}"]`))?.getBoundingClientRect();if(b){for(let i=0;i<e.state.columns.length;i++){const u=e.state.columns[i],f=u[u.length-1];if(f&&f.kind==="dragon"&&f.dragon===o.dragon){const k=t.querySelector(`[data-card-col="${i}"][data-card-idx="${u.length-1}"]`);k&&r.push({cards:[f],fromRect:k.getBoundingClientRect(),toRect:b})}}for(let i=0;i<e.state.free.length;i++){const u=e.state.free[i];if(u&&u.kind==="card"&&u.card.kind==="dragon"&&u.card.dragon===o.dragon){const f=t.querySelector(`[data-free-card="${i}"]`);f&&r.push({cards:[u.card],fromRect:f.getBoundingClientRect(),toRect:b})}}}}else if(o.t==="c2c"){const d=e.state.columns[o.from],y=d?d.slice(o.idx):[],b=t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${o.idx}"]`),i=v(o.to);y.length>0&&b&&i&&r.push({cards:y,fromRect:b.getBoundingClientRect(),toRect:i})}else if(o.t==="c2f"){const d=e.state.columns[o.from],y=d?.[d.length-1],b=d?t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${d.length-1}"]`):null,i=t.querySelector(`[data-free-slot="${o.slot}"]`);y&&b&&i&&r.push({cards:[y],fromRect:b.getBoundingClientRect(),toRect:i.getBoundingClientRect()})}else if(o.t==="c2d"){const d=e.state.columns[o.from],y=d?.[d.length-1],b=d?t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${d.length-1}"]`):null,i=y?.kind==="flower"?"flower":y?.kind==="num"?y.suit:"flower",u=t.querySelector(`[data-foundation="${i}"]`);y&&b&&u&&r.push({cards:[y],fromRect:b.getBoundingClientRect(),toRect:u.getBoundingClientRect()})}else if(o.t==="f2c"){const d=e.state.free[o.slot],y=t.querySelector(`[data-free-card="${o.slot}"]`),b=v(o.to);d?.kind==="card"&&y&&b&&r.push({cards:[d.card],fromRect:y.getBoundingClientRect(),toRect:b})}else if(o.t==="f2d"){const d=e.state.free[o.slot],y=t.querySelector(`[data-free-card="${o.slot}"]`),b=d?.kind==="card"?d.card.kind==="flower"?"flower":d.card.kind==="num"?d.card.suit:"flower":"flower",i=t.querySelector(`[data-foundation="${b}"]`);d?.kind==="card"&&y&&i&&r.push({cards:[d.card],fromRect:y.getBoundingClientRect(),toRect:i.getBoundingClientRect()})}return{flights:r}}function pt(o,r){const{flights:v}=yt(o);if(v.length===0)return new Promise(y=>window.setTimeout(y,420));const d=v.map(({cards:y,fromRect:b,toRect:i})=>new Promise(u=>{if(r!==re){u();return}const f=document.createElement("div");f.className="yads-hint-ghost",f.style.left=`${b.left}px`,f.style.top=`${b.top}px`,f.style.width=`${b.width}px`,f.innerHTML=y.map((D,F)=>`<div class="${ve(D)}" style="${F>0?"margin-top: -66%;":""} height: ${b.height}px;">${se(D)}</div>`).join(""),document.body.appendChild(f),X.push(f);const k=i.left-b.left,x=i.top-b.top;if(typeof f.animate=="function"){const D=f.animate([{transform:"translate(0px, 0px) scale(1)",opacity:1,offset:0},{transform:`translate(${k}px, ${x}px) scale(1.03)`,opacity:1,offset:.44},{transform:`translate(${k}px, ${x}px) scale(1)`,opacity:1,offset:.72},{transform:"translate(0px, 0px) scale(1)",opacity:1,offset:1}],{duration:1400,easing:"cubic-bezier(0.25, 0.9, 0.3, 1)",fill:"forwards"}),F=()=>{f.remove(),X=X.filter(pe=>pe!==f),u()};D.onfinish=F,D.oncancel=F}else window.setTimeout(()=>{f.remove(),X=X.filter(D=>D!==f),u()},900)}));return Promise.all(d).then(()=>{})}async function Ye(){if(e.solved||e.isBoardBlocked()||O)return;if(_){R(!0);return}const o=Zt(e.state);if(o.length===0){R(!1),T.play("undo"),me="No legal moves left — try Undo or Restart",$e!==null&&window.clearTimeout($e),$e=window.setTimeout(()=>{me=null,$e=null,m()},2400),m();return}const r=++re;_=!0,me=null,T.play("select");for(let v=0;v<o.length;v++){if(r!==re||(C=o[v],m(),await pt(o[v],r),r!==re))return;v<o.length-1&&await new Promise(d=>window.setTimeout(d,240))}r===re&&(C=null,_=!1,He(),m())}let w=null;function vt(o){o.length!==0&&(te=[...te,...o],Se!==null&&window.clearTimeout(Se),Se=window.setTimeout(()=>{te=[],Se=null,m()},4600))}function Ge(){e.startDailyAttempt()&&(T.play("tile"),Te=!0,we!==null&&window.clearTimeout(we),we=window.setTimeout(()=>{Te=!1,we=null;const o=document.getElementById("yadsClock");o&&o.classList.remove("timer-flash")},1150),m())}async function je(){if(!S)return;Q=S.name,le=_t(S.photoUrl),V=null,ae=!1,Y=!0,m();const o=await Promise.all(Je.map(async r=>[r,await st(S.uid,r)]));be=Object.fromEntries(o),m()}async function de(o=!1){const r=++Z;A=!0,m();const v=await Ht({gameId:"yads",dateKey:n,tier:e.tier,currentUid:e.signedInUser?.uid??null,forceServer:o});r===Z&&(E=v.entries,K=v.live,A=!1,m())}Tt(async(o,r)=>{if(c=r,S=o,e.setSignedInUser(o?{uid:o.uid,email:o.email,name:o.name,photoUrl:o.photoUrl,nameIsGenerated:o.nameIsGenerated,photoIsGenerated:o.photoIsGenerated,provider:o.provider}:null),o){const v=await Gt(o.uid,"yads",n);e.hydrateCloudCompletions(v),!a.get("seed")&&e.mode==="free"&&e.moveLog.length===0&&e.setMode("daily")}else Y=!1;await de()});function Ce(o,r){if(G=!0,T.play(o?"perfect":"win"),vt(r),e.mode==="daily"&&e.signedInUser?.uid){const v=e.tier;H="Posting verified score...",m(),Yt({gameId:"yads",dateKey:n,tier:v,movesLog:e.moveLog,elapsedSec:e.lockedCompletion?.elapsedSec??e.elapsedSec,undos:e.undos,resets:e.resets}).then(async d=>{H=d.ok?d.rank?`Posted to Daily Board · Rank #${d.rank}`:"Posted to Daily Board":`Saved locally (${d.error||"offline"})`,e.tier===v&&(await de(!0),d.ok&&E.length===0&&window.setTimeout(()=>{e.tier===v&&de(!0)},400))})}}function Pe(o){if(o.length===0||typeof document>"u")return Promise.resolve();const r=o.map(({card:v,fromRect:d,toRect:y,durationMs:b=260})=>new Promise(i=>{const u=document.createElement("div");u.className=`${ve(v)} yads-fly-card`,u.innerHTML=se(v),u.style.left=`${d.left}px`,u.style.top=`${d.top}px`,u.style.width=`${d.width}px`,u.style.height=`${d.height}px`,document.body.appendChild(u);const f=y.left-d.left,k=y.top-d.top,x=y.width/Math.max(1,d.width),D=y.height/Math.max(1,d.height);if(typeof u.animate=="function"){const F=u.animate([{transform:"translate(0px, 0px) scale(1)",opacity:1},{transform:`translate(${f}px, ${k}px) scale(${x}, ${D})`,opacity:.98}],{duration:b,easing:"cubic-bezier(0.22, 1, 0.36, 1)",fill:"forwards"});F.onfinish=()=>{u.remove(),i()},F.oncancel=()=>{u.remove(),i()}}else u.remove(),i()}));return Promise.all(r).then(()=>{})}async function qe(){for(;;){const o=e.peekNextAutoCollect();if(!o)break;const r=o.from.zone==="free"?`[data-free-card="${o.from.slot}"]`:`[data-card-col="${o.from.col}"][data-card-idx="${o.from.idx}"]`,v=t.querySelector(r),d=t.querySelector(`[data-foundation="${o.toFoundation}"]`),y=v?.getBoundingClientRect(),b=d?.getBoundingClientRect();await new Promise(u=>window.setTimeout(u,95));const i=e.stepAutoCollect();if(!i.step)break;if(m(),T.play("collect"),y&&b&&await Pe([{card:i.step.card,fromRect:y,toRect:b,durationMs:260}]),i.wonNow){Ce(i.isUnderPar,i.newlyEarned),m();break}}}async function P(o,r=!1){if(O)return;R();let v=[],d=-1,y=null;if(o.t==="lock"){d=Ae(e.state,o.dragon);const u=(d!==-1?t.querySelector(`[data-free-slot="${d}"]`):null)?.getBoundingClientRect();if(u){for(let f=0;f<e.state.columns.length;f++){const k=e.state.columns[f],x=k[k.length-1];if(x&&x.kind==="dragon"&&x.dragon===o.dragon){const D=t.querySelector(`[data-card-col="${f}"][data-card-idx="${k.length-1}"]`);D&&v.push({card:x,fromRect:D.getBoundingClientRect(),toRect:u,durationMs:340})}}for(let f=0;f<e.state.free.length;f++){const k=e.state.free[f];if(k&&k.kind==="card"&&k.card.kind==="dragon"&&k.card.dragon===o.dragon){const x=t.querySelector(`[data-free-card="${f}"]`);x&&v.push({card:k.card,fromRect:x.getBoundingClientRect(),toRect:u,durationMs:340})}}}}else if(!r){let i=null,u=null,f=null;if(o.t==="c2c")f=e.state.columns[o.from]?.[o.idx]??null,i=t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${o.idx}"]`),u=t.querySelector(`[data-col="${o.to}"]`);else if(o.t==="c2f"){const k=e.state.columns[o.from];f=k?.[k.length-1]??null,i=k?t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${k.length-1}"]`):null,u=t.querySelector(`[data-free-slot="${o.slot}"]`)}else if(o.t==="c2d"){const k=e.state.columns[o.from];f=k?.[k.length-1]??null,i=k?t.querySelector(`[data-card-col="${o.from}"][data-card-idx="${k.length-1}"]`):null;const x=f?.kind==="flower"?"flower":f?.kind==="num"?f.suit:"flower";u=t.querySelector(`[data-foundation="${x}"]`)}else if(o.t==="f2c"){const k=e.state.free[o.slot];f=k?.kind==="card"?k.card:null,i=t.querySelector(`[data-free-card="${o.slot}"]`),u=t.querySelector(`[data-col="${o.to}"]`)}else if(o.t==="f2d"){const k=e.state.free[o.slot];f=k?.kind==="card"?k.card:null,i=t.querySelector(`[data-free-card="${o.slot}"]`);const x=f?.kind==="flower"?"flower":f?.kind==="num"?f.suit:"flower";u=t.querySelector(`[data-foundation="${x}"]`)}f&&i&&u&&(y={card:f,fromRect:i.getBoundingClientRect(),toRect:u.getBoundingClientRect(),durationMs:210})}const b=e.performAction(o,{deferAutoCollect:!0});if(b.moved){O=!0;try{b.lockedDragon?(T.play("gong"),Me=d,m(),v.length>0&&await Pe(v),window.setTimeout(()=>{Me=null},550)):(T.play(o.t==="c2d"||o.t==="f2d"?"collect":"tile"),m(),y&&await Pe([y])),b.wonNow?(Ce(b.isUnderPar,b.newlyEarned),m()):await qe()}finally{O=!1,m()}}}async function Ke(o,r,v=0){if(!O)if(o==="col"){const d=e.state.columns[r];if(!d||!oe(d,v))return;const y=v===d.length-1,b=d[v];if(y&&b.kind==="dragon"&&z(e.state,b.dragon)){await P({t:"lock",dragon:b.dragon});return}const i=e.quickMoveFromColumn(r,v,{deferAutoCollect:!0});if(!i.moved)return;O=!0;try{T.play("tile"),m(),i.wonNow?(Ce(i.isUnderPar,i.newlyEarned),m()):await qe()}finally{O=!1,m()}}else{const d=e.state.free[r];if(d&&d.kind==="card"&&d.card.kind==="dragon"&&z(e.state,d.card.dragon)){await P({t:"lock",dragon:d.card.dragon});return}const y=e.quickMoveFromFree(r,{deferAutoCollect:!0});if(!y.moved)return;O=!0;try{T.play("tile"),m(),y.wonNow?(Ce(y.isUnderPar,y.newlyEarned),m()):await qe()}finally{O=!1,m()}}}function kt(){if(!Y||!S)return"";const o=be[le]||S.photoUrl;return`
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
            ${o?`<img class="yads-profile-avatar-lg" src="${o}" alt="" width="64" height="64" referrerpolicy="no-referrer" />`:'<div class="yads-profile-avatar-lg"></div>'}
            <div>
              <div class="yads-profile-preview-name">${fe(Q||S.name)}</div>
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
              value="${fe(Q)}"
              placeholder="3–25 characters"
            />
            <button class="yd-btn" id="btnRandomHandle" type="button">Random</button>
          </div>
          ${V?`<div class="yads-field-error">${fe(V)}</div>`:'<div class="yads-field-note">3–25 characters. We never pull your real name or photo from Apple or Google.</div>'}

          <div class="yads-field-label" style="margin-top:14px;">Avatar Style</div>
          <div class="yads-avatar-grid">
            ${Je.map(r=>{const v=be[r]||"";return`
                <button
                  type="button"
                  class="yads-avatar-choice ${le===r?"active":""}"
                  data-avatar-style="${r}"
                >
                  ${v?`<img src="${v}" alt="${et[r]}" width="48" height="48" referrerpolicy="no-referrer" />`:"<span>...</span>"}
                  <span>${et[r]}</span>
                </button>
              `}).join("")}
          </div>

          <div class="yads-profile-actions">
            <button class="yd-btn" id="btnCancelProfile" type="button">Cancel</button>
            <button class="yd-btn yd-btn-primary" id="btnSaveProfile" type="button" ${ae?"disabled":""}>
              ${ae?"Saving...":"Save Profile"}
            </button>
          </div>
        </div>
      </div>
    `}function bt(){if(!ie)return"";const o=e.getStudioState(),r=ge==="yads"?Ze("yads"):[...tt];return`
      <div class="yads-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yads-modal-card">
          <div class="yads-modal-head">
            <div>
              <span class="tag">Three Ten Trophy Cabinet · ${r.filter(d=>!!o.earnedIds[d.id]).length}/${r.length}</span>
              <h2>Achievements</h2>
            </div>
            <button class="yd-btn" id="btnCloseCabinet" style="padding:5px 10px;">Close</button>
          </div>
          <div class="yads-mode-tabs" style="margin-bottom:12px;">
            <button class="yads-mode-tab ${ge==="yads"?"active":""}" id="cabTabYads">Y.A.D.S. + Studio</button>
            <button class="yads-mode-tab ${ge==="all"?"active":""}" id="cabTabAll">All Three Ten (${tt.length})</button>
          </div>
          <div class="yads-ach-list">
            ${r.map(d=>{const y=!!o.earnedIds[d.id],b=d.scope==="studio"?"All Games":d.scope==="yarp"?"Y.A.R.P.":d.scope==="yads"?"Y.A.D.S.":"";return`
                  <div class="yads-ach-row ${y?"earned":"locked"}">
                    <div style="flex:none;display:inline-flex;">${Ie(d,y,48)}</div>
                    <div>
                      <div class="yads-ach-name">
                        <span>${d.name}</span>
                        ${b?`<span class="yads-scope-pill">${b}</span>`:""}
                      </div>
                      <div class="yads-ach-desc">${y?d.flavor:d.criteria}</div>
                    </div>
                  </div>
                `}).join("")}
          </div>
        </div>
      </div>
    `}function St(){if(te.length===0)return"";const o=te[0],r=te.length>1?` (+${te.length-1} more)`:"";return`
      <div class="yads-toast" role="status" aria-live="polite">
        <div style="flex:none;display:inline-flex;">${Ie(o,!0,42)}</div>
        <div>
          <div class="yads-toast-kicker">Achievement Unlocked${r}</div>
          <div class="yads-toast-title">${o.name}</div>
          <div class="yads-toast-sub">${o.flavor}</div>
        </div>
      </div>
    `}function m(){const o=L[e.tier],r=e.getDayCompletions(),v=e.getStats(),d=e.getStudioState(),y=Ze("yads"),b=e.getValidDestinations(),i=new Set(e.getLockableDragons()),u=e.isDailyGated(),f=e.dailyPendingStart&&!u,k=e.isBoardBlocked(),x=e.isStuck(),D=e.deal.parMoves,F=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,pe=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.solved?e.freeSolvedSec:e.elapsedSec,Oe=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,ue=e.solved&&F<=D,Ee=e.mode==="daily"&&e.signedInUser?r.easy?r.medium?r.hard?null:"hard":"medium":"easy":null;Pt({user:e.signedInUser?{name:e.signedInUser.name,photoUrl:e.signedInUser.photoUrl,nameIsGenerated:e.signedInUser.nameIsGenerated}:null,onSignIn:()=>{g=null,e.openDailyTier(),m()},onOpenProfile:()=>je(),onSignOut:async()=>{await Qe()}});const _e=!!(e.signedInUser||!c&&e.mode==="daily"),Ve=_e?Object.values(r).filter(Boolean).length:0;t.innerHTML=`
      <div class="yads-head">
        <div class="yads-head-title">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${W?"true":"false"}" title="Switch Three Ten Labs game">
              <img class="yads-head-icon" src="/img/yads/icon.svg" alt="Y.A.D.S. icon" width="46" height="46" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>03 / Daily Solitaire</span>
                <div class="ttl-switcher-title-row"><h1>Y.A.D.S.</h1>${qt}</div>
              </div>
            </button>
            ${It("yads",W)}
          </div>
          <p class="yads-subtitle">Yet Another Dragon Solitaire · Stack descending different colors, lock matching Dragons into Free Cells, and clear 1–9.</p>
        </div>
        <div class="yads-head-tools">
          <button class="yd-btn" id="btnOpenTutorial">? How to Play</button>
          ${e.mode==="free"?'<button class="yd-btn" id="btnNewFree">New Deal</button>':""}
          <button class="yd-btn" id="btnMute" aria-label="${T.isMuted()?"Unmute sound":"Mute sound"}" title="${T.isMuted()?"Sound off":"Sound on"}">${Ut(T.isMuted())}</button>
        </div>
      </div>

      <div class="ttl-mobile-switcher" aria-label="Mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes" role="tablist">
            <button type="button" class="ttl-ms-mode ${e.mode==="daily"?"active":""}" data-mode="daily">${e.signedInUser?"":"🔒 "}Daily #${l}</button>
            <button type="button" class="ttl-ms-mode ${e.mode==="free"?"active":""}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${e.mode==="daily"?`Sweep ${Ve}/3`:`Seed ${e.deal.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${["easy","medium","hard"].map(p=>{const $=e.mode==="daily"&&_e?r[p]:null;return`
                <button type="button" class="ttl-ms-tier ${e.tier===p?"active":""} ${$?"done":""}" data-tier="${p}">
                  <span>${L[p].label}</span>
                  ${$?"<span>✓</span>":""}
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
                <span class="yads-metric-val">${F}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Par</span>
                <span class="yads-metric-val gold">${D}</span>
              </div>
              <div class="yads-metric">
                <span class="yads-metric-label">Time</span>
                <span class="yads-metric-val ${Te?"timer-flash":""}" id="yadsClock">${ke(pe)}</span>
              </div>
            </div>
            <div class="yads-stage-actions">
              <button class="yd-stage-btn ${_?"is-hinting":""}" id="btnHint" ${e.solved||k?"disabled":""} title="${_?"Stop hint preview (Key H)":"Animate all available moves left to right (Key H)"}">${ns} ${_?"Stop":"Hint"}</button>
              <button class="yd-stage-btn" id="btnUndo" ${e.solved||k||e.undoStack.length===0?"disabled":""}>↶ Undo</button>
              <button class="yd-stage-btn" id="btnRestart" ${k||e.solved&&e.mode==="daily"||e.moveLog.length===0&&!e.solved?"disabled":""}>↺ Restart</button>
            </div>
          </div>
          ${me?`<div class="yads-hint-toast">${me}</div>`:""}

          <div class="yads-table-body ${f||u&&c?"is-masked":""}">
            ${i.size>0&&!k&&!e.solved?Array.from(i).slice(0,1).map(p=>{const $=De[p];return`
                        <div class="yads-dragon-banner">
                          <span><strong>4/4 ${$.name}s uncovered!</strong> Click Lock (or drag a Dragon onto the Lock button) to seal them into a Free Cell.</span>
                          <button class="yd-btn yd-btn-gold" data-lock-dragon="${p}" style="padding:5px 11px;font-size:0.78rem;">🔒 Lock ${$.kanji} ${$.name}s</button>
                        </div>
                      `}).join(""):""}
            <div class="yads-top-row ${o.suits.length===2?"suits-2":""}">
              ${e.state.free.map((p,$)=>{if(p&&p.kind==="locked"){const j=De[p.dragon];return`
                      <div class="yads-slot locked ${Me===$?"seal-flash":""}" data-free-slot="${$}" title="${j.name} set locked">
                        <div class="yads-locked-seal" style="color:#f6d58e;">
                          <div style="width:28px;height:28px;">${Re}</div>
                          <span>${j.kanji} Locked</span>
                        </div>
                      </div>
                    `}const I=e.selection?.zone==="free"&&e.selection.slot===$,B=p?.kind==="card"&&p.card.kind==="dragon"&&i.has(p.card.dragon),U=C?.t==="f2c"&&C.slot===$||C?.t==="f2d"&&C.slot===$||C?.t==="lock"&&p?.kind==="card"&&p.card.kind==="dragon"&&p.card.dragon===C.dragon,M=C?.t==="c2f"&&C.slot===$;return`
                    <div class="yads-slot ${b.freeSlots.has($)?"valid-dest":""} ${M?"hint-dst":""}" data-free-slot="${$}">
                      ${p&&p.kind==="card"?`<div class="${ve(p.card)} movable ${I?"selected":""} ${B?"dragon-ready":""} ${U?"hint-src":""}" data-free-card="${$}">${se(p.card)}</div>`:'<span class="yads-slot-label">Free</span>'}
                    </div>
                  `}).join("")}

              <div class="yads-dragon-panel">
                ${o.dragons.map(p=>{const $=De[p],I=e.state.lockedDragons[p],B=!I&&z(e.state,p),U=I?4:ze(e.state,p),M=C?.t==="lock"&&C.dragon===p;return`
                      <button
                        class="yads-dragon-btn d-${p} ${I?"done":B?"ready":""} ${M?"hint-dst":""}"
                        data-lock-dragon="${p}"
                        ${B&&!k?"":"disabled"}
                        title="${I?`${$.name} locked`:B?`Click to lock all 4 ${$.name}s into a Free Cell!`:`Expose all 4 ${$.name}s (${U}/4 exposed)`}"
                      >
                        <span>${$.kanji}</span>
                        <span>${I?"✓":B?"LOCK":`${U}/4`}</span>
                      </button>
                    `}).join("")}
              </div>

              <div class="yads-slot" data-foundation="flower" title="Lotus Flower sanctuary">
                ${e.state.flowerCollected?`<div class="yads-card s-flower unmovable">${se({kind:"flower"})}</div>`:`<span class="yads-slot-label"><span style="width:20px;height:20px;display:block;">${Fe}</span><span>Lotus</span></span>`}
              </div>

              ${o.suits.map(p=>{const $=e.state.foundations[p],I=Vt[p],B=b.foundation&&(()=>{const M=e.selection;if(!M)return!1;const j=M.zone==="col"?e.state.columns[M.col]?.[M.idx]:e.state.free[M.slot]?.kind==="card"?e.state.free[M.slot].card:null;return j?.kind==="num"&&j.suit===p})(),U=(()=>{if(C?.t==="c2d"){const M=e.state.columns[C.from],j=M?.[M.length-1];return j?.kind==="num"&&j.suit===p}if(C?.t==="f2d"){const M=e.state.free[C.slot];return M?.kind==="card"&&M.card.kind==="num"&&M.card.suit===p}return!1})();return`
                    <div class="yads-slot ${B?"valid-dest":""} ${U?"hint-dst":""}" data-foundation="${p}" title="${I.name} foundation (1–9)">
                      ${$>0?`<div class="yads-card s-${p} unmovable">${se({kind:"num",suit:p,rank:$})}</div>`:`<span class="yads-slot-label"><span style="width:22px;height:22px;display:block;">${mt[p]}</span><span>1–9</span></span>`}
                    </div>
                  `}).join("")}
            </div>

            <div class="yads-tableau cols-${o.columns}">
              ${e.state.columns.map((p,$)=>{const I=C?.t==="c2c"&&C.to===$||C?.t==="f2c"&&C.to===$;return`
                    <div class="yads-col ${b.columns.has($)?"valid-dest":""} ${I?"hint-dst":""}" data-col="${$}">
                      ${p.map((B,U)=>{const M=!e.solved&&!k&&oe(p,U),j=e.selection?.zone==="col"&&e.selection.col===$&&U>=e.selection.idx,xe=U===p.length-1,$t=xe&&B.kind==="dragon"&&i.has(B.dragon),Ct=C?.t==="c2c"&&C.from===$&&U>=C.idx||C?.t==="c2f"&&C.from===$&&xe||C?.t==="c2d"&&C.from===$&&xe||C?.t==="lock"&&xe&&B.kind==="dragon"&&B.dragon===C.dragon;return`
                            <div
                              class="${ve(B)} ${M?"movable":"unmovable"} ${j?"selected":""} ${$t?"dragon-ready":""} ${Ct?"hint-src":""}"
                              data-card-col="${$}"
                              data-card-idx="${U}"
                            >${se(B)}</div>
                          `}).join("")}
                    </div>
                  `}).join("")}
            </div>

            ${x?`<div class="yads-stuck-bar">
                     <span>No legal moves left on the table.</span>
                     <div style="display:flex;gap:6px;">
                       <button class="yd-stage-btn" id="btnUndoStuck">↶ Undo</button>
                       <button class="yd-stage-btn" id="btnRestartStuck">↺ Restart Deal</button>
                     </div>
                   </div>`:""}
          </div>

          ${u&&c?`
            <div class="yads-gate-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${l}</span>
                <h2>Sign in for the Daily</h2>
                <p>
                  Three guaranteed-winnable daily deals, one official clear per tier, ranked on the global board.
                  Sign in with your Three Ten / Y.A.S.S. account to carry your handle &amp; studio streak.
                </p>
                ${g?`<p style="color:#c83e2b;font-size:0.8rem;margin:-6px 0 12px;">${fe(g)}</p>`:""}
                <div class="yads-auth-stack">
                  <button class="yads-auth-btn yads-auth-apple" id="btnSignInApple" ${h?"disabled":""}>${h?"Signing in...":"Sign in with Apple"}</button>
                  <button class="yads-auth-btn yads-auth-google" id="btnSignInGoogle" ${h?"disabled":""}>${h?"Signing in...":"Sign in with Google"}</button>
                  <button class="yd-btn" id="btnGoFreeFromGate">Play Free Play without signing in</button>
                </div>
                <div class="yads-gate-foot">Free Play never requires an account. We never sell your data.</div>
              </div>
            </div>
          `:f&&c?`
            <div class="yads-start-overlay">
              <div class="yads-overlay-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${l} · ${o.label}</span>
                <h2>Ready to deal?</h2>
                <p>
                  <strong>${o.tagline}</strong> · Guaranteed winnable (Par <strong>${D} moves</strong>).
                  The clock stays at <strong>0:00</strong> until you reveal the table.
                </p>
                <button class="yd-btn yd-btn-primary" id="btnStartDaily" style="width:100%;padding:12px 18px;font-size:0.95rem;">▶ Start ${o.label} Daily</button>
                <div class="yads-gate-foot">One official win locks in for today's leaderboard · Press Enter or click to begin</div>
              </div>
            </div>
          `:e.solved&&G?`
            <div class="yads-victory-overlay">
              <div class="yads-victory-box ${ue?"perfect":""}">
                <span class="tag" style="color:${ue?"#f6c963":"#6ee7b7"};">
                  ${ue?"★ Table Cleared Under Par!":"Table Cleared!"}
                </span>
                <div class="yads-score-big">${Oe.toLocaleString()} pts</div>
                <div class="yads-victory-meta">
                  <span>Moves ${F} (Par ${D})</span>
                  <span>Time ${ke(pe)}</span>
                </div>
                ${H&&e.mode==="daily"?`<div class="yads-victory-status">${fe(H)}</div>`:""}
                <div class="yads-victory-actions">
                  ${Ee?`<button class="yd-btn yd-btn-gold" id="btnVictoryNextDaily">Play ${L[Ee].label} →</button>`:e.mode==="free"?'<button class="yd-btn yd-btn-gold" id="btnVictoryNextFree">New Deal →</button>':""}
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
                ${e.signedInUser?"":"🔒 "}Daily #${l}
              </button>
              <button class="yads-mode-tab ${e.mode==="free"?"active":""}" data-mode="free" role="tab">Free Play</button>
            </div>

            <div class="yads-tier-grid">
              ${["easy","medium","hard"].map(p=>{const $=!!(e.signedInUser||!c&&e.mode==="daily"),I=e.mode==="daily"&&$?r[p]:null,B=L[p],U=I?`✓ ${I.moves}m`:`${B.dragons.length} Dragon${B.dragons.length>1?"s":""}`;return`
                    <button class="yads-tier-btn ${e.tier===p?"active":""} ${I?"done":""}" data-tier="${p}">
                      <span class="yads-tier-name">${B.label}</span>
                      <span class="yads-tier-sub">${U}</span>
                    </button>
                  `}).join("")}
            </div>

            <div class="yads-daily-foot">
              ${e.mode==="daily"?`<span>Sweep: <strong>${e.signedInUser||!c?Object.values(r).filter(Boolean).length:0}/3</strong></span>
                     <span class="mono">Next in <strong id="yadsCountdown">${We(Xe())}</strong></span>`:`<span class="mono">Seed: <strong>${e.deal.seed}</strong></span>
                     <span>Guaranteed winnable</span>`}
            </div>
          </div>

          ${e.solved?`
            <div class="yads-card-panel yads-result-card ${ue?"perfect":""}">
              <span class="tag" style="color:${ue?"#f6c963":"#6ee7b7"};">
                ${ue?"★ Table Cleared Under Par!":"Table Cleared!"}
              </span>
              <div class="yads-score-big">${Oe.toLocaleString()} pts</div>
              <div class="yads-result-meta">
                <span>Moves: ${F} (Par ${D})</span>
                <span>Time: ${ke(pe)}</span>
              </div>
              ${H&&e.mode==="daily"?`<div style="font-size:0.76rem;color:#93c5fd;margin:-4px 0 10px;">${H}</div>`:""}
              <div class="yads-result-actions">
                <button class="yd-btn yd-btn-gold" id="btnCopyShare">Copy Result</button>
                ${Ee?`<button class="yd-dark-btn" id="btnNextDaily">Play ${L[Ee].label} →</button>`:e.mode==="free"?`<button class="yd-dark-btn" id="btnRestartFree">↺ Replay Deal</button>
                         <button class="yd-dark-btn" id="btnNextFree">New Deal →</button>`:""}
              </div>
            </div>
          `:""}

          ${e.mode==="daily"?`
          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Daily #${l} · ${o.label}</h3>
              <span class="tag">${K?`Global · ${jt()}`:"Offline"}</span>
            </div>
            <div class="yads-lb-list">
              ${A?'<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">Loading standings...</p>':K?E.length===0?`<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">No clears on today's ${o.label} table yet—be the first!</p>`:E.map(p=>`
                          <div class="yads-lb-row ${p.isCurrentUser?"me":""}">
                            <div class="yads-lb-rank ${p.rank<=3?`r${p.rank}`:""}">${p.rank}</div>
                            <div class="yads-lb-player">
                              ${p.avatar?`<img class="yads-lb-avatar" src="${p.avatar}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`:""}
                              <div>
                                <div class="yads-lb-name-line">
                                  <span>${fe(p.displayName)}</span>
                                  ${p.isCreator?'<span class="yads-creator-pill">Creator</span>':""}
                                </div>
                                <div class="yads-lb-detail">${p.detail}</div>
                              </div>
                            </div>
                            <div class="yads-lb-score">${p.score.toLocaleString()}</div>
                          </div>
                        `).join(""):'<p style="margin:4px 0;font-size:0.82rem;color:var(--muted);">Deploy <code>functions:puzzles</code> to post live standings.</p>'}
            </div>
          </div>`:`
          <div class="yads-card-panel ttl-free-hook">
            <div class="yads-card-head" style="margin-bottom:2px;">
              <h3>Free Play (Unranked)</h3>
              <span class="tag">Seed ${e.deal.seed}</span>
            </div>
            <p>Practice unlimited guaranteed-winnable tables at your own pace. Ready to compete? <strong>Daily #${l}</strong> has 3 ranked tiers (${Ve}/3 done).</p>
            <div class="ttl-free-hook-actions">
              <button class="yd-btn yd-btn-primary" data-mode="daily">Play Daily #${l} →</button>
              <button class="yd-btn" id="btnShareLink">Copy Challenge Link</button>
            </div>
          </div>`}

          <div class="yads-card-panel">
            <div class="yads-card-head">
              <h3>Your Daily Stats</h3>
              <button class="yd-btn" id="btnOpenCabinet" style="padding:4px 9px;font-size:0.74rem;">
                Badges ${y.filter(p=>!!d.earnedIds[p.id]).length}/${y.length}
              </button>
            </div>
            <div class="yads-stats-grid">
              <div class="yads-stat-cell"><div class="yads-stat-num">${d.currentStreak}</div><div class="yads-stat-lbl">Studio Streak</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${v.totalSolved}</div><div class="yads-stat-lbl">Cleared</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${v.perfectSolves}</div><div class="yads-stat-lbl">Under Par</div></div>
              <div class="yads-stat-cell"><div class="yads-stat-num">${v.tripleSweeps}</div><div class="yads-stat-lbl">Sweeps</div></div>
            </div>
            <div class="yads-token-strip" id="tokenStrip" title="Click to open Three Ten Trophy Cabinet">
              ${y.slice(0,6).map(p=>{const $=!!d.earnedIds[p.id];return`<span class="yads-mini-token" title="${p.name}: ${$?p.flavor:p.criteria}">${Ie(p,$,38)}</span>`}).join("")}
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
      ${bt()}
      ${kt()}
      ${Nt({gameId:"yads",open:J,step:ee})}
      ${St()}
    `,wt()}function ye(){w?.ghostEl&&w.ghostEl.remove(),document.querySelectorAll(".yads-drag-ghost").forEach(o=>o.remove()),t.querySelectorAll(".dragging-source").forEach(o=>o.classList.remove("dragging-source")),t.querySelectorAll(".drop-hover").forEach(o=>o.classList.remove("drop-hover")),w=null}function ce(){if(!w)return;const o=w.active;ye(),o&&(e.clearSelection(),m())}function wt(){t.querySelectorAll("[data-card-col]").forEach(i=>{const u=Number(i.dataset.cardCol),f=Number(i.dataset.cardIdx);i.addEventListener("dblclick",k=>{k.stopPropagation(),!(e.solved||e.isBoardBlocked())&&Ke("col",u,f)}),i.addEventListener("contextmenu",k=>{k.preventDefault(),ce()}),i.addEventListener("pointerdown",k=>{if(k.button!==0||(k.stopPropagation(),R(!1),ye(),e.solved||e.isBoardBlocked()))return;if(e.selection&&!(e.selection.zone==="col"&&e.selection.col===u)&&e.getValidDestinations().columns.has(u)){e.selection.zone==="col"?P({t:"c2c",from:e.selection.col,idx:e.selection.idx,to:u}):P({t:"f2c",slot:e.selection.slot,to:u});return}const x=e.state.columns[u];if(!x||!oe(x,f))return;const D=i.getBoundingClientRect();w={pointerId:k.pointerId,zone:"col",col:u,idx:f,slot:-1,cards:x.slice(f),startX:k.clientX,startY:k.clientY,offsetX:k.clientX-D.left,offsetY:k.clientY-D.top,width:D.width,active:!1,ghostEl:null}})}),t.querySelectorAll("[data-free-card]").forEach(i=>{const u=Number(i.dataset.freeCard);i.addEventListener("dblclick",f=>{f.stopPropagation(),!(e.solved||e.isBoardBlocked())&&Ke("free",u)}),i.addEventListener("contextmenu",f=>{f.preventDefault(),ce()}),i.addEventListener("pointerdown",f=>{if(f.button!==0||(f.stopPropagation(),R(!1),ye(),e.solved||e.isBoardBlocked()))return;const k=e.state.free[u];if(!k||k.kind!=="card")return;const x=i.getBoundingClientRect();w={pointerId:f.pointerId,zone:"free",col:-1,idx:-1,slot:u,cards:[k.card],startX:f.clientX,startY:f.clientY,offsetX:f.clientX-x.left,offsetY:f.clientY-x.top,width:x.width,active:!1,ghostEl:null}})}),t.querySelectorAll("[data-col]").forEach(i=>{const u=Number(i.dataset.col);i.addEventListener("click",()=>{if(!(!e.selection||e.solved||e.isBoardBlocked()))if(e.selection.zone==="col"){if(e.selection.col===u){e.clearSelection(),m();return}P({t:"c2c",from:e.selection.col,idx:e.selection.idx,to:u})}else P({t:"f2c",slot:e.selection.slot,to:u})})}),t.querySelectorAll("[data-free-slot]").forEach(i=>{const u=Number(i.dataset.freeSlot);i.addEventListener("click",()=>{if(!(!e.selection||e.solved||e.isBoardBlocked())&&e.selection.zone==="col"){const f=e.state.columns[e.selection.col];f&&e.selection.idx===f.length-1&&P({t:"c2f",from:e.selection.col,slot:u})}})}),t.querySelectorAll("[data-foundation]").forEach(i=>{i.addEventListener("click",()=>{!e.selection||e.solved||e.isBoardBlocked()||(e.selection.zone==="col"?P({t:"c2d",from:e.selection.col}):P({t:"f2d",slot:e.selection.slot}))})}),t.querySelectorAll("[data-lock-dragon]").forEach(i=>{i.addEventListener("click",()=>{P({t:"lock",dragon:i.dataset.lockDragon})})});const o=()=>{R(),e.undo()&&(T.play("undo"),m())},r=()=>{R(),e.restartSameDeal()&&(T.play("undo"),m())};t.querySelector("#btnHint")?.addEventListener("click",Ye),t.querySelector("#btnUndo")?.addEventListener("click",o),t.querySelector("#btnUndoStuck")?.addEventListener("click",o),t.querySelector("#btnRestart")?.addEventListener("click",r),t.querySelector("#btnRestartStuck")?.addEventListener("click",r),t.querySelector("#btnRestartFree")?.addEventListener("click",r),t.querySelector("#btnStartDaily")?.addEventListener("click",Ge),t.querySelector("#btnGameSwitcher")?.addEventListener("click",i=>{i.stopPropagation(),W=!W,m()}),t.querySelector("#btnMute")?.addEventListener("click",()=>{T.toggleMute(),m()}),t.querySelector("#btnQuickSignIn")?.addEventListener("click",()=>{g=null,e.openDailyTier(),m()}),t.querySelector("#btnSignInApple")?.addEventListener("click",async()=>{h=!0,g=null,m();try{await Rt()}catch(i){g=i instanceof Error?i.message:"Apple sign-in failed."}finally{h=!1,m()}}),t.querySelector("#btnSignInGoogle")?.addEventListener("click",async()=>{h=!0,g=null,m();try{await Ft()}catch(i){g=i instanceof Error?i.message:"Google sign-in failed."}finally{h=!1,m()}}),t.querySelector("#btnSignOut")?.addEventListener("click",async()=>{await Qe()}),t.querySelector("#btnGoFreeFromGate")?.addEventListener("click",()=>{e.setMode("free"),m()}),t.querySelector("#btnOpenProfile")?.addEventListener("click",()=>je()),t.querySelector("#btnCloseProfile")?.addEventListener("click",()=>{Y=!1,m()}),t.querySelector("#btnCancelProfile")?.addEventListener("click",()=>{Y=!1,m()}),t.querySelector("#profileBackdrop")?.addEventListener("click",i=>{i.target.id==="profileBackdrop"&&(Y=!1,m())}),t.querySelector("#inputProfileName")?.addEventListener("input",i=>{Q=i.target.value,V=null;const u=t.querySelector(".yads-profile-preview-name");u&&(u.textContent=Q.trim()||S?.name||"")}),t.querySelector("#btnRandomHandle")?.addEventListener("click",()=>{Q=zt(),V=null,m()}),t.querySelectorAll("[data-avatar-style]").forEach(i=>{i.addEventListener("click",()=>{le=i.dataset.avatarStyle,m()})}),t.querySelector("#btnSaveProfile")?.addEventListener("click",async()=>{if(!S||ae)return;const i=Kt(Q);if(!i.ok){V=i.error,m();return}ae=!0,V=null,m();try{const u=be[le]||await st(S.uid,le),f=await Ot(S,{name:i.value,photoUrl:u});S=f,e.setSignedInUser({uid:f.uid,email:f.email,name:f.name,photoUrl:f.photoUrl,nameIsGenerated:f.nameIsGenerated,photoIsGenerated:f.photoIsGenerated,provider:f.provider}),Y=!1,m()}catch(u){V=u instanceof Error?u.message:"Unable to save profile."}finally{ae=!1,m()}}),t.querySelector("#btnOpenTutorial")?.addEventListener("click",()=>{ee=0,J=!0,m()}),t.querySelector("#btnCloseTutorial")?.addEventListener("click",()=>{J=!1,m()}),t.querySelector("#btnTutDone")?.addEventListener("click",()=>{J=!1,m()}),t.querySelector("#btnTutPrev")?.addEventListener("click",()=>{ee=Math.max(0,ee-1),m()}),t.querySelector("#btnTutNext")?.addEventListener("click",()=>{ee=Math.min(2,ee+1),m()}),t.querySelectorAll("[data-tut-step]").forEach(i=>{i.addEventListener("click",()=>{ee=Number(i.dataset.tutStep),m()})}),t.querySelector("#tutorialBackdrop")?.addEventListener("click",i=>{i.target.id==="tutorialBackdrop"&&(J=!1,m())}),t.querySelectorAll("[data-mode]").forEach(i=>{i.addEventListener("click",()=>{R(!1),i.dataset.mode==="daily"?e.setMode("daily")&&(H=null,G=!1,window.history.replaceState({},"","/yads/"),m(),de(!0)):e.setMode("free")&&(G=!1,m())})}),t.querySelectorAll("[data-tier]").forEach(i=>{i.addEventListener("click",()=>{R(!1),e.setTier(i.dataset.tier)&&(H=null,G=!1,m(),de(!0))})});const v=()=>{G=!1,e.dealNewFreeBoard(),m()};t.querySelector("#btnNewFree")?.addEventListener("click",v),t.querySelector("#btnNextFree")?.addEventListener("click",v),t.querySelector("#btnVictoryNextFree")?.addEventListener("click",v);const d=()=>{G=!1,H=null,e.openDailyTier(),m(),de(!0)};t.querySelector("#btnNextDaily")?.addEventListener("click",d),t.querySelector("#btnVictoryNextDaily")?.addEventListener("click",d),t.querySelector("#btnDismissVictory")?.addEventListener("click",()=>{G=!1,m()}),t.querySelector("#btnShareLink")?.addEventListener("click",i=>{const u=`${window.location.origin}/yads/?seed=${encodeURIComponent(e.deal.seed)}&tier=${e.tier}`;navigator.clipboard?.writeText(u),i.currentTarget.textContent="✓ Link Copied"});const y=i=>{const u=e.getDayCompletions(),f=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,k=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.freeSolvedSec,x=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,D=ts({isDaily:e.mode==="daily",puzzleNumber:l,tier:e.tier,moves:f,parMoves:e.deal.parMoves,elapsedSec:k,score:x,dayCompletions:u});navigator.clipboard?.writeText(D),i.currentTarget.textContent="✓ Copied!"};t.querySelector("#btnCopyShare")?.addEventListener("click",y),t.querySelector("#btnVictoryCopy")?.addEventListener("click",y);const b=()=>{ie=!0,m()};t.querySelector("#btnOpenCabinet")?.addEventListener("click",b),t.querySelector("#tokenStrip")?.addEventListener("click",b),t.querySelector("#btnCloseCabinet")?.addEventListener("click",()=>{ie=!1,m()}),t.querySelector("#cabinetBackdrop")?.addEventListener("click",i=>{i.target.id==="cabinetBackdrop"&&(ie=!1,m())}),t.querySelector("#cabTabYads")?.addEventListener("click",()=>{ge="yads",m()}),t.querySelector("#cabTabAll")?.addEventListener("click",()=>{ge="all",m()})}window.addEventListener("click",o=>{W&&!o.target?.closest(".ttl-switcher-wrap")&&(W=!1,m())}),window.addEventListener("pointermove",o=>{if(!w||o.pointerId!==w.pointerId)return;if(o.pointerType==="mouse"&&o.buttons===0){ce();return}const r=Math.hypot(o.clientX-w.startX,o.clientY-w.startY);if(!w.active&&r>=7){if(w.active=!0,w.zone==="col"){e.selection={zone:"col",col:w.col,idx:w.idx};for(let y=w.idx;y<e.state.columns[w.col].length;y++)t.querySelector(`[data-card-col="${w.col}"][data-card-idx="${y}"]`)?.classList.add("dragging-source")}else e.selection={zone:"free",slot:w.slot},t.querySelector(`[data-free-card="${w.slot}"]`)?.classList.add("dragging-source");const v=e.getValidDestinations();v.columns.forEach(y=>t.querySelector(`[data-col="${y}"]`)?.classList.add("valid-dest")),v.freeSlots.forEach(y=>t.querySelector(`[data-free-slot="${y}"]`)?.classList.add("valid-dest")),w.cards.length===1&&w.cards[0].kind==="dragon"&&z(e.state,w.cards[0].dragon)&&t.querySelector(`[data-lock-dragon="${w.cards[0].dragon}"]`)?.classList.add("drop-hover");const d=document.createElement("div");d.className="yads-drag-ghost",d.style.width=`${w.width}px`,d.innerHTML=w.cards.map(y=>`<div class="${ve(y)}">${se(y)}</div>`).join(""),document.body.appendChild(d),w.ghostEl=d}w.active&&w.ghostEl&&(w.ghostEl.style.left=`${o.clientX-w.offsetX}px`,w.ghostEl.style.top=`${o.clientY-w.offsetY}px`)}),window.addEventListener("pointerup",o=>{if(!w||o.pointerId!==w.pointerId)return;const r=w;if(!r.active){ye(),(r.zone==="col"?e.selectColumnCard(r.col,r.idx):e.selectFreeCell(r.slot))&&(T.play("select"),m());return}r.ghostEl&&(r.ghostEl.style.display="none");const v=document.elementFromPoint(o.clientX,o.clientY);if(ye(),v){const d=v.closest("[data-lock-dragon]"),y=v.closest("[data-col]"),b=v.closest("[data-free-slot]"),i=v.closest("[data-foundation]");if(d&&r.cards.length===1&&r.cards[0].kind==="dragon"){const u=r.cards[0].dragon;if(z(e.state,u)){P({t:"lock",dragon:u},!0);return}}if(i){if(r.zone==="col"&&r.cards.length===1){P({t:"c2d",from:r.col},!0);return}if(r.zone==="free"){P({t:"f2d",slot:r.slot},!0);return}}if(b&&r.cards.length===1){const u=Number(b.dataset.freeSlot),f=e.state.free[u];if(r.cards[0].kind==="dragon"&&f?.kind==="card"&&f.card.kind==="dragon"&&f.card.dragon===r.cards[0].dragon&&z(e.state,r.cards[0].dragon)){P({t:"lock",dragon:r.cards[0].dragon},!0);return}if(r.zone==="col"){P({t:"c2f",from:r.col,slot:u},!0);return}}if(y){const u=Number(y.dataset.col);if(r.zone==="col"&&u!==r.col){P({t:"c2c",from:r.col,idx:r.idx,to:u},!0);return}if(r.zone==="free"){P({t:"f2c",slot:r.slot,to:u},!0);return}}}e.clearSelection(),m()}),window.addEventListener("pointercancel",o=>{w&&o.pointerId===w.pointerId&&ce()}),window.addEventListener("blur",ce),document.addEventListener("visibilitychange",()=>{document.hidden&&ce()}),window.addEventListener("keydown",o=>{if(o.target?.tagName==="INPUT"){o.key==="Escape"&&Y&&(Y=!1,m());return}if(W&&o.key==="Escape"){W=!1,m();return}if(J&&o.key==="Escape"){J=!1,m();return}if(Y&&o.key==="Escape"){Y=!1,m();return}if(ie&&o.key==="Escape"){ie=!1,m();return}if(e.dailyPendingStart&&!e.isDailyGated()&&c){(o.key==="Enter"||o.key===" ")&&(o.preventDefault(),Ge());return}if(e.isBoardBlocked())return;const r=o.key.toLowerCase();r==="h"?Ye():r==="z"?(R(!1),e.undo()&&(T.play("undo"),m())):r==="r"?(R(!1),e.restartSameDeal()&&(T.play("undo"),m())):o.key==="Escape"&&(_||C?R(!0):e.selection&&(e.clearSelection(),m()))}),window.setInterval(()=>{const o=e.tickElapsed(),r=document.getElementById("yadsClock");r&&!e.solved&&!e.isBoardBlocked()&&(r.textContent=ke(o));const v=document.getElementById("yadsCountdown");v&&(v.textContent=We(Xe()))},500),m()}const ut=document.getElementById("yads-root");ut&&os(ut);
