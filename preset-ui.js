(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  window.mountPresetUI=({prefix,command,readFields})=>{
    const root=$(prefix+'preset-panel'), select=$(prefix+'preset-select'), name=$(prefix+'preset-name'), message=$(prefix+'preset-message');
    let items=[],last='',locked=true,working=false;
    const selected=()=>items.find(p=>p.id===select.value);
    function controls(){for(const b of root.querySelectorAll('button,input,select'))b.disabled=locked||working;for(const action of ['apply','edit','delete'])$(prefix+'preset-'+action).disabled=locked||working||!selected();}
    function sync(data,disabled){items=Array.isArray(data)?data:[];locked=disabled;const signature=JSON.stringify(items);if(signature!==last){const id=select.value;select.replaceChildren(new Option('Choose a training preset',''));for(const p of items)select.add(new Option(`${p.name} · ${p.work} / ${p.rest} · ${p.count||'∞'} rounds`,p.id));if(items.some(p=>p.id===id))select.value=id;last=signature;}controls();}
    select.onchange=()=>{name.value=selected()?.name||'';controls();};
    async function run(action,value){if(locked||working)return;working=true;controls();try{await command(action,value);message.textContent=action==='preset-apply'?'Preset applied to timer.':'Preset library updated.';}catch(e){message.textContent=e.message;}finally{working=false;controls();}}
    $(prefix+'preset-apply').onclick=()=>run('preset-apply',select.value);
    $(prefix+'preset-add').onclick=()=>run('preset-add',{name:name.value,...readFields()});
    $(prefix+'preset-edit').onclick=()=>run('preset-edit',{id:select.value,name:name.value,...readFields()});
    $(prefix+'preset-delete').onclick=()=>{if(selected()&&confirm('Delete '+selected().name+'?'))run('preset-delete',select.value);};
    $(prefix+'preset-restore').onclick=()=>{if(confirm('Restore defaults? This replaces the entire preset library, including custom presets.'))run('preset-restore');};
    controls();return {sync};
  };
})();
