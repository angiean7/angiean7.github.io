'use strict';
// Accessories added for the offline feature set: WordPad, Character Map,
// Sound Recorder and Registry Editor. Original implementations built on the
// same window, menu and virtual-file helpers as the rest of the desktop.
(() => {
const {$,$$,esc,icon,state,register,createWindow,menubar,status,persist,notify,fileName,t}=XP;

// Save text-like content into a virtual folder, asking before overwriting a
// different file with the same name. Returns the file id or null.
async function saveVirtual({title,message,name,parent,content,currentId,named=false}) {
  let nextName=name,id=currentId;
  if(!id){
    if(!named){
      const result=await XP.prompt(title,message,name);
      nextName=fileName(result);
      if(!nextName)return null;
    }
    const existing=state.files.find(f=>f.name===nextName&&f.parent===parent&&!f.deleted);
    if(existing){
      if(!await XP.confirm(t("text_overwrite_file"),t("text_name_already_exists_do_you_want_to_replace_it",{name:nextName})))return null;
      id=existing.id;
    }else id=XP.uniqueId();
  }
  const previous=state.files.find(f=>f.id===id);
  const ok=XP.saveFile({id,name:nextName,type:'text',parent:previous?.parent||parent,content});
  return ok?{id,name:nextName}:null;
}

// A small file picker over one virtual folder, used by WordPad's Open.
function pickFile({title,parent,match,onPick}) {
  const w=createWindow({title,icon:'folder',app:'file-picker',width:440,height:360,fixed:true,modal:true});
  const files=state.files.filter(f=>!f.deleted&&f.parent===parent&&f.type==='text'&&match(f));
  w.body.innerHTML=`<div class="picker-body">${files.length?files.map(f=>`<button class="start-item" data-pick="${esc(f.id)}">${icon(XP.fileIcon(f))}<span><strong>${esc(f.name)}</strong></span></button>`).join(''):`<p>${esc(t("text_this_folder_is_empty"))}</p>`}</div><div class="button-row"><button class="xp-button" data-pick-cancel>${esc(t("text_cancel"))}</button></div>`;
  w.body.onclick=e=>{
    const id=e.target.closest('[data-pick]')?.dataset.pick;
    if(id){w.close();onPick(id);}
    else if(e.target.closest('[data-pick-cancel]'))w.close();
  };
  return w;
}

// ---------------------------------------------------------------- WordPad
// Minimal RTF writer/reader: enough to round-trip documents this program
// saves (fonts, sizes, bold/italic/underline, colour, alignment, bullets).
const RTF_FONTS=['SimSun','Tahoma','Arial','Times New Roman','Courier New'];
function rtfEscape(text){
  let out='';
  for(const ch of text){
    const code=ch.codePointAt(0);
    if(ch==='\\'||ch==='{'||ch==='}')out+='\\'+ch;
    else if(code<128)out+=ch;
    else if(code<=0xffff)out+=`\\u${code>32767?code-65536:code}?`;
    else{const v=code-0x10000,hi=0xd800+(v>>10),lo=0xdc00+(v&0x3ff);out+=`\\u${hi-65536}?\\u${lo-65536}?`;}
  }
  return out;
}
function htmlToRtf(root){
  const colors=['#000000'];
  const colorIndex=hex=>{
    const clean=(hex||'#000000').toLowerCase();
    let i=colors.indexOf(clean);
    if(i<0){colors.push(clean);i=colors.length-1;}
    return i;
  };
  const rgbToHex=value=>{
    const m=String(value||'').match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if(m)return '#'+m.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join('');
    return /^#[0-9a-f]{6}$/i.test(value||'')?value.toLowerCase():'#000000';
  };
  const run=(node,fmt)=>{
    if(node.nodeType===3)return rtfEscape(node.textContent);
    if(node.nodeType!==1)return '';
    const tag=node.tagName.toLowerCase(),next={...fmt};
    if(tag==='b'||tag==='strong')next.b=true;
    if(tag==='i'||tag==='em')next.i=true;
    if(tag==='u')next.u=true;
    if(tag==='br')return '\\line ';
    const style=node.style||{};
    if(style.fontWeight==='bold'||Number(style.fontWeight)>=600)next.b=true;
    if(style.fontStyle==='italic')next.i=true;
    if((style.textDecoration||'').includes('underline'))next.u=true;
    if(style.color)next.cf=colorIndex(rgbToHex(style.color));
    if(style.fontSize)next.fs=Math.round(parseFloat(style.fontSize)*1.5);
    if(style.fontFamily){
      const name=style.fontFamily.replace(/["']/g,'').split(',')[0].trim();
      const i=RTF_FONTS.findIndex(f=>f.toLowerCase()===name.toLowerCase());
      if(i>=0)next.f=i;
    }
    if(node.getAttribute&&node.getAttribute('color'))next.cf=colorIndex(rgbToHex(node.getAttribute('color')));
    const inner=[...node.childNodes].map(child=>run(child,next)).join('');
    if(!inner)return '';
    const codes=`\\f${next.f||0}\\fs${next.fs||18}\\cf${(next.cf||0)+1}${next.b?'\\b':'\\b0'}${next.i?'\\i':'\\i0'}${next.u?'\\ul':'\\ulnone'}`;
    return `{${codes} ${inner}}`;
  };
  const paragraphs=[];
  const blocks=[...root.children].filter(el=>/^(p|div|li|h[1-6])$/i.test(el.tagName));
  const source=blocks.length?blocks:[root];
  for(const block of source){
    const align=(block.style?.textAlign||'').toLowerCase();
    const alignCode=align==='center'?'\\qc':align==='right'?'\\qr':'\\ql';
    const bullet=block.tagName?.toLowerCase()==='li';
    const text=[...block.childNodes].map(child=>run(child,{})).join('')||run(block,{});
    paragraphs.push(`\\pard${alignCode}${bullet?'\\li360\\fi-360 ':''}${bullet?rtfEscape('•  '):''}${text}\\par`);
  }
  const colorTable=colors.map(hex=>{
    const n=parseInt(hex.slice(1),16);
    return `\\red${n>>16&255}\\green${n>>8&255}\\blue${n&255};`;
  }).join('');
  const fontTable=RTF_FONTS.map((name,i)=>`{\\f${i}\\fnil ${name};}`).join('');
  return `{\\rtf1\\ansi\\deff0{\\fonttbl${fontTable}}{\\colortbl;${colorTable}}\\f0\\fs18\\cf1\n${paragraphs.join('\n')}\n}`;
}
function rtfToHtml(rtf){
  const fonts=[],colors=[null];
  let i=0,html='',paragraph='',fmt={b:false,i:false,u:false,cf:0,fs:18,f:0},align='left',depth=0,skipAtDepth=0,ucSkip=1,pendingSkip=0;
  const stack=[];
  const skipping=()=>skipAtDepth>0&&depth>=skipAtDepth;
  const flush=()=>{
    html+=`<p style="text-align:${align}">${paragraph||'<br>'}</p>`;
    paragraph='';align='left';
  };
  const emit=text=>{
    if(!text||skipping())return;
    const style=[
      fmt.b?'font-weight:bold':'',fmt.i?'font-style:italic':'',fmt.u?'text-decoration:underline':'',
      colors[fmt.cf]?`color:${colors[fmt.cf]}`:'',
      fmt.fs?`font-size:${Math.round(fmt.fs/1.5)}px`:'',
      fonts[fmt.f]?`font-family:${fonts[fmt.f]}`:''
    ].filter(Boolean).join(';');
    paragraph+=style?`<span style="${esc(style)}">${esc(text)}</span>`:esc(text);
  };
  // First pass: font and colour tables.
  const fontBlock=rtf.match(/\{\\fonttbl([\s\S]*?)\}\}/);
  if(fontBlock)for(const m of fontBlock[1].matchAll(/\\f(\d+)(?:\\[a-zA-Z]+-?\d* ?)*\s*([^;{}]+);/g))fonts[Number(m[1])]=m[2].trim();
  const colorBlock=rtf.match(/\{\\colortbl;([^}]*)\}/);
  if(colorBlock)for(const m of colorBlock[1].matchAll(/\\red(\d+)\\green(\d+)\\blue(\d+);/g))
    colors.push('#'+[m[1],m[2],m[3]].map(n=>Number(n).toString(16).padStart(2,'0')).join(''));
  const skipGroups=['fonttbl','colortbl','stylesheet','info','pict','object','generator'];
  while(i<rtf.length){
    const ch=rtf[i];
    if(ch==='{'){stack.push({fmt:{...fmt},align});depth++;i++;continue;}
    if(ch==='}'){depth--;if(skipAtDepth&&depth<skipAtDepth)skipAtDepth=0;
      const saved=stack.pop();if(saved){fmt=saved.fmt;align=saved.align;}i++;continue;}
    if(ch==='\\'){
      const rest=rtf.slice(i+1);
      const word=rest.match(/^([a-zA-Z]+)(-?\d+)? ?/);
      const symbol=rest[0];
      if(word){
        const [,name,argText]=word,arg=argText===undefined?null:Number(argText);
        i+=1+word[0].length;
        if(skipGroups.includes(name)&&!skipping()){skipAtDepth=depth;continue;}
        if(skipping())continue;
        if(name==='par')flush();
        else if(name==='line')paragraph+='<br>';
        else if(name==='b')fmt.b=arg!==0;
        else if(name==='i')fmt.i=arg!==0;
        else if(name==='ul')fmt.u=true;
        else if(name==='ulnone')fmt.u=false;
        else if(name==='cf')fmt.cf=arg||0;
        else if(name==='fs')fmt.fs=arg||18;
        else if(name==='f')fmt.f=arg||0;
        else if(name==='ql')align='left';
        else if(name==='qc')align='center';
        else if(name==='qr')align='right';
        else if(name==='uc')ucSkip=arg||0;
        else if(name==='u'&&arg!==null){emit(String.fromCharCode(arg<0?arg+65536:arg));pendingSkip=ucSkip;}
        else if(name==='tab')emit('\t');
        continue;
      }
      if(symbol==="'"){
        const hex=rtf.slice(i+2,i+4);
        if(!skipping()&&/^[0-9a-f]{2}$/i.test(hex))emit(String.fromCharCode(parseInt(hex,16)));
        i+=4;continue;
      }
      if(!skipping()&&['\\','{','}'].includes(symbol))emit(symbol);
      i+=2;continue;
    }
    if(ch==='\n'||ch==='\r'){i++;continue;}
    if(pendingSkip>0){pendingSkip--;i++;continue;}
    if(!skipping())emit(ch);
    i++;
  }
  if(paragraph)flush();
  return html||'<p><br></p>';
}

register('wordpad',(fileId)=>{
  const file=state.files.find(f=>f.id===fileId&&!f.deleted);
  let currentId=file?.id||null,name=file?.name||t("text_untitled");
  const w=createWindow({title:`${name} – ${t("text_wordpad")}`,icon:'documents',app:'wordpad',width:720,height:520,minWidth:480,minHeight:340});
  const setName=next=>{name=next;w.setTitle(`${name} – ${t("text_wordpad")}`);};
  async function save(asNew=false){
    const plain=/\.txt$/i.test(name)&&!asNew;
    let saveName=name;
    if(!currentId||asNew){
      const result=await XP.prompt(t("text_save_as"),t("text_name_for_the_document_it_goes_to_my_documents"),
        name===t("text_untitled")?t("text_document_name_rtf"):name);
      saveName=fileName(result);
      if(!saveName)return false;
      if(!/\.(rtf|txt)$/i.test(saveName))saveName+='.rtf';
    }
    const content=/\.txt$/i.test(saveName)?(page.innerText??page.textContent):htmlToRtf(page);
    const saved=await saveVirtual({title:t("text_save_as"),message:t("text_name_for_the_document_it_goes_to_my_documents"),
      name:saveName,parent:'documents',content,currentId:asNew?null:currentId,named:!currentId||asNew});
    if(!saved)return false;
    currentId=saved.id;setName(saved.name);
    $('span',bar).textContent=t("text_saved_document");
    return true;
  }
  function load(nextFile){
    currentId=nextFile.id;setName(nextFile.name);
    const content=nextFile.content||'';
    page.innerHTML=/^\s*\{\\rtf/.test(content)?rtfToHtml(content)
      :content.split(/\n/).map(line=>`<p>${esc(line)||'<br>'}</p>`).join('');
    updateCount();
  }
  async function findReplace(){
    const find=await XP.prompt(t("text_find_and_replace"),t("text_find_what"));
    if(!find)return;
    const replace=await XP.prompt(t("text_find_and_replace"),t("text_replace_with"));
    if(replace===null)return;
    let count=0;
    const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes){
      if(node.textContent.includes(find)){
        count+=node.textContent.split(find).length-1;
        node.textContent=node.textContent.split(find).join(replace);
      }
    }
    notify(t("text_wordpad"),t("text_replaced_count",{count}));
    updateCount();
  }
  menubar(w,{
    [t("text_file")]:()=>[
      {label:t("text_new"),shortcut:'Ctrl+N',action:()=>{currentId=null;setName(t("text_untitled"));page.innerHTML='<p><br></p>';updateCount();page.focus();}},
      {label:t("text_open_6eca8a50"),shortcut:'Ctrl+O',action:()=>pickFile({title:t("text_open_6eca8a50"),parent:'documents',
        match:f=>/\.(rtf|txt)$/i.test(f.name),onPick:id=>{const f=state.files.find(x=>x.id===id);if(f)load(f);}})},
      {label:t("text_save"),shortcut:'Ctrl+S',action:()=>save()},
      {label:t("text_save_as"),action:()=>save(true)},
      null,{label:t("text_exit"),action:()=>w.close()}],
    [t("text_edit")]:()=>[
      {label:t("text_select_all"),shortcut:'Ctrl+A',action:()=>{page.focus();document.execCommand('selectAll');}},
      {label:t("text_find_and_replace"),shortcut:'Ctrl+H',action:findReplace}],
    [t("text_format")]:()=>[
      {label:t("text_bold"),shortcut:'Ctrl+B',action:()=>command('bold')},
      {label:t("text_italic"),shortcut:'Ctrl+I',action:()=>command('italic')},
      {label:t("text_underline"),shortcut:'Ctrl+U',action:()=>command('underline')},
      null,
      {label:t("text_align_left"),action:()=>command('justifyLeft')},
      {label:t("text_align_center"),action:()=>command('justifyCenter')},
      {label:t("text_align_right"),action:()=>command('justifyRight')},
      {label:t("text_bullets"),action:()=>command('insertUnorderedList')}],
    [t("text_view")]:()=>[{label:t("text_ruler"),checked:!ruler.hidden,action:()=>{ruler.hidden=!ruler.hidden;}}],
    [t("text_help")]:[{label:t("text_wordpad"),action:()=>XP.dialog(t("text_wordpad"),t("text_wordpad_help"))}]
  });
  const bar2=document.createElement('div');bar2.className='wordpad-format';
  bar2.innerHTML=`
    <label>${esc(t("text_font"))} <select data-wp="font" aria-label="${esc(t("text_font"))}">${RTF_FONTS.map(f=>`<option>${esc(f)}</option>`).join('')}</select></label>
    <label>${esc(t("text_font_size"))} <select data-wp="size" aria-label="${esc(t("text_font_size"))}">${[8,9,10,11,12,14,16,18,20,24,28,36].map(n=>`<option ${n===12?'selected':''}>${n}</option>`).join('')}</select></label>
    <button data-wp="bold" aria-label="${esc(t("text_bold"))}" title="${esc(t("text_bold"))}"><b>B</b></button>
    <button data-wp="italic" aria-label="${esc(t("text_italic"))}" title="${esc(t("text_italic"))}"><i>I</i></button>
    <button data-wp="underline" aria-label="${esc(t("text_underline"))}" title="${esc(t("text_underline"))}"><u>U</u></button>
    <label class="wordpad-color">${esc(t("text_text_color"))}<input type="color" data-wp="color" value="#000000" aria-label="${esc(t("text_text_color"))}"></label>
    <button data-wp="justifyLeft" aria-label="${esc(t("text_align_left"))}" title="${esc(t("text_align_left"))}">≡</button>
    <button data-wp="justifyCenter" aria-label="${esc(t("text_align_center"))}" title="${esc(t("text_align_center"))}">≣</button>
    <button data-wp="justifyRight" aria-label="${esc(t("text_align_right"))}" title="${esc(t("text_align_right"))}">≡</button>
    <button data-wp="insertUnorderedList" aria-label="${esc(t("text_bullets"))}" title="${esc(t("text_bullets"))}">•≡</button>`;
  w.body.append(bar2);
  const ruler=document.createElement('div');ruler.className='wordpad-ruler';ruler.setAttribute('aria-label',t("text_ruler"));
  ruler.innerHTML=Array.from({length:17},(_,n)=>`<span>${n}</span>`).join('');
  w.body.append(ruler);
  const page=document.createElement('div');page.className='wordpad-page';page.contentEditable='true';
  page.setAttribute('role','textbox');page.setAttribute('aria-multiline','true');page.setAttribute('aria-label',t("text_wordpad"));
  page.innerHTML='<p><br></p>';w.body.append(page);
  const bar=status(w,t("text_ready"),t("text_characters_count",{count:0}));
  function updateCount(){$('.status-part',bar).textContent=t("text_characters_count",{count:(page.innerText??page.textContent).replace(/\n$/,'').length});}
  function command(name,value=null){page.focus();document.execCommand(name,false,value);updateCount();}
  bar2.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault();});
  bar2.onclick=e=>{
    const action=e.target.closest('button')?.dataset.wp;
    if(action)command(action);
  };
  $('[data-wp=font]',bar2).onchange=e=>command('fontName',e.target.value);
  $('[data-wp=size]',bar2).onchange=e=>{
    page.focus();
    document.execCommand('fontSize',false,'7');
    $$('font[size="7"]',page).forEach(node=>{
      const span=document.createElement('span');
      span.style.fontSize=e.target.value+'px';
      span.innerHTML=node.innerHTML;node.replaceWith(span);
    });
    updateCount();
  };
  $('[data-wp=color]',bar2).oninput=e=>command('foreColor',e.target.value);
  page.addEventListener('input',updateCount);
  w.el.addEventListener('keydown',e=>{
    if(!e.ctrlKey)return;
    const key=e.key.toLowerCase();
    if(key==='s'){e.preventDefault();save(e.shiftKey);}
    if(key==='o'){e.preventDefault();pickFile({title:t("text_open_6eca8a50"),parent:'documents',match:f=>/\.(rtf|txt)$/i.test(f.name),
      onPick:id=>{const f=state.files.find(x=>x.id===id);if(f)load(f);}});}
    if(key==='h'){e.preventDefault();findReplace();}
  });
  if(file)load(file);else updateCount();
  setTimeout(()=>page.focus(),0);
  return w;
});

