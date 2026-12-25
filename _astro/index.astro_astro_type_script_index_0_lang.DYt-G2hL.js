import{m as _e,h as je,f as te,S as Ve,r as We,D as Je,g as Xe,J as Qe,a as Ze,s as et,p as B,b as Be,c as Me,w as tt,e as st,q as De,C as at,A as ne,i as it,j as rt,k as Se,l as nt,v as lt,n as ot,o as dt,t as ct,u as pt,x as ut,y as ue,G as xe,z as Te,B as yt,E as ht,F as Ie,H as vt,I as mt}from"./rng.hGsKJih7.js";const d=8,le=[{index:0,name:"Up",dr:-1,dc:0,wallBit:1,oppBit:4},{index:1,name:"Right",dr:0,dc:1,wallBit:2,oppBit:8},{index:2,name:"Down",dr:1,dc:0,wallBit:4,oppBit:1},{index:3,name:"Left",dr:0,dc:-1,wallBit:8,oppBit:2}],T={easy:{label:"Easy",minOptimal:4,maxOptimal:5,multiplier:1,timeDecay:90},medium:{label:"Medium",minOptimal:6,maxOptimal:7,multiplier:1.5,timeDecay:160},hard:{label:"Hard",minOptimal:8,maxOptimal:11,multiplier:2,timeDecay:260}},Ae=[{id:0,name:"Target",symbol:"★",key:"1",color:"#f43f5e"},{id:1,name:"Cyan",symbol:"2",key:"2",color:"#38bdf8"},{id:2,name:"Emerald",symbol:"3",key:"3",color:"#10b981"},{id:3,name:"Amber",symbol:"4",key:"4",color:"#f59e0b"}];function ee(s){return`YARP-${s}`}function $e(s,t,n,p){const l=le[p];let y=t[n],f=Math.floor(y/d),e=y%d;for(;!(s[y]&l.wallBit);){const v=f+l.dr,S=e+l.dc;if(v<0||v>=d||S<0||S>=d)break;const P=v*d+S;if(t[0]===P||t[1]===P||t[2]===P||t[3]===P)break;f=v,e=S,y=P}return y}function ft(s,t,n,p=11){if(t[0]===n)return[];const l=(L,C,b,A)=>L<<18|C<<12|b<<6|A,y=l(t[0],t[1],t[2],t[3]),f=new Set([y]),e=[y],v=[-1],S=[-1],P=[-1],$=[-1],q=[-1],U=[0];let h=0;const g=[0,0,0,0];for(;h<e.length;){const L=e[h],C=U[h];if(C>=p){h++;continue}g[0]=L>>>18&63,g[1]=L>>>12&63,g[2]=L>>>6&63,g[3]=L&63;for(let b=0;b<4;b++){const A=g[b];for(let I=0;I<4;I++){const x=$e(s,g,b,I);if(x===A)continue;const Y=b===0?x:g[0],O=b===1?x:g[1],he=b===2?x:g[2],F=b===3?x:g[3],j=l(Y,O,he,F);if(f.has(j))continue;f.add(j);const se=e.length;if(e.push(j),v.push(h),S.push(b),P.push(I),$.push(A),q.push(x),U.push(C+1),b===0&&x===n){const ae=[];let N=se;for(;N>0;)ae.push({puck:S[N],dir:P[N],from:$[N],to:q[N]}),N=v[N];return ae.reverse(),ae}if(f.size>55e3)return null}}h++}return null}function be(s,t){const n=T[t];for(let p=0;p<120;p++){const l=_e(je(`${s}::yarp-v1::${t}::${p}`)),y=new Uint8Array(d*d),f=(h,g,L,C,b,A)=>{y[h*d+g]|=L;const I=h+b,x=g+A;I>=0&&I<d&&x>=0&&x<d&&(y[I*d+x]|=C)};for(let h=0;h<d;h++)y[h]|=1,y[(d-1)*d+h]|=4,y[h*d]|=8,y[h*d+(d-1)]|=2;const e=new Set;let v=0;for(;e.size<7&&v<60;){v++;const h=1+Math.floor(l()*(d-2)),g=1+Math.floor(l()*(d-2)),L=h*d+g;if(e.has(L))continue;e.add(L);const C=l()<.5?le[0]:le[2],b=l()<.5?le[1]:le[3];f(h,g,C.wallBit,C.oppBit,C.dr,C.dc),f(h,g,b.wallBit,b.oppBit,b.dr,b.dc)}for(let h=0;h<4;h++){const g=1+Math.floor(l()*(d-3));h===0?f(0,g,2,8,0,1):h===1?f(d-1,g,2,8,0,1):h===2?f(g,0,4,1,1,0):f(g,d-1,4,1,1,0)}const S=Array.from(e),P=S[Math.floor(l()*S.length)],$=[];for(;$.length<4;){const h=Math.floor(l()*(d*d));h===P||$.includes(h)||$.push(h)}const q=[$[0],$[1],$[2],$[3]],U=ft(y,q,P,n.maxOptimal);if(U&&U.length>=n.minOptimal&&U.length<=n.maxOptimal){const h=new Set(U.map(g=>g.puck)).size;if(t==="easy"||h>=2)return{seed:s,tier:t,size:d,walls:y,startPositions:q,goal:P,optimalMoves:U}}}return be(`${s}-fb`,"easy")}function bt(s){const t=T[s.tier],n=Math.max(0,s.moves-s.optimal),p=4e3,l=Math.round(5e3*Math.exp(-n*.32)),y=Math.round(3e3*Math.exp(-Math.max(0,s.elapsedSec)/t.timeDecay)),f=Math.min(1200,Math.max(0,s.resets)*150),e=Math.max(1e3,p+l+y-f),v=Math.round(e*t.multiplier);return{baseScore:p,moveBonus:l,timeBonus:y,resetPenalty:f,tierMultiplier:t.multiplier,total:v,overOptimal:n,isPerfect:n===0}}function gt(s){const t=s.board.optimalMoves.length,n=s.moves-t,p=T[s.board.tier].label;if(s.isDaily){const l=s.dayCompletions?["easy","medium","hard"].map(y=>{const f=s.dayCompletions?.[y];return f?f.moves===f.optimal?"🟦":"🟩":"⬜"}).join(""):n===0?"🟦":"🟩";return[`Y.A.R.P. Daily #${s.puzzleNumber} (${p})`,`${n===0?"★ OPTIMAL!":`+${n} over optimal`} · ${s.moves}/${t} moves · ${te(s.elapsedSec)}`,`Score: ${s.score.toLocaleString()} · Sweep: ${l}`,"https://www.threetenlabs.com/yarp/"].join(`
`)}return[`Y.A.R.P. Challenge · ${s.board.seed} (${p})`,`${n===0?"★ OPTIMAL!":`+${n} over optimal`} · ${s.moves}/${t} moves · ${te(s.elapsedSec)}`,`Beat my run: https://www.threetenlabs.com/yarp/?seed=${encodeURIComponent(s.board.seed)}&tier=${s.board.tier}`].join(`
`)}const Ue="ttl_yarp_free_session_v1",ke="ttl_signed_in_hint_v1";function qe(s){return s==="medium"||s==="hard"?s:"easy"}class St{constructor(t){this.signedInUser=null,this.selectedPuck=0,this.moveLog=[],this.undoStack=[],this.resets=0,this.solved=!1,this.dailyPendingStart=!1,this.lockedCompletion=null,this.freeSolvedScore=null,this.freeSolvedSec=0,this.elapsedSec=0,this.dateKey=t.dateKey,this.store=t.store,this.local="localStorage"in t?t.localStorage??null:typeof localStorage<"u"?localStorage:null,this.session="sessionStorage"in t?t.sessionStorage??null:typeof sessionStorage<"u"?sessionStorage:null,this.now=t.now??(()=>Date.now()),this.studio=t.studio??new Ve({storage:this.local,now:this.now}),this.seedFactory=t.seedFactory??(()=>We("YARP"));const n=t.sharedSeed||null,p=n?null:this.loadSavedFreeSession(),l=this.readSessionHint();this.mode=n?"free":l?"daily":"free",this.tier=n?qe(t.sharedTier):this.mode==="daily"?this.pickInitialDailyTier():p?.tier??"easy";const y=this.mode==="daily"?ee(this.dateKey):n??p?.seed??this.seedFactory();this.board=be(y,this.tier),this.positions=[...this.board.startPositions],this.startMs=this.now(),this.loadBoard(y)}isDailyGated(){return this.mode==="daily"&&!this.signedInUser}isBoardBlocked(){return this.isDailyGated()||this.dailyPendingStart}startDailyAttempt(){if(this.mode!=="daily"||!this.signedInUser||this.solved||!this.dailyPendingStart)return!1;const t=this.store.getOrStartWip(this.dateKey,this.tier);return this.dailyPendingStart=!1,this.startMs=t.startedAtMs,this.resets=t.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3)),!0}pickInitialDailyTier(){const t=this.store.getDayCompletions(this.dateKey);return t.easy?t.medium?"hard":"medium":"easy"}getDayCompletions(){return this.store.getDayCompletions(this.dateKey)}getStats(){return this.store.getStats()}getStudioState(){return this.studio.getState()}readSessionHint(){if(!this.local)return!1;try{return this.local.getItem(ke)==="1"}catch{return!1}}writeSessionHint(t){if(this.local)try{t?this.local.setItem(ke,"1"):this.local.removeItem(ke)}catch{}}loadSavedFreeSession(){if(!this.session)return null;try{const t=this.session.getItem(Ue);if(!t)return null;const n=JSON.parse(t);if(n.seed)return{seed:n.seed,tier:qe(n.tier)}}catch{}return null}saveFreeSession(t,n){if(this.session)try{this.session.setItem(Ue,JSON.stringify({seed:t,tier:n}))}catch{}}loadBoard(t){if(this.board=be(t,this.tier),this.positions=[...this.board.startPositions],this.selectedPuck=0,this.moveLog=[],this.undoStack=[],this.freeSolvedScore=null,this.freeSolvedSec=0,this.mode==="daily")if(!!!(this.signedInUser||this.readSessionHint()))this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.elapsedSec=0,this.resets=0;else{const p=this.store.getCompletion(this.dateKey,this.tier);if(p)if(this.lockedCompletion=p,this.solved=!0,this.dailyPendingStart=!1,this.elapsedSec=p.elapsedSec,this.resets=p.resets,p.finalPositions&&p.finalPositions.length===4)this.positions=[...p.finalPositions];else{const l=[...this.board.startPositions];l[0]=this.board.goal,this.positions=l}else if(this.signedInUser){this.lockedCompletion=null,this.solved=!1;const l=this.store.getWip(this.dateKey,this.tier);l?(this.dailyPendingStart=!1,this.startMs=l.startedAtMs,this.resets=l.resets,this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))):(this.dailyPendingStart=!0,this.startMs=this.now(),this.resets=0,this.elapsedSec=0)}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!this.store.getWip(this.dateKey,this.tier),this.elapsedSec=0,this.resets=0}else this.lockedCompletion=null,this.solved=!1,this.dailyPendingStart=!1,this.resets=0,this.startMs=this.now(),this.elapsedSec=0,this.saveFreeSession(this.board.seed,this.tier)}setSignedInUser(t){const n=this.signedInUser?.uid??this.signedInUser?.name??null,p=t?.uid??t?.name??null;this.signedInUser=t,this.writeSessionHint(!!t),n!==p&&this.mode==="daily"&&this.loadBoard(ee(this.dateKey))}hydrateCloudCompletions(t){let n=!1;for(const p of["easy","medium","hard"]){const l=t[p];l&&!this.store.getCompletion(this.dateKey,p)&&(this.store.saveCompletion(l),n=!0)}n&&this.mode==="daily"&&this.loadBoard(ee(this.dateKey))}signInPreview(t,n="Helf"){this.setSignedInUser({uid:`test_${n}`,name:n,provider:t})}signOutPreview(){this.setSignedInUser(null)}setMode(t){if(t===this.mode)return!1;if(this.mode=t,t==="daily")this.tier=this.pickInitialDailyTier(),this.loadBoard(ee(this.dateKey));else{const n=this.loadSavedFreeSession();n?(this.tier=n.tier,this.loadBoard(n.seed)):this.loadBoard(this.seedFactory())}return!0}setTier(t){if(t===this.tier)return!1;this.tier=t;const n=this.mode==="daily"?ee(this.dateKey):this.seedFactory();return this.loadBoard(n),!0}dealNewFreeBoard(t){this.mode="free",this.loadBoard(t??this.seedFactory())}openDailyTier(t){this.mode="daily",this.tier=t??this.pickInitialDailyTier(),this.loadBoard(ee(this.dateKey))}selectPuck(t){return this.isBoardBlocked()||t<0||t>3||this.selectedPuck===t?!1:(this.selectedPuck=t,!0)}slide(t,n){if(this.solved||this.isBoardBlocked())return{moved:!1,solvedNow:!1,isPerfect:!1,puck:t,newlyEarned:[]};const p=this.positions[t],l=$e(this.board.walls,this.positions,t,n);if(l===p)return{moved:!1,solvedNow:!1,isPerfect:!1,puck:t,newlyEarned:[]};if(this.undoStack.push({positions:[...this.positions],moveLog:this.moveLog.slice(),selectedPuck:this.selectedPuck}),this.positions[t]=l,this.selectedPuck=t,this.moveLog.push({puck:t,dir:n,from:p,to:l}),this.positions[0]===this.board.goal){this.solved=!0,this.elapsedSec=Math.max(1,Math.floor((this.now()-this.startMs)/1e3));const y=bt({moves:this.moveLog.length,optimal:this.board.optimalMoves.length,elapsedSec:this.elapsedSec,resets:this.resets,tier:this.tier});let f=[];if(this.mode==="daily"){const e=!!this.store.getCompletion(this.dateKey,this.tier),v={dateKey:this.dateKey,tier:this.tier,moves:this.moveLog.length,optimal:this.board.optimalMoves.length,elapsedSec:this.elapsedSec,resets:this.resets,score:y.total,completedAt:new Date(this.now()).toISOString(),finalPositions:[...this.positions]};if(this.store.saveCompletion(v),this.lockedCompletion=this.store.getCompletion(this.dateKey,this.tier)??v,!e){const S=this.store.getDayCompletions(this.dateKey),P=!!(S.easy&&S.medium&&S.hard);f=this.studio.recordDailyCompletion({gameId:"yarp",dateKey:this.dateKey,tier:this.tier,moves:v.moves,optimal:v.optimal,elapsedSec:v.elapsedSec,resets:v.resets,isTripleSweep:P}).newlyEarned}}else this.freeSolvedScore=y.total,this.freeSolvedSec=this.elapsedSec;return{moved:!0,solvedNow:!0,isPerfect:y.isPerfect,puck:t,newlyEarned:f}}return{moved:!0,solvedNow:!1,isPerfect:!1,puck:t,newlyEarned:[]}}undo(){if(this.solved||this.isBoardBlocked()||this.undoStack.length===0)return!1;const t=this.undoStack.pop();return this.positions=t.positions,this.moveLog=t.moveLog,this.selectedPuck=t.selectedPuck,!0}resetSameBoard(){if(this.isBoardBlocked()||this.solved&&this.mode==="daily"||!this.solved&&this.moveLog.length===0)return!1;if(this.mode==="daily"){const t=this.store.incrementWipReset(this.dateKey,this.tier);this.resets=t.resets}else this.solved?(this.solved=!1,this.freeSolvedScore=null,this.freeSolvedSec=0,this.startMs=this.now(),this.elapsedSec=0,this.resets=0):this.resets+=1;return this.positions=[...this.board.startPositions],this.selectedPuck=0,this.moveLog=[],this.undoStack=[],!0}tickElapsed(){return!this.solved&&!this.isBoardBlocked()&&(this.elapsedSec=Math.max(0,Math.floor((this.now()-this.startMs)/1e3))),this.elapsedSec}getDestinations(){const t=new Map,n=new Set;if(this.solved||this.isBoardBlocked())return{destMap:t,trailSet:n};for(const p of le){const l=$e(this.board.walls,this.positions,this.selectedPuck,p.index);if(l===this.positions[this.selectedPuck])continue;t.set(l,p.index);let y=Math.floor(this.positions[this.selectedPuck]/d),f=this.positions[this.selectedPuck]%d;const e=Math.floor(l/d),v=l%d;for(;y!==e||f!==v;){y+=p.dr,f+=p.dc;const S=y*d+f;S!==l&&n.add(S)}}return{destMap:t,trailSet:n}}}const ye=['<svg class="yarp-shape-svg is-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.56l-6.18 3.25L7 13.93 2 9.06l6.91-1L12 1.8z"/></svg>','<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.2" fill="currentColor"/></svg>','<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.6" fill="currentColor"/></svg>','<svg class="yarp-shape-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5.2L19.4 18H4.6L12 5.2z"/></svg>'];function kt(s){const t=new Je("yarp"),n=Xe(),p=Qe(n),l=Ze(n),y=Math.max(1,l-1),f=new URLSearchParams(window.location.search),e=new St({dateKey:n,store:t,sharedSeed:f.get("seed"),sharedTier:f.get("tier")});let v=!1,S=!1,P=null,$=null,q=[],U=!0,h=!1,g=0,L=null,C=!1,b=!1,A="",I="robohash",x={},Y=!1,O=null;async function he(){if(!$)return;A=$.name,I=mt($.photoUrl),O=null,Y=!1,b=!0,r();const a=await Promise.all(xe.map(async o=>[o,await Ie($.uid,o)]));x=Object.fromEntries(a),r()}async function F(a=!1){const o=++g;U=!0,r();const c=await pt({gameId:"yarp",dateKey:n,tier:e.tier,currentUid:e.signedInUser?.uid??null,forceServer:a});o===g&&(q=c.entries,h=c.live,U=!1,r())}et(async(a,o)=>{if(v=o,$=a,e.setSignedInUser(a?{uid:a.uid,email:a.email,name:a.name,photoUrl:a.photoUrl,nameIsGenerated:a.nameIsGenerated,photoIsGenerated:a.photoIsGenerated,provider:a.provider}:null),a){const c=await ut(a.uid,"yarp",n);e.hydrateCloudCompletions(c),!f.get("seed")&&e.mode==="free"&&e.moveLog.length===0&&e.setMode("daily")}else b=!1;await F()});let j=null,se=null,ae=0,N=0,ge=!1,ve=null;function we(){e.startDailyAttempt()&&(B.play("select"),ge=!0,ve!==null&&window.clearTimeout(ve),ve=window.setTimeout(()=>{ge=!1,ve=null;const a=document.getElementById("yarpClock");a&&a.classList.remove("timer-flash")},1150),r())}let ie=!1,oe="easy",M=null,D=0,V=!1,de=null,W=!1,J=!1,X=0,G=!1,Q=[],me=null;function Ne(a){a.length!==0&&(Q=[...Q,...a],me!==null&&window.clearTimeout(me),me=window.setTimeout(()=>{Q=[],me=null,r()},4600))}function Re(){if(!b||!$)return"";const a=x[I]||$.photoUrl;return`
      <div class="yarp-modal-backdrop" id="profileBackdrop" role="dialog" aria-modal="true" aria-label="Edit Three Ten Labs Profile">
        <div class="yarp-modal-card" style="max-width:440px;">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Three Ten Labs Profile</span>
              <h2>Edit Handle &amp; Avatar</h2>
            </div>
            <button class="y-btn" id="btnCloseProfile" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yarp-profile-hero">
            ${a?`<img class="yarp-profile-avatar-lg" src="${a}" alt="" width="64" height="64" referrerpolicy="no-referrer" />`:'<div class="yarp-profile-avatar-lg"></div>'}
            <div>
              <div class="yarp-profile-preview-name">${ue(A||$.name)}</div>
              <div class="yarp-profile-hint">Shared across Y.A.S.S. and all Three Ten Labs leaderboards.</div>
            </div>
          </div>

          <label class="yarp-field-label" for="inputProfileName">Leaderboard Handle</label>
          <div class="yarp-name-row">
            <input
              id="inputProfileName"
              class="yarp-text-input"
              type="text"
              maxlength="25"
              autocomplete="off"
              value="${ue(A)}"
              placeholder="3–25 characters"
            />
            <button class="y-btn" id="btnRandomHandle" type="button" title="Generate a random handle">Random</button>
          </div>
          ${O?`<div class="yarp-field-error">${ue(O)}</div>`:'<div class="yarp-field-note">3–25 characters. We never pull your real name or photo from Apple or Google.</div>'}

          <div class="yarp-field-label" style="margin-top:14px;">Avatar Style</div>
          <div class="yarp-avatar-grid">
            ${xe.map(o=>{const c=x[o]||"";return`
                <button
                  type="button"
                  class="yarp-avatar-choice ${I===o?"active":""}"
                  data-avatar-style="${o}"
                >
                  ${c?`<img src="${c}" alt="${Te[o]}" width="48" height="48" referrerpolicy="no-referrer" />`:'<span class="yarp-avatar-placeholder"></span>'}
                  <span>${Te[o]}</span>
                </button>
              `}).join("")}
          </div>

          <div class="yarp-profile-actions">
            <button class="y-btn" id="btnCancelProfile" type="button">Cancel</button>
            <button class="y-btn y-btn-primary" id="btnSaveProfile" type="button" ${Y?"disabled":""}>
              ${Y?"Saving...":"Save Profile"}
            </button>
          </div>
        </div>
      </div>
    `}function Ye(){if(!W)return"";const a=e.getStudioState();return`
      <div class="yarp-modal-backdrop" id="cabinetBackdrop" role="dialog" aria-modal="true" aria-label="Three Ten Labs Achievements">
        <div class="yarp-modal-card" style="max-width:520px;">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Three Ten Trophy Cabinet · ${ne.filter(c=>!!a.earnedIds[c.id]).length}/${ne.length}</span>
              <h2>Achievements</h2>
            </div>
            <button class="y-btn" id="btnCloseCabinet" style="padding:5px 10px;">Close</button>
          </div>
          <div class="yarp-ach-list">
            ${ne.map(c=>{const w=!!a.earnedIds[c.id];return`
                <div class="yarp-ach-row ${w?"earned":"locked"}">
                  <div class="yarp-ach-token">${Se(c,w,50)}</div>
                  <div>
                    <div class="yarp-ach-name">
                      <span>${c.name}</span>
                      ${c.scope==="studio"?'<span class="yarp-scope-pill">All Games</span>':""}
                    </div>
                    <div class="yarp-ach-desc">${w?c.flavor:c.criteria}</div>
                  </div>
                </div>
              `}).join("")}
          </div>
        </div>
      </div>
    `}function Fe(){if(Q.length===0)return"";const a=Q[0],o=Q.length>1?` (+${Q.length-1} more)`:"";return`
      <div class="yarp-toast" role="status" aria-live="polite">
        <div class="yarp-ach-token">${Se(a,!0,42)}</div>
        <div>
          <div class="yarp-toast-kicker">Achievement Unlocked${o}</div>
          <div class="yarp-toast-title">${a.name}</div>
          <div class="yarp-toast-sub">${a.flavor}</div>
        </div>
      </div>
    `}function Z(){de!==null&&(window.clearTimeout(de),de=null),V=!1}function Pe(a){Z(),oe=a,M=be(ee(p),a),D=0}function Ge(){if(!M)return[0,1,2,3];const a=[...M.startPositions],o=Math.min(D,M.optimalMoves.length);for(let c=0;c<o;c++){const w=M.optimalMoves[c];a[w.puck]=w.to}return a}function Ke(){if(!M)return;if(V){Z(),r();return}D>=M.optimalMoves.length&&(D=0),V=!0,r();const a=()=>{if(!(!V||!M)){if(D>=M.optimalMoves.length){V=!1,r();return}D+=1,B.play("bump"),r(),D<M.optimalMoves.length?de=window.setTimeout(a,580):(V=!1,r())}};de=window.setTimeout(a,320)}function ze(){if(!ie||!M)return"";const a=Ge(),o=M.optimalMoves.length,c=D>0?M.optimalMoves[D-1].puck:0,w=t.getCompletion(p,oe);return`
      <div class="yarp-modal-backdrop" id="yesterdayBackdrop" role="dialog" aria-modal="true" aria-label="Yesterday's Optimal Solution">
        <div class="yarp-modal-card">
          <div class="yarp-modal-head">
            <div>
              <span class="tag">Daily #${y} · ${p}</span>
              <h2>Yesterday's Optimal Solution</h2>
            </div>
            <button class="y-btn" id="btnCloseYesterday" style="padding:5px 10px;">Close</button>
          </div>

          <div class="yarp-tier-grid">
            ${["easy","medium","hard"].map(i=>`
              <button class="yarp-tier-btn ${oe===i?"active":""}" data-ytier="${i}">
                <span class="yarp-tier-name">${T[i].label}</span>
              </button>
            `).join("")}
          </div>

          <div class="yarp-modal-board-wrap">
            <div class="yarp-board-frame">
              ${Array.from({length:d*d},(i,m)=>{const E=Math.floor(m/d),K=m%d,R=M.walls[m];return`<div class="${["yarp-cell",(E+K)%2===1?"alt":"",R&1?"wt":"",R&2?"wr":"",R&4?"wb":"",R&8?"wl":"",m===M.goal?"goal":""].filter(Boolean).join(" ")}">${m===M.goal?`<div class="yarp-goal-beacon">${ye[0]}</div>`:""}</div>`}).join("")}

              <div class="yarp-pucks">
                ${a.map((i,m)=>{const E=Math.floor(i/d),K=i%d;return`
                      <div
                        class="yarp-puck puck-${m} ${c===m&&D>0?"selected":""}"
                        style="left:${K*12.5}%;top:${E*12.5}%;pointer-events:none;"
                      >
                        <div class="yarp-puck-disc">${ye[m]}</div>
                      </div>
                    `}).join("")}
              </div>
            </div>

            <div class="yarp-modal-controls">
              <div style="display:flex;gap:6px;">
                <button class="y-stage-btn" id="btnYPrev" ${D===0?"disabled":""}>◀ Prev</button>
                <button class="y-stage-btn" id="btnYPlay">${V?"❚❚ Pause":D>=o?"↺ Replay":"▶ Play"}</button>
                <button class="y-stage-btn" id="btnYNext" ${D>=o?"disabled":""}>Next ▶</button>
              </div>
              <span class="yarp-step-status">Move ${D} / ${o}</span>
            </div>
          </div>

          <div class="yarp-yesterday-you">
            ${w?`Your Daily #${y} (${T[oe].label}): <strong>${w.moves} moves</strong> (${w.moves===w.optimal?"★ Optimal!":`+${w.moves-w.optimal} over optimal`}) in <strong>${te(w.elapsedSec)}</strong>.`:`Optimal for Daily #${y} (${T[oe].label}) was <strong>${o} moves</strong>. Step through to learn the bank-shot line!`}
          </div>
        </div>
      </div>
    `}function re(a,o){const c=e.slide(a,o);if(c.moved){if(j=c.puck,B.play("slide"),B.play("bump"),c.solvedNow&&(C=!0,B.play(c.isPerfect?"perfect":"win"),Ne(c.newlyEarned),e.mode==="daily"&&e.signedInUser?.uid)){const w=e.tier;L="Posting verified score...",r(),lt({gameId:"yarp",dateKey:n,tier:w,movesLog:e.moveLog.map(i=>({puck:i.puck,dir:i.dir})),elapsedSec:e.lockedCompletion?.elapsedSec??e.elapsedSec,resets:e.resets}).then(async i=>{L=i.ok?i.rank?`Posted to Daily Board · Rank #${i.rank}`:"Posted to Daily Board":`Saved locally (${i.error||"offline"})`,e.tier===w&&(await F(!0),i.ok&&q.length===0&&window.setTimeout(()=>{e.tier===w&&F(!0)},400))})}r(),window.setTimeout(()=>{j=null},180)}}function r(){const a=e.getDayCompletions(),o=e.getStats(),{destMap:c,trailSet:w}=e.getDestinations(),i=e.board.optimalMoves.length,m=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,E=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.solved?e.freeSolvedSec:e.elapsedSec,K=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,R=e.isDailyGated(),ce=e.dailyPendingStart&&!R,Ee=e.isBoardBlocked(),z=e.solved&&m===i,fe=e.mode==="daily"&&e.signedInUser?a.easy?a.medium?a.hard?null:"hard":"medium":"easy":null;st({user:e.signedInUser?{name:e.signedInUser.name,photoUrl:e.signedInUser.photoUrl,nameIsGenerated:e.signedInUser.nameIsGenerated}:null,onSignIn:()=>{P=null,e.openDailyTier(),r()},onOpenProfile:()=>he(),onSignOut:async()=>{await De()}});const Le=!!(e.signedInUser||!v&&e.mode==="daily"),Ce=Le?Object.values(a).filter(Boolean).length:0;s.innerHTML=`
      <div class="yarp-head">
        <div class="yarp-head-title">
          <div class="ttl-switcher-wrap">
            <button type="button" class="ttl-switcher-trigger" id="btnGameSwitcher" aria-haspopup="menu" aria-expanded="${G?"true":"false"}" title="Switch Three Ten Labs game">
              <img class="yarp-head-icon" src="/img/yarp/icon.svg" alt="Y.A.R.P. icon" width="46" height="46" />
              <div>
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>02 / Daily Puzzle</span>
                <div class="ttl-switcher-title-row"><h1>Y.A.R.P.</h1>${at}</div>
              </div>
            </button>
            ${it("yarp",G)}
          </div>
          <p class="yarp-subtitle">Get the red ★ puck onto the red ★ goal. Pucks slide until they hit a wall or another puck—use the other three as bumpers.</p>
        </div>
        <div class="yarp-head-tools">
          <button class="y-btn" id="btnOpenTutorial">? How to Play</button>
          ${e.mode==="free"?'<button class="y-btn" id="btnNewFree">New Board</button>':""}
          <button class="y-btn" id="btnMute" aria-label="${B.isMuted()?"Unmute sound":"Mute sound"}" title="${B.isMuted()?"Sound off":"Sound on"}">${rt(B.isMuted())}</button>
        </div>
      </div>

      <div class="ttl-mobile-switcher" aria-label="Mode and difficulty">
        <div class="ttl-ms-top">
          <div class="ttl-ms-modes" role="tablist">
            <button type="button" class="ttl-ms-mode ${e.mode==="daily"?"active":""}" data-mode="daily">${e.signedInUser?"":"🔒 "}Daily #${l}</button>
            <button type="button" class="ttl-ms-mode ${e.mode==="free"?"active":""}" data-mode="free">Free Play</button>
          </div>
          <span class="ttl-ms-meta">${e.mode==="daily"?`Sweep ${Ce}/3`:`Seed ${e.board.seed}`}</span>
        </div>
        <div class="ttl-ms-tiers">
          ${["easy","medium","hard"].map(u=>{const k=e.mode==="daily"&&Le?a[u]:null;return`
                <button type="button" class="ttl-ms-tier ${e.tier===u?"active":""} ${k?"done":""}" data-tier="${u}">
                  <span>${T[u].label}</span>
                  ${k?"<span>✓</span>":""}
                </button>
              `}).join("")}
        </div>
      </div>

      <div class="yarp-shell">
        <section class="yarp-stage" aria-label="Y.A.R.P. puzzle board">
          <div class="yarp-goal-strip">
            <span>Goal: land</span>
            <span class="yarp-mini-chip c-red" aria-hidden="true">★</span>
            <span>on</span>
            <span class="yarp-mini-chip c-goal" aria-hidden="true">★</span>
            <span>· Use</span>
            <span class="yarp-mini-chip c-blue" aria-hidden="true">●</span>
            <span class="yarp-mini-chip c-green" aria-hidden="true">■</span>
            <span class="yarp-mini-chip c-amber" aria-hidden="true">▲</span>
            <span>as bumpers</span>
          </div>

          <div class="yarp-stage-bar">
            <div class="yarp-metrics">
              <div class="yarp-metric">
                <span class="yarp-metric-label">Moves</span>
                <span class="yarp-metric-val">${m}</span>
              </div>
              <div class="yarp-metric">
                <span class="yarp-metric-label">Optimal</span>
                <span class="yarp-metric-val accent">${i}</span>
              </div>
              <div class="yarp-metric">
                <span class="yarp-metric-label">Time</span>
                <span class="yarp-metric-val ${ge?"timer-flash":""}" id="yarpClock">${te(E)}</span>
              </div>
            </div>
            <div class="yarp-stage-actions">
              <button class="y-stage-btn" id="btnUndo" ${e.solved||Ee||e.undoStack.length===0?"disabled":""}>↶ Undo</button>
              <button class="y-stage-btn" id="btnReset" ${Ee||e.solved&&e.mode==="daily"||e.moveLog.length===0&&!e.solved?"disabled":""}>↺ Reset</button>
            </div>
          </div>

          <div class="yarp-board-frame ${ce||R&&v?"is-masked":""}" id="yarpBoard">
            ${Array.from({length:d*d},(u,k)=>{const H=Math.floor(k/d),pe=k%d,_=e.board.walls[k];return`<div class="${["yarp-cell",(H+pe)%2===1?"alt":"",_&1?"wt":"",_&2?"wr":"",_&4?"wb":"",_&8?"wl":"",k===e.board.goal?"goal":"",c.has(k)?"dest":"",w.has(k)?"trail":""].filter(Boolean).join(" ")}" ${c.has(k)?`data-dest="${c.get(k)}"`:""}>${k===e.board.goal?`<div class="yarp-goal-beacon">${ye[0]}</div>`:""}</div>`}).join("")}

            <div class="yarp-pucks">
              ${e.positions.map((u,k)=>{const H=Math.floor(u/d),pe=u%d,_=Ae[k];return`
                    <div
                      class="yarp-puck puck-${k} ${e.selectedPuck===k?"selected":""} ${j===k?"bumping":""}"
                      data-puck="${k}"
                      style="left:${pe*12.5}%;top:${H*12.5}%;"
                      role="button"
                      aria-label="Select ${_.name} puck"
                    >
                      <div class="yarp-puck-disc">${ye[k]}</div>
                    </div>
                  `}).join("")}
            </div>
          </div>

          <div class="yarp-board-foot">
            <div class="yarp-puck-bar">
              ${Ae.map((u,k)=>`
                  <button
                    class="yarp-pick-btn ${e.selectedPuck===u.id?"sel":""}"
                    data-pick="${u.id}"
                    title="${u.name} puck (Key ${u.key})"
                  >${ye[k]}</button>
                `).join("")}
            </div>
            <span class="yarp-hint-text yarp-hint-desktop">Swipe any puck · Click target dot · Keys 1–4 + Arrows</span>
            <span class="yarp-hint-text yarp-hint-touch">Swipe any puck · Tap a dot</span>
          </div>

          ${R&&v?`
            <div class="yarp-gate-overlay">
              <div class="yarp-gate-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${l}</span>
                <h2>Sign in for the Daily</h2>
                <p>
                  Same three boards for everyone, one official solve per tier, ranked on the global board.
                  Sign in with your Y.A.S.S. account to carry your handle onto Y.A.R.P.
                </p>
                ${P?`<p style="color:#c83e2b;font-size:0.8rem;margin:-6px 0 12px;">${P}</p>`:""}
                <div class="yarp-auth-stack">
                  <button class="yarp-auth-btn yarp-auth-apple" id="btnSignInApple" ${S||!v?"disabled":""}>${S?"Signing in...":"Sign in with Apple"}</button>
                  <button class="yarp-auth-btn yarp-auth-google" id="btnSignInGoogle" ${S||!v?"disabled":""}>${S?"Signing in...":"Sign in with Google"}</button>
                  <button class="y-btn" id="btnGoFreeFromGate">Play Free Play without signing in</button>
                </div>
                <div class="yarp-gate-foot">Free Play never requires an account. We never sell your data.</div>
              </div>
            </div>
          `:ce&&v?`
            <div class="yarp-start-overlay">
              <div class="yarp-start-box">
                <span class="tag"><span class="status-dot" aria-hidden="true"></span>Daily #${l} · ${T[e.tier].label}</span>
                <h2>Ready to start?</h2>
                <p>
                  Optimal solution is <strong>${i} moves</strong>.
                  The clock stays at <strong>0:00</strong> until you reveal the board.
                </p>
                <button class="y-btn y-btn-primary yarp-start-cta" id="btnStartDaily">▶ Start ${T[e.tier].label} Daily</button>
                <div class="yarp-gate-foot">One official solve locks in for today's leaderboard · Press Enter or click to begin</div>
              </div>
            </div>
          `:e.solved&&C?`
            <div class="yarp-victory-overlay">
              <div class="yarp-victory-box ${z?"perfect":""}">
                <span class="tag" style="color:${z?"#f6c963":"#7dd3fc"};">
                  ${z?"★ Optimal Solution!":`Solved (+${m-i} over optimal)`}
                </span>
                <div class="yarp-score-big">${K.toLocaleString()} pts</div>
                <div class="yarp-victory-meta">
                  <span>Moves ${m}/${i}</span>
                  <span>Time ${te(E)}</span>
                  <span>${e.resets===0?"Clean":`${e.resets} reset${e.resets===1?"":"s"}`}</span>
                </div>
                ${L&&e.mode==="daily"?`<div class="yarp-victory-status">${ue(L)}</div>`:""}
                <div class="yarp-victory-actions">
                  ${fe?`<button class="y-btn y-btn-cyan" id="btnVictoryNextDaily">Play ${T[fe].label} →</button>`:e.mode==="free"?'<button class="y-btn y-btn-cyan" id="btnVictoryNextFree">New Board →</button>':""}
                  <button class="y-dark-btn" id="btnVictoryCopy">Copy Result</button>
                  ${e.mode==="free"&&!z?'<button class="y-dark-btn" id="btnVictoryRetry">↺ Retry Same Board</button>':""}
                  <button class="y-dark-btn" id="btnDismissVictory">View Board</button>
                </div>
              </div>
            </div>
          `:""}
        </section>

        <aside class="yarp-side">
          <div class="yarp-card ttl-desktop-only-switcher">
            <div class="yarp-mode-tabs" role="tablist">
              <button class="yarp-mode-tab ${e.mode==="daily"?"active":""}" data-mode="daily" role="tab">
                ${e.signedInUser?"":"🔒 "}Daily #${l}
              </button>
              <button class="yarp-mode-tab ${e.mode==="free"?"active":""}" data-mode="free" role="tab">Free Play</button>
            </div>

            <div class="yarp-tier-grid">
              ${["easy","medium","hard"].map(u=>{const k=!!(e.signedInUser||!v&&e.mode==="daily"),H=e.mode==="daily"&&k?a[u]:null,pe=T[u].label,_=H?`✓ ${H.moves}/${H.optimal}`:`${T[u].minOptimal}–${T[u].maxOptimal} moves`;return`
                    <button class="yarp-tier-btn ${e.tier===u?"active":""} ${H?"done":""}" data-tier="${u}">
                      <span class="yarp-tier-name">${pe}</span>
                      <span class="yarp-tier-sub">${_}</span>
                    </button>
                  `}).join("")}
            </div>

            <div class="yarp-daily-foot">
              ${e.mode==="daily"?`<span>Sweep: <strong>${e.signedInUser||!v?Object.values(a).filter(Boolean).length:0}/3</strong></span>
                     <span class="mono">Next in <strong id="yarpCountdown">${Be(Me())}</strong></span>`:`<span class="mono">Seed: <strong>${e.board.seed}</strong></span>
                     <span>No sign-in required</span>`}
            </div>

            ${e.mode==="daily"?`<div class="yarp-yesterday-link">
                     <span style="font-size:0.78rem;color:var(--muted);">Curious how yesterday's solved?</span>
                     <button class="y-btn" id="btnOpenYesterday" style="padding:5px 10px;font-size:0.78rem;">Yesterday's Optimal</button>
                   </div>`:""}
          </div>

          ${e.solved?`
            <div class="yarp-card yarp-result-card ${z?"perfect":""}">
              <span class="tag" style="color:${z?"#f6c963":"#7dd3fc"};">
                ${z?"★ Optimal Solution!":`Solved (+${m-i} over optimal)`}
              </span>
              <div class="yarp-score-big">${K.toLocaleString()} pts</div>
              <div class="yarp-result-meta">
                <span>Moves: ${m}/${i}</span>
                <span>Time: ${te(E)}</span>
                <span>${e.resets===0?"Clean (0 resets)":`${e.resets} reset${e.resets===1?"":"s"}`}</span>
              </div>
              ${L&&e.mode==="daily"?`<div style="font-size:0.76rem;color:#93c5fd;margin:-4px 0 10px;">${L}</div>`:""}
              <div class="yarp-result-actions">
                <button class="y-btn y-btn-cyan" id="btnCopyShare">Copy Result</button>
                ${fe?`<button class="y-dark-btn" id="btnNextDaily">Play ${T[fe].label} →</button>`:e.mode==="free"?`${z?"":'<button class="y-dark-btn" id="btnRetryFree">↺ Retry Same Board</button>'}
                         <button class="y-dark-btn" id="btnNextFree">New Board →</button>`:""}
              </div>
            </div>
          `:""}

          ${e.mode==="daily"?`
          <div class="yarp-card">
            <div class="yarp-card-head">
              <h3>Daily #${l} · ${T[e.tier].label}</h3>
              <span class="tag">${h?`Global · ${yt()}`:"Offline"}</span>
            </div>
            <div class="yarp-lb-list">
              ${U?'<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">Loading standings...</p>':h?q.length===0?`<p style="margin:4px 0;font-size:0.84rem;color:var(--muted);">No finishes on today's ${T[e.tier].label} board yet—be the first!</p>`:q.map(u=>`
                          <div class="yarp-lb-row ${u.isCurrentUser?"me":""}">
                            <div class="yarp-lb-rank ${u.rank<=3?`r${u.rank}`:""}">${u.rank}</div>
                            <div class="yarp-lb-player">
                              ${u.avatar?`<img class="yarp-lb-avatar" src="${u.avatar}" alt="" width="24" height="24" referrerpolicy="no-referrer" />`:""}
                              <div>
                                <div class="yarp-lb-name-line">
                                  <span>${ue(u.displayName)}</span>
                                  ${u.isCreator?'<span class="yarp-creator-pill">Creator</span>':""}
                                </div>
                                <div class="yarp-lb-detail">${u.detail}</div>
                              </div>
                            </div>
                            <div class="yarp-lb-score">${u.score.toLocaleString()}</div>
                          </div>
                        `).join(""):'<p style="margin:4px 0;font-size:0.82rem;color:var(--muted);">Leaderboard activates once <code>puzzleLeaderboards</code> rules &amp; <code>functions:puzzles</code> are deployed.</p>'}
            </div>
          </div>`:`
          <div class="yarp-card ttl-free-hook">
            <div class="yarp-card-head" style="margin-bottom:2px;">
              <h3>Free Play (Unranked)</h3>
              <span class="tag">Seed ${e.board.seed}</span>
            </div>
            <p>Practice unlimited boards at your own pace. Ready to post a verified score on today's global board? <strong>Daily #${l}</strong> has 3 fresh tiers (${Ce}/3 done).</p>
            <div class="ttl-free-hook-actions">
              <button class="y-btn y-btn-primary" data-mode="daily">Play Daily #${l} →</button>
              <button class="y-btn" id="btnShareLink">Copy Challenge Link</button>
            </div>
          </div>`}

          <div class="yarp-card">
            <div class="yarp-card-head">
              <h3>Your Daily Stats</h3>
              <button class="y-btn" id="btnOpenCabinet" style="padding:4px 9px;font-size:0.74rem;">
                Badges ${ne.filter(u=>!!e.getStudioState().earnedIds[u.id]).length}/${ne.length}
              </button>
            </div>
            <div class="yarp-stats-grid">
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${o.currentStreak}</div><div class="yarp-stat-lbl">Streak</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${o.totalSolved}</div><div class="yarp-stat-lbl">Solved</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${o.perfectSolves}</div><div class="yarp-stat-lbl">Optimal</div></div>
              <div class="yarp-stat-cell"><div class="yarp-stat-num">${o.tripleSweeps}</div><div class="yarp-stat-lbl">Sweeps</div></div>
            </div>
            <div class="yarp-token-strip" id="tokenStrip" title="Click to view all achievements">
              ${ne.slice(0,6).map(u=>{const k=!!e.getStudioState().earnedIds[u.id];return`<span class="yarp-mini-token" title="${u.name}: ${k?u.flavor:u.criteria}">${Se(u,k,38)}</span>`}).join("")}
            </div>
          </div>

          <div class="yarp-card">
            <details class="yarp-rules">
              <summary>How to play Y.A.R.P. <span>+</span></summary>
              <p>
                Your goal is to stop the <strong>red ★ puck</strong> directly on the <strong>red ★ goal</strong>.
                Whenever you slide a puck, it glides all the way until it hits a wall or another puck—so move the
                <strong>blue ●, green ■, and amber ▲</strong> pucks into place first to act as temporary bumpers.
                Daily puzzles reset at midnight ET and require a free Three Ten Labs account; Free Play is open anytime.
              </p>
            </details>
          </div>
        </aside>
      </div>
      ${ze()}
      ${Ye()}
      ${Re()}
      ${nt({gameId:"yarp",open:J,step:X})}
      ${Fe()}
    `,He()}function He(){s.querySelectorAll("[data-puck]").forEach(i=>{const m=Number(i.dataset.puck);i.addEventListener("pointerdown",E=>{E.stopPropagation(),!(e.solved||e.isBoardBlocked())&&(se=m,ae=E.clientX,N=E.clientY,e.selectPuck(m)&&(B.play("select"),r()))})}),s.querySelectorAll("[data-pick]").forEach(i=>{i.addEventListener("click",()=>{e.selectPuck(Number(i.dataset.pick))&&(B.play("select"),r())})}),s.querySelectorAll("[data-dest]").forEach(i=>{i.addEventListener("click",()=>{re(e.selectedPuck,Number(i.dataset.dest))})}),s.querySelector("#btnUndo")?.addEventListener("click",()=>{e.undo()&&(B.play("undo"),r())}),s.querySelector("#btnReset")?.addEventListener("click",()=>{e.resetSameBoard()&&(B.play("undo"),r())}),s.querySelector("#btnGameSwitcher")?.addEventListener("click",i=>{i.stopPropagation(),G=!G,r()}),s.querySelector("#btnMute")?.addEventListener("click",()=>{B.toggleMute(),r()}),s.querySelector("#btnStartDaily")?.addEventListener("click",()=>{we()}),s.querySelector("#btnQuickSignIn")?.addEventListener("click",()=>{P=null,e.openDailyTier(),r()}),s.querySelector("#btnSignInApple")?.addEventListener("click",async()=>{S=!0,P=null,r();try{await ot()}catch(i){P=i instanceof Error?i.message:"Apple sign-in failed."}finally{S=!1,r()}}),s.querySelector("#btnSignInGoogle")?.addEventListener("click",async()=>{S=!0,P=null,r();try{await dt()}catch(i){P=i instanceof Error?i.message:"Google sign-in failed."}finally{S=!1,r()}}),s.querySelector("#btnOpenProfile")?.addEventListener("click",()=>{he()}),s.querySelector("#btnCloseProfile")?.addEventListener("click",()=>{b=!1,r()}),s.querySelector("#btnCancelProfile")?.addEventListener("click",()=>{b=!1,r()}),s.querySelector("#profileBackdrop")?.addEventListener("click",i=>{i.target.id==="profileBackdrop"&&(b=!1,r())}),s.querySelector("#inputProfileName")?.addEventListener("input",i=>{A=i.target.value,O=null;const m=s.querySelector(".yarp-profile-preview-name");m&&(m.textContent=A.trim()||$?.name||"")}),s.querySelector("#btnRandomHandle")?.addEventListener("click",()=>{A=ct(),O=null,r()}),s.querySelectorAll("[data-avatar-style]").forEach(i=>{i.addEventListener("click",()=>{I=i.dataset.avatarStyle,r()})}),s.querySelector("#btnSaveProfile")?.addEventListener("click",async()=>{if(!$||Y)return;const i=ht(A);if(!i.ok){O=i.error,r();return}Y=!0,O=null,r();try{const m=x[I]||await Ie($.uid,I),E=await vt($,{name:i.value,photoUrl:m});$=E,e.setSignedInUser({uid:E.uid,email:E.email,name:E.name,photoUrl:E.photoUrl,nameIsGenerated:E.nameIsGenerated,photoIsGenerated:E.photoIsGenerated,provider:E.provider}),b=!1,r()}catch(m){O=m instanceof Error?m.message:"Unable to save profile."}finally{Y=!1,r()}}),s.querySelector("#btnSignOut")?.addEventListener("click",async()=>{await De()}),s.querySelector("#btnGoFreeFromGate")?.addEventListener("click",()=>{e.setMode("free"),r()}),s.querySelector("#btnOpenTutorial")?.addEventListener("click",()=>{X=0,J=!0,r()}),s.querySelector("#btnCloseTutorial")?.addEventListener("click",()=>{J=!1,r()}),s.querySelector("#btnTutDone")?.addEventListener("click",()=>{J=!1,r()}),s.querySelector("#btnTutPrev")?.addEventListener("click",()=>{X=Math.max(0,X-1),r()}),s.querySelector("#btnTutNext")?.addEventListener("click",()=>{X=Math.min(2,X+1),r()}),s.querySelectorAll("[data-tut-step]").forEach(i=>{i.addEventListener("click",()=>{X=Number(i.dataset.tutStep),r()})}),s.querySelector("#tutorialBackdrop")?.addEventListener("click",i=>{i.target.id==="tutorialBackdrop"&&(J=!1,r())}),s.querySelectorAll("[data-mode]").forEach(i=>{i.addEventListener("click",()=>{i.dataset.mode==="daily"?e.setMode("daily")&&(L=null,C=!1,window.history.replaceState({},"","/yarp/"),r(),F(!0)):e.setMode("free")&&(C=!1,r())})}),s.querySelectorAll("[data-tier]").forEach(i=>{i.addEventListener("click",()=>{e.setTier(i.dataset.tier)&&(L=null,C=!1,r(),F(!0))})});const a=()=>{C=!1,e.dealNewFreeBoard(),r()};s.querySelector("#btnNewFree")?.addEventListener("click",a),s.querySelector("#btnNextFree")?.addEventListener("click",a),s.querySelector("#btnVictoryNextFree")?.addEventListener("click",a),s.querySelector("#btnShareLink")?.addEventListener("click",i=>{const m=`${window.location.origin}/yarp/?seed=${encodeURIComponent(e.board.seed)}&tier=${e.tier}`;navigator.clipboard?.writeText(m),i.currentTarget.textContent="✓ Link Copied"});const o=i=>{const m=e.getDayCompletions(),E=e.lockedCompletion?e.lockedCompletion.moves:e.moveLog.length,K=e.lockedCompletion?e.lockedCompletion.elapsedSec:e.freeSolvedSec,R=e.lockedCompletion?e.lockedCompletion.score:e.freeSolvedScore??0,ce=gt({isDaily:e.mode==="daily",puzzleNumber:l,board:e.board,moves:E,elapsedSec:K,score:R,dayCompletions:m});navigator.clipboard?.writeText(ce),i.currentTarget.textContent="✓ Copied!"};s.querySelector("#btnCopyShare")?.addEventListener("click",o),s.querySelector("#btnVictoryCopy")?.addEventListener("click",o);const c=()=>{C=!1,L=null,e.openDailyTier(),r(),F(!0)};s.querySelector("#btnNextDaily")?.addEventListener("click",c),s.querySelector("#btnVictoryNextDaily")?.addEventListener("click",c);const w=()=>{e.resetSameBoard()&&(C=!1,B.play("undo"),r())};s.querySelector("#btnRetryFree")?.addEventListener("click",w),s.querySelector("#btnVictoryRetry")?.addEventListener("click",w),s.querySelector("#btnDismissVictory")?.addEventListener("click",()=>{C=!1,r()}),s.querySelector("#btnOpenYesterday")?.addEventListener("click",()=>{ie=!0,Pe(e.tier),r()}),s.querySelector("#btnCloseYesterday")?.addEventListener("click",()=>{Z(),ie=!1,r()}),s.querySelector("#yesterdayBackdrop")?.addEventListener("click",i=>{i.target.id==="yesterdayBackdrop"&&(Z(),ie=!1,r())}),s.querySelectorAll("[data-ytier]").forEach(i=>{i.addEventListener("click",()=>{Pe(i.dataset.ytier),r()})}),s.querySelector("#btnYPrev")?.addEventListener("click",()=>{Z(),D>0&&(D-=1,B.play("undo"),r())}),s.querySelector("#btnYNext")?.addEventListener("click",()=>{Z(),M&&D<M.optimalMoves.length&&(D+=1,B.play("bump"),r())}),s.querySelector("#btnYPlay")?.addEventListener("click",Ke),s.querySelector("#btnOpenCabinet")?.addEventListener("click",()=>{W=!0,r()}),s.querySelector("#tokenStrip")?.addEventListener("click",()=>{W=!0,r()}),s.querySelector("#btnCloseCabinet")?.addEventListener("click",()=>{W=!1,r()}),s.querySelector("#cabinetBackdrop")?.addEventListener("click",i=>{i.target.id==="cabinetBackdrop"&&(W=!1,r())})}window.addEventListener("click",a=>{G&&!a.target?.closest(".ttl-switcher-wrap")&&(G=!1,r())}),window.addEventListener("pointerup",a=>{if(se===null)return;const o=a.clientX-ae,c=a.clientY-N,w=se;if(se=null,Math.hypot(o,c)<20)return;const i=Math.abs(o)>Math.abs(c)?o>0?1:3:c>0?2:0;re(w,i)}),window.addEventListener("keydown",a=>{if(a.target?.tagName==="INPUT"){a.key==="Escape"&&b&&(b=!1,r());return}if(G){a.key==="Escape"&&(G=!1,r());return}if(J){a.key==="Escape"&&(J=!1,r());return}if(b){a.key==="Escape"&&(b=!1,r());return}if(W){a.key==="Escape"&&(W=!1,r());return}if(ie){a.key==="Escape"&&(Z(),ie=!1,r());return}if(e.dailyPendingStart&&!e.isDailyGated()&&v){(a.key==="Enter"||a.key===" ")&&(a.preventDefault(),we());return}if(e.isBoardBlocked())return;if(["1","2","3","4"].includes(a.key)){e.selectPuck(Number(a.key)-1)&&(B.play("select"),r());return}const o=a.key.toLowerCase();a.key==="ArrowUp"||o==="w"?(a.preventDefault(),re(e.selectedPuck,0)):a.key==="ArrowRight"||o==="d"?(a.preventDefault(),re(e.selectedPuck,1)):a.key==="ArrowDown"||o==="s"?(a.preventDefault(),re(e.selectedPuck,2)):a.key==="ArrowLeft"||o==="a"?(a.preventDefault(),re(e.selectedPuck,3)):o==="z"?e.undo()&&(B.play("undo"),r()):o==="r"&&e.resetSameBoard()&&(B.play("undo"),r())}),window.setInterval(()=>{const a=e.tickElapsed(),o=document.getElementById("yarpClock");o&&!e.solved&&!e.isBoardBlocked()&&(o.textContent=te(a));const c=document.getElementById("yarpCountdown");c&&(c.textContent=Be(Me()))},500),tt({mountedDateKey:n,isMidAttempt:()=>!e.solved&&!e.isBoardBlocked()&&e.movesLog.length>0}),r()}const Oe=document.getElementById("yarp-root");Oe&&kt(Oe);
