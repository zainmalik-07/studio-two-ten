(() => {
  'use strict';
  const key='studio210_presets_v1';
  const defaults=[['Standard rolling','05:00','01:00',0],['Competition training','06:00','01:00',5],['Positional sparring','02:00','00:30',8],['Open mat','06:00','01:00',0],['Technique drilling','03:00','00:15',6],['Shark tank','01:00','00:00',10],['MMA rounds','05:00','01:00',3],['Boxing rounds','03:00','01:00',12],['Fitness intervals','00:40','00:20',10]].map(([name,work,rest,count],i)=>({id:'builtin-'+i,name,work,rest,count}));
  const validTime=(s,zero)=>typeof s==='string'&&/^\d{1,3}:[0-5]\d$/.test(s)&&(zero||s.split(':').some(x=>Number(x)>0));
  function validate(p){if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.trim().length>48||!validTime(p.work,false)||!validTime(p.rest,true)||!Number.isInteger(p.count)||p.count<0||p.count>999)throw Error('Enter a name (1–48 characters), valid MM:SS times and 0–999 rounds.');return {name:p.name.trim(),work:p.work,rest:p.rest,count:p.count};}
  let items=defaults.map(p=>({...p}));
  try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved)&&saved.length<=50){const ids=new Set();items=saved.map(p=>{if(typeof p.id!=='string'||!p.id||p.id.length>80||ids.has(p.id))throw Error('Invalid ID');ids.add(p.id);return {id:p.id,...validate(p)};});}}catch{}
  function commit(next){localStorage.setItem(key,JSON.stringify(next));items=next;}
  const list=()=>items.map(p=>({...p}));
  function mutate(action,value){if(action==='preset-restore'){commit(defaults.map(p=>({...p})));return;}if(action==='preset-delete'){if(!items.some(p=>p.id===value))throw Error('Preset not found');commit(items.filter(p=>p.id!==value));return;}const p=validate(value);if(action==='preset-add'){if(items.length>=50)throw Error('Maximum 50 presets');const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');commit([...items,{id,...p}]);}else if(action==='preset-edit'){if(!items.some(p=>p.id===value.id))throw Error('Preset not found');commit(items.map(old=>old.id===value.id?{id:old.id,...p}:old));}else throw Error('Unknown preset action');}
  window.StudioPresets=Object.freeze({list,mutate});
})();