// ----------------------------------------------------------- Character Map
register('charmap',()=>{
  if(XP.singleton('charmap'))return;
  const w=createWindow({title:t("text_character_map"),icon:'search',app:'charmap',width:560,height:470,minWidth:430,minHeight:360});
  const ranges=[];
  for(let c=0x21;c<=0x7e;c++)ranges.push(c);
  ranges.push(0xa9,0xae,0xb0,0xb1,0xd7,0xf7,0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2026,0x20ac,0xa3,0xa5,
    0x2190,0x2191,0x2192,0x2193,0x2605,0x2606,0x2665,0x266a,0x2713,0x2717,0x25a0,0x25cf,0x25b2,0x25bc);
  for(const ch of '中文字符映射表你好世界朋友电脑桌面开始菜单文件编辑查看帮助')ranges.push(ch.codePointAt(0));
  const chars=[...new Set(ranges)].map(c=>String.fromCodePoint(c));
  let selected=chars[0];
  menubar(w,{[t("text_help")]:[{label:t("text_character_map"),action:()=>XP.dialog(t("text_character_map"),t("text_charmap_help"))}]});
  const body=document.createElement('div');body.className='charmap-body';
  body.innerHTML=`
    <label class="settings-field"><span>${esc(t("text_font"))}</span>
      <select data-cm="font" aria-label="${esc(t("text_font"))}">${RTF_FONTS.map(f=>`<option>${esc(f)}</option>`).join('')}</select></label>
    <div class="charmap-main">
      <div class="charmap-grid" role="listbox" aria-label="${esc(t("text_select_character"))}">
        ${chars.map(ch=>`<button data-char="${esc(ch)}" aria-label="${esc(ch)} U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}">${esc(ch)}</button>`).join('')}
      </div>
      <div class="charmap-side">
        <div class="charmap-preview" data-cm="preview" aria-label="${esc(t("text_character_preview"))}"></div>
        <div data-cm="code" role="status"></div>
      </div>
    </div>
    <label class="settings-field"><span>${esc(t("text_characters_to_copy"))}</span>
      <input type="text" data-cm="copy" aria-label="${esc(t("text_characters_to_copy"))}"></label>
    <div class="button-row">
      <button class="xp-button" data-cm="select">${esc(t("text_select_button"))}</button>
      <button class="xp-button primary" data-cm="copybtn">${esc(t("text_copy"))}</button>
    </div>`;
  w.body.append(body);
  const preview=$('[data-cm=preview]',body),code=$('[data-cm=code]',body),copyBox=$('[data-cm=copy]',body);
  function show(ch){
    selected=ch;preview.textContent=ch;
    code.textContent=t("text_unicode_code",{code:'U+'+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')});
    $$('[data-char]',body).forEach(b=>b.classList.toggle('selected',b.dataset.char===ch));
  }
  const add=()=>{copyBox.value+=selected;copyBox.focus();};
  body.onclick=async e=>{
    const charButton=e.target.closest('[data-char]');
    if(charButton){show(charButton.dataset.char);return;}
    const action=e.target.closest('[data-cm]')?.dataset.cm;
    if(action==='select')add();
    if(action==='copybtn'){
      const text=copyBox.value||selected;
      try{await navigator.clipboard.writeText(text);}
      catch{copyBox.value=text;copyBox.select();document.execCommand('copy');}
      notify(t("text_character_map"),text);
    }
  };
  body.ondblclick=e=>{if(e.target.closest('[data-char]'))add();};
  $('[data-cm=font]',body).onchange=e=>{
    $('.charmap-grid',body).style.fontFamily=e.target.value;
    preview.style.fontFamily=e.target.value;
  };
  show(selected);
  return w;
});

// ----------------------------------------------------------- Sound Recorder
function encodeWav(samples,sampleRate){
  const buffer=new ArrayBuffer(44+samples.length*2),view=new DataView(buffer);
  const writeText=(offset,text)=>{for(let i=0;i<text.length;i++)view.setUint8(offset+i,text.charCodeAt(i));};
  writeText(0,'RIFF');view.setUint32(4,36+samples.length*2,true);writeText(8,'WAVEfmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);writeText(36,'data');
  view.setUint32(40,samples.length*2,true);
  samples.forEach((sample,i)=>{
    const clamped=Math.max(-1,Math.min(1,sample));
    view.setInt16(44+i*2,clamped<0?clamped*0x8000:clamped*0x7fff,true);
  });
  let binary='';const bytes=new Uint8Array(buffer);
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return 'data:audio/wav;base64,'+btoa(binary);
}
function decodeWav(dataUri){
  const base64=String(dataUri||'').split(',')[1];
  if(!base64)return null;
  const binary=atob(base64),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const view=new DataView(bytes.buffer);
  if(bytes.length<44)return null;
  const sampleRate=view.getUint32(24,true),count=Math.floor((bytes.length-44)/2);
  const samples=new Float32Array(count);
  for(let i=0;i<count;i++)samples[i]=view.getInt16(44+i*2,true)/0x8000;
  return {samples,sampleRate};
}
register('recorder',(fileId)=>{
  const file=state.files.find(f=>f.id===fileId&&!f.deleted);
  let currentId=file?.id||null,name=file?.name||t("text_untitled");
  let samples=new Float32Array(0),sampleRate=44100;
  let context=null,stream=null,processor=null,source=null,chunks=[],recording=false,playing=null,playStarted=0,frame=0;
  const decoded=file?decodeWav(file.content):null;
  if(decoded){samples=decoded.samples;sampleRate=decoded.sampleRate;}
  const w=createWindow({title:`${name} – ${t("text_sound_recorder")}`,icon:'volume',app:'recorder',width:520,height:360,minWidth:430,minHeight:300});
  const setName=next=>{name=next;w.setTitle(`${name} – ${t("text_sound_recorder")}`);};
  async function save(asNew=false){
    if(!samples.length){XP.dialog(t("text_sound_recorder"),t("text_no_recording_yet"));return;}
    let saveName=name;
    if(!currentId||asNew){
      const result=await XP.prompt(t("text_save_as"),t("text_recording_saved"),
        name===t("text_untitled")?t("text_recording_name_wav"):name);
      saveName=fileName(result);
      if(!saveName)return;
      if(!/\.wav$/i.test(saveName))saveName+='.wav';
    }
    const saved=await saveVirtual({title:t("text_save_as"),message:t("text_recording_saved"),
      name:saveName,parent:'music',content:encodeWav(samples,sampleRate),currentId:asNew?null:currentId});
    if(saved){currentId=saved.id;setName(saved.name);notify(t("text_sound_recorder"),t("text_recording_saved"));}
  }
  function effect(kind){
    if(!samples.length){XP.dialog(t("text_sound_recorder"),t("text_no_recording_yet"));return;}
    if(kind==='volume-up')samples=samples.map(s=>Math.max(-1,Math.min(1,s*1.25)));
    if(kind==='volume-down')samples=samples.map(s=>s*0.8);
    if(kind==='speed-up'||kind==='speed-down'){
      const factor=kind==='speed-up'?1.25:0.8,length=Math.max(1,Math.floor(samples.length/factor));
      const next=new Float32Array(length);
      for(let i=0;i<length;i++)next[i]=samples[Math.min(samples.length-1,Math.floor(i*factor))];
      samples=next;
    }
    if(kind==='echo'){
      const delay=Math.floor(sampleRate*0.25),next=new Float32Array(samples.length+delay);
      samples.forEach((s,i)=>{next[i]+=s;next[i+delay]+=s*0.4;});
      samples=next.map(s=>Math.max(-1,Math.min(1,s)));
    }
    if(kind==='reverse')samples=Float32Array.from(samples).reverse();
    draw();updateStatus();
  }
  menubar(w,{
    [t("text_file")]:()=>[
      {label:t("text_new"),action:()=>{stopAll();samples=new Float32Array(0);currentId=null;setName(t("text_untitled"));draw();updateStatus();}},
      {label:t("text_save"),shortcut:'Ctrl+S',action:()=>save()},
      {label:t("text_save_as"),action:()=>save(true)},
      null,{label:t("text_exit"),action:()=>w.close()}],
    [t("text_effects")]:()=>[
      {label:t("text_increase_volume"),action:()=>effect('volume-up')},
      {label:t("text_decrease_volume"),action:()=>effect('volume-down')},
      {label:t("text_increase_speed"),action:()=>effect('speed-up')},
      {label:t("text_decrease_speed"),action:()=>effect('speed-down')},
      {label:t("text_add_echo"),action:()=>effect('echo')},
      {label:t("text_reverse"),action:()=>effect('reverse')}],
    [t("text_help")]:[{label:t("text_sound_recorder"),action:()=>XP.dialog(t("text_sound_recorder"),t("text_recorder_help"))}]
  });
  const body=document.createElement('div');body.className='recorder-body';
  body.innerHTML=`
    <canvas class="recorder-wave" width="460" height="110" aria-label="${esc(t("text_sound_recorder"))}"></canvas>
    <div class="recorder-controls">
      <button class="recorder-button record" data-rec="record" aria-label="${esc(t("text_record"))}" title="${esc(t("text_record"))}">●</button>
      <button class="recorder-button" data-rec="play" aria-label="${esc(t("text_play"))}" title="${esc(t("text_play"))}">▶</button>
      <button class="recorder-button" data-rec="stop" aria-label="${esc(t("text_stop"))}" title="${esc(t("text_stop"))}">■</button>
    </div>`;
  w.body.append(body);
  const canvas=$('canvas',body),ctx=canvas.getContext('2d');
  const bar=status(w,t("text_ready"),t("text_duration_seconds",{seconds:'0.0'}));
  function updateStatus(message){
    if(message)$('span',bar).textContent=message;
    $('.status-part',bar).textContent=t("text_duration_seconds",{seconds:(samples.length/sampleRate).toFixed(1)});
  }
  function draw(progress=-1){
    const {width,height}=canvas;
    ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#0a5c2e';ctx.beginPath();ctx.moveTo(0,height/2);ctx.lineTo(width,height/2);ctx.stroke();
    if(samples.length){
      ctx.strokeStyle='#39ff6a';ctx.beginPath();
      const perPixel=Math.max(1,Math.floor(samples.length/width));
      for(let x=0;x<width;x++){
        let min=1,max=-1;
        for(let i=0;i<perPixel;i++){
          const s=samples[Math.min(samples.length-1,x*perPixel+i)]||0;
          min=Math.min(min,s);max=Math.max(max,s);
        }
        ctx.moveTo(x,height/2-max*height/2);ctx.lineTo(x,height/2-min*height/2+1);
      }
      ctx.stroke();
    }
    if(progress>=0){
      ctx.strokeStyle='#fff';ctx.beginPath();
      ctx.moveTo(progress*width,0);ctx.lineTo(progress*width,height);ctx.stroke();
    }
  }
  function ensureContext(){
    if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==='suspended')context.resume();
    return context;
  }
  async function startRecording(){
    stopAll();
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
    }catch{
      XP.dialog(t("text_sound_recorder"),t("text_microphone_denied"),{icon:'error'});
      return;
    }
    const ac=ensureContext();sampleRate=ac.sampleRate;chunks=[];
    source=ac.createMediaStreamSource(stream);
    processor=ac.createScriptProcessor(4096,1,1);
    processor.onaudioprocess=e=>chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    source.connect(processor);processor.connect(ac.destination);
    recording=true;updateStatus(t("text_recording"));
    $('[data-rec=record]',body).classList.add('active');
  }
  function stopRecording(){
    if(!recording)return;
    recording=false;
    processor?.disconnect();source?.disconnect();
    stream?.getTracks().forEach(track=>track.stop());
    processor=source=stream=null;
    const total=chunks.reduce((sum,c)=>sum+c.length,0);
    samples=new Float32Array(total);
    let offset=0;for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length;}
    chunks=[];
    $('[data-rec=record]',body).classList.remove('active');
    draw();updateStatus(t("text_ready"));
  }
  function stopPlaying(){
    if(playing){try{playing.stop();}catch{}playing=null;}
    cancelAnimationFrame(frame);draw();
  }
  function stopAll(){stopRecording();stopPlaying();}
  function play(){
    if(!samples.length){XP.dialog(t("text_sound_recorder"),t("text_no_recording_yet"));return;}
    stopAll();
    const ac=ensureContext();
    const buffer=ac.createBuffer(1,samples.length,sampleRate);
    buffer.copyToChannel(samples,0);
    playing=ac.createBufferSource();playing.buffer=buffer;playing.connect(ac.destination);
    playStarted=ac.currentTime;
    playing.onended=()=>{playing=null;cancelAnimationFrame(frame);draw();updateStatus(t("text_ready"));};
    playing.start();
    const tick=()=>{
      if(!playing)return;
      const progress=(ac.currentTime-playStarted)/(samples.length/sampleRate);
      draw(Math.min(1,progress));
      frame=requestAnimationFrame(tick);
    };
    tick();
  }
  body.onclick=e=>{
    const action=e.target.closest('[data-rec]')?.dataset.rec;
    if(action==='record')recording?stopRecording():startRecording();
    if(action==='play')play();
    if(action==='stop'){stopAll();updateStatus(t("text_ready"));}
  };
  w.el.addEventListener('keydown',e=>{
    if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();save(e.shiftKey);}
  });
  w.cleanup.push(()=>{stopAll();context?.close?.();});
  draw();updateStatus();
  return w;
});

