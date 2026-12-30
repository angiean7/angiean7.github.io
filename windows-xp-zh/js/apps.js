'use strict';
(() => {
const { $, $$, esc, icon, state, register, createWindow, menubar, status, persist, notify, fileName, t ,locale}=XP;
const drafts=()=>state.drafts||(state.drafts={});
function keepDraft(id,type,content,name,fileId=null){drafts()[id]={type,content,name,fileId,modified:XP.nowMs()};XP.schedulePersist();}
register('notepad',(fileId,blank=false,externalFile=null,recoveryId=null)=>{
  if(recoveryId){const existing=[...XP.windows.values()].find(win=>win.draftId===recoveryId);if(existing){XP.focus(existing);return existing;}}
  const recovered=recoveryId?drafts()[recoveryId]:null;
  const file=externalFile||state.files.find(f=>f.id===fileId&&!f.deleted);let currentId=externalFile?null:file?.id||recovered?.fileId||null,name=file?.name||recovered?.name||t("text_untitled"),wrap=false,readOnly=!!externalFile,draftId=recoveryId||XP.uniqueId(),pending=false;
  const w=createWindow({title:`${name} – ${t("text_notepad")}`,icon:'notepad',app:'notepad',width:650,height:440});
  w.draftId=draftId;
  async function save(asNew=false){if(readOnly&&!asNew)return false;let nextName=name;if(!currentId||asNew){const result=await XP.prompt(t("text_save_as_1a3c9922"),t("text_name_for_the_document_it_goes_to_my_documents"),name===t("text_untitled")?t("text_note_txt"):name);if(!result)return false;nextName=fileName(result);if(!nextName)return false;if(!/\.[a-z0-9]+$/i.test(nextName))nextName+='.txt';const existing=state.files.find(f=>f.name===nextName&&f.parent==='documents'&&!f.deleted);if(existing&&existing.id!==currentId){if(!await XP.confirm(t("text_overwrite_file"),t("text_name_already_exists_do_you_want_to_replace_it",{name:nextName})))return false;currentId=existing.id;}else if(asNew||!currentId)currentId=XP.uniqueId();name=nextName;if(readOnly){readOnly=false;textarea.readOnly=false;}}
    const previous=state.files.find(f=>f.id===currentId),draft=drafts()[draftId];delete drafts()[draftId];state.draft='';
    const ok=XP.saveFile({id:currentId,name,type:'text',parent:previous?.parent||'documents',content:textarea.value});if(!ok&&draft)drafts()[draftId]=draft;
    w.setTitle(`${name} – ${t("text_notepad")}`);savedText=textarea.value;updateStatus(ok?t('text_saved'):t("text_the_save_did_not_succeed"));return ok;
  }
  let savedText=recovered?recovered.content:file?file.content:(blank?'':state.draft||'');
  menubar(w,{
    [t("text_file")]:()=>[{label:t("text_new"),shortcut:'Ctrl+N',action:()=>XP.open('notepad',null,true)},{label:t("text_open_6eca8a50"),shortcut:'Ctrl+O',action:()=>XP.open('explorer','documents')},{label:t('text_import_file'),action:()=>XP.open('import')},{label:t('text_recovered_drafts'),action:()=>XP.open('drafts')},{label:t("text_save"),shortcut:'Ctrl+S',disabled:readOnly,action:()=>save()},{label:t("text_save_as"),action:()=>save(true)},null,{label:t("text_download_to_the_computer"),action:()=>XP.download(name===t("text_untitled")?t("text_note_txt"):name,textarea.value)},null,{label:t("text_exit"),action:()=>w.close()}],
    [t("text_edit")]:()=>[{label:t("text_clear_selection"),disabled:readOnly,action:()=>{textarea.setRangeText('',textarea.selectionStart,textarea.selectionEnd,'end');textarea.dispatchEvent(new Event('input'));}},{label:t("text_select_all"),shortcut:'Ctrl+A',action:()=>{textarea.focus();textarea.select();}},{label:t("text_date_and_time"),shortcut:'F5',disabled:readOnly,action:insertDate},{label:t("text_search_35795fbf"),shortcut:'Ctrl+F',action:findText}],
    [t("text_format")]:()=>[{label:t("text_word_wrap"),checked:wrap,action:()=>{wrap=!wrap;textarea.classList.toggle('wrap',wrap);}},{label:t("text_larger_text"),action:()=>textarea.style.fontSize=Math.min(30,parseInt(getComputedStyle(textarea).fontSize)+2)+'px'},{label:t("text_smaller_text"),action:()=>textarea.style.fontSize=Math.max(10,parseInt(getComputedStyle(textarea).fontSize)-2)+'px'}],
    [t("text_help")]:[{label:t("text_about_notepad"),action:()=>XP.dialog(t("text_notepad"),t("text_the_draft_is_kept_on_its_own_ctrl_s_saves_it_under_a_name_in_my_docume_da0edf37"))}]
  });
  const textarea=document.createElement('textarea');textarea.className='notepad-text';textarea.setAttribute('aria-label',t("text_notepad_text"));textarea.spellcheck=false;textarea.readOnly=readOnly;textarea.value=savedText;w.body.append(textarea);
  const bar=status(w,readOnly?t("text_read_only"):currentId?t("text_saved_document"):t("text_the_draft_is_saved_as_you_type"),t("text_ln_row_col_col",{row:1,col:1}));
  function updateStatus(msg){if(msg)$('span',bar).textContent=msg;const lines=textarea.value.slice(0,textarea.selectionStart).split('\n');$('.status-part',bar).textContent=t("text_ln_row_col_col",{row:lines.length,col:lines.at(-1).length+1});}
  function insertDate(){if(readOnly)return;textarea.setRangeText(XP.now().toLocaleString(locale()),textarea.selectionStart,textarea.selectionEnd,'end');textarea.dispatchEvent(new Event('input'));textarea.focus();}
  async function findText(){const q=await XP.prompt(t("text_search"),t("text_find_what"));if(!q)return;let index=textarea.value.toLowerCase().indexOf(q.toLowerCase(),textarea.selectionEnd);if(index<0)index=textarea.value.toLowerCase().indexOf(q.toLowerCase());if(index<0)notify(t("text_notepad"),t("text_cannot_find_text",{text:q}));else{textarea.focus();textarea.setSelectionRange(index,index+q.length);}}
  const followSave=()=>{if(w.parked||(!pending&&XP.storage.kind==='saved'))return;pending=false;updateStatus(XP.storage.kind==='saved'?t(currentId?'text_saved_automatically':'text_draft_saved_ctrl_s_saves_it_as_a_file'):t('text_the_save_did_not_succeed'));};
  document.addEventListener('xp-storage-changed',followSave);w.onUnpark=followSave;
  w.cleanup.push(()=>{XP.flushPersist();document.removeEventListener('xp-storage-changed',followSave);});
  textarea.addEventListener('input',()=>{if(readOnly)return;pending=true;updateStatus(t('text_save_pending'));if(currentId){const previous=state.files.find(f=>f.id===currentId);if(previous&&!previous.deleted){XP.saveFile({...previous,content:textarea.value},true);if(drafts()[draftId])keepDraft(draftId,'text',textarea.value,name,currentId);}else keepDraft(draftId,'text',textarea.value,name);}else keepDraft(draftId,'text',textarea.value,name);savedText=textarea.value;});
  textarea.addEventListener('keyup',()=>updateStatus());textarea.addEventListener('click',()=>updateStatus());
  w.el.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();save(e.shiftKey);}if(e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();findText();}if(e.ctrlKey&&e.key.toLowerCase()==='o'){e.preventDefault();XP.open('explorer','documents');}if(e.ctrlKey&&e.key.toLowerCase()==='n'){e.preventDefault();XP.open('notepad',null,true);}if(e.key==='F5'){e.preventDefault();insertDate();}if(e.key==='Tab'&&e.target===textarea&&!readOnly){e.preventDefault();textarea.setRangeText('\t',textarea.selectionStart,textarea.selectionEnd,'end');textarea.dispatchEvent(new Event('input'));}});
  setTimeout(()=>textarea.focus(),0);return w;
});

