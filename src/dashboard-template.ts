const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>PSX Mobile Intelligence</title><style>
:root{color-scheme:dark;--bg:#071019;--panel:#101d29;--line:#263746;--text:#eef6ff;--muted:#91a4b5;--green:#36d399;--amber:#fbbf24;--red:#fb7185;--blue:#60a5fa}*{box-sizing:border-box}body{margin:0;background:linear-gradient(160deg,#071019,#0b1723);color:var(--text);font-family:Inter,system-ui,sans-serif}.wrap{max-width:900px;margin:auto;padding:18px}.top{display:flex;justify-content:space-between;gap:12px;align-items:center}.brand{font-size:20px;font-weight:800}.sub,.muted{color:var(--muted);font-size:13px}.panel,.card{background:rgba(16,29,41,.96);border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:14px;box-shadow:0 10px 30px #0004}.hidden{display:none!important}input,button{width:100%;padding:13px;border-radius:10px;border:1px solid var(--line);background:#09131d;color:var(--text);margin-top:10px}button{background:#1263b7;font-weight:750;cursor:pointer}.smallbtn{width:auto;padding:9px 13px;margin:0}.danger{background:#7f1d1d}.banner{border-radius:12px;padding:12px;margin-top:14px;font-weight:750}.fresh{background:#063b2c;color:#a7f3d0}.stale{background:#551b26;color:#fecdd3}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.card{margin-top:0}.row{display:flex;justify-content:space-between;gap:12px;margin:7px 0}.symbol{font-size:22px;font-weight:850}.pill{display:inline-block;border-radius:999px;padding:4px 9px;font-size:11px;font-weight:800;background:#24384a}.buy{color:var(--green)}.watch{color:var(--amber)}.reject{color:var(--red)}.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.metric{background:#09131d;padding:10px;border-radius:10px;text-align:center}.metric b{display:block;font-size:18px}.reason{font-size:12px;line-height:1.45;color:#c8d4df}.section{margin:22px 0 10px}.section h2{font-size:17px;margin:0}.empty{padding:18px;color:var(--muted);border:1px dashed var(--line);border-radius:12px}.critical{color:var(--red);font-weight:800}@media(max-width:520px){.wrap{padding:12px}.metrics{grid-template-columns:1fr 1fr}.top{align-items:flex-start}}
.evidence-popover{position:relative}.evidence-popover summary{cursor:pointer;list-style:none;border-bottom:1px dotted var(--muted)}.evidence-popover summary::-webkit-details-marker{display:none}.session-panel{display:none;position:absolute;z-index:20;right:0;top:100%;min-width:245px;padding:10px;background:#06101a;border:1px solid var(--line);border-radius:10px;box-shadow:0 14px 35px #000a}.evidence-popover[open] .session-panel,.evidence-popover:hover .session-panel,.evidence-popover:focus-within .session-panel{display:block}.session-line{display:grid;grid-template-columns:72px 1fr 65px;gap:8px;padding:4px 0;font-size:11px;border-bottom:1px solid #ffffff12}.session-line:last-child{border:0}.session-empty{color:var(--muted);font-size:11px}@media(max-width:520px){.session-panel{position:fixed;left:12px;right:12px;top:auto;bottom:12px;min-width:0}}
</style></head><body><main class="wrap">
<div class="top"><div><div class="brand">PSX Intelligence</div><div class="sub">Authenticated mobile read-only dashboard</div></div><button id="logout" class="smallbtn danger hidden">Logout</button></div>
<section id="login" class="panel"><h2>Secure Login</h2><div class="muted">Supabase account email aur password use karein.</div><input id="email" type="email" autocomplete="username" placeholder="Email"><input id="password" type="password" autocomplete="current-password" placeholder="Password"><button id="loginButton">Login</button><p id="loginError" class="critical"></p></section>
<section id="app" class="hidden"><div id="freshness" class="banner stale">Snapshot verify ho raha hai…</div><div class="panel"><div class="top"><div><b id="marketDate">—</b><div id="generated" class="muted">—</div></div><button id="refresh" class="smallbtn">Refresh</button></div><div class="metrics"><div class="metric"><b id="readyCount">0</b>Entry Ready</div><div class="metric"><b id="watchCount">0</b>Priority Watch</div><div class="metric"><b id="rejectCount">0</b>Rejected</div></div></div>
<section class="section"><h2 class="buy">Entry Ready</h2></section><div id="ready" class="grid"></div>
<section class="section"><h2 class="watch">Priority Watch — BUY Permission Nahi</h2></section><div id="watch" class="grid"></div>
<section class="section"><h2>Ranked Market View</h2></section><div id="ranked" class="grid"></div></section>
</main><script>
const SUPABASE_URL=__SUPABASE_URL__;const ANON_KEY=__ANON_KEY__;const STALE_SECONDS=1800;let session=null, refreshInFlight=null, loading=false;
try{session=JSON.parse(localStorage.getItem('psx_cloud_session')||'null')}catch{}
function clearActive(){ $('readyCount').textContent='0'; $('ready').replaceChildren() }
function saveSession(value){
    session=value;
    try{if(value)localStorage.setItem('psx_cloud_session',JSON.stringify(value));else localStorage.removeItem('psx_cloud_session')}catch{}
    setMode(Boolean(value?.access_token));
    if(!value)clearActive();
}
const $=id=>document.getElementById(id);const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function setMode(logged){$('login').classList.toggle('hidden',logged);$('app').classList.toggle('hidden',!logged);$('logout').classList.toggle('hidden',!logged)}
async function send(path, options={}, accessToken){
    const headers={apikey:ANON_KEY,'content-type':'application/json'};
    if(accessToken)headers.authorization='Bearer '+accessToken;
    const response=await fetch(SUPABASE_URL+path,{...options,headers,cache:'no-store',signal:AbortSignal.timeout(12000)});
    const result=await response.json().catch(()=>null);
    if(!response.ok){const error=new Error(result?.msg||result?.message||('HTTP '+response.status));error.status=response.status;throw error}
    return result;
}
async function refreshSession(){
    if(refreshInFlight)return refreshInFlight;
    const current=session;
    if(!current?.refresh_token){saveSession(null);throw new Error('Session expired. Dobara login karein.')}
    refreshInFlight=(async()=>{
        try{
            const updated=await send('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:current.refresh_token})});
            if(session!==current)throw new Error('Login state changed');
            if(!updated?.access_token)throw new Error('Refresh response was incomplete');
            saveSession(updated);
            return updated;
        }catch(error){
            if(session===current && [400,401,403].includes(error.status)){saveSession(null);$('loginError').textContent='Session expired. Dobara login karein.'}
            throw error;
        }
    })();
    try{return await refreshInFlight}finally{refreshInFlight=null}
}
async function readSnapshot(){
    if(session?.expires_at && session.expires_at <= Date.now()/1000+60)await refreshSession();
    const endpoint='/rest/v1/cloud_scanner_latest?select=revision,generated_at,published_at,payload&singleton_id=eq.1&limit=1';
    const token=session?.access_token;
    if(!token)throw new Error('Login required');
    let activeToken=token;
    let result;
    try{result=await send(endpoint,{},activeToken)}
    catch(error){
        if(error.status!==401||session?.access_token!==activeToken)throw error;
        activeToken=(await refreshSession()).access_token;
        result=await send(endpoint,{},activeToken);
    }
    if(session?.access_token!==activeToken)throw new Error('Login state changed');
    return result;
}
async function login(){
    const button=$('loginButton');
    button.disabled=true;
    try{
        $('loginError').textContent='';
        const data=await send('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('email').value.trim(),password:$('password').value})});
        if(!data?.access_token)throw new Error('Login response was incomplete');
        $('password').value='';
        saveSession(data);
        await load();
    }catch(error){$('loginError').textContent='Login failed: '+error.message}
    finally{button.disabled=false}
}
function n(v,d=2){const x=Number(v);return Number.isFinite(x)?x.toFixed(d):'—'}
function compact(v){const x=Number(v);return v!==null&&v!==undefined&&Number.isFinite(x)?new Intl.NumberFormat('en-PK',{notation:'compact',maximumFractionDigits:1}).format(x):'—'}
function historyLines(rows,metric){const list=Array.isArray(rows)?rows.slice(0,10):[];if(!list.length)return '<div class="session-empty">10-session evidence available nahi.</div>';return list.map(x=>{const value=metric==='close'?'Rs '+n(x.close):compact(x[metric]);const change=metric==='close'&&x.changePercent!==null&&x.changePercent!==undefined?n(x.changePercent)+'%':'';return '<div class="session-line"><span>'+esc(x.date)+'</span><b>'+esc(value)+'</b><span class="'+(Number(x.changePercent)<0?'reject':'buy')+'">'+esc(change)+'</span></div>'}).join('')}
function popover(label,value,rows,metric){return '<details class="evidence-popover"><summary aria-label="'+esc(label)+' ki last 10 sessions">'+esc(value)+'</summary><div class="session-panel"><b>'+esc(label)+' — Last 10 Sessions</b>'+historyLines(rows,metric)+'</div></details>'}
function card(r,type,evidence,marketDate){const cls=type==='ready'?'buy':type==='watch'?'watch':'';const label=type==='ready'?'BUY AUTHORIZED':type==='watch'?'WATCH — NO BUY':'RANKED ONLY';const rows=evidence?.[String(r.symbol||'').toUpperCase()]||[];const latest=rows.find(item=>item.date===marketDate)||{};return '<article class="card"><div class="row"><span class="symbol '+cls+'">'+esc(r.symbol)+'</span><span class="pill">'+esc(label)+'</span></div><div class="row"><span>Last Close</span><b>'+popover('Last Close','Rs '+n(r.price??r.close),rows,'close')+'</b></div><div class="row"><span>Day</span><b class="'+(Number(r.dayChangePercent)<0?'reject':'buy')+'">'+n(r.dayChangePercent)+'%</b></div><div class="row"><span>Volume</span><b>'+popover('Volume',compact(latest.volume??r.dailyVolume),rows,'volume')+'</b></div><div class="row"><span>Trades</span><b>'+popover('Trades',compact(latest.trades),rows,'trades')+'</b></div><div class="row"><span>Score</span><b>'+n(r.scannerScore,0)+'</b></div><div class="row"><span>Stop / T1</span><b>'+n(r.stopLoss)+' / '+n(r.target1)+'</b></div><div class="row"><span>Volume Ratio</span><b>'+n(r.volumeRatio)+'</b></div><p class="reason">'+esc(r.reason||r.intradayQualityReason||'Evidence available in full snapshot.')+'</p></article>'}
function renderRows(id,rows,type,limit,evidence,marketDate){const list=Array.isArray(rows)?rows.slice(0,limit):[];$(id).innerHTML=list.length?list.map(r=>card(r,type,evidence,marketDate)).join(''):'<div class="empty">Is category mein abhi koi candidate nahi.</div>'}
async function load(){
    if(!session?.access_token || loading)return;
    loading=true;
    $('refresh').disabled=true;
    try{
        const rows=await readSnapshot();
        if(!session?.access_token)return;
        if(!rows?.length)throw new Error('Abhi cloud snapshot publish nahi hua.');
        const record=rows[0], s=record.payload;
        if(!s || typeof s!=='object')throw new Error('Cloud snapshot invalid hai.');
        const generatedAt=Date.parse(s.generatedAt||record.generated_at);
        const age=(Date.now()-generatedAt)/1000;
        const readiness=String(s.marketState?.readiness||'UNKNOWN');
        const stale=!Number.isFinite(age)||age< -60||age>STALE_SECONDS;
        const incomplete=!s.marketDate||readiness==='PARTIAL'||readiness==='UNKNOWN';
        const buyBlocked=stale||incomplete;
        $('freshness').className='banner '+(buyBlocked?'stale':'fresh');
        $('freshness').textContent=stale?'STALE SNAPSHOT — BUY PERMISSION BLOCKED. Fresh scan ka intezar karein.':
            incomplete?'PARTIAL SNAPSHOT — BUY PERMISSION BLOCKED. Historical ya market evidence incomplete hai.':
                'FRESH GOVERNED SNAPSHOT — phir bhi sirf Entry Ready ko execution candidate samjhein.';
        $('marketDate').textContent='Market: '+(s.marketDate||'—')+' | '+readiness;
        const published=Date.parse(record.published_at) || generatedAt;
        $('generated').textContent='Published: '+new Date(published).toLocaleString('en-PK',{timeZone:'Asia/Karachi'})+
            ' PKT | Cloud revision '+record.revision;
        $('readyCount').textContent=buyBlocked?0:(s.marketState?.executableBuyCount??0);
        $('watchCount').textContent=s.marketState?.priorityWatchCount??0;
        $('rejectCount').textContent=s.marketState?.rejectedCount??0;
        const openCards=[...document.querySelectorAll('details[open]')].map(item=>[item.closest('.grid')?.id,
            item.closest('.card')?.querySelector('.symbol')?.textContent,item.querySelector('summary')?.getAttribute('aria-label')]);
        const evidence=s.sessionEvidence||{};
        renderRows('ready',buyBlocked?[]:s.entryReady,'ready',20,evidence,s.marketDate);
        renderRows('watch',s.priorityWatch,'watch',20,evidence,s.marketDate);
        renderRows('ranked',s.ranked,'ranked',20,evidence,s.marketDate);
        for(const detail of document.querySelectorAll('.grid details')){
            const key=[detail.closest('.grid')?.id,detail.closest('.card')?.querySelector('.symbol')?.textContent,
                detail.querySelector('summary')?.getAttribute('aria-label')];
            if(openCards.some(saved=>saved.every((value,index)=>value===key[index])))detail.open=true;
        }
    }catch(error){
        clearActive();
        $('freshness').className='banner stale';
        $('freshness').textContent='Cloud data unavailable — BUY PERMISSION BLOCKED: '+error.message;
    }finally{loading=false;$('refresh').disabled=false}
}
$('loginButton').onclick=login;
$('refresh').onclick=load;
$('logout').onclick=async()=>{
    const accessToken=session?.access_token;
    saveSession(null);
    try{if(accessToken)await send('/auth/v1/logout',{method:'POST'},accessToken)}catch{}
};
setMode(Boolean(session?.access_token));
load();
window.addEventListener('online',load);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
setInterval(()=>{if(!document.hidden)load()},60000);
</script></body></html>`;

Deno.serve(() => {
  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const body = html
    .replace("__SUPABASE_URL__", JSON.stringify(url))
    .replace("__ANON_KEY__", JSON.stringify(anon));
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; connect-src " + url + "; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff"
    }
  });
});
