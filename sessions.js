(() => {
  'use strict';
  const key='studio210_sessions_v1';
  const sample={id:'example',name:'Evening BJJ class',stages:[{name:'Warm-up',work:'10:00',rest:'00:00',count:1},{name:'Technique drilling',work:'05:00',rest:'00:00',count:4},{name:'Positional sparring',work:'03:00',rest:'00:00',count:5},{name:'Free rolling',work:'05:00',rest:'00:50',count:7},{name:'Cool-down',work:'05:00',rest:'00:00',count:1}]};
  const ms=s=>{if(typeof s!=='string'||!/^\d{1,3}:[0-5]\d$/.test(s))return NaN;const [m,x]=s.split(':').map(Number);return (m*60+x)*1000;};
  function name(s){if(typeof s!=='string'||!s.trim()||s.trim().length>48)throw Error('Names must contain 1–48 characters.');return s.trim();}
  function validate(p){if(!p||!Array.isArray(p.stages)||p.stages.length<1||p.stages.length>20)throw Error('Use 1–20 training phases.');return {name:name(p.name),stages:p.stages.map(s=>{if(!s||!(ms(s.work)>=1000)||!(ms(s.rest)>=0)||!Number.isInteger(s.count)||s.count<1||s.count>99)throw Error('Each phase needs valid MM:SS times and 1–99 rounds.');return {name:name(s.name),work:s.work,rest:s.rest,count:s.count};})};}
  let items=[sample];try{const raw=JSON.parse(localStorage.getItem(key));if(Array.isArray(raw)&&raw.length<=30){const ids=new Set();const clean=raw.map(p=>{if(typeof p.id!=='string'||!p.id||p.id.length>80||ids.has(p.id))throw Error('Invalid ID');ids.add(p.id);return {id:p.id,...validate(p)};});items=clean;}}catch{}
  const copy=x=>JSON.parse(JSON.stringify(x));
  function mutate(action,value){let next;if(action==='session-delete'){if(!items.some(p=>p.id===value))throw Error('Session not found');next=items.filter(p=>p.id!==value);}else{const p=validate(value);if(action==='session-add'){if(items.length>=30)throw Error('Maximum 30 sessions');const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');next=[...items,{id,...p}];}else if(action==='session-edit'){if(!items.some(p=>p.id===value.id))throw Error('Session not found');next=items.map(x=>x.id===value.id?{id:x.id,...p}:x);}else throw Error('Unknown session action');}localStorage.setItem(key,JSON.stringify(next));items=next;}
  const duration=p=>p.stages.reduce((n,s)=>n+ms(s.work)*s.count+ms(s.rest)*(s.count-1),0);
  window.StudioSessions=Object.freeze({list:()=>copy(items),validate,mutate,duration,ms});
})();