register('paint',(fileId,recoveryId=null)=>{
  if(recoveryId){const existing=[...XP.windows.values()].find(win=>win.draftId===recoveryId);if(existing){XP.focus(existing);return existing;}}
  const recovered=recoveryId?drafts()[recoveryId]:null;
  const file=state.files.find(f=>f.id===fileId&&!f.deleted);let name=file?.name||recovered?.name||t("text_untitled"),currentId=file?.id||recovered?.fileId||null,tool='pencil',color='#000000',size=3,drawing=false,start=null,snapshot=null,undo=[],redo=[],draftId=recoveryId||XP.uniqueId(),pending=false,selection=null,moveSel=null,curve=null,polygon=[],sprayTimer=null,zoom=1;
  const w=createWindow({title:`${name} – Paint`,icon:'paint',app:'paint',width:780,height:565});
  w.draftId=draftId;
  function checkpoint(){undo.push(canvas.toDataURL());if(undo.length>20)undo.shift();redo=[];}
  function loadImage(src){return new Promise(resolve=>{const im=new Image();im.onload=()=>{canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;$('.status-part',bar).textContent=`${canvas.width} × ${canvas.height}`;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0);resolve();};im.onerror=resolve;im.src=src;});}
  function saveDraft(){pending=true;$('span',bar).textContent=t('text_save_pending');keepDraft(draftId,'image',canvas.toDataURL('image/png'),name,currentId);}
  async function undoPaint(){if(!undo.length)return;redo.push(canvas.toDataURL());await loadImage(undo.pop());saveDraft();}
  async function redoPaint(){if(!redo.length)return;undo.push(canvas.toDataURL());await loadImage(redo.pop());saveDraft();}
  async function save(asNew=false){if(!currentId||asNew){const result=await XP.prompt(t("text_save_picture"),t("text_name_for_the_picture_it_goes_to_my_pictures"),name===t("text_untitled")?t("text_drawing_png"):name);let nextName=fileName(result);if(!nextName)return;if(!nextName.toLowerCase().endsWith('.png'))nextName+='.png';const existing=state.files.find(f=>f.name===nextName&&f.parent==='pictures'&&!f.deleted);if(existing&&existing.id!==currentId&&!await XP.confirm(t("text_overwrite"),t("text_replace_the_picture_name",{name:nextName})))return;name=nextName;currentId=existing?.id||XP.uniqueId();}const draft=drafts()[draftId],previous=state.files.find(f=>f.id===currentId);delete drafts()[draftId];const ok=XP.saveFile({id:currentId,name,type:'image',parent:previous?.parent||'pictures',content:canvas.toDataURL('image/png')});if(!ok&&draft)drafts()[draftId]=draft;w.setTitle(`${name} – Paint`);$('span',bar).textContent=ok?t("text_the_picture_was_saved_to_my_pictures"):t("text_the_save_did_not_succeed_9f23a644");}
  menubar(w,{[t("text_file")]:[{label:t("text_new"),action:async()=>{if(await XP.confirm(t("text_new_drawing"),t("text_start_again_with_an_empty_canvas_saved_pictures_are_kept"))){checkpoint();canvas.width=660;canvas.height=370;$('.status-part',bar).textContent=t('text_660_370_pixels');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);currentId=null;draftId=XP.uniqueId();w.draftId=draftId;name=t("text_untitled");w.setTitle(t("text_untitled_paint"));saveDraft();}}},{label:t("text_open_6eca8a50"),action:()=>XP.open('explorer','pictures')},{label:t('text_import_file'),action:()=>XP.open('import')},{label:t("text_save"),shortcut:'Ctrl+S',action:()=>save()},{label:t("text_save_as"),action:()=>save(true)},{label:t("text_download_png"),action:()=>canvas.toBlob(blob=>XP.download(name===t("text_untitled")?t("text_drawing_png"):name,blob),'image/png')},null,{label:t("text_exit"),action:()=>w.close()}],[t("text_edit")]:()=>[{label:t("text_undo"),shortcut:'Ctrl+Z',disabled:!undo.length,action:undoPaint},{label:t("text_redo"),shortcut:'Ctrl+Y',disabled:!redo.length,action:redoPaint},null,{label:t("text_delete"),shortcut:'Delete',disabled:!selection,action:deleteSelection}],[t("text_image")]:[{label:t("text_flip_horizontal"),action:()=>transform('flip-h')},{label:t("text_flip_vertical"),action:()=>transform('flip-v')},{label:t("text_rotate_90"),action:()=>transform('rotate')},{label:t("text_stretch_skew"),action:stretchSkew},{label:t("text_image_attributes"),action:attributes},null,{label:t("text_clear_image"),action:()=>{checkpoint();ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);saveDraft();}},{label:t("text_invert_colours"),action:()=>{checkpoint();const d=ctx.getImageData(0,0,canvas.width,canvas.height);for(let i=0;i<d.data.length;i+=4){d.data[i]=255-d.data[i];d.data[i+1]=255-d.data[i+1];d.data[i+2]=255-d.data[i+2];}ctx.putImageData(d,0,0);saveDraft();}}],[t("text_help")]:[{label:t("text_using_paint"),action:()=>XP.dialog('Paint',t("text_pick_a_tool_and_a_colour_pencil_brush_eraser_fill_line_rectangle_ellip_4edd5093"))} ]});
  const layout=document.createElement('div');layout.className='paint-layout';const tools=[['select','⬚',t("text_select_rectangle")],['eraser','▱',t("text_eraser")],['fill','▨',t("text_fill_with_colour")],['picker','⌖',t("text_pick_colour")],['magnifier','⌕',t("text_magnifier")],['pencil','✎',t("text_pencil")],['brush','▰',t("text_brush")],['airbrush','✦',t("text_airbrush")],['text','A',t("text_text")],['line','╱',t("text_line")],['curve','⌒',t("text_curve")],['rect','□',t("text_rectangle")],['polygon','⬠',t("text_polygon")],['ellipse','○',t("text_ellipse")],['roundrect','▢',t("text_rounded_rectangle")]];layout.innerHTML=`<aside class="paint-tools">${tools.map(([t,g,label])=>`<button class="paint-tool ${t===tool?'active':''}" data-tool="${t}" title="${label}" aria-label="${label}">${g}</button>`).join('')}<label class="paint-size">${esc(t("text_thickness"))}<input type="range" min="1" max="24" value="3" aria-label="${esc(t("text_brush_width"))}"></label></aside><div class="canvas-scroll"><canvas class="paint-canvas" width="660" height="370" aria-label="${esc(t("text_paint_canvas"))}"></canvas></div>`;w.body.append(layout);const canvas=$('canvas',layout),ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  const colors=['#000000','#808080','#800000','#808000','#008000','#008080','#000080','#800080','#808040','#004040','#0080ff','#004080','#8000ff','#804000','#ffffff','#c0c0c0','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','#ffff80','#00ff80','#80ffff','#8080ff','#ff0080','#ff8040'];
  const palette=document.createElement('div');palette.className='paint-colors';palette.innerHTML=`<div class="paint-current"><span style="background:${color}"></span></div><div class="paint-palette">${colors.map(c=>`<button style="background:${c}" data-color="${c}" title="${c}" aria-label="${esc(t("text_colour_name",{name:c}))}"></button>`).join('')}</div><input type="color" value="#000000" aria-label="${esc(t("text_custom_colour"))}">`;w.body.append(palette);const bar=status(w,t("text_for_help_click_the_help_menu"),t("text_660_370_pixels"));
  layout.onclick=e=>{const b=e.target.closest('[data-tool]');if(b){tool=b.dataset.tool;$$('[data-tool]',layout).forEach(t=>t.classList.toggle('active',t===b));$('span',bar).textContent=b.title;}};
  function setColor(c){color=c;$('.paint-current span',palette).style.background=c;$('input[type=color]',palette).value=c;}
  palette.onclick=e=>{const b=e.target.closest('[data-color]');if(b)setColor(b.dataset.color);};$('input[type=color]',palette).oninput=e=>setColor(e.target.value);$('input[type=range]',layout).oninput=e=>size=Number(e.target.value);
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(canvas.width-1,(e.clientX-r.left)*canvas.width/r.width)),y:Math.max(0,Math.min(canvas.height-1,(e.clientY-r.top)*canvas.height/r.height))};};
  function flood(x,y){const img=ctx.getImageData(0,0,canvas.width,canvas.height),d=img.data;const at=(Math.floor(y)*canvas.width+Math.floor(x))*4;const original=[...d.slice(at,at+4)],replacement=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16),255];if(original.every((c,i)=>c===replacement[i]))return;const stack=[Math.floor(y)*canvas.width+Math.floor(x)];const matches=p=>original.every((c,i)=>d[p*4+i]===c);while(stack.length){const p=stack.pop();if(!matches(p))continue;for(let k=0;k<4;k++)d[p*4+k]=replacement[k];const x=p%canvas.width,y=Math.floor(p/canvas.width);if(x>0)stack.push(p-1);if(x<canvas.width-1)stack.push(p+1);if(y>0)stack.push(p-canvas.width);if(y<canvas.height-1)stack.push(p+canvas.width);}ctx.putImageData(img,0,0);}
  function applyZoom(){canvas.style.width=(canvas.width*zoom)+'px';canvas.style.height=(canvas.height*zoom)+'px';$('span',bar).textContent=t("text_zoom_level",{percent:zoom*100});}
  function deleteSelection(){if(!selection)return;checkpoint();ctx.fillStyle='#fff';ctx.fillRect(selection.x,selection.y,selection.w,selection.h);selection=null;saveDraft();}
  function replaceCanvas(draw,width=canvas.width,height=canvas.height){const tmp=document.createElement('canvas');tmp.width=canvas.width;tmp.height=canvas.height;tmp.getContext('2d').drawImage(canvas,0,0);canvas.width=width;canvas.height=height;ctx.fillStyle='white';ctx.fillRect(0,0,width,height);draw(tmp);applyZoom();$('.status-part',bar).textContent=`${canvas.width} × ${canvas.height}`;saveDraft();}
  function transform(kind){checkpoint();selection=null;
    if(kind==='rotate')replaceCanvas(tmp=>{ctx.translate(canvas.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(tmp,0,0);},canvas.height,canvas.width);
    else replaceCanvas(tmp=>{if(kind==='flip-h'){ctx.translate(canvas.width,0);ctx.scale(-1,1);}else{ctx.translate(0,canvas.height);ctx.scale(1,-1);}ctx.drawImage(tmp,0,0);});
  }
  async function stretchSkew(){
    const h=await XP.prompt(t("text_stretch_skew"),t("text_canvas_width")+' %','100');if(h===null)return;
    const v=await XP.prompt(t("text_stretch_skew"),t("text_canvas_height")+' %','100');if(v===null)return;
    const fw=Math.max(10,Math.min(400,Number(h)||100))/100,fh=Math.max(10,Math.min(400,Number(v)||100))/100;
    checkpoint();selection=null;
    replaceCanvas(tmp=>ctx.drawImage(tmp,0,0,canvas.width,canvas.height),Math.max(1,Math.round(canvas.width*fw)),Math.max(1,Math.round(canvas.height*fh)));
  }
  async function attributes(){
    const wdt=await XP.prompt(t("text_image_attributes"),t("text_canvas_width"),String(canvas.width));if(wdt===null)return;
    const hgt=await XP.prompt(t("text_image_attributes"),t("text_canvas_height"),String(canvas.height));if(hgt===null)return;
    checkpoint();selection=null;
    replaceCanvas(tmp=>ctx.drawImage(tmp,0,0),Math.max(1,Math.min(4096,Number(wdt)||canvas.width)),Math.max(1,Math.min(4096,Number(hgt)||canvas.height)));
  }
  function spray(p){ctx.fillStyle=color;for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,r=Math.random()*size*4;ctx.fillRect(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,1.4,1.4);}}
  function drawSelectionBox(){if(!selection)return;ctx.save();ctx.strokeStyle='#316ac5';ctx.setLineDash([4,3]);ctx.lineWidth=1;ctx.strokeRect(selection.x,selection.y,selection.w,selection.h);ctx.restore();}
  canvas.onpointerdown=async e=>{
    if(e.button!==0)return;e.preventDefault();const p=point(e);
    if(tool==='picker'){const d=ctx.getImageData(p.x,p.y,1,1).data;setColor('#'+[...d.slice(0,3)].map(v=>v.toString(16).padStart(2,'0')).join(''));return;}
    if(tool==='magnifier'){zoom=zoom>=4?1:zoom*2;applyZoom();return;}
    if(tool==='text'){const text=await XP.prompt(t("text_text"),t("text_text_to_place_on_the_picture"));if(text){checkpoint();ctx.fillStyle=color;ctx.font=`${Math.max(14,size*4)}px "Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif`;ctx.fillText(text,p.x,p.y);saveDraft();}return;}
    if(tool==='polygon'){
      if(!polygon.length){checkpoint();snapshot=ctx.getImageData(0,0,canvas.width,canvas.height);}
      polygon.push(p);return;
    }
    if(tool==='curve'&&curve&&curve.phase==='bend'){curve=null;saveDraft();return;}
    if(tool==='select'&&selection&&p.x>=selection.x&&p.x<=selection.x+selection.w&&p.y>=selection.y&&p.y<=selection.y+selection.h){
      checkpoint();
      const img=ctx.getImageData(selection.x,selection.y,selection.w,selection.h);
      ctx.fillStyle='#fff';ctx.fillRect(selection.x,selection.y,selection.w,selection.h);
      snapshot=ctx.getImageData(0,0,canvas.width,canvas.height);
      moveSel={img,dx:p.x-selection.x,dy:p.y-selection.y};
      drawing=true;start=p;canvas.setPointerCapture(e.pointerId);return;
    }
    checkpoint();
    if(tool==='fill'){flood(p.x,p.y);saveDraft();return;}
    if(tool==='airbrush'){drawing=true;start=p;spray(p);sprayTimer=setInterval(()=>spray(start),40);canvas.setPointerCapture(e.pointerId);return;}
    drawing=true;start=p;snapshot=ctx.getImageData(0,0,canvas.width,canvas.height);
    canvas.setPointerCapture(e.pointerId);
    ctx.strokeStyle=tool==='eraser'?'#fff':color;ctx.fillStyle=ctx.strokeStyle;
    ctx.lineWidth=tool==='brush'?size*3:tool==='eraser'?size*5:size;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(p.x,p.y);
    if(['pencil','brush','eraser'].includes(tool)){ctx.lineTo(p.x+.01,p.y);ctx.stroke();}
  };
  canvas.onpointermove=e=>{
    const p=point(e);$('.status-part',bar).textContent=t("text_x_y_pixels",{x:Math.round(p.x),y:Math.round(p.y)});
    if(tool==='curve'&&curve&&curve.phase==='bend'&&!drawing){
      ctx.putImageData(snapshot,0,0);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath();
      ctx.moveTo(curve.start.x,curve.start.y);ctx.quadraticCurveTo(p.x,p.y,curve.end.x,curve.end.y);ctx.stroke();return;
    }
    if(tool==='polygon'&&polygon.length&&snapshot){
      ctx.putImageData(snapshot,0,0);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath();
      polygon.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));ctx.lineTo(p.x,p.y);ctx.stroke();return;
    }
    if(!drawing)return;
    if(tool==='airbrush'){start=p;spray(p);return;}
    if(moveSel){
      ctx.putImageData(snapshot,0,0);
      selection={...selection,x:Math.round(p.x-moveSel.dx),y:Math.round(p.y-moveSel.dy)};
      ctx.putImageData(moveSel.img,selection.x,selection.y);drawSelectionBox();return;
    }
    if(['pencil','brush','eraser'].includes(tool)){ctx.lineTo(p.x,p.y);ctx.stroke();return;}
    ctx.putImageData(snapshot,0,0);ctx.beginPath();
    if(tool==='line'||tool==='curve'){ctx.moveTo(start.x,start.y);ctx.lineTo(p.x,p.y);}
    if(tool==='rect'||tool==='select')ctx.rect(start.x,start.y,p.x-start.x,p.y-start.y);
    if(tool==='roundrect'){
      const x=Math.min(start.x,p.x),y=Math.min(start.y,p.y),wdt=Math.abs(p.x-start.x),hgt=Math.abs(p.y-start.y),r=Math.min(18,wdt/2,hgt/2);
      if(ctx.roundRect)ctx.roundRect(x,y,wdt,hgt,r);else ctx.rect(x,y,wdt,hgt);
    }
    if(tool==='ellipse')ctx.ellipse((start.x+p.x)/2,(start.y+p.y)/2,Math.abs(p.x-start.x)/2,Math.abs(p.y-start.y)/2,0,0,Math.PI*2);
    if(tool==='select'){ctx.save();ctx.strokeStyle='#316ac5';ctx.setLineDash([4,3]);ctx.lineWidth=1;ctx.stroke();ctx.restore();}
    else ctx.stroke();
  };
  const stop=e=>{
    if(sprayTimer){clearInterval(sprayTimer);sprayTimer=null;}
    if(!drawing)return;drawing=false;
    const p=e&&e.clientX!==undefined?point(e):start;
    if(moveSel){moveSel=null;saveDraft();return;}
    if(tool==='select'){
      const x=Math.round(Math.min(start.x,p.x)),y=Math.round(Math.min(start.y,p.y));
      const wdt=Math.round(Math.abs(p.x-start.x)),hgt=Math.round(Math.abs(p.y-start.y));
      ctx.putImageData(snapshot,0,0);
      selection=wdt>2&&hgt>2?{x,y,w:wdt,h:hgt}:null;
      drawSelectionBox();return;
    }
    if(tool==='curve'){curve={start,end:p,phase:'bend'};return;}
    saveDraft();
  };
  canvas.onpointerup=stop;canvas.onpointercancel=stop;canvas.onlostpointercapture=stop;
  canvas.ondblclick=()=>{
    if(tool!=='polygon'||polygon.length<3)return;
    ctx.putImageData(snapshot,0,0);ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath();
    polygon.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));ctx.closePath();ctx.stroke();
    polygon=[];saveDraft();
  };
  w.el.addEventListener('keydown',e=>{if(e.key==='Delete'&&selection){e.preventDefault();deleteSelection();}if(e.key==='Enter'&&tool==='polygon')canvas.ondblclick();if(e.key==='Escape'){polygon=[];curve=null;selection=null;}if(e.ctrlKey&&['s','z','y'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='s')save();if(e.key.toLowerCase()==='z')undoPaint();if(e.key.toLowerCase()==='y')redoPaint();}});
  const followSave=()=>{if(w.parked||(!pending&&XP.storage.kind==='saved'))return;pending=false;$('span',bar).textContent=t(XP.storage.kind==='saved'?'text_draft_saved':'text_the_save_did_not_succeed');};
  document.addEventListener('xp-storage-changed',followSave);w.onUnpark=followSave;
  w.cleanup.push(()=>{XP.flushPersist();document.removeEventListener('xp-storage-changed',followSave);});
  if(recovered?.content)loadImage(recovered.content);else if(file?.content)loadImage(file.content);else if(state.paintDraft)loadImage(state.paintDraft);return w;
});

