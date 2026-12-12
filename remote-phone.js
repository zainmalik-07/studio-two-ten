(() => {
  'use strict';
  const $=id=>document.getElementById(id), R=window.StudioRemote, params=new URLSearchParams(location.hash.slice(1));
  const id=params.get('id'),key=params.get('key');
  let presetUI, presetWait, sessionUI;
  let peer,conn,epoch=0,snapshot=null,received=0,pending=null,dirty=false,audioDirty=false;
  const status=s=>{$('phone-status').textContent=s;};
  const pad=n=>String(n).padStart(2,'0');
  function controls(){
    const usable=!!snapshot&&!!conn?.open&&performance.now()-received<2500&&!pending;
    const locked=!usable||snapshot.busy||(snapshot.started&&!snapshot.done);
    $('phone-start').disabled=!usable||snapshot.busy;$('phone-start').textContent=snapshot?.running?'PAUSE':snapshot?.started&&!snapshot.done?'RESUME':'START';
    $('phone-reset').disabled=!usable||snapshot.busy;$('phone-skip').disabled=!usable||snapshot.busy||!snapshot.started||snapshot.done;
    $('phone-skip').textContent = snapshot?.className ? 'SKIP INTERVAL' : 'SKIP';
    const canChangePhase = !!snapshot?.className && snapshot.started && !snapshot.done &&
      Number.isInteger(snapshot.intervalId);
    $('phone-phase-controls').hidden = !canChangePhase;
    for (const action of ['extend', 'shorten', 'skip']) {
      $('phone-phase-' + action).disabled = !canChangePhase || !usable || snapshot.busy;
    }
    for(const k of ['work','rest','count','apply'])$('phone-'+k).disabled=locked||!!snapshot?.className;
    for(const k of ['sound','volume','audio'])$('phone-'+k).disabled=!usable||snapshot.busy;
    $('phone-test').disabled=!usable||snapshot.busy||snapshot.running;
    presetUI?.sync(snapshot?.presets,locked);sessionUI?.sync(snapshot?.sessions,locked,snapshot?.className,snapshot?.presets);
  }
  function show(s){snapshot=s;received=performance.now();if(!dirty){$('phone-work').value=s.work;$('phone-rest').value=s.rest;$('phone-count').value=s.count;}if(!audioDirty){$('phone-sound').checked=s.sound;$('phone-volume').value=s.volume;}controls();}
  function close(message){if(presetWait){presetWait.reject(Error(message));presetWait=null;}epoch++;const p=peer,c=conn;peer=conn=null;snapshot=null;pending=null;dirty=audioDirty=false;try{c?.close();p?.destroy();}catch{}status(message);$('reconnect').disabled=false;controls();}
  async function connect(){
    close('Connecting…');const current=epoch;$('reconnect').disabled=true;
    if(!id||!id.startsWith('studio210-')||!R.valid(id.slice(10))||!R.valid(key)){close('Invalid pairing link. Enable remote on the TV and open its link.');return;}
    try{const Peer=await R.load();if(current!==epoch)return;peer=new Peer();
      peer.on('open',()=>{if(current!==epoch)return;const c=conn=peer.connect(id,{reliable:true,serialization:'json'});
        c.on('open',()=>{if(current===epoch)c.send({type:'hello',key});});
        c.on('data',m=>{if(current!==epoch||!m?.state)return;if(m.type==='state'||m.type==='ack'){
          if(m.type==='ack'&&pending?.id===m.id){if(!m.error){if(pending.name==='configure'||pending.name==='preset-apply')dirty=false;if(pending.name==='audio')audioDirty=false;}if(presetWait){m.error?presetWait.reject(Error(m.error)):presetWait.resolve();presetWait=null;}pending=null;status(m.error||'Connected to TV');}
          else if(!snapshot)status('Connected to TV');show(m.state);$('reconnect').disabled=false;
        }});
        c.on('close',()=>{if(current===epoch)close('Disconnected. Reconnect or get a new TV link.');});
        c.on('error',()=>{if(current===epoch)close('Connection failed. Check Wi-Fi and reconnect.');});
      });
      peer.on('error',()=>{if(current===epoch)close('Unable to connect. Check Wi-Fi or pairing link.');});
      setTimeout(()=>{if(current===epoch&&!snapshot)close('Pairing timed out. Is the TV remote enabled?');},15000);
    }catch(e){if(current===epoch)close(e.message);}
  }
  function command(name,value){if(!snapshot||!conn?.open||pending||performance.now()-received>=2500)return;const cmd=R.random();pending={id:cmd,name,time:performance.now()};controls();try{conn.send({type:'command',id:cmd,name,value});}catch{close('Connection lost. Reconnect.');}}
  $('reconnect').onclick=connect;$('phone-start').onclick=()=>command(snapshot.running?'pause':'start');$('phone-skip').onclick=()=>command('skip');$('phone-reset').onclick=()=>{if(confirm('Reset the TV timer?'))command('reset');};
  for (const action of ['extend', 'shorten', 'skip']) {
    $('phone-phase-' + action).onclick = () => command('phase-' + action, snapshot?.intervalId);
  }
  for(const k of ['work','rest','count'])$('phone-'+k).oninput=()=>dirty=true;
  for(const k of ['sound','volume'])$('phone-'+k).oninput=()=>audioDirty=true;
  $('phone-apply').onclick=()=>command('configure',{work:$('phone-work').value.trim(),rest:$('phone-rest').value.trim(),count:$('phone-count').value.trim()===''?null:Number($('phone-count').value)});
  $('phone-audio').onclick=()=>command('audio',{sound:$('phone-sound').checked,volume:Number($('phone-volume').value)});$('phone-test').onclick=()=>command('test');
  function frame(){if(snapshot){const age=performance.now()-received;if(age>6000){close('TV not responding. Reconnect.');}else{if(pending&&performance.now()-pending.time>5000){if(presetWait){presetWait.reject(Error('Command not confirmed. Check TV.'));presetWait=null;}pending=null;status('Command not confirmed. Check TV before retrying.');}const s=Math.ceil(Math.max(0,snapshot.left-(snapshot.running?age:0))/1000);$('remote-clock').textContent=pad(Math.floor(s/60))+':'+pad(s%60);$('remote-phase').textContent=snapshot.done?'COMPLETE':snapshot.started&&!snapshot.running?'PAUSED · '+snapshot.phase:snapshot.phase;$('remote-phase').style.color=snapshot.phase==='REST'?'#ef8585':'#b7efbd';$('remote-class-stage').hidden=!snapshot.className;$('remote-class-stage').textContent=snapshot.className?`${snapshot.className} · PHASE ${snapshot.stageIndex+1}/${snapshot.stageCount} · ${snapshot.stageName}`:'';$('remote-round').textContent=snapshot.phase==='REST'?'NEXT ROUND '+pad(snapshot.round+1):'ROUND '+pad(snapshot.round)+' / '+(Number(snapshot.stageRounds??snapshot.count)?pad(snapshot.stageRounds??snapshot.count):'∞');controls();}}else{$('remote-class-stage').hidden=true;$('remote-clock').textContent='--:--';$('remote-phase').textContent='STANDBY';$('remote-round').textContent='WAITING FOR TV';}requestAnimationFrame(frame);}
  presetUI=window.mountPresetUI({prefix:'phone-',command:(name,value)=>new Promise((resolve,reject)=>{if(!snapshot||!conn?.open||pending||performance.now()-received>=2500){reject(Error('TV not available'));return;}presetWait={resolve,reject};command(name,value);}),readFields:()=>({work:$('phone-work').value.trim(),rest:$('phone-rest').value.trim(),count:$('phone-count').value.trim()===''?null:Number($('phone-count').value)})});
  sessionUI=window.mountSessionUI({prefix:'phone-',command:(name,value)=>new Promise((resolve,reject)=>{if(!snapshot||!conn?.open||pending||performance.now()-received>=2500){reject(Error('TV not available'));return;}presetWait={resolve,reject};command(name,value);})});
  requestAnimationFrame(frame);connect();
})();
