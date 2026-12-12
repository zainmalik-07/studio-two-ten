'use strict';
const $=id=>document.getElementById(id), app=$('app');
const defaults={work:'05:00',rest:'01:00',count:'6',volume:'65',sound:true,voice:false};
try{const saved=JSON.parse(localStorage.getItem('studio210')||'{}');for(const k of Object.keys(defaults)){const v=saved[k]??defaults[k];if(k==='sound'||k==='voice')$(k).checked=Boolean(v);else $(k).value=v;}}catch{}
function save(){try{localStorage.setItem('studio210',JSON.stringify({work:$('work').value,rest:$('rest').value,count:$('count').value,volume:$('volume').value,sound:$('sound').checked,voice:$('voice').checked}));}catch{}}
function parse(value){const m=value.trim().match(/^(\d{1,3}):([0-5]\d)$/);return m?(Number(m[1])*60+Number(m[2]))*1000:NaN;}
function config(){const work=parse($('work').value),rest=parse($('rest').value),count=Number($('count').value);if(!Number.isFinite(work)||work<1000||!Number.isFinite(rest)||$('count').value.trim()===''||!Number.isInteger(count)||count<0||count>999)return null;return {work,rest,count};}
let settings=config()||{work:300000,rest:60000,count:6},phase='ROLLING',round=1,left=settings.work,total=left,deadline=0,running=false,started=false,done=false,raf=0,lastSecond=Infinity,wake=null,ctx,master,active=new Set(),audioError=false;
let classPlan=null, stageIndex=0, intervalId=0;
const speech = window.speechSynthesis;
const voiceAvailable = Boolean(speech && window.SpeechSynthesisUtterance);
let announcementPending = false;
let announcementTimer;
let currentAnnouncement;

const phaseAdjustment = 30000;
const maxIntervalTime = (999 * 60 + 59) * 1000;
function stageSettings(){const p=classPlan.stages[stageIndex];return {work:parse(p.work),rest:parse(p.rest),count:p.count};}
const pad=n=>String(n).padStart(2,'0');
async function unlock(){try{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-5;limiter.ratio.value=12;limiter.attack.value=.003;master.connect(limiter);limiter.connect(ctx.destination);}updateVolume();await ctx.resume();audioError=false;}catch{audioError=true;}}
function updateVolume() {
  const volume = Number($('volume').value);
  const sound = $('sound').checked;
  $('level').value = volume + '%';
  if (master) master.gain.value = sound ? volume / 100 * .68 : 0;
  if (!sound || !volume) {
    announcementPending = false;
    stopAnnouncement();
  }
}
function silence(){stopAnnouncement();for(const o of active){try{o.stop()}catch{}}active.clear();}
const curve=Float32Array.from({length:2048},(_,i)=>Math.tanh((i/2047*2-1)*4.5)/Math.tanh(4.5));
function buzz(t,d,f){const g=ctx.createGain(),filter=ctx.createBiquadFilter(),shaper=ctx.createWaveShaper();filter.type='lowpass';filter.frequency.value=5200;filter.Q.value=.8;shaper.curve=curve;shaper.oversample='4x';filter.connect(shaper);shaper.connect(g);g.connect(master);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.9,t+.003);g.gain.setValueAtTime(.9,t+d-.008);g.gain.linearRampToValueAtTime(.001,t+d);let remaining=3;for(const [type,harmonic,level] of [['square',1,.7],['sawtooth',1.008,.22],['square',2,.08]]){const o=ctx.createOscillator(),m=ctx.createGain();o.type=type;o.frequency.value=f*harmonic;m.gain.value=level;o.connect(m);m.connect(filter);active.add(o);o.onended=()=>{active.delete(o);o.disconnect();m.disconnect();if(--remaining===0){filter.disconnect();shaper.disconnect();g.disconnect();}};o.start(t);o.stop(t+d+.01);}}
function signal(type, delay = 0) {
  if (!ctx || ctx.state !== 'running' || !$('sound').checked) return 0;
  const t = ctx.currentTime + .015 + delay;
  if (type === 'start') {
    for (let i = 0; i < 3; i++) buzz(t + i * .2, .13, 1250);
    return delay + .58;
  }
  if (type === 'end') {
    buzz(t, 2, 780);
    return delay + 2.03;
  }
  buzz(t, .17, 950);
  return delay + .2;
}

function voiceEnabled() {
  return voiceAvailable && $('voice').checked && $('sound').checked && Number($('volume').value) > 0;
}