register('drafts',()=>{
  if(XP.singleton('drafts'))return;
  const w=createWindow({title:t('text_recovered_drafts'),icon:'documents',app:'drafts',width:540,height:400});
  const body=document.createElement('div');body.className='backup-body';w.body.append(body);
  const render=()=>{if(w.parked)return;body.innerHTML=`<h2>${esc(t('text_recovered_drafts'))}</h2><div>${Object.entries(drafts()).map(([id,d])=>`<button class="start-item" data-draft="${esc(id)}">${icon(d.type==='image'?'paint':'notepad')}<span><strong>${esc(d.name||t(d.type==='image'?'text_draft_image':'text_draft_text'))}</strong><small>${esc(d.type==='text'?d.content.slice(0,90):t('text_draft_image'))}</small></span></button>`).join('')||`<p>${esc(t('text_this_folder_is_empty'))}</p>`}</div>`;};
  body.onclick=e=>{const id=e.target.closest('[data-draft]')?.dataset.draft,d=state.drafts?.[id];if(!d)return;d.type==='image'?XP.open('paint',null,id):XP.open('notepad',null,false,null,id);};
  document.addEventListener('xp-storage-changed',render);w.onUnpark=render;w.cleanup.push(()=>document.removeEventListener('xp-storage-changed',render));render();return w;
});

