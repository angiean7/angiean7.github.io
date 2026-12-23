'use strict';
/* 千千静听 TTPlayer — original-code recreation, deep-purple glass skin (vertical main/EQ/playlist).
   Icon images from https://github.com/Sonic853/TTPlayer (MIT License,
   Copyright (c) 2026 Sonic853; see assets/ttplayer/LICENSE-TTPlayer.txt).
   That repository contains no skin images, so the skin is original CSS.
   The first default tracks are the user's own purchased mp3s in
   assets/music/ (LOCAL ONLY — do not commit/publish them); the rest are
   WebAudio-synthesized melodies. Users can also add local audio files.
   Everything plays through a real 10-band BiquadFilter equalizer. */
(() => {
  const {$,$$,esc,icon,state}=XP;
  const BANDS=[31,62,125,250,500,1000,2000,4000,8000,16000];
  const BAND_LABELS=['31','62','125','250','500','1K','2K','4K','8K','16K'];
  const MODES=['顺序播放','列表循环','单曲循环','随机播放'];
  // Pentatonic-ish synth patterns per default track (note offsets + tempo).
  const TUNES=[
    {base:220,tempo:112,notes:[0,4,7,12,7,4,2,4,0,4,7,9,7,4,2,0]},
    {base:196,tempo:84,notes:[0,2,4,7,9,7,4,2,0,2,4,2,0,-3,0,2]},
    {base:262,tempo:92,notes:[7,9,12,9,7,4,7,9,4,7,9,7,4,2,4,0]},
    {base:174,tempo:76,notes:[0,4,7,4,9,7,4,2,0,2,4,7,4,2,0,0]}
  ];
  const DEFAULT_TRACKS=[
    {title:'CHANGE - 泫雅',dur:211,url:'assets/music/change.mp3',builtin:true},
    {title:'说出愿望吧 (Genie) - 少女时代',dur:231,url:'assets/music/genie.mp3',builtin:true},
    {title:'Girlfriend - Avril Lavigne',dur:217,url:'assets/music/girlfriend.mp3',builtin:true},
    {title:'Beyond Tomorrow - Blush',dur:227,url:'assets/music/beyond-tomorrow.mp3',builtin:true},
    {title:'Aerosmith - Amazing',dur:356},
    {title:'Matthew Lien - Bressanone',dur:336},
    {title:'五轮真弓 - 恋人よ',dur:246},
    {title:'有多少爱可以重来 - 迪克牛仔',dur:293}
  ];
  const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  XP.register('ttplayer',()=>{
    if(XP.singleton('ttplayer'))return;
    const saved=state.ttplayer||{};
    const w=XP.createWindow({title:'千千静听',icon:'ttplayer',app:'ttplayer',className:'tt-window',width:340,height:530,minWidth:300,minHeight:420});
    let tracks=DEFAULT_TRACKS.map((t,i)=>({...t,synth:i}));
    let current=Math.min(saved.current||0,tracks.length-1),selected=current;
    let playing=false,position=0,mode=saved.mode||1,volume=saved.volume??.8;
    let eq=Array.isArray(saved.eq)&&saved.eq.length===11?saved.eq.slice():Array(11).fill(0);
    let balance=saved.balance||0,surround=saved.surround||0,eqOn=saved.eqOn!==false,presetIdx=0;
    let showList=saved.showList!==false,showEq=saved.showEq!==false,showLrc=!!saved.showLrc;
    let ctx,analyser,master,preamp,filters=[],panner,mediaEl,mediaSrc,synthTimer=null,noteIdx=0,raf=0,lastTick=0,disposed=false,pendingSeek=null;
    const urls=[];
    const save=()=>{state.ttplayer={current:Math.min(current,DEFAULT_TRACKS.length-1),mode,volume,eq,balance,surround,eqOn,showList,showEq,showLrc};XP.persist();};
    const shell=document.createElement('div');shell.className='tt-shell';
    shell.innerHTML=`
    <section class="tt-pane tt-main">
      <div class="tt-title-row"><span class="tt-title" data-title>标题: 千千静听 4.6.9</span><span class="tt-time" data-clock>00:00</span></div>
      <div class="tt-screen">
        <canvas class="tt-spectrum" width="190" height="64"></canvas>
        <div class="tt-screen-right">
          <div class="tt-status" data-status>状态: 停止&nbsp;&nbsp;立体声</div>
          <div class="tt-volrow"><button class="tt-mute" data-act="mute" title="静音">🔊</button>
            <input class="tt-vol" type="range" min="0" max="100" value="${Math.round(volume*100)}" aria-label="音量"></div>
          <div class="tt-toggles">
            <button class="tt-toggle" data-toggle="list" title="播放列表">PL</button>
            <button class="tt-toggle" data-toggle="eq" title="均衡器">EQ</button>
            <button class="tt-toggle" data-toggle="lyrics" title="歌词秀">LRC</button>
          </div>
        </div>
      </div>
      <div class="tt-seekrow"><input class="tt-seek" type="range" min="0" max="1000" value="0" aria-label="播放进度"></div>
      <div class="tt-controls">
        <button class="tt-round" data-act="stop" title="停止">■</button>
        <button class="tt-round" data-act="prev" title="上一首">⏮</button>
        <button class="tt-round tt-play" data-act="play" title="播放/暂停">▶</button>
        <button class="tt-round" data-act="next" title="下一首">⏭</button>
        <button class="tt-round" data-act="eject" title="打开音乐文件（可多选）">⏏</button>
      </div>
    </section>
    <section class="tt-pane" data-pane="lyrics" style="display:none">
      <div class="tt-pane-head"><span>歌词秀</span><span class="sp"></span><button class="tt-head-btn" data-close-pane="lyrics">✕</button></div>
      <div class="tt-lyrics"><div class="tt-lyrics-inner" data-lyrics></div></div>
    </section>
    <section class="tt-pane" data-pane="eq">
      <div class="tt-pane-head"><span>均衡器</span><span class="sp"></span><span class="tt-eq-btns">
        <button class="tt-eqbtn tt-eqon" data-act="eqon" title="均衡器开关">ON</button>
        <button class="tt-eqbtn" data-act="eqflat" title="重置均衡器">RESET</button>
        <button class="tt-eqbtn" data-act="preset" title="均衡器预设">PRESETS</button></span>
        <button class="tt-head-btn" data-close-pane="eq">✕</button></div>
      <div class="tt-eq-body">
        <div class="tt-eq-left">
          <label title="平衡"><input type="range" min="-50" max="50" value="${balance}" data-balance aria-label="平衡"></label>
          <label title="环绕"><input type="range" min="0" max="100" value="${surround}" data-surround aria-label="环绕"></label>
        </div>
        <div class="tt-db"><span>+12DB</span><span>0DB</span><span>-12DB</span></div>
        <div class="tt-eq-bands" data-bands></div>
      </div>
    </section>
    <section class="tt-pane tt-list" data-pane="list">
      <div class="tt-pane-head"><span>播放列表</span><span class="sp"></span><button class="tt-head-btn" data-close-pane="list">✕</button></div>
      <div class="tt-list-tools">
        <button class="tt-tool tt-add" data-act="add" title="添加音乐文件（可多选）">＋</button>
        <button class="tt-tool" data-act="del" title="删除选中">－</button>
        <button class="tt-tool" data-act="side" title="列表栏">☰</button>
        <button class="tt-tool" data-act="sort" title="按名称排序">⇅</button>
        <button class="tt-tool" data-act="search" title="搜索">🔍</button>
        <span class="sp"></span>
        <button class="tt-tool" data-act="add" title="打开音乐文件（可多选）">📄</button>
        <button class="tt-tool tt-modebtn" data-act="mode" title="播放模式">M</button>
      </div>
      <div class="tt-list-body"><div class="tt-list-side">[默认]<br><span data-local-count>[本地 0]</span></div><div class="tt-tracks" data-tracks></div></div>
    </section>`;
    w.body.append(shell);
    const input=document.createElement('input');input.type='file';input.accept='audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac';input.multiple=true;input.className='tt-file-input';input.setAttribute('aria-label','选择音乐文件');w.body.append(input);
    const canvas=$('.tt-spectrum',shell),g=canvas.getContext('2d');
    // Equalizer sliders: Preamp + 10 bands
    const bandsEl=$('[data-bands]',shell);
    bandsEl.innerHTML=BAND_LABELS.map((label,i)=>
      `<label class="tt-band"><input type="range" min="-12" max="12" step="1" value="${eq[i+1]}" data-eq="${i+1}" aria-label="${label}Hz"></label>`).join('');
    function ensureAudio(){
      if(ctx)return;
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.72;analyser.minDecibels=-88;analyser.maxDecibels=-22;
      master=ctx.createGain();master.gain.value=volume;
      panner=ctx.createStereoPanner?ctx.createStereoPanner():null;
      preamp=ctx.createGain();preamp.gain.value=eqOn?Math.pow(10,eq[0]/20):1;
      filters=BANDS.map((f,i)=>{const b=ctx.createBiquadFilter();b.type='peaking';b.frequency.value=f;b.Q.value=1;b.gain.value=eqOn?eq[i+1]:0;return b;});
      let node=preamp;filters.forEach(b=>{node.connect(b);node=b;});
      node.connect(analyser);analyser.connect(master);
      if(panner){master.connect(panner);panner.connect(ctx.destination);panner.pan.value=balance/50;}
      else master.connect(ctx.destination);
      mediaEl=document.createElement('audio');mediaEl.preload='metadata';
      mediaEl.addEventListener('ended',()=>onEnded());
      mediaEl.addEventListener('loadedmetadata',()=>{const t=tracks[current];if(t&&t.url&&Number.isFinite(mediaEl.duration)){t.dur=mediaEl.duration;renderList();}if(pendingSeek!=null){try{mediaEl.currentTime=pendingSeek;}catch{}pendingSeek=null;}});
      mediaEl.addEventListener('error',()=>{if(tracks[current]?.url){playing=false;sync();XP.notify('千千静听','这个文件播放不了，换一首试试。');}});
    }
    function synthNote(){
      const tune=TUNES[tracks[current].synth%TUNES.length];
      const semis=tune.notes[noteIdx%tune.notes.length];noteIdx++;
      const freq=tune.base*Math.pow(2,semis/12),beat=60/tune.tempo/2;
      const osc=ctx.createOscillator(),gn=ctx.createGain();
      osc.type='triangle';osc.frequency.value=freq;
      gn.gain.setValueAtTime(.0001,ctx.currentTime);
      gn.gain.exponentialRampToValueAtTime(.5,ctx.currentTime+.03);
      gn.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+beat*1.8);
      osc.connect(gn);gn.connect(preamp);osc.start();osc.stop(ctx.currentTime+beat*2);
      // soft bass every 4 notes
      if(noteIdx%4===1){const b=ctx.createOscillator(),bg=ctx.createGain();b.type='sine';b.frequency.value=tune.base/2;
        bg.gain.setValueAtTime(.25,ctx.currentTime);bg.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+beat*4);
        b.connect(bg);bg.connect(preamp);b.start();b.stop(ctx.currentTime+beat*4);}
      synthTimer=setTimeout(()=>{if(playing&&!disposed)synthNote();},beat*1000);
    }
    function stopSynth(){clearTimeout(synthTimer);synthTimer=null;}
    function startPlayback(){
      ensureAudio();ctx.resume();
      const t=tracks[current];
      if(t.url){stopSynth();if(mediaEl.src!==t.url){mediaEl.src=t.url;if(!mediaSrc){mediaSrc=ctx.createMediaElementSource(mediaEl);mediaSrc.connect(preamp);}}
        if(mediaEl.readyState>=1){try{mediaEl.currentTime=Math.min(position,t.dur||position);}catch{}}
        else pendingSeek=position;
        const pr=mediaEl.play();if(pr)pr.catch(()=>{playing=false;sync();XP.notify('千千静听','已加入列表，点播放键开始播放。');});}
      else{if(mediaEl)mediaEl.pause();stopSynth();synthNote();}
      playing=true;lastTick=performance.now();tick();sync();
    }
    function pausePlayback(){playing=false;stopSynth();if(mediaEl)mediaEl.pause();sync();}
    function load(index,autoplay){
      if(!tracks[index])return;
      current=selected=index;position=0;noteIdx=0;
      if(mediaEl){mediaEl.pause();mediaEl.removeAttribute('src');}
      renderList();renderLyrics();sync();save();
      if(autoplay)startPlayback();else pausePlayback();
    }
    function onEnded(){
      if(mode===2){position=0;startPlayback();return;}
      if(mode===3&&tracks.length>1){let n;do{n=Math.floor(Math.random()*tracks.length);}while(n===current);load(n,true);return;}
      if(current<tracks.length-1)load(current+1,true);
      else if(mode===1)load(0,true);
      else{playing=false;position=0;sync();}
    }
    function tick(){
      cancelAnimationFrame(raf);
      const step=now=>{
        if(disposed)return;
        if(playing){
          const t=tracks[current];
          position=t.url&&mediaEl?mediaEl.currentTime:position+(now-lastTick)/1000;
          if(!t.url&&position>=t.dur){onEnded();}
          syncClock();
        }
        lastTick=now;drawSpectrum();raf=requestAnimationFrame(step);
      };
      raf=requestAnimationFrame(step);
    }
    const specLevels=new Array(92).fill(0),specPeaks=new Array(92).fill(0);
    function drawSpectrum(){
      const W=canvas.width,H=canvas.height;
      g.clearRect(0,0,W,H);
      const bars=specLevels.length,bw=W/bars;
      let data=null;
      if(analyser&&playing){data=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(data);}
      const nyq=ctx?ctx.sampleRate/2:22050;
      for(let i=0;i<bars;i++){
        let v=0;
        if(data){
          const f0=40*Math.pow(12000/40,i/bars),f1=40*Math.pow(12000/40,(i+1)/bars);
          const b0=Math.max(1,Math.floor(f0/nyq*data.length)),b1=Math.max(b0+1,Math.floor(f1/nyq*data.length));
          let sum=0;for(let b=b0;b<b1&&b<data.length;b++)sum=Math.max(sum,data[b]);
          v=Math.pow(sum/255,1.3);
        }
        specLevels[i]=Math.max(v,specLevels[i]*(playing?.82:.86));
        if(specLevels[i]<.01)specLevels[i]=0;
        specPeaks[i]=Math.max(specLevels[i],specPeaks[i]-.012);
        const h=Math.max(1.5,specLevels[i]*H*.8);
        const grad=g.createLinearGradient(0,H,0,H-h);
        grad.addColorStop(0,'#3a6fd8');grad.addColorStop(.6,'#5e9bf0');grad.addColorStop(1,'#a8d4ff');
        g.fillStyle=grad;
        g.fillRect(i*bw+.5,H-h,Math.max(1,bw-1.6),h);
        if(specPeaks[i]>.03){g.fillStyle='#eaf6ff';g.fillRect(i*bw+.5,H-specPeaks[i]*H*.8-2,Math.max(1,bw-1.6),2);}
      }
    }
    function renderLyrics(){
      $('[data-lyrics]',shell).innerHTML='<p class="cur">千千静听 4.6.9</p>';
      $('[data-lyrics]',shell).style.transform='translateY(-8px)';
    }
    function syncLyrics(){}
    function renderList(){
      $('[data-tracks]',shell).innerHTML=tracks.map((t,i)=>
        `<button class="tt-track${t.url?' file':''}${i===selected?' sel':''}${i===current&&playing?' playing':''}" data-track="${i}" title="${t.file?'本地文件，双击播放':'默认曲目，双击播放'}"><span>${i+1}.</span><span class="nm">${esc(t.title)}</span>${t.file?'<span class="tt-local">本地</span>':''}<span>${t.dur?fmt(t.dur):'--:--'}</span></button>`).join('');
      const lc=$('[data-local-count]',shell);if(lc)lc.textContent=`[本地 ${tracks.filter(t=>t.file).length}]`;
    }
    function syncClock(){
      $('[data-clock]',shell).textContent=fmt(position);
      const t=tracks[current];
      $('.tt-seek',shell).value=t.dur?Math.round(position/t.dur*1000):0;
      syncLyrics();
    }
    function sync(){
      $('[data-act=play]',shell).textContent=playing?'❚❚':'▶';
      $('[data-title]',shell).textContent='标题: '+(playing||position>0?tracks[current].title:'千千静听 4.6.9');
      $('[data-status]',shell).innerHTML='状态: '+(playing?'播放':position>0?'暂停':'停止')+'&nbsp;&nbsp;立体声';
      $('.tt-modebtn',shell).title='播放模式：'+MODES[mode];
      $('[data-act=eqon]',shell).classList.toggle('on',eqOn);
      $('[data-act=eqon]',shell).textContent=eqOn?'ON':'OFF';
      const vis={list:showList,eq:showEq,lyrics:showLrc};
      Object.entries(vis).forEach(([k,v])=>{$(`[data-pane="${k}"]`,shell).style.display=v?'':'none';
        $(`[data-toggle="${k}"]`,shell).classList.toggle('on',v);});
      renderList();syncClock();
    }
    shell.addEventListener('click',e=>{
      const tog=e.target.closest('[data-toggle]');
      if(tog){const k=tog.dataset.toggle;if(k==='list')showList=!showList;if(k==='eq')showEq=!showEq;if(k==='lyrics')showLrc=!showLrc;save();sync();return;}
      const close=e.target.closest('[data-close-pane]');
      if(close){const k=close.dataset.closePane;if(k==='list')showList=false;if(k==='eq')showEq=false;if(k==='lyrics')showLrc=false;save();sync();return;}
      const trackBtn=e.target.closest('[data-track]');
      if(trackBtn){selected=+trackBtn.dataset.track;renderList();return;}
      const act=e.target.closest('[data-act]')?.dataset.act;if(!act)return;
      if(act==='play')playing?pausePlayback():startPlayback();
      if(act==='stop'){pausePlayback();position=0;if(mediaEl)mediaEl.currentTime=0;noteIdx=0;sync();}
      if(act==='next')load((current+1)%tracks.length,playing);
      if(act==='prev')load((current+tracks.length-1)%tracks.length,playing);
      if(act==='mute'){ensureAudio();master.gain.value=master.gain.value?0:volume;e.target.closest('button').textContent=master.gain.value?'🔊':'🔇';}
      if(act==='eject'||act==='add')input.click();
      if(act==='del'&&tracks.length>1){const wasCurrent=selected===current;const gone=tracks.splice(selected,1)[0];if(gone?.url?.startsWith('blob:'))URL.revokeObjectURL(gone.url);selected=Math.min(selected,tracks.length-1);if(wasCurrent)load(selected,false);else{if(selected<current)current--;renderList();}}
      if(act==='up'&&selected>0){[tracks[selected-1],tracks[selected]]=[tracks[selected],tracks[selected-1]];if(current===selected)current--;else if(current===selected-1)current++;selected--;renderList();}
      if(act==='mode'){mode=(mode+1)%MODES.length;save();sync();}
      if(act==='eqflat'){eq=Array(11).fill(0);$$('[data-eq]',shell).forEach(el=>el.value=0);applyEq();save();}
      if(act==='eqon'){eqOn=!eqOn;applyEq();save();sync();}
      if(act==='preset'){const PRESETS=[[0,0,0,0,0,0,0,0,0,0,0],[0,6,4,2,0,-2,0,2,4,6,6],[0,-2,0,2,4,4,2,0,-2,-2,0],[0,8,6,2,-2,-4,-2,2,6,8,8],[0,2,4,6,4,2,0,-2,-4,-2,0]];
        presetIdx=(presetIdx+1)%PRESETS.length;eq=PRESETS[presetIdx].slice();$$('[data-eq]',shell).forEach(el=>el.value=eq[+el.dataset.eq]);applyEq();save();}
      if(act==='sort'){const cur=tracks[current];tracks.sort((a,b)=>a.title.localeCompare(b.title,'zh'));current=tracks.indexOf(cur);selected=current;renderList();}
      if(act==='side'){const side=$('.tt-list-side',shell);side.style.display=side.style.display==='none'?'':'none';}
      if(act==='search'){const q=prompt('搜索播放列表：','');if(q){const i=tracks.findIndex(t=>t.title.toLowerCase().includes(q.toLowerCase()));if(i>=0){selected=i;renderList();}else XP.notify('千千静听','没有找到匹配的歌曲。');}}
    });
    shell.addEventListener('dblclick',e=>{
      const trackBtn=e.target.closest('[data-track]');
      if(trackBtn)load(+trackBtn.dataset.track,true);
    });
    $('.tt-seek',shell).addEventListener('input',e=>{
      const t=tracks[current];position=e.target.value/1000*t.dur;
      if(t.url&&mediaEl){if(mediaEl.readyState>=1){try{mediaEl.currentTime=position;}catch{}}else pendingSeek=position;}
      syncClock();
    });
    $('.tt-vol',shell).addEventListener('input',e=>{volume=e.target.value/100;if(master)master.gain.value=volume;save();});
    function applyEq(){if(!ctx)return;preamp.gain.value=eqOn?Math.pow(10,eq[0]/20):1;filters.forEach((b,i)=>b.gain.value=eqOn?eq[i+1]:0);}
    bandsEl.addEventListener('input',e=>{const i=+e.target.dataset.eq;eq[i]=+e.target.value;applyEq();save();});
    $('[data-balance]',shell).addEventListener('input',e=>{balance=+e.target.value;if(panner)panner.pan.value=balance/50;save();});
    $('[data-surround]',shell).addEventListener('input',e=>{surround=+e.target.value;save();});
    function addFiles(fileList){
      const files=[...fileList].filter(f=>/^audio\//.test(f.type)||/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name));
      if(!files.length){XP.notify('千千静听','没有选到音乐文件，选 mp3 / m4a / wav 等音频文件。');return;}
      const firstNew=tracks.length;
      files.forEach(f=>{
        const url=URL.createObjectURL(f);urls.push(url);
        const track={title:f.name.replace(/\.[^.]+$/,''),dur:0,url,file:true};
        tracks.push(track);
        const probe=document.createElement('audio');probe.preload='metadata';probe.src=url;
        probe.addEventListener('loadedmetadata',()=>{if(Number.isFinite(probe.duration)){track.dur=probe.duration;renderList();}});
      });
      renderList();load(firstNew,true);
    }
    input.addEventListener('change',()=>{addFiles(input.files);input.value='';});
    shell.addEventListener('dragover',e=>{e.preventDefault();shell.classList.add('tt-drag');});
    shell.addEventListener('dragleave',e=>{if(!shell.contains(e.relatedTarget))shell.classList.remove('tt-drag');});
    shell.addEventListener('drop',e=>{e.preventDefault();shell.classList.remove('tt-drag');if(e.dataTransfer?.files?.length)addFiles(e.dataTransfer.files);});
    w.onPark=()=>{if(playing)pausePlayback();};
    w.cleanup.push(()=>{disposed=true;stopSynth();cancelAnimationFrame(raf);if(mediaEl)mediaEl.pause();urls.forEach(u=>URL.revokeObjectURL(u));if(ctx)ctx.close();});
    renderList();renderLyrics();sync();drawSpectrum();
  });
})();