function stopAnnouncement() {
  clearTimeout(announcementTimer);
  if (currentAnnouncement) {
    currentAnnouncement = null;
    speech.cancel();
  }
}

function queueAnnouncement(delay) {
  if (!announcementPending || !voiceEnabled()) return;

  announcementTimer = setTimeout(() => {
    if (!running || done || performance.now() >= deadline || !voiceEnabled()) return;
    announcementPending = false;

    const speechLine = new window.SpeechSynthesisUtterance(classPlan.stages[stageIndex].name + ' begins.');
    speechLine.volume = Number($('volume').value) / 100;
    currentAnnouncement = speechLine;
    speechLine.onend = () => {
      if (currentAnnouncement === speechLine) currentAnnouncement = null;
    };
    speechLine.onerror = () => {
      if (currentAnnouncement !== speechLine) return;
      currentAnnouncement = null;
      $('voice-message').textContent = 'Voice playback is unavailable.';
    };
    $('voice-message').textContent = '';
    speech.speak(speechLine);
  }, Math.ceil(delay * 1000));
}
async function keepAwake(){try{if(!wake&&running&&navigator.wakeLock)wake=await navigator.wakeLock.request('screen');}catch{}}
function releaseWake(){if(wake){wake.release().catch(()=>{});wake=null;}}
function render(){const s=Math.ceil(Math.max(0,left)/1000),rest=phase==='REST';app.style.setProperty('--accent',rest?'#ef8585':done?'#aaa':'#b7efbd');$('phase').textContent=done?'COMPLETE':started&&!running?'PAUSED · '+phase:phase;$('clock').textContent=pad(Math.floor(s/60))+':'+pad(s%60);$('class-stage').hidden=!classPlan;$('class-stage').textContent=classPlan?`${classPlan.name} · PHASE ${stageIndex+1}/${classPlan.stages.length} · ${classPlan.stages[stageIndex].name}${stageIndex+1<classPlan.stages.length?' · NEXT: '+classPlan.stages[stageIndex+1].name:''}`:'';$('round').textContent=rest?'NEXT ROUND '+pad(round+1):'ROUND '+pad(round)+' / '+(settings.count?pad(settings.count):'∞');$('bar').style.width=(total?100*Math.max(0,left)/total:0)+'%';const t=10-left/1000;$('warning').style.opacity=rest&&left<=10000&&left>0?(matchMedia('(prefers-reduced-motion: reduce)').matches?1:.12+.88*(.5+.5*Math.cos(2*Math.PI*(.35*t+.055*t*t)))):0;$('start').textContent=done?'NEW SESSION':running?'PAUSE':started?'RESUME':'START';$('status').textContent=(done?'SESSION COMPLETE':running?'SESSION ACTIVE':started?'PAUSED':'SYSTEM READY')+(audioError?' · AUDIO UNAVAILABLE':'');$('skip').disabled=!started||done;$('skip').textContent=classPlan?'SKIP INTERVAL':'SKIP';
  $('phase-controls').hidden=!classPlan||!started||done;$('test').disabled=running;$('demo').disabled=running||!!classPlan;for(const k of ['work','rest','count'])$(k).disabled=!!classPlan||(started&&!done);}
function stop(){running=false;cancelAnimationFrame(raf);releaseWake();}
function reset(){intervalId++;announcementPending=false;stop();silence();stageIndex=0;settings=classPlan?stageSettings():(config()||settings);phase='ROLLING';round=1;left=total=settings.work;started=false;done=false;lastSecond=Infinity;render();}
function advanceStage(base, audible, startDelay) {
  announcementPending = false;
  if (!classPlan || stageIndex + 1 >= classPlan.stages.length) {
    done = true;
    phase = 'COMPLETE';
    left = 0;
    stop();
    return;
  }

  stageIndex++;
  settings = stageSettings();
  round = 1;
  phase = 'ROLLING';
  left = total = settings.work;
  deadline = base + total;
  lastSecond = Infinity;
  announcementPending = (audible || !running) && voiceEnabled();
  if (audible) queueAnnouncement(signal('start', startDelay));
}

function advance(base, audible) {
  intervalId++;
  announcementPending = false;
  stopAnnouncement();
  if (phase === 'ROLLING') {
    if (audible) {
      silence();
      signal('end');
    }

    if (settings.count && round >= settings.count) {
      advanceStage(base, audible, 2.02);
      return;
    }

    if (settings.rest > 0) {
      phase = 'REST';
      total = settings.rest;
    } else {
      round++;
      total = settings.work;
      if (audible) signal('start', 2.02);
    }
  } else {
    phase = 'ROLLING';
    round++;
    total = settings.work;
    if (audible) {
      silence();
      signal('start');
    }
  }

  left = total;
  deadline = base + total;
  lastSecond = Infinity;
}