register('calculator',()=>{
 if(XP.singleton('calculator'))return;const w=createWindow({title:t("text_calculator"),icon:'calculator',app:'calculator',width:310,height:365,fixed:true});let value='0',stored=null,op=null,fresh=true,memory=0,lastOp=null,lastValue=null,scientific=state.calculatorView==='scientific',angle='deg';
 const setView=mode=>{scientific=mode==='scientific';state.calculatorView=mode;persist();body.classList.toggle('scientific',scientific);w.el.style.width=(scientific?520:310)+'px';w.el.style.height='365px';renderKeys();};
 menubar(w,{[t("text_edit")]:[{label:t("text_result_to_notepad"),action:()=>{state.draft=value;XP.open('notepad');}}],[t("text_view")]:()=>[{label:t("text_standard"),checked:!scientific,action:()=>setView('standard')},{label:t("text_scientific"),checked:scientific,action:()=>setView('scientific')}],[t("text_help")]:[{label:t("text_usage"),action:()=>XP.dialog(t("text_calculator"),t("text_use_the_buttons_or_the_keyboard_enter_result_escape_clear_backspace_delete"))} ]});
 const body=document.createElement('div');body.className='calc';body.innerHTML=`<div class="calc-display" role="status" aria-label="${esc(t("text_result"))}">0</div><div class="calc-top"><button class="xp-button" data-key="back">${esc(t("text_backspace"))}</button><button class="xp-button" data-key="CE">CE</button><button class="xp-button" data-key="C">C</button></div><div class="calc-grid"></div><div class="calc-foot">${esc(t("text_the_keyboard_works_too"))}</div>`;w.body.append(body);
 const standardKeys=['MC','7','8','9','/','MR','4','5','6','*','MS','1','2','3','-','M+','0','±','.','+','√','%','1/x','=','C'];
 const scientificKeys=['sin','cos','tan','log','ln','x²','x³','xʸ','10ˣ','π','n!','Mod','Deg','MC','7','8','9','/','MR','4','5','6','*','MS','1','2','3','-','M+','0','±','.','+','√','%','1/x','=','C'];
 function renderKeys(){const keys=scientific?scientificKeys:standardKeys;$('.calc-grid',body).innerHTML=keys.map(k=>`<button class="xp-button calc-key ${['/','*','-','+','=','xʸ','Mod'].includes(k)?'op':''}" data-key="${k}">${k==='*'?'×':k==='/'?'÷':k==='Deg'?angle.toUpperCase():k}</button>`).join('');}
 const calculate=(a,b,o)=>o==='+'?a+b:o==='-'?a-b:o==='*'?a*b:o==='/'?(b===0?NaN:a/b):o==='^'?a**b:o==='mod'?a%b:b;
 function show(){if(!Number.isFinite(Number(value)))value=t("text_error");$('.calc-display',body).textContent=value===t("text_error")?value:!fresh?value:String(Number(Number(value).toPrecision(12)));$('.calc-foot',body).textContent=memory?t("text_m_in_memory")+memory:t("text_the_keyboard_works_too");}
 function key(k){if(/^\d$/.test(k)){value=fresh||value==='0'||value===t("text_error")?k:value.length<15?value+k:value;fresh=false;}else if(k==='.'){if(fresh||value===t("text_error")){value='0';fresh=false;}if(!value.includes('.'))value+='.';}else if(k==='C'){value='0';stored=null;op=null;lastOp=null;lastValue=null;fresh=true;}else if(k==='CE'){value='0';fresh=true;}else if(k==='back'){value=fresh?'0':value.slice(0,-1)||'0';}else if(['+','-','*','/'].includes(k)||k==='xʸ'||k==='Mod'){if(op&&!fresh)value=String(calculate(stored,Number(value),op));stored=Number(value);op=k==='xʸ'?'^':k==='Mod'?'mod':k;fresh=true;}else if(k==='='){if(op){lastOp=op;lastValue=Number(value);value=String(calculate(stored,lastValue,op));op=null;}else if(lastOp)value=String(calculate(Number(value),lastValue,lastOp));fresh=true;}else if(k==='±')value=String(-Number(value));else if(k==='√'){value=String(Math.sqrt(Number(value)));fresh=true;}else if(k==='1/x'){value=String(Number(value)===0?NaN:1/Number(value));fresh=true;}else if(k==='%')value=String(stored!==null?stored*Number(value)/100:Number(value)/100);else if(k==='MC')memory=0;else if(k==='MR'){value=String(memory);fresh=true;}else if(k==='MS')memory=Number(value)||0;else if(k==='M+')memory+=Number(value)||0;else if(k==='π'){value=String(Math.PI);fresh=true;}else if(k==='x²'){value=String(Number(value)**2);fresh=true;}else if(k==='x³'){value=String(Number(value)**3);fresh=true;}else if(k==='10ˣ'){value=String(10**Number(value));fresh=true;}else if(k==='log'){value=String(Math.log10(Number(value)));fresh=true;}else if(k==='ln'){value=String(Math.log(Number(value)));fresh=true;}else if(['sin','cos','tan'].includes(k)){const n=Number(value),r=angle==='deg'?n*Math.PI/180:angle==='grad'?n*Math.PI/200:n;value=String(Math[k](r));fresh=true;}else if(k==='n!'){let n=Number(value);if(!Number.isInteger(n)||n<0||n>170)value=String(NaN);else{let result=1;while(n>1)result*=n--;value=String(result);}fresh=true;}else if(k==='Deg'){angle=angle==='deg'?'rad':angle==='rad'?'grad':'deg';renderKeys();}show();}
 body.onclick=e=>{const b=e.target.closest('[data-key]');if(b)key(b.dataset.key);};const listener=e=>{if(XP.active!==w.id||XP.modal||e.ctrlKey||e.altKey)return;const k=e.key==='Enter'?'=':e.key==='Escape'?'C':e.key==='Backspace'?'back':e.key===','?'.':e.key;if(/^[0-9.+\-*/=%]$/.test(k)||['C','back'].includes(k)){e.preventDefault();key(k);}};document.addEventListener('keydown',listener);w.cleanup.push(()=>document.removeEventListener('keydown',listener));setView(scientific?'scientific':'standard');return w;
});

