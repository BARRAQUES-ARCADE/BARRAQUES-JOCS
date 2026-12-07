/* ranking.js · Rànquing únic de BARRAQUES ARCADE (Supabase)
   Posa aquí les mateixes dades que a supabase-config.js (API URL i clau publishable/anon). */
(function(){
 const RK_URL='https://mnttvyulxdoldfhsdeej.supabase.co';
 const RK_KEY='sb_publishable_IxAjYVDw7MVTTGapgkXKug_nUUgQMkw';

 const GAMES={
  joc1:{sec:'classificacio1',t:'punts'},
  joc2:{sec:'classificacio2',t:'punts'},
  joc3:{sec:'classificacio3',t:'punts'},
  joc4:{sec:'classificacio4',t:'cossos'}
 };
 const OK=!(RK_URL.indexOf('PEGA')===0)&&window.supabase;
 const sb=OK?window.supabase.createClient(RK_URL,RK_KEY):null;

 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 /* Joc 4: més cossos és millor; a igualtat, menys temps. Es guarda en un sol número. */
 const enc4=(cossos,segons)=>cossos*100000+(99999-Math.min(99999,Math.max(0,Math.round(segons))));
 const dec4=n=>({cossos:Math.floor(n/100000),segons:99999-(n%100000)});
 const cells=(t,n)=>t==='cossos'?(d=>`<td>${d.cossos}</td><td>${mmss(d.segons)}</td>`)(dec4(n)):`<td>${n}</td>`;
 const alias=()=>localStorage.getItem('br_alias');
 let nega=false;

 /* Quadre d'àlies dins la pàgina (no bloqueja el joc com ho feia prompt()) */
 function demana(err){
  return new Promise(res=>{
   const o=document.createElement('div');
   o.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif';
   o.innerHTML='<div style="background:#1b1030;color:#fff;border:3px solid #ffd34d;border-radius:16px;padding:20px;max-width:340px;width:100%;text-align:center">'
    +'<div style="font-size:20px;font-weight:800;margin-bottom:6px">🏆 Tria el teu àlies</div>'
    +'<div style="font-size:13px;opacity:.85;margin-bottom:12px">3-16 caràcters. Sortirà als rànquings de tots els jocs.</div>'
    +'<input id="brkIn" maxlength="16" autocomplete="off" style="width:100%;box-sizing:border-box;font-size:18px;padding:10px;border-radius:10px;border:2px solid #fff;text-align:center">'
    +'<div id="brkEr" style="color:#ff8a8a;font-size:13px;min-height:18px;margin:8px 0"></div>'
    +'<button id="brkOk" style="font-size:17px;font-weight:800;padding:10px 20px;border-radius:10px;border:0;background:#ffd34d;color:#222;margin:0 4px;cursor:pointer">Desar</button>'
    +'<button id="brkNo" style="font-size:15px;padding:10px 14px;border-radius:10px;border:2px solid #fff;background:transparent;color:#fff;margin:0 4px;cursor:pointer">Ara no</button></div>';
   ['keydown','keyup','keypress','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation()));
   document.body.appendChild(o);
   const inp=o.querySelector('#brkIn');o.querySelector('#brkEr').textContent=err||'';
   const fi=v=>{o.remove();res(v);};
   o.querySelector('#brkOk').onclick=()=>{const v=inp.value.trim();if(v)fi(v);else o.querySelector('#brkEr').textContent='Escriu un àlies.';};
   o.querySelector('#brkNo').onclick=()=>fi(null);
   inp.addEventListener('keydown',e=>{if(e.key==='Enter')o.querySelector('#brkOk').click();});
   setTimeout(()=>inp.focus(),50);
  });
 }
 async function triaAlias(){
  if(!sb){alert('El rànquing encara no està connectat.');return null;}
  if(alias())return alias();
  let err='';
  while(true){
   const a=await demana(err);
   if(a===null){nega=true;return null;}
   try{
    const {data,error}=await sb.rpc('register_alias',{p_alias:a});
    if(!error){localStorage.setItem('br_alias',a.trim());localStorage.setItem('br_token',data);nega=false;pinta();return a.trim();}
    err=/alias_taken/.test(error.message)?"Aquest àlies ja existeix, tria'n un altre.":'Àlies no vàlid: 3-16 lletres, números, espais, punts, guions o _ .';
   }catch(e){err='No hi ha connexió amb el rànquing. Torna-ho a provar.';}
  }
 }
 async function lloc(joc){
  const a=alias();if(!sb||!a)return null;
  const {data}=await sb.rpc('get_my_rank',{p_alias:a,p_game:joc});
  return data&&data[0]?{pos:Number(data[0].pos),score:Number(data[0].score),total:Number(data[0].total)}:null;
 }
 /* Els jocs criden això en acabar la partida: BRK.guarda('joc1', punts) */
 async function guarda(joc,valor){
  const a=await triaAlias();if(!a||!sb)return null;
  const {error}=await sb.rpc('submit_score',{p_alias:a,p_token:localStorage.getItem('br_token'),p_game:joc,p_score:valor});
  if(error){console.warn('submit_score',error.message);return null;}
  pinta();return lloc(joc);
 }
 /* Crida única per als jocs: guarda la puntuació al final de la partida i mostra el lloc a l'element msgId */
 async function fi(joc,valor,msgId){
  await new Promise(r=>setTimeout(r,1000));
  if(!sb||!(valor>0)||(!alias()&&nega))return;
  let r=null;try{r=await guarda(joc,valor);}catch(e){console.warn(e);}if(!r)return;
  const el=msgId&&document.getElementById(msgId);
  if(el)el.textContent=el.textContent.replace(/ 🏆.*$/,'')+' 🏆 '+alias()+', ets el #'+r.pos+' de '+r.total+' al rànquing!';
 }
 const guardaCossos=(cossos,segons)=>guarda('joc4',enc4(cossos,segons));

 async function pintaJoc(joc){
  const g=GAMES[joc],sec=document.getElementById(g.sec);if(!sec||!sb)return;
  const {data,error}=await sb.rpc('get_top',{p_game:joc,p_limit:10});
  if(error)return;
  const cols=g.t==='cossos'?4:3,tb=sec.querySelector('tbody');
  tb.innerHTML=data.length?data.map(r=>`<tr><td>${String(r.pos).padStart(2,'0')}</td><td>${esc(r.alias)}</td>${cells(g.t,Number(r.score))}</tr>`).join(''):`<tr><td colspan="${cols}">Encara no hi ha puntuacions. Sigues el primer!</td></tr>`;
  sec.querySelectorAll('.etiqueta-demo').forEach(e=>e.style.display='none');
  sec.querySelectorAll('.nota-demo').forEach(n=>{
   const t=n.textContent;
   if(/apareixerà/.test(t))n.style.display='none';
   else if(/mostra visual/.test(t)){if(g.t==='cossos')n.textContent='Primer es prioritza el nombre de cossos; en cas d’empat, el menor temps.';else n.style.display='none';}
  });
  const m=await lloc(joc),st=sec.querySelectorAll('.dades-jugador strong');
  if(st.length){
   st[0].textContent=alias()||'—';
   if(m){st[1].textContent=m.pos+' de '+m.total;
    if(g.t==='cossos'){const d=dec4(m.score);st[2].textContent=d.cossos;st[3].textContent=mmss(d.segons);}else st[2].textContent=m.score;}
   else{st[1].textContent='—';for(let i=2;i<st.length;i++)st[i].textContent='—';}
  }
  const box=sec.querySelector('.teva-posicio');
  if(box&&!alias()&&!box.querySelector('.br-alias')){
   const b=document.createElement('button');b.type='button';b.className='boto br-alias';b.textContent='Triar el meu àlies';b.onclick=()=>{nega=false;triaAlias();};box.appendChild(b);
  }else if(box&&alias()){const b=box.querySelector('.br-alias');if(b)b.remove();}
 }
 function pinta(){Object.keys(GAMES).forEach(pintaJoc);}

 window.BRK={triaAlias,guarda,guardaCossos,fi,enc4,lloc,pinta};
 document.addEventListener('DOMContentLoaded',()=>{
  if(!sb)return;
  pinta();
  document.querySelectorAll('[data-classificacio]').forEach(b=>b.addEventListener('click',pinta));
  setInterval(()=>{if(!document.hidden)pinta();},30000);
 });
})();