function changePhase(action, expectedInterval) {
  const now = performance.now();
  if (running && now >= deadline) update(now);

  if (!classPlan || !started || done || expectedInterval !== intervalId) {
    throw new Error('The class interval has changed. Check the timer and try again.');
  }

  if (action === 'phase-skip') {
    intervalId++;
    silence();
    const playEnd = running && (phase === 'ROLLING' || stageIndex + 1 === classPlan.stages.length);
    if (playEnd) signal('end');
    advanceStage(now, running, playEnd ? 2.02 : 0);
  } else {
    if (running) left = deadline - now;
    const shift = action === 'phase-extend' ? phaseAdjustment : -phaseAdjustment;
    const remaining = Math.min(left + shift, maxIntervalTime);
    if (remaining <= 0) {
      advance(now, running);
    } else {
      total += remaining - left;
      left = remaining;
      if (running) deadline = now + left;
    }
  }

  render();
}

function update(now){while(running&&now>=deadline)advance(deadline,now-deadline<500);if(running){left=Math.max(0,deadline-now);const s=Math.ceil(left/1000);if(phase==='REST'&&s>=1&&s<=3&&s<lastSecond){signal('warning');}lastSecond=s;}render();}
function tick(now){if(!running)return;update(now);if(running)raf=requestAnimationFrame(tick);}
let busy=false;
async function toggle() {
  if (busy) return;
  if (running) {
    update(performance.now());
    stop();
    silence();
    render();
    return;
  }

  if (done) reset();
  if (!started) {
    const nextSettings = classPlan ? stageSettings() : config();
    if (!nextSettings) {
      $('status').textContent = 'ENTER VALID MM:SS TIMES AND ROUND COUNT';
      return;
    }
    settings = nextSettings;
    save();
    left = total = settings.work;
  }

  busy = true;
  try {
    await unlock();
    silence();
    let delay = 0;
    if (!started) {
      started = true;
      announcementPending = !!classPlan && voiceEnabled();
      delay = signal('start');
    }
    running = true;
    deadline = performance.now() + left;
    queueAnnouncement(delay);
    render();
    raf = requestAnimationFrame(tick);
    keepAwake();
  } finally {
    busy = false;
  }
}
$('start').onclick=toggle;$('reset').onclick=()=>{if(!busy)reset()};$('skip').onclick=()=>{if(busy||!started||done)return;silence();advance(performance.now(),running);render();};
for (const name of ['phase-extend', 'phase-shorten', 'phase-skip']) {
  $(name).onclick = async () => {
    try {
      await window.studioTimer.command(name, intervalId);
    } catch (error) {
      $('status').textContent = error.message;
    }
  };
}
$('test').onclick=async()=>{if(busy||running)return;busy=true;try{await unlock();silence();signal('end');render();}finally{busy=false;}};
$('demo').onclick=async()=>{if(busy||running||classPlan)return;const c=config();if(!c){$('status').textContent='ENTER VALID SESSION SETTINGS';return;}reset();busy=true;try{await unlock();settings=c;phase='REST';round=c.count===1?0:1;left=total=10000;started=running=true;lastSecond=Infinity;deadline=performance.now()+left;signal('end');render();raf=requestAnimationFrame(tick);keepAwake();}finally{busy=false;}};
$('voice').disabled = !voiceAvailable;
if (!voiceAvailable) $('voice-message').textContent = 'Voice announcements are unavailable in this browser.';
$('voice').onchange = () => {
  if (!$('voice').checked) {
    announcementPending = false;
    stopAnnouncement();
    $('voice-message').textContent = '';
  }
  save();
};
$('volume').oninput=()=>{updateVolume();save()};$('sound').onchange=()=>{updateVolume();save()};for(const k of ['work','rest','count'])$(k).onchange=()=>{if(config()){save();if(!started||done)reset();}else $('status').textContent='ENTER VALID MM:SS TIMES AND ROUND COUNT';};
async function exitTV(){app.classList.remove('tv');if(document.fullscreenElement)try{await document.exitFullscreen()}catch{}}
$('tv').onclick=async()=>{app.classList.add('tv');try{await app.requestFullscreen()}catch{} };$('exit').onclick=exitTV;document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)app.classList.remove('tv')});document.addEventListener('keydown',ev=>{if(['INPUT','BUTTON','SELECT','TEXTAREA'].includes(ev.target.tagName)||ev.repeat)return;if(ev.code==='Space'){ev.preventDefault();toggle();}if(ev.key==='Escape'&&app.classList.contains('tv'))exitTV();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&running){if(wake?.released)wake=null;keepAwake();}});updateVolume();render();