// ---------------------------------------------------------- Registry Editor
function defaultRegistry(){
  const key=(values={},children={})=>({values,children});
  const sz=data=>({type:'REG_SZ',data}),dword=data=>({type:'REG_DWORD',data});
  return {
    'HKEY_CLASSES_ROOT':key({'(Default)':sz('')},{
      '.txt':key({'(Default)':sz('txtfile')}),
      '.rtf':key({'(Default)':sz('rtffile')}),
      '.wav':key({'(Default)':sz('wavfile')})
    }),
    'HKEY_CURRENT_USER':key({},{
      'Control Panel':key({},{
        'Desktop':key({Wallpaper:sz('Bliss'),TileWallpaper:sz('0')}),
        'Mouse':key({MouseSensitivity:sz('10')})
      }),
      'Software':key({},{
        'Microsoft':key({},{
          'Windows':key({},{
            'CurrentVersion':key({RegisteredOwner:sz(state.user)},{
              'Explorer':key({ShellState:dword(36)})
            })
          })
        })
      })
    }),
    'HKEY_LOCAL_MACHINE':key({},{
      'SOFTWARE':key({},{
        'Microsoft':key({},{
          'Windows NT':key({},{
            'CurrentVersion':key({
              ProductName:sz('Microsoft Windows XP'),
              CurrentVersion:sz('5.1'),
              CurrentBuildNumber:sz('2600'),
              RegisteredOrganization:sz('')
            })
          }),
          'Windows':key({},{
            'CurrentVersion':key({},{
              'Run':key({}),
              'Uninstall':key({})
            })
          })
        })
      }),
      'SYSTEM':key({},{
        'CurrentControlSet':key({},{
          'Control':key({WaitToKillServiceTimeout:sz('20000')},{
            'ComputerName':key({},{
              'ComputerName':key({ComputerName:sz(state.computerName||'OTTHONI-PC')})
            })
          })
        })
      })
    }),
    'HKEY_USERS':key({},{'.DEFAULT':key({})}),
    'HKEY_CURRENT_CONFIG':key({},{'Software':key({})})
  };
}
register('regedit',()=>{
  if(XP.singleton('regedit'))return;
  if(!state.registry||typeof state.registry!=='object'||Array.isArray(state.registry))
    state.registry=defaultRegistry();
  const registry=state.registry;
  let selectedPath=['HKEY_CURRENT_USER'],expanded=new Set(['HKEY_CURRENT_USER','HKEY_LOCAL_MACHINE']);
  const w=createWindow({title:t("text_registry_editor"),icon:'control',app:'regedit',width:720,height:490,minWidth:520,minHeight:360});
  const nodeAt=path=>path.reduce((node,name)=>node?.children?.[name],{children:registry});
  async function editValue(name){
    const node=nodeAt(selectedPath),value=node?.values?.[name];
    if(!value)return;
    const result=await XP.prompt(t("text_edit_value"),`${name} (${value.type})`,String(value.data));
    if(result===null)return;
    value.data=value.type==='REG_DWORD'?(parseInt(result,10)||0):result;
    persist();render();
  }
  function exportText(){
    const lines=['Windows Registry Editor Version 5.00',''];
    const walk=(path,node)=>{
      lines.push(`[${path.join('\\')}]`);
      for(const [name,value] of Object.entries(node.values||{})){
        const label=name==='(Default)'?'@':`"${name.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"`;
        lines.push(value.type==='REG_DWORD'
          ?`${label}=dword:${(Number(value.data)>>>0).toString(16).padStart(8,'0')}`
          :`${label}="${String(value.data).replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"`);
      }
      lines.push('');
      for(const [name,child] of Object.entries(node.children||{}))walk([...path,name],child);
    };
    for(const [name,node] of Object.entries(registry))walk([name],node);
    return lines.join('\r\n');
  }
  async function exportRegistry(){
    const saved=await saveVirtual({title:t("text_export_registry"),message:t("text_registry_exported"),
      name:'registry.reg',parent:'documents',content:exportText(),currentId:null});
    if(saved)notify(t("text_registry_editor"),t("text_registry_exported"));
  }
  async function find(){
    const query=await XP.prompt(t("text_find_registry"),t("text_find_what"));
    if(!query)return;
    const needle=query.toLowerCase();let found=null;
    const walk=(path,node)=>{
      if(found)return;
      if(path.join('\\').toLowerCase().includes(needle)||
         Object.entries(node.values||{}).some(([n,v])=>n.toLowerCase().includes(needle)||String(v.data).toLowerCase().includes(needle))){
        found=path;return;
      }
      for(const [name,child] of Object.entries(node.children||{}))walk([...path,name],child);
    };
    for(const [name,node] of Object.entries(registry))walk([name],node);
    if(found){
      selectedPath=found;
      found.forEach((_,i)=>expanded.add(found.slice(0,i+1).join('\\')));
      render();
    }else notify(t("text_registry_editor"),t("text_cannot_find_text",{text:query}));
  }
  menubar(w,{
    [t("text_file")]:()=>[
      {label:t("text_export_registry"),action:exportRegistry},
      null,{label:t("text_exit"),action:()=>w.close()}],
    [t("text_edit")]:()=>[{label:t("text_find_registry"),shortcut:'Ctrl+F',action:find}],
    [t("text_help")]:[{label:t("text_registry_editor"),action:()=>XP.dialog(t("text_registry_editor"),t("text_regedit_help"))}]
  });
  const body=document.createElement('div');body.className='regedit-body';
  body.innerHTML='<div class="regedit-tree" role="tree" aria-label="'+esc(t("text_registry_key"))+'"></div><div class="regedit-values"></div>';
  w.body.append(body);
  const bar=status(w,'');
  function treeHtml(children,path,depth){
    return Object.entries(children).map(([name,node])=>{
      const here=[...path,name],id=here.join('\\'),open=expanded.has(id);
      const hasChildren=Object.keys(node.children||{}).length>0;
      return `<div class="regedit-node" style="padding-left:${depth*15}px">
        <button class="regedit-twist" data-twist="${esc(id)}" aria-label="${open?esc(t("text_collapse")):esc(t("text_expand"))}">${hasChildren?(open?'−':'+'):''}</button>
        <button class="regedit-key ${selectedPath.join('\\')===id?'selected':''}" data-key="${esc(id)}" role="treeitem" aria-selected="${selectedPath.join('\\')===id}">${icon('folder')}<span>${esc(name)}</span></button>
      </div>${open?treeHtml(node.children||{},here,depth+1):''}`;
    }).join('');
  }
  function render(){
    $('.regedit-tree',body).innerHTML=treeHtml(registry,[],0);
    const node=nodeAt(selectedPath);
    const rows=Object.entries(node?.values||{}).map(([name,value])=>
      `<tr data-value="${esc(name)}" tabindex="0"><td>${esc(name==='(Default)'?t("text_default_value"):name)}</td><td>${esc(value.type)}</td><td>${esc(value.type==='REG_DWORD'?'0x'+(Number(value.data)>>>0).toString(16).padStart(8,'0')+' ('+value.data+')':value.data)}</td></tr>`).join('');
    $('.regedit-values',body).innerHTML=`<table class="regedit-table"><thead><tr><th>${esc(t("text_value_name"))}</th><th>${esc(t("text_type"))}</th><th>${esc(t("text_value_data"))}</th></tr></thead><tbody>${rows}</tbody></table>`;
    $('span',bar).textContent=selectedPath.join('\\');
  }
  body.onclick=e=>{
    const twist=e.target.closest('[data-twist]');
    if(twist){
      const id=twist.dataset.twist;
      expanded.has(id)?expanded.delete(id):expanded.add(id);
      render();return;
    }
    const keyButton=e.target.closest('[data-key]');
    if(keyButton){selectedPath=keyButton.dataset.key.split('\\');render();}
  };
  body.ondblclick=e=>{
    const row=e.target.closest('[data-value]');
    if(row)editValue(row.dataset.value);
  };
  body.addEventListener('keydown',e=>{
    const row=e.target.closest?.('[data-value]');
    if(row&&e.key==='Enter'){e.preventDefault();editValue(row.dataset.value);}
    if(e.ctrlKey&&e.key.toLowerCase()==='f'){e.preventDefault();find();}
  });
  render();
  return w;
});
})();
