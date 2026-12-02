(() => {
  'use strict';
  const $=id=>document.getElementById(id), R=window.StudioRemote, T=window.studioTimer;
  let peer, connection, secret, timer, epoch=0, busy=false, enabled=false;
  const status=s=>{$('remote-status').textContent=s;};
  function send(c,data){try{if(c?.open)c.send(data);}catch{}}
  function state(){return T.snapshot();}
  function clearQR(){ $('remote-qr-panel').hidden=true; $('remote-qr').replaceChildren(); }
  function showQR(){
    clearQR();
    if(!$('remote-link').value)return;
    try{window.StudioPairingQR.render($('remote-qr'),$('remote-link').value);$('remote-qr-panel').hidden=false;}
    catch(e){console.warn('QR unavailable; use private pairing link',e);}
  }
  function disable(message='Remote disabled'){
    epoch++;enabled=false;busy=false;clearInterval(timer);const p=peer,c=connection;peer=connection=secret=null;
    try{c?.close();p?.destroy();}catch{};
    clearQR();$('remote-link').value='';$('remote-pairing').hidden=true;$('remote-enable').hidden=false;$('remote-enable').disabled=false;$('remote-disable').hidden=true;status(message);
  }
  async function enable(){
    if(enabled)return;enabled=true;const current=++epoch;$('remote-enable').disabled=true;$('remote-disable').hidden=false;status('Preparing remote…');
    // The local click grants the TV browser audio permission before a phone can start it.
    const audio=await T.prepareAudio();
    try{
      const Peer=await R.load();if(current!==epoch)return;
      secret=R.random();peer=new Peer('studio210-'+R.random());
      const p=peer;
      p.on('open',id=>{
        if(current!==epoch)return;
        const url=new URL('remote.html',location.href);url.hash=new URLSearchParams({id,key:secret}).toString();
        $('remote-link').value=url.href;showQR();$('remote-pairing').hidden=false;$('remote-enable').hidden=true;
        $('remote-share').hidden=!navigator.share;status(audio?'Ready to pair phone':'Ready to pair; TV audio not enabled. Use Test Buzzer on TV.');
      });
      p.on('connection',c=>{
        if(current!==epoch){c.close();return;}
        let authenticated=false,last=0;const timeout=setTimeout(()=>{if(!authenticated)c.close();},8000);
        c.on('data',async m=>{
          if(current!==epoch||!m||typeof m!=='object')return;
          if(!authenticated){
            if(m.type!=='hello'||m.key!==secret||connection){c.close();return;}
            authenticated=true;clearTimeout(timeout);connection=c;clearQR();status('Phone connected');send(c,{type:'state',state:state()});return;
          }
          if(connection!==c||m.type!=='command'||typeof m.id!=='string'||m.id.length>80)return;
          if(busy||Date.now()-last<150){send(c,{type:'ack',id:m.id,error:'Please wait before sending another command.',state:state()});return;}
          last=Date.now();busy=true;
          try{await T.command(m.name,m.value);send(c,{type:'ack',id:m.id,state:state()});}
          catch(e){send(c,{type:'ack',id:m.id,error:e.message,state:state()});}
          finally{if(current===epoch)busy=false;}
        });
        c.on('close',()=>{clearTimeout(timeout);if(connection===c){connection=null;showQR();status('Phone disconnected — pairing link still available');}});
        c.on('error',()=>{try{c.close();}catch{}});
      });
      p.on('error',e=>{if(current===epoch&&!connection)disable('Remote unavailable: '+(e.type||'connection error')+'. Try again.');});
      p.on('disconnected',()=>{if(current===epoch){status('Signalling disconnected; existing link may still work');try{p.reconnect();}catch{}}});
      timer=setInterval(()=>{if(connection)send(connection,{type:'state',state:state()});},500);
      setTimeout(()=>{if(current===epoch&&!p.open&&!connection)disable('Pairing timed out. Try again.');},15000);
    }catch(e){if(current===epoch)disable(e.message);}
  }
  $('remote-enable').onclick=enable;$('remote-disable').onclick=()=>disable();
  $('remote-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('remote-link').value);status('Pairing link copied');}catch{$('remote-link').select();status('Copy the selected link manually');}};
  $('remote-share').onclick=async()=>{try{await navigator.share({title:'Studio Two Ten remote',url:$('remote-link').value});}catch{}};
  window.addEventListener('pagehide',()=>disable());
})();