// Remote bridge: the TV owns all timer and audio state. No Spotify data is exposed.
window.studioTimer = Object.freeze({
  snapshot() { return {sessions:window.StudioSessions.list(),className:classPlan?.name||null,stageName:classPlan?.stages[stageIndex].name||null,stageIndex,intervalId,stageCount:classPlan?.stages.length||0,stageRounds:settings.count,presets:window.StudioPresets.list(),phase, round, left: running ? Math.max(0, deadline-performance.now()) : left, running, started, done, busy, work:$('work').value, rest:$('rest').value, count:$('count').value, volume:Number($('volume').value), sound:$('sound').checked, audioReady:!!ctx && ctx.state==='running'}; },
  async prepareAudio() { await unlock(); return !!ctx && ctx.state==='running'; },
  async command(name, value) {
    if (busy) throw new Error('Timer busy; try again.');
    if (name==='start' || name==='pause') {
      if (name==='start' && !running) {
        if ($('sound').checked && (!ctx || ctx.state!=='running')) throw new Error('Enable audio on the TV first.');
        await toggle();
      } else if (name==='pause' && running) await toggle();
    } else if (name==='reset') reset();
    else if (name==='skip') { if (started&&!done) $('skip').click(); }
    else if (name === 'phase-extend' || name === 'phase-shorten' || name === 'phase-skip') {
      changePhase(name, value);
    } else if (name==='configure') {
      if (started&&!done) throw new Error('Reset the session before changing durations.');
      if (!value || typeof value.work!=='string' || typeof value.rest!=='string' || !Number.isFinite(parse(value.work)) || parse(value.work)<1000 || !Number.isFinite(parse(value.rest)) || !Number.isInteger(value.count) || value.count<0 || value.count>999) throw new Error('Invalid round or rest duration / count.');
      classPlan=null;$('work').value=value.work; $('rest').value=value.rest; $('count').value=String(value.count); save(); reset();
    } else if (typeof name==='string' && name.startsWith('session-')) {
      if(started&&!done)throw Error('Reset before changing class sessions.');
      if(name==='session-load'){const p=window.StudioSessions.list().find(x=>x.id===value);if(!p)throw Error('Session not found');classPlan=p;reset();}
      else if(name==='session-clear'){classPlan=null;reset();}
      else window.StudioSessions.mutate(name,value);
    } else if (typeof name==='string' && name.startsWith('preset-')) {
      if (started&&!done) throw new Error('Reset the session before managing presets.');
      if(name==='preset-apply') {
        const p=window.StudioPresets.list().find(p=>p.id===value);
        if(!p) throw new Error('Preset not found');
        return this.command('configure',{work:p.work,rest:p.rest,count:p.count});
      }
      window.StudioPresets.mutate(name,value);
    } else if (name==='audio') {
      if (!value || typeof value.sound!=='boolean' || !Number.isInteger(value.volume) || value.volume<0 || value.volume>100) throw new Error('Invalid audio settings.');
      $('sound').checked=value.sound; $('volume').value=String(value.volume); updateVolume(); save();
    } else if (name==='test') {
      if(running) throw new Error('Pause before testing.');
      if(!ctx || ctx.state!=='running') throw new Error('Enable audio on the TV first.');
      silence(); signal('end');
    } else throw new Error('Unknown command.');
    return this.snapshot();
  }
});

const presetUI=window.mountPresetUI({prefix:'',command:async(name,value)=>{await window.studioTimer.command(name,value);syncPresets();},readFields:()=>({work:$('work').value.trim(),rest:$('rest').value.trim(),count:$('count').value.trim()===''?null:Number($('count').value)})});
function syncPresets(){const s=window.studioTimer.snapshot();presetUI.sync(s.presets,s.busy||(s.started&&!s.done));}
syncPresets();setInterval(syncPresets,250);

const sessionUI=window.mountSessionUI({prefix:'',command:async(n,v)=>{await window.studioTimer.command(n,v);syncSessions();}});
function syncSessions(){const s=window.studioTimer.snapshot();sessionUI.sync(s.sessions,s.busy||(s.started&&!s.done),s.className,s.presets);}
syncSessions();setInterval(syncSessions,250);
