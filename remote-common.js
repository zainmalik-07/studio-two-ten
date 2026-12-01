/* Optional peer-to-peer transport, loaded only when remote control is used. */
window.StudioRemote = (() => {
  let loading;
  function load() {
    if(window.Peer) return Promise.resolve(window.Peer);
    if(!loading) loading=new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
      s.referrerPolicy='no-referrer';
      const timeout=setTimeout(()=>{s.remove();reject(new Error('Connection library timed out'));},12000);
      s.onload=()=>{clearTimeout(timeout);window.Peer?resolve(window.Peer):reject(new Error('Connection library unavailable'));};
      s.onerror=()=>{clearTimeout(timeout);s.remove();reject(new Error('Connection library unavailable'));};
      document.head.append(s);
    }).catch(e=>{loading=null;throw e;});
    return loading;
  }
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
  const valid=s=>typeof s==='string'&&/^[a-f0-9]{48}$/.test(s);
  return Object.freeze({load,random,valid});
})();