register('cmd',()=>{
 const w=createWindow({title:t("text_c_windows_system32_cmd_exe"),icon:'cmd',app:'cmd',width:690,height:390});const body=document.createElement('div');body.className='cmd-body';body.innerHTML=`<pre>Microsoft Windows XP [Version 5.1.2600]\n(C) Copyright 1985-2001 Microsoft Corp.\n\n</pre><form class="cmd-line"><span></span><input type="text" aria-label="${esc(t("text_command"))}" autocomplete="off" spellcheck="false"></form>`;w.body.append(body);const output=$('pre',body),input=$('input',body);let current='profile',history=[],index=0,sshActive=false;
 const virtual={
  c:{name:'C:',parent:null,children:[['WINDOWS','windows'],['Program Files','program-files'],['Documents and Settings','documents-settings']]},
  windows:{name:'WINDOWS',parent:'c',children:[['system32','system32'],['Fonts','fonts'],['explorer.exe',null,'file'],['win.ini',null,'file']]},
  system32:{name:'system32',parent:'windows',children:[['drivers','drivers'],['cmd.exe',null,'file'],['notepad.exe',null,'file'],['mspaint.exe',null,'file']]},drivers:{name:'drivers',parent:'system32',children:[]},fonts:{name:'Fonts',parent:'windows',children:[]},
  'program-files':{name:'Program Files',parent:'c',children:[['Internet Explorer','program-ie'],['Windows Media Player','program-wmp'],['Windows NT','program-nt']]},
  'program-ie':{name:'Internet Explorer',parent:'program-files',children:[['iexplore.exe',null,'file']]},'program-wmp':{name:'Windows Media Player',parent:'program-files',children:[['wmplayer.exe',null,'file']]},'program-nt':{name:'Windows NT',parent:'program-files',children:[]},
  'documents-settings':{name:'Documents and Settings',parent:'c',children:[[state.user,'profile'],['All Users','all-users'],['Default User','default-user']]},
  profile:{name:state.user,parent:'documents-settings',children:[[t("text_desktop"),'desktop'],[t("text_my_documents"),'documents'],['Favorites','favorites']]},
  'all-users':{name:'All Users',parent:'documents-settings',children:[[t("text_desktop"),null],['Shared Documents',null]]},'default-user':{name:'Default User',parent:'documents-settings',children:[]},favorites:{name:'Favorites',parent:'profile',children:[]},
  desktop:{name:t("text_desktop"),parent:'profile'},documents:{name:t("text_my_documents"),parent:'profile'},pictures:{name:t("text_my_pictures"),parent:'documents'},music:{name:t("text_my_music"),parent:'documents'}
 };
 const node=id=>id.startsWith('file:')?state.files.find(file=>file.id===id.slice(5)&&!file.deleted):virtual[id];
 const parent=id=>{if(!id.startsWith('file:'))return virtual[id]?.parent;const owner=node(id)?.parent||'documents';return virtual[owner]?owner:`file:${owner}`;};
 const pathOf=id=>{if(id==='c')return 'C:\\';const names=[];for(let cursor=id;cursor&&cursor!=='c';cursor=parent(cursor))names.unshift(node(cursor)?.name||'');return 'C:\\'+names.join('\\');};
 const entries=id=>{
  const fixed=(virtual[id]?.children||[]).map(([name,target,type])=>({name,id:target,type:type||'folder'}));
  if(id==='documents')fixed.push({name:t("text_my_pictures"),id:'pictures',type:'folder'},{name:t("text_my_music"),id:'music',type:'folder'});
  const storage=id.startsWith('file:')?id.slice(5):['desktop','documents','pictures','music'].includes(id)?id:null;
  return [...fixed,...(storage?state.files.filter(file=>!file.deleted&&file.parent===storage).map(file=>({name:file.name,id:`file:${file.id}`,type:file.type,file})):[])];
 };
 const clean=value=>String(value||'').trim().replace(/^"|"$/g,'');
 const findChild=(id,name)=>entries(id).find(entry=>entry.id&&entry.name.toLocaleLowerCase(locale())===clean(name).toLocaleLowerCase(locale()));
 function resolvePath(value){
  let wanted=clean(value).replace(/\//g,'\\'),cursor=current;if(!wanted)return cursor;
  if(/^c:/i.test(wanted)){cursor='c';wanted=wanted.slice(2).replace(/^\\+/,'');}else if(wanted.startsWith('\\')){cursor='c';wanted=wanted.replace(/^\\+/,'');}
  for(const part of wanted.split('\\').filter(Boolean)){if(part==='.')continue;if(part==='..'){cursor=parent(cursor)||cursor;continue;}const found=findChild(cursor,part);if(!found||found.type!=='folder')return null;cursor=found.id;}
  return cursor;
 }
 const writableParent=()=>current.startsWith('file:')?current.slice(5):['desktop','documents','pictures','music'].includes(current)?current:null;
 const write=text=>output.textContent+=text+'\n';const help=t("text_cmd_help_vfs");
 const splitArgs=text=>{const out=[];let cur='',quoted=false;for(const ch of text){if(ch==='"')quoted=!quoted;else if(/\s/.test(ch)&&!quoted){if(cur)out.push(cur);cur='';}else cur+=ch;}if(cur)out.push(cur);return out;};
 const resolveEntry=value=>{
  const wanted=clean(value).replace(/\//g,'\\').replace(/\\+$/,'');
  const cut=wanted.lastIndexOf('\\');
  const dir=cut>=0?resolvePath(wanted.slice(0,cut)||'\\'):current;
  if(!dir)return null;
  const name=cut>=0?wanted.slice(cut+1):wanted;
  const entry=findChild(dir,name);
  return entry?{dir,entry}:null;
 };
 const storageOf=dir=>dir.startsWith('file:')?dir.slice(5):['desktop','documents','pictures','music'].includes(dir)?dir:null;
 function cloneInto(file,parent,name){
  const copy={...file,id:XP.uniqueId(),parent,name:name||file.name,modified:XP.nowMs()};
  delete copy.deleted;delete copy.deletedAt;delete copy.originalParent;
  XP.saveFile(copy);
  if(file.type==='folder')
   for(const child of state.files.filter(f=>f.parent===file.id&&!f.deleted))cloneInto(child,copy.id);
  return copy;
 }
 async function execute(command,echoCommand=true){
  const shownPath=pathOf(current);
  if(echoCommand)write(shownPath+'>'+command);
  const match=command.match(/^(\S+)(?:\s+([\s\S]*))?$/),raw=match?.[1]||'',cmd=raw.toLowerCase().replace(/\.exe$/,''),arg=(match?.[2]||'').trim();
  let result='';
  const redirect=cmd==='echo'&&arg.match(/^([\s\S]*?)\s*>\s*(.+)$/);
  if(!cmd||cmd==='rem'||cmd==='@echo')return;
  if(/\.bat$/i.test(raw)){
   const found=resolveEntry(raw);
   if(found?.entry.file?.type==='text'){
    for(const line of found.entry.file.content.split(/\r?\n/)){
     const trimmed=line.trim();
     if(!trimmed||/^rem\b/i.test(trimmed)||/^@?echo\s+off$/i.test(trimmed))continue;
     await execute(trimmed.replace(/^@/,''));
    }
   }else result=t("text_the_system_cannot_find_the_path_specified");
  }
  else if(redirect){const storage=writableParent(),name=fileName(clean(redirect[2]));if(!storage||!name)result=t("text_access_is_denied");else{const existing=state.files.find(file=>!file.deleted&&file.parent===storage&&file.name.toLowerCase()===name.toLowerCase());XP.saveFile({id:existing?.id||XP.uniqueId(),name,type:'text',parent:storage,content:redirect[1]});}}
  else if(cmd==='help')result=help+(XP.zhEdition?'\nSSH guest@exchange-server  连接文件交换服务器（ls/get/put 交换文件，exit 断开）\nSCP guest@exchange-server:文件 .  直接下载到我的文档（上传：scp 文件 guest@exchange-server:）':'');else if(cmd==='cls')output.textContent='';else if(cmd==='ver')result='Microsoft Windows XP [Version 5.1.2600]';else if(cmd==='date')result=XP.now().toLocaleDateString(locale());else if(cmd==='time')result=XP.now().toLocaleTimeString(locale());else if(cmd==='whoami')result=state.user;else if(cmd==='echo')result=arg;
  else if(cmd==='dir'){const target=arg?resolvePath(arg):current;if(!target)result=t("text_the_system_cannot_find_the_path_specified");else{const list=entries(target);result=t("text_volume_in_drive_c_is_windows_xp")+` Directory of ${pathOf(target)}\n\n`+list.map(entry=>`${new Date(entry.file?.modified||Date.now()).toLocaleDateString(locale())}  ${entry.type==='folder'?'<DIR>       ':String(new Blob([entry.file?.content||'']).size).padStart(12)}  ${entry.name}`).join('\n')+`\n               ${list.length} File(s)`;}}
  else if(cmd==='type'){const found=resolveEntry(arg);result=found?.entry.file?.type==='text'?found.entry.file.content:t("text_the_system_cannot_find_the_text_file_specified");}
  else if(cmd==='cd'||cmd==='chdir'){if(!arg)result=pathOf(current);else{const target=resolvePath(arg);if(target)current=target;else result=t("text_the_system_cannot_find_the_path_specified");}}
  else if(cmd==='mkdir'||cmd==='md'){const storage=writableParent(),name=fileName(clean(arg));if(!storage||!name)result=t("text_access_is_denied");else if(entries(current).some(entry=>entry.name.toLowerCase()===name.toLowerCase()))result=t("text_a_subdirectory_or_file_already_exists");else XP.saveFile({id:XP.uniqueId(),name,type:'folder',parent:storage});}
  else if(cmd==='rd'||cmd==='rmdir'){
   const found=resolveEntry(arg);
   if(!found?.entry.file||found.entry.file.type!=='folder')result=t("text_the_system_cannot_find_the_path_specified");
   else if(state.files.some(f=>f.parent===found.entry.file.id&&!f.deleted))result=t("text_access_is_denied");
   else XP.deleteFile(found.entry.file.id);
  }
  else if(cmd==='del'||cmd==='erase'){const found=resolveEntry(arg);if(!found?.entry.file||found.entry.file.type==='folder')result=t("text_the_system_cannot_find_the_text_file_specified");else XP.deleteFile(found.entry.file.id);}
  else if(cmd==='copy'||cmd==='move'){
   const [sourceName,targetName]=splitArgs(arg);
   const found=sourceName?resolveEntry(sourceName):null;
   if(!found?.entry.file||!targetName)result=t("text_the_system_cannot_find_the_path_specified");
   else{
    const targetDir=resolvePath(targetName);
    const parent=targetDir?storageOf(targetDir):writableParent();
    const newName=targetDir?found.entry.file.name:fileName(clean(targetName.split('\\').at(-1)));
    if(!parent||!newName)result=t("text_access_is_denied");
    else if(state.files.some(f=>f.parent===parent&&!f.deleted&&f.name.toLowerCase()===newName.toLowerCase()&&f.id!==found.entry.file.id))
     result=t("text_a_subdirectory_or_file_already_exists");
    else if(cmd==='copy')cloneInto(found.entry.file,parent,newName);
    else XP.saveFile({...found.entry.file,parent,name:newName});
   }
  }
  else if(cmd==='ren'||cmd==='rename'){
   const [oldName,newNameRaw]=splitArgs(arg);
   const found=oldName?resolveEntry(oldName):null,newName=fileName(clean(newNameRaw||''));
   if(!found?.entry.file||!newName)result=t("text_the_system_cannot_find_the_path_specified");
   else if(state.files.some(f=>f.parent===found.entry.file.parent&&!f.deleted&&f.name.toLowerCase()===newName.toLowerCase()&&f.id!==found.entry.file.id))
    result=t("text_a_subdirectory_or_file_already_exists");
   else XP.saveFile({...found.entry.file,name:newName});
  }
  else if(cmd==='edit'){
   // The DOS editor is represented by Notepad on the same virtual file.
   const found=arg?resolveEntry(arg):null;
   if(found?.entry.file)XP.open('notepad',found.entry.file.id);
   else{
    const storage=writableParent(),name=fileName(clean(arg))||'untitled.txt';
    if(!storage)result=t("text_access_is_denied");
    else{
     const file={id:XP.uniqueId(),name:/\./.test(name)?name:name+'.txt',type:'text',parent:storage,content:''};
     XP.saveFile(file);XP.open('notepad',file.id);
    }
   }
  }
  else if(cmd==='start'||['wordpad','charmap','sndrec32','regedit','notepad','mspaint','calc'].includes(cmd)){
   const map={notepad:'notepad',mspaint:'paint',calc:'calculator',iexplore:'ie',msimn:'outlook',taskmgr:'taskmgr',compmgmt:'compmgmt',winmine:'mines',sol:'solitaire',pinball:'pinball',freecell:'freecell',spider:'spider',mshearts:'hearts',explorer:'explorer',control:'control',wscui:'security',wmplayer:'player',wordpad:'wordpad',charmap:'charmap',sndrec32:'recorder',recorder:'recorder',regedit:'regedit'};
   const target=cmd==='start'?arg.toLowerCase().replace(/\.exe$/,''):cmd;
   if(map[target])XP.open(map[target]);else result=t("text_the_program_was_not_found_for_example_start_notepad");
  }
  else if(cmd==='color'){const colors={'0a':'#55ff55','07':'#c0c0c0','0f':'#ffffff','0b':'#55ffff'};if(colors[arg.toLowerCase()])body.style.color=colors[arg.toLowerCase()];else result=t("text_colours_to_choose_from_0a_07_0f_0b");}
  else if((cmd==='ssh'||cmd==='scp')&&XP.zhEdition&&(XP.sshConnect||XP.scpRun)){
   // 文件交换没有桌面图标，在 cmd 里 ssh 进去、scp 一条命令传文件
   sshActive=(cmd==='ssh'?XP.sshConnect:XP.scpRun)(arg,{input,promptEl:$('.cmd-line span',body),
    line:text=>{const node=document.createTextNode(text+'\n');output.append(node);body.scrollTop=body.scrollHeight;return{set:v=>{node.textContent=v+'\n';}};},
    clear:()=>{output.textContent='';},scroll:()=>{body.scrollTop=body.scrollHeight;},
    onCleanup:fn=>w.cleanup.push(fn),
    onExit:()=>{sshActive=false;write('');$('.cmd-line span',body).textContent=pathOf(current)+'>';body.scrollTop=body.scrollHeight;input.focus();}});
  }
  else if(cmd==='exit'){w.close();return;}
  else if(cmd==='ping'){const host=arg||'localhost';result=t("text_pinging_host_127_0_0_1_with_32_bytes_of_data",{host})+Array(4).fill(t("text_reply_from_127_0_0_1_bytes_32_time_1ms_ttl_128")).join('\n')+t("text_ping_statistics_for_127_0_0_1_packets_sent_4_received_4_lost_0_0_loss_21df0791");}
  else result=t("text_command_is_not_recognized_as_an_internal_or_external_command_type_help_b6e9dd48",{command:raw});
  if(result)write(result+'\n');
  if(!sshActive)$('.cmd-line span',body).textContent=pathOf(current)+'>';body.scrollTop=body.scrollHeight;
 }
 const submitCmd=async()=>{
  const command=input.value.trim();input.value='';
  if(command){history.push(command);index=history.length;}
  await execute(command);
 };
 $('form',body).onsubmit=e=>{e.preventDefault();if(!sshActive)submitCmd();};
 $('.cmd-line span',body).textContent=pathOf(current)+'>';
 input.onkeydown=e=>{
  if(sshActive)return; // ssh 会话自己处理回车/Tab/历史
  if(e.key==='Enter'){e.preventDefault();submitCmd();return;} // 导演台合成回车不触发 form 提交
  if(e.key==='Tab'){
   e.preventDefault();
   const value=input.value,parts=value.split(/\s+/),last=parts.at(-1)||'';
   const commands=['help','dir','cd','type','md','rd','copy','move','ren','del','echo','edit','cls','start','ver','date','time','whoami','color','ping','exit',...(XP.zhEdition?['ssh','scp']:[]),'wordpad','charmap','sndrec32','regedit'];
   const pool=parts.length<=1?commands:entries(current).map(entry=>entry.name);
   const matches=pool.filter(name=>name.toLowerCase().startsWith(last.toLowerCase()));
   if(matches.length===1){parts[parts.length-1]=matches[0];input.value=parts.join(' ')+(parts.length<=1?' ':'');}
   else if(matches.length>1)write(matches.join('  '));
   body.scrollTop=body.scrollHeight;return;
  }
  if(e.key==='ArrowUp'){e.preventDefault();input.value=history[Math.max(0,--index)]||'';}if(e.key==='ArrowDown'){e.preventDefault();input.value=history[Math.min(history.length,++index)]||'';}};body.onclick=()=>input.focus();setTimeout(()=>input.focus(),0);return w;
});
})();
