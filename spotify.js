/* Optional Spotify Web API integration. No client secret is needed. */
(() => {
  'use strict';
  const CLIENT_ID = '537e913ecc1544ea90d399a35cea6df3';
  const REDIRECT_URI = 'https://zainmalik-07.github.io/studio-two-ten/';
  const SCOPE = 'user-read-currently-playing';
  const KEY = 'studio210.spotify.v1';
  const AUTH = KEY + '.auth';
  const $ = id => document.getElementById(id);
  let tokens = null, timeout, generation = 0, snapshot = null;
  const ready = () => /^[a-f0-9]{32}$/i.test(CLIENT_ID);
  const status = message => { $('spotify-status').textContent = message; };
  const encode = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const random = () => encode(crypto.getRandomValues(new Uint8Array(64)));
  function buttons() {
    $('spotify-connect').hidden = !!tokens;
    $('spotify-disconnect').hidden = !tokens;
    $('spotify-connect').disabled = !ready();
  }
  function hide() { snapshot = null; $('spotify-now-playing').hidden = true; $('spotify-artwork').removeAttribute('src'); }
  function disconnect(message = 'Spotify disconnected') {
    generation++; clearTimeout(timeout); tokens = null;
    try { localStorage.removeItem(KEY); sessionStorage.removeItem(AUTH); } catch {}
    hide(); buttons(); status(message);
  }
  async function connect() {
    if (!ready()) return;
    try {
      const verifier = random(), state = random();
      const challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
      sessionStorage.setItem(AUTH,JSON.stringify({verifier,state}));
      location.assign('https://accounts.spotify.com/authorize?' + new URLSearchParams({client_id:CLIENT_ID,response_type:'code',redirect_uri:REDIRECT_URI,scope:SCOPE,state,code_challenge_method:'S256',code_challenge:challenge}));
    } catch { status('Cannot connect: use HTTPS and allow browser storage'); }
  }
  async function tokenRequest(params) {
    const response = await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:CLIENT_ID,...params})});
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error('Token request failed'),{code:data.error});
    return data;
  }
  function save(data) {
    tokens = {accessToken:data.access_token,refreshToken:data.refresh_token || tokens?.refreshToken,expiresAt:Date.now()+data.expires_in*1000,clientId:CLIENT_ID};
    try { localStorage.setItem(KEY,JSON.stringify(tokens)); } catch {}
    buttons();
  }
  async function callback() {
    const url = new URL(location.href), code=url.searchParams.get('code'), error=url.searchParams.get('error');
    if (!code && !error) return;
    const state=url.searchParams.get('state');
    const auth=JSON.parse(sessionStorage.getItem(AUTH)||'null');
    sessionStorage.removeItem(AUTH);
    ['code','state','error','error_description'].forEach(k=>url.searchParams.delete(k));
    history.replaceState(null,'',url);
    if (error || !auth || !state || state!==auth.state) throw new Error('Authorisation cancelled or invalid state');
    const g=generation;
    const data=await tokenRequest({grant_type:'authorization_code',code,redirect_uri:REDIRECT_URI,code_verifier:auth.verifier});
    if(g===generation) save(data);
  }
  async function refresh(g) {
    if(!tokens?.refreshToken) { disconnect('Reconnect Spotify'); return null; }
    try {
      const data=await tokenRequest({grant_type:'refresh_token',refresh_token:tokens.refreshToken});
      if(g!==generation) return null;
      save(data); return tokens.accessToken;
    } catch(e) { if(g===generation && e.code==='invalid_grant') { disconnect('Spotify authorisation expired; reconnect'); return null; } throw e; }
  }
  async function current(g) {
    let access=tokens?.accessToken;
    if(tokens && Date.now()>=tokens.expiresAt-60000) access=await refresh(g);
    for(let attempt=0;attempt<2;attempt++) {
      if(!access || g!==generation) return null;
      const res=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+access},cache:'no-store'});
      if(res.status===204) return null;
      if(res.status===401 && attempt===0) { access=await refresh(g); continue; }
      if(res.status===401) { disconnect('Reconnect Spotify'); return null; }
      if(res.status===429) throw Object.assign(new Error('Rate limited'),{delay:Math.max(5000,(Number(res.headers.get('Retry-After'))||30)*1000)});
      if(res.status===403) throw Object.assign(new Error('Check Spotify app access and account permissions'),{delay:60000});
      if(!res.ok) throw new Error('Spotify API error '+res.status);
      return res.json();
    }
  }
  function render(data) {
    if(!data?.item || data.currently_playing_type==='ad') { hide(); return; }
    const track=data.item, image=track.album?.images?.[0]?.url || track.images?.[0]?.url;
    $('spotify-track').textContent=track.name || 'Unknown track';
    $('spotify-artist').textContent=track.artists?.map(a=>a.name).join(', ') || track.show?.name || '';
    $('spotify-playback').textContent=data.is_playing?'NOW PLAYING':'PAUSED';
    const link=track.external_urls?.spotify || 'https://open.spotify.com/';
    $('spotify-track-link').href=link; $('spotify-title-link').href=link;
    const artwork=$('spotify-artwork'); artwork.hidden=!image;
    if(image) { if(artwork.getAttribute('src')!==image) artwork.src=image; } else artwork.removeAttribute('src');
    snapshot={progress:data.progress_ms||0,duration:track.duration_ms||0,playing:data.is_playing,at:performance.now()};
    $('spotify-now-playing').hidden=false; progress();
  }
  function progress() {
    if(!snapshot) return;
    const p=snapshot.progress+(snapshot.playing?performance.now()-snapshot.at:0);
    $('spotify-progress').style.width=(snapshot.duration?Math.min(100,Math.max(0,p/snapshot.duration*100)):0)+'%';
  }
  async function poll() {
    const g=generation; let delay=5000;
    try { const data=await current(g); if(g!==generation) return; render(data); status(data?.item?'Spotify connected':'Connected · no active playback'); }
    catch(e) { if(g!==generation) return; hide(); status(e.delay===60000?e.message:'Spotify unavailable · retrying'); delay=e.delay||30000; }
    if(tokens && g===generation) timeout=setTimeout(poll,delay);
  }
  async function init() {
    $('spotify-connect').onclick=connect;
    $('spotify-disconnect').onclick=()=>disconnect();
    if(!ready()) { buttons(); status('Set Client ID in spotify.js to enable'); return; }
    try { tokens=JSON.parse(localStorage.getItem(KEY)||'null'); if(tokens?.clientId!==CLIENT_ID) tokens=null; } catch { tokens=null; }
    buttons();
    try { await callback(); } catch { status('Spotify login unsuccessful · reconnect'); }
    if(tokens) poll();
    setInterval(progress,500);
  }
  init();
})();
