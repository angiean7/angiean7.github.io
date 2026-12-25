import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {key} from './i18n-test-helper.mjs';
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const codes=['zh','hu','en','de','fr','es'];
const languageScripts=[...codes.map(code=>`lang/${code}.js`),'js/lang.js'];
function loadDictionaries(context){
 for(const code of codes)vm.runInContext(read(`lang/${code}.js`),context);
}

// The language layer runs without a browser: a language, a store and a page will do.
function boot({languages=['hu-HU','hu'],saved=null}={}){
 const store=new Map();if(saved)store.set('windows-xp-simulator-lang',saved);
 const element={dataset:{},textContent:'',setAttribute(){},querySelectorAll:()=>[]};
 const context=vm.createContext({window:{},document:{documentElement:{},dispatchEvent(){},querySelectorAll:()=>[]},
  navigator:{language:languages[0],languages},
  localStorage:{getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)},
  CustomEvent:class{},console});
 loadDictionaries(context);
 vm.runInContext(read('js/lang.js'),context);
 return {i18n:context.window.XP_I18N,store,element,document:context.document};
}

test('Chinese is the default, and a saved choice wins over it',()=>{
 // This edition defaults to Simplified Chinese regardless of browser language.
 assert.equal(boot({languages:['hu-HU','hu']}).i18n.language,'zh');
 assert.equal(boot({languages:['de-AT','de']}).i18n.language,'zh');
 assert.equal(boot({languages:['en-GB']}).i18n.language,'zh');
 assert.equal(boot({languages:['it-IT','it']}).i18n.language,'zh');
 assert.equal(boot({languages:[]}).i18n.language,'zh');
 // A chosen language beats the browser and survives a reload.
 assert.equal(boot({languages:['hu'],saved:'de'}).i18n.language,'de');
 const {i18n,store}=boot({languages:['hu']});
 assert.equal(i18n.setLanguage('en'),true);
 assert.equal(store.get('windows-xp-simulator-lang'),'en');
 assert.equal(i18n.setLanguage('klingon'),false,'an unknown language is refused');
});

test('Stable keys resolve in every language and an unknown key remains readable',()=>{
 const {i18n}=boot({languages:['en'],saved:'en'});
 assert.equal(i18n.t(key('Sajátgép')),'My Computer');
 assert.equal(i18n.t('text_missing_example'),'text_missing_example');
 assert.equal(i18n.t(key('{count} program fut'),{count:2}),'2 programs running');
 i18n.setLanguage('de');
 assert.equal(i18n.t(key('Sajátgép')),'Arbeitsplatz');
 assert.equal(i18n.t(key('Lomtár')),'Papierkorb');
 i18n.setLanguage('hu');
 assert.equal(i18n.t(key('Sajátgép')),'Sajátgép');
 assert.equal(i18n.t('Sajátgép'),'Sajátgép','old saved Hungarian labels remain compatible');
});

test('All six dictionaries cover exactly the same stable keys and placeholders',()=>{
 const {i18n}=boot();
 const context={window:{},document:{documentElement:{},querySelectorAll:()=>[]},navigator:{language:'hu',languages:['hu']},
  localStorage:{getItem:()=>null,setItem(){}},CustomEvent:class{},console};
 vm.createContext(context);
 loadDictionaries(context);
 const english=context.window.XP_STRINGS.en,keys=Object.keys(english).sort();
 const placeholders=value=>[...value.matchAll(/\{\w+\}/g)].map(match=>match[0]).sort();
 assert.ok(keys.length>1600,'the full interface and local pages are covered');
 for(const code of codes){
  const table=context.window.XP_STRINGS[code];
  assert.deepEqual(Object.keys(table).sort(),keys,`${code} has the same keys as English`);
  for(const [key,value] of Object.entries(table)){
   assert.ok(value&&value.trim(),`empty translation: ${code}:${key}`);
   assert.deepEqual(placeholders(value),placeholders(english[key]),`placeholders: ${code}:${key}`);
  }
 }
 assert.ok(keys.every(key=>/^text_[a-z0-9_]+$/.test(key)),'application text uses stable machine keys');
 assert.equal(i18n.languages.map(l=>l.code).join(),codes.join());
});

test('The dictionaries load before the desktop, and markup uses stable keys',()=>{
 const html=read('index.html');
 for(const file of languageScripts)
  assert.ok(html.indexOf(file)>0&&html.indexOf(file)<html.indexOf('js/core.js'),`${file} loads before core.js`);
 // Static text is translated through data-i18n marks.
 assert.match(html,/data-i18n="text_loading_windows"/);
 assert.match(html,/data-i18n-title="text_volume"/);
 const core=read('js/core.js');
 assert.match(core,/const t = \(text, params\) => i18n\.t\(text, params\)/);
 assert.match(core,/window\.XP_I18N \|\| \{t:/,'it starts even without the language layer');
 const start=read('js/start.js');
 // Older data tables are resolved when they are drawn; literal calls use keys.
 assert.match(start,/\{id:'computer',label:'Sajátgép'/);
 assert.match(start,/label:i\.id==='paint'\?\(XP\.zhEdition\?'画图':'Paint'\):t\(i\.label\)/); // 画图/Paint 按语言门控
 assert.match(start,/function startItem\(label,ic,app,subtitle='',minor=false,pinned=false\)\{label=t\(label\);/);
 assert.doesNotMatch(start,/(?<![\w$.])t\(\s*['"][ÁÉÍÓÖŐÚÜŰáéíóöőúüű]/,'literal calls do not use Hungarian text as identifiers');
 // The language is set from the Control Panel, where XP kept it.
 const utils=read('js/utilities.js');
 assert.match(utils,/register\('regional'/);
 assert.match(utils,/XP\.setLanguage\(draft\.language\)/);
 assert.match(utils,/items:\['datetime','regional'\]/);
});

// A stale dictionary in the browser cache showed half a German desktop in Hungarian,
// so the version marker is part of the contract now.
test('Every dictionary and the language layer load with a version',()=>{
 const html=read('index.html');
 for(const file of languageScripts)
  assert.match(html,new RegExp(`src="${file.replace('/','\\/')}\\?v=\\d+"`),`${file} carries a version`);
});

test('Every sentence the code asks for has a translation',()=>{
 const context={window:{},console};
 vm.createContext(context);
 loadDictionaries(context);
 const dictionaries=context.window.XP_STRINGS;
 const call=/(?<![\w$.])t\((?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
 const missing=[];
 let seen=0;
 for(const file of ['core','start','explorer','apps','utilities','internet','web-pages','outlook',
  'player','games','cardgames','pinball','taskmgr','compmgmt','backup','import','accessories']){
  const source=read(`js/${file}.js`);
  for(const match of source.matchAll(call)){
   seen++;
   const key=(match[1]??match[2]).replace(/\\(['"\\])/g,'$1').replace(/\\n/g,'\n');
   if(!/^text_[a-z0-9_]+$/.test(key)||!codes.every(language=>key in dictionaries[language]))missing.push(`${file}.js: ${key}`);
  }
 }
 for(const match of read('index.html').matchAll(/data-i18n(?:-[\w-]+)?="([^"]+)"/g)){
  seen++;const key=match[1];
  if(!/^text_[a-z0-9_]+$/.test(key)||!codes.every(language=>key in dictionaries[language]))missing.push(`index.html: ${key}`);
 }
 assert.ok(seen>1000,`the programs speak through the translator (${seen} sentences)`);
 assert.deepEqual(missing,[],'no sentence is left without a translation');
});

test('Dates, clocks and numbers follow the chosen language',()=>{
 assert.equal(boot({}).i18n.locale,'zh-CN');
 assert.equal(boot({saved:'hu'}).i18n.locale,'hu-HU');
 assert.equal(boot({saved:'en'}).i18n.locale,'en-US');
 assert.equal(boot({saved:'de'}).i18n.locale,'de-DE');
 assert.equal(boot({saved:'fr'}).i18n.locale,'fr-FR');
 assert.equal(boot({saved:'es'}).i18n.locale,'es-ES');
 const {i18n}=boot({saved:'hu'});
 i18n.setLanguage('de');
 assert.equal(i18n.locale,'de-DE','the locale follows the switch');
 // No program may pin the Hungarian format any more.
 for(const file of ['core','start','explorer','apps','utilities','taskmgr','web-pages','outlook','player'])
  // core.js keeps one, as the format it falls back on without the language layer.
  assert.doesNotMatch(read(`js/${file}.js`).replace("locale:'hu-HU'",''),/'hu-HU'/,
   `${file}.js formats through the locale`);
});

test('French and Spanish can be chosen, persisted and applied to the document',()=>{
 for(const [code,tag,computer,count] of [
  ['fr','fr-CA','Poste de travail','2 programmes en cours d\'exécution'],
  ['es','es-MX','Mi PC','2 programas en ejecución']
 ]){
  const detected=boot({languages:[tag],saved:code});
  assert.equal(detected.i18n.language,code);
  const {i18n,store,document}=boot({languages:['en-US']});
  assert.equal(i18n.setLanguage(code),true);
  assert.equal(document.documentElement.lang,code);
  assert.equal(i18n.t('text_my_computer'),computer);
  assert.equal(i18n.t('text_count_programs_running',{count:2}),count);
  assert.equal(i18n.t('text_row_row_column_col_state',{row:2,col:3,state:'X'}).includes('{'),false);
  assert.equal(boot({languages:['en-US'],saved:store.get('windows-xp-simulator-lang')}).i18n.language,code);
 }
 assert.equal(boot({languages:['it-IT','es-AR']}).i18n.language,'zh');
 assert.equal(boot({languages:['fr-FR'],saved:'es'}).i18n.language,'es');
});

test('QQ2009 desktop shortcut is Chinese-edition only and opens the login window',()=>{
 const start=read('js/start.js'),login=read('js/q0-login.js'),html=read('index.html');
 assert.match(start,/\{id:'q0',label:'QQ2009',icon:'q0',app:'q0',shortcut:true,iconSrc:'assets\/q02008\/q0-penguin-user\.png'\}/);
 assert.match(start,/XP\.zhEdition\|\|!\['ttplayer','q0'\]\.includes\(i\.id\)/);
 assert.match(login,/XP\.register\('q0'/);
 assert.match(login,/if \(!XP\.zhEdition\) return;/);
 assert.match(login,/title: 'QQ2009'/);
 assert.match(login,/assets\/q02008\/q0-login\.svg/);
 assert.match(html,/js\/q0-login\.js\?v=6/);
 assert.match(html,/q0\.css\?v=8/);
 const css=read('styles.css'),q0css=read('q0.css');
 // 中文开始按钮斜黑体「开始」，英文仍原图；快捷小箭头在图标左下角
 assert.match(css,/html\[lang="zh"\] body:not\(\[data-theme="classic"\]\) #start-button span\{[^}]*italic 800 22px[^}]*"PingFang SC","Microsoft YaHei","SimHei","Noto Sans CJK SC"[^}]*translate\(5px,0\) skewX\(-13deg\)/);
 assert.match(css,/color:rgba\(255,255,255,\.80\);text-shadow:1px 1px 0 #072605/);
 assert.doesNotMatch(css,/Start Fangsong/);
 assert.match(html,/styles\.css\?v=108/);
 assert.match(q0css,/\.desktop-icon\[data-icon-id="q0"\]\.shortcut:before\{top:34px\}/);
 // 真登录控件：帐号/密码/勾选/状态/登录按钮 + 敲门声，淡蓝阴影改淡
 assert.match(login,/class="q0-field q0-account" type="text"/);
 assert.match(login,/class="q0-field q0-password" type="password"/);
 assert.match(login,/q0-online-knock\.wav/);
 assert.match(login,/请输入帐号/);
 assert.match(q0css,/\.q0-field\{[^}]*rgba\(124,201,242,\.14\)/);
 // 记住密码/自动登录是普通静态勾选框，不吃全局状态雪碧图的滑动移位
 assert.match(q0css,/\.q0-login-frame input\.q0-check\[type="checkbox"\]\{[^}]*background-image:none[^}]*transition:none[^}]*transform:none/);
 assert.match(q0css,/input\.q0-check\[type="checkbox"\]:checked:hover/);
});

test('Alpaca keyboard typing sound is Chinese-edition only with separate big keys',()=>{
 const kb=read('js/keyboard-sound.js'),html=read('index.html');
 assert.match(html,/js\/keyboard-sound\.js\?v=4/);
 assert.match(kb,/PRESS_VOLUME = 1\.0/);
 assert.match(kb,/RELEASE_VOLUME = 0\.8/);
 assert.match(kb,/BACKSPACE_PRESS_VOLUME = 0\.65/);
 assert.match(kb,/BACKSPACE_RELEASE_VOLUME = 0\.5/);
 assert.match(kb,/assets\/keyboard\/alpaca\//);
 assert.match(kb,/press\/GENERIC_R\$\{i\}\.mp3/);
 assert.match(kb,/press\/SPACE\.mp3/);
 assert.match(kb,/press\/ENTER\.mp3/);
 assert.match(kb,/press\/BACKSPACE\.mp3/);
 assert.match(kb,/release\/GENERIC\.mp3/);
 assert.match(kb,/release\/SPACE\.mp3/);
 assert.match(kb,/release\/ENTER\.mp3/);
 assert.match(kb,/release\/BACKSPACE\.mp3/);
 // 只中文系统响；只听不拦原按键
 assert.match(kb,/if \(!zhEdition\(\)\) return;/);
 assert.match(kb,/\{capture: true, passive: true\}/);
 assert.doesNotMatch(kb,/\.preventDefault\(|\.stopPropagation\(/);
});

test('Real office mouse click sound is Chinese-edition only, mouse/pen only',()=>{
 const ms=read('js/mouse-sound.js'),html=read('index.html');
 assert.match(html,/js\/mouse-sound\.js\?v=4/);
 assert.match(ms,/DOWN_VOLUME = 0\.6/);
 assert.match(ms,/assets\/mouse\/mouse-down\.mp3/);
 // 只按下响、松开不响（素材保留不调用）；双击=两次按下，不另加双击音；拖拽移动不监听
 assert.match(ms,/addEventListener\('pointerdown'/);
 assert.doesNotMatch(ms,/UP_VOLUME|mouse-up|addEventListener\('pointerup'|dblclick/);
 assert.doesNotMatch(ms,/pointermove|mousemove/);
 // 触摸 tap 不响，只认 mouse/pen
 assert.match(ms,/pointerType === 'mouse' \|\| e\.pointerType === 'pen'/);
 // 只中文系统响；只听不拦原点击（右键菜单照常）
 assert.match(ms,/if \(!zhEdition\(\) \|\| !isMouseLike\(e\)\) return;/);
 assert.match(ms,/\{capture: true, passive: true\}/);
 assert.doesNotMatch(ms,/\.preventDefault\(|\.stopPropagation\(/);
});

test('TTPlayer double-click plays, online fallback uses original filenames',()=>{
 const tt=read('js/ttplayer.js'),html=read('index.html');
 assert.match(html,/js\/ttplayer\.js\?v=16/);
 // 单击只原地切选中类不重渲染换节点（换节点会让浏览器不发 dblclick），
 // 第二击 detail>=2 直接播放，dblclick 保留但防重复 load
 assert.match(tt,/if\(e\.detail>=2\)\{lastTrackDbl=\{index:selected,at:Date\.now\(\)\};load\(selected,true\);return;\}/);
 assert.match(tt,/\$\$\('\[data-track\]',shell\)\.forEach\(b=>b\.classList\.toggle\('sel'/);
 assert.match(tt,/i===lastTrackDbl\.index&&Date\.now\(\)-lastTrackDbl\.at<700/);
 // 单击选中后点播放播选中曲；暂停/恢复同曲不换 src
 assert.match(tt,/else if\(selected!==current\)load\(selected,true\)/);
 assert.match(tt,/mediaEl\.src!==new URL\(t\.url,location\.href\)\.href/);
 // 空间跨域拉 github.io 歌走 WebAudio 必须 crossOrigin，否则静音
 assert.match(tt,/mediaEl\.crossOrigin='anonymous'/);
 // 线上/空间动态列表绝对 URL 编码；API 失败 fallback 原文件名（小写名在线 404）
 assert.match(tt,/MUSIC_BASE_URL='https:\/\/angiean7\.github\.io\/windows-xp-zh\/assets\/music\/'/);
 assert.match(tt,/url:MUSIC_BASE_URL\+encodeURIComponent\(f\.name\)/);
 assert.match(tt,/url:MUSIC_BASE_URL\+encodeURIComponent\(t\.file\)/);
 assert.match(tt,/file:'CHANGE - 泫雅\.mp3'/);
 assert.match(tt,/location\.protocol==='https:'/);
 // 播放失败可见提示不静默
 assert.match(tt,/这首歌播放不了，可能是文件不存在或网络问题/);
 // 空间跨域播 github.io 的歌：CSP media/connect 必须放行该 origin
 assert.match(html,/media-src 'self' blob: https:\/\/angiean7\.github\.io/);
 assert.match(html,/connect-src 'self' https:\/\/api\.github\.com https:\/\/angiean7\.github\.io/);
});

test('QQ2009 main panel v9 opens directly after login, Chinese-edition only',()=>{
 const login=read('js/q0-login.js'),main=read('js/q0-main.js'),html=read('index.html'),css=read('q0-main.css');
 assert.match(html,/js\/q0-main\.js\?v=20/);
 assert.match(main,/avatars-classic\//);
 assert.match(main,/avatar-\$\{String\(m >= 12 \? m \+ 2 : m \+ 1\)\.padStart\(2, '0'\)\}\.jpg/);
 assert.match(main,/avatar-13\.jpg/);
 assert.doesNotMatch(main,/avatar_\$\{String/);
 // 在线头像彩色微提饱和、离线全灰（主面板）
 assert.match(css,/\.q0m-row img\{[^}]*filter:saturate\(1\.15\)/);
 assert.match(css,/\.q0m-row\.off img\{filter:grayscale\(1\);opacity:\.72\}/);
 assert.match(html,/q0-main\.css\?v=28/);
 // 联系人昵称黑色、个性签名深灰区别开；离线昵称#777签名再浅一档#ababab
 assert.match(css,/\.q0m-row \.q0m-n\{[^}]*color:#000\}/);
 assert.match(css,/\.q0m-row \.q0m-s\{[^}]*color:#6e6e6e\}/);
 assert.match(css,/\.q0m-row\.off \.q0m-n\{color:#777\}/);
 assert.match(css,/\.q0m-row\.off \.q0m-s\{color:#ababab\}/);
 // 点阵黑体只留联系人和分组：好友昵称签名+分组名计数改名框 Fusion，其余原黑体
 assert.match(css,/@font-face\{font-family:'Fusion Pixel 12px';src:url\('assets\/fonts\/fusion-pixel-12px-zh-hans-subset\.woff2'\)/);
 assert.match(css,/\.q0m-row \.q0m-n\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-row \.q0m-s\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-name\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-count\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-edit\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m\{[^}]*font-family:"Noto Sans CJK SC"/);
 assert.doesNotMatch(css,/\.q0m\{[^}]*Fusion/);
 assert.match(css,/\.q0m-nick\{[^}]*font-size:12px;font-weight:700/);
 assert.match(css,/\.q0m-search input\{[^}]*font-size:13px;letter-spacing:\.5px/);
 assert.equal((css.match(/font-family:'Fusion Pixel 12px'/g)||[]).length,6); // @font-face定义1+昵称/签名/组名/计数/改名框5处
 // 分组内在线排上离线排下稳定排序，头像昵称签名跟人走，计数不变
 assert.match(main,/\.sort\(\(a, b\) => rank\(a\) - rank\(b\)\)/);
 assert.match(main,/r\.dataset\.online = m\.online \? '1' : '0'/);
 assert.match(main,/r\.dataset\.nick = m\.nick/);
 // 分组三角5×7（原7×10缩小约三分之一），展开旋转90度
 assert.match(css,/\.q0m-tri\{[^}]*border-left:5px solid #6d8aa5;\s*border-top:3\.5px solid transparent;border-bottom:3\.5px solid transparent/);
 // 好友头像 0.5px 淡蓝发丝边框：Chrome 取整 border，改伪元素 inset box-shadow；离线灰头像边框仍淡蓝
 assert.doesNotMatch(css,/\.q0m-row img\{[^}]*border:/);
 assert.match(css,/\.q0m-row::before\{[^}]*width:24px;height:24px;box-sizing:border-box;[^}]*box-shadow:inset 0 0 0 \.5px #a9d6f2/);
 // 点登录短暂登录中后直接跳主面板关登录窗，不停成功中间页
 assert.match(login,/window\.Q0Main\?\.open\(\{account: name, status: st\}\)/);
 assert.doesNotMatch(login,/q0-success/);
 assert.match(login,/XP\.singleton\('q0-main'\)/);
 // 只中文系统；236×600（295 减五分之一）；素材本地化
 assert.match(main,/if \(!XP\.zhEdition\) return;/);
 assert.match(main,/width: 236, height: 600/);
 assert.match(main,/assets\/q02008\/main\//);
 assert.doesNotMatch(main,/https?:\/\//);
 assert.match(css,/\.q0m\{[^}]*width:236px;height:600px/);
 // 状态四档文字与颜色、侧栏/标签/搜索/三按钮/托盘
 for(const label of ['[我在线上]','[隐身]','[忙碌]','[离开]']) assert.ok(main.includes(label),label);
 assert.match(main,/q0m-cap-min/); assert.match(main,/XP\.minimize\(w\)/);
 assert.match(main,/q0m-cap-max/); assert.match(main,/XP\.maximize\(w\)/);
 assert.match(main,/q0m-cap-close/); assert.match(main,/tray-q0/);
 assert.match(main,/dataset\.search\.includes\(q\)/);
 // 好友分组：登录后默认全展开、点标题收起/展开、计数实算、改名持久化、右键只重命名
 for(const g of ['挥霍，青春。','の━━━＞','我们，无奈。','珍惜，那情。','陌生人']) assert.ok(main.includes(g),g);
 assert.match(main,/expanded: true/);
 assert.match(main,/members\.filter\(m => m\.online\)\.length/);
 assert.match(main,/q0-main-groups/);
 assert.match(main,/重命名分组/);
 assert.match(main,/e\.key === 'Escape'/);
 assert.match(css,/\.q0m-group\{[^}]*height:30px/);
 assert.match(css,/\.q0m-group\.open \.q0m-tri\{transform:rotate\(90deg\)\}/);
 // 好友行头像/昵称/签名同行同一居中线；选中整行淡黄渐变+淡金大边框
 assert.match(css,/\.q0m-row\{[^}]*height:30px[^}]*display:flex;align-items:center/);
 assert.match(css,/\.q0m-row img\{[^}]*top:50%;transform:translateY\(-50%\);width:24px;height:24px/);
 assert.match(css,/\.q0m-row \.q0m-n\{[^}]*height:24px;line-height:24px/);
 assert.match(css,/\.q0m-row \.q0m-s\{[^}]*height:24px;line-height:24px/);
 assert.match(css,/\.q0m-row\.sel\{background:linear-gradient\(180deg,#fffbe8,#fff3c4\);\s*box-shadow:inset 0 0 0 \.5px #f6ecd0\}/);
  assert.match(main,/clearListSelection/);
  assert.doesNotMatch(css,/#ffedb3/);
 assert.match(main,/aria-selected/);
 // 真滚动条：滚轮只滚列表、滑块可拖/轨道翻页/箭头点按、与scrollTop同步
 assert.match(main,/q0m-scrollbar/); assert.match(main,/q0m-scroll-thumb/);
 assert.match(main,/addEventListener\('wheel', onListWheel, \{passive: false\}\)/);
 assert.match(main,/function updateScrollbar/);
 assert.match(main,/scrollThumb\.addEventListener\('pointerdown'/);
 assert.match(main,/scrollTrack\.addEventListener\('pointerdown'/);
 assert.match(main,/bindArrow\(scrollUpBtn, -1\)/);
 assert.match(main,/bindArrow\(scrollDownBtn, 1\)/);
 assert.doesNotMatch(main,/scrollbar_orig\.png/);
 assert.match(css,/\.q0m-scroll-thumb\{[^}]*touch-action:none/);
 assert.match(css,/\.q0m-list\{[^}]*touch-action:pan-y/);
 // 快捷条第一个黄色星星Z点击弹出IE打开号主人QQ空间，已有IE聚焦复用标签不重复开窗
 assert.match(main,/class="q0m-qzone" title="QQ空间"/);
 assert.match(main,/XP\.openIE\('qzone\.qq\.com'\)/);
 assert.match(css,/\.q0m-qzone\{[^}]*left:9px;top:71px;width:22px;height:27px[^}]*cursor:pointer/);
 assert.match(css,/\.q0m-qzone:hover\{border-color:#b9e6fa/);
 const internet=read('js/internet.js');
 assert.match(html,/js\/internet\.js\?v=24/);
 assert.match(internet,/XP\.openIE=url=>/);
 assert.match(internet,/existing\.openWebTab/);
 assert.match(internet,/else newTab\(url\)/);
});

test('QQ2009 chat window opens on friend double-click, Chinese-edition only',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),css=read('q0-chat.css');
 assert.match(html,/js\/q0-chat\.js\?v=15/);
 assert.match(html,/q0-chat\.css\?v=16/);
 // 聊天窗顶部同一张经典头像，离线加 off 灰度、在线彩色
 assert.match(chat,/q0c-avatar\$\{friend\.online \? '' : ' off'\}/);
 assert.match(css,/\.q0c-head \.q0c-avatar\{[^}]*filter:saturate\(1\.15\)/);
 assert.match(css,/\.q0c-head \.q0c-avatar\.off\{filter:grayscale\(1\);opacity:\.72\}/);
 // 双击好友开窗，单击仍只选中；同好友单窗聚焦，不同好友各一窗
 assert.match(main,/r\.ondblclick/);
 assert.match(main,/window\.Q0Chat\?\.open\(m\)/);
 assert.match(chat,/openChats\.get\(friend\.id\)/);
 assert.match(chat,/XP\.focus\(existing\)/);
 assert.match(chat,/if \(!XP\.zhEdition \|\| !friend\) return null;/);
 // 620×540、主面板同套青蓝渐变、切图本地化
 assert.match(chat,/width: 620, height: 540/);
 assert.match(css,/\.q0c\{[^}]*width:620px;height:540px/);
 // 聊天窗全回退原样：黑体UI（昵称16/签名13/安全12.5/输入14/按钮新闻13），消息区WinXP SimSun点阵宋体
 assert.match(css,/\.q0c\{[^}]*font-family:"Noto Sans CJK SC"/);
 assert.doesNotMatch(css,/Fusion Pixel/);
 assert.match(css,/\.q0c-msgs\{[^}]*font-family:"WinXP SimSun Pixel"[^}]*font-size:12px;line-height:18px/);
 assert.match(css,/\.q0c-msg-head\{[^}]*font-size:12px;line-height:16px/);
 assert.match(css,/\.q0c-nick\{[^}]*font-size:16px;line-height:21px;font-weight:700/);
 assert.match(css,/\.q0c-sig\{[^}]*font-size:13px;line-height:18px/);
 assert.match(css,/\.q0c-notice\{[^}]*font-size:12\.5px/);
 assert.match(css,/\.q0c-input\{[^}]*font-family:"Noto Sans CJK SC"[^}]*font-size:14px;line-height:1\.5/);
 assert.match(css,/\.q0c-ad\{[^}]*font-size:13px;line-height:20px/);
 assert.match(css,/\.q0c-pop\{[^}]*font-family:"Noto Sans CJK SC"/);
 assert.match(css,/\.q0c-emo-panel\{[^}]*font-family:"Noto Sans CJK SC"/);
 // 登录窗回退原样：DOM原字号、SVG中文恢复<text>原渲染（无路径烘入）
 const loginCss=read('q0.css'),loginSvg=read('assets/q02008/q0-login.svg');
 assert.match(html,/q0\.css\?v=8/); assert.match(html,/js\/q0-login\.js\?v=6/);
 assert.doesNotMatch(loginCss,/Fusion Pixel/);
 assert.match(loginCss,/\.q0-field\{[^}]*font-size:3\.6cqw/);
 assert.match(loginCss,/\.q0-success-title\{[^}]*font-size:5cqw;font-weight:700/);
 for(const t of ['帐号:','密码:','状态:','记住密码','自动登录','注册新帐号','取回密码','查杀木马','设置','登录'])
  assert.ok(loginSvg.includes(`>${t}`)||loginSvg.includes(`>${t}<`),t);
 assert.doesNotMatch(loginSvg,/data-q0-text/);
 assert.match(css,/#95edfe 0,#4be5fd 3px,#48d1f9 10px,#32c6f5 28px,#26b6f0 58px,#0daeee 86px,#069ae7/);
 assert.match(chat,/assets\/q02008\/chat\//);
 assert.doesNotMatch(chat,/https?:\/\//);
 for(const img of ['tool-camera','tool-mic','tool-folder','tool-mail','tool-bubble','tool-remote','tool-cards',
   'fmt-font','fmt-face','fmt-magic','fmt-clock','fmt-image','fmt-music','fmt-gift','fmt-shot','fmt-history',
   'ad-top','qqshow','promo','star','info']) assert.ok(chat.includes(img),img);
 // 安全提示/种子消息/发送/Enter与换行/右栏折叠/三按钮
 assert.ok(chat.includes('交谈中请勿轻信汇款、中奖信息，勿轻易拨打陌生电话。'));
 assert.ok(chat.includes('很高兴和你做朋友'));
 assert.ok(chat.includes('抢鲜看！快女十强超赞装扮'));
 // 对方昵称后闪电图标已删除，不再引用 bolt
 assert.doesNotMatch(chat,/bolt/);
 // A字体图标照参考图重绘自然比例20px宽，框27×27同邻图标，热区收紧框内
 assert.match(css,/\.q0c-fmt\.fmt-font-btn img\{width:20px;height:auto/);
 assert.doesNotMatch(css,/fmt-font-btn\{width:28px/);
 assert.match(css,/\.q0c-format\{[^}]*height:37px[^}]*gap:5px/);
 assert.match(css,/\.q0c-tool\{[^}]*width:34px;height:34px/);
 assert.match(css,/\.q0c-tool\.has-caret\{width:42px\}/);
 assert.match(css,/\.q0c-fmt\{[^}]*width:27px;height:27px/);
 assert.match(css,/\.q0c-tools\{[^}]*gap:6px/);
 // QQ秀20套动画GIF男女各10按好友帐号+昵称哈希稳定分配，右栏只换中间人物块，像素渲染
 assert.match(chat,/assets\/q02008\/qqshow\//);
 assert.match(chat,/male-\$\{String\(i \+ 1\)\.padStart\(2, '0'\)\}\.gif/);
 assert.match(chat,/female-\$\{String\(i \+ 1\)\.padStart\(2, '0'\)\}\.gif/);
 assert.match(chat,/const qqshowFor = friend =>/);
 assert.match(chat,/\$\{friend\.account\}:\$\{friend\.nick\}/);
 assert.match(chat,/src="\$\{qqshowFor\(friend\)\}"/);
 assert.match(css,/\.q0c-qqshow\{[^}]*image-rendering:pixelated/);
 // 表情面板：105个经典QQ表情GIF网格img播放，点选插入contenteditable输入区，消息区行内GIF
 assert.match(chat,/q0c-emo-panel/);
 assert.match(chat,/const EMO_ORDER = \[/);
 assert.match(chat,/EMO_ORDER\.map\(i =>/);
 assert.match(chat,/assets\/q0-emoticons\/old\/\$\{i\}\.gif/);
 assert.match(chat,/contenteditable="true"/);
 assert.match(chat,/assets\/q0-emoticons\/old\/\$\{cell\.dataset\.emo\}\.gif/);
 assert.match(css,/\.q0c-emo-grid\{[^}]*grid-template-columns:repeat\(15,28px\)/);
 assert.match(css,/\.q0c-emo\{width:24px;height:24px/);
 // 底部一行短讯3秒上下滚动、关窗清定时器；不看prefers-reduced-motion
 // （手机开减弱动态效果时也要滚，老大2026-12-24明确要求）
 assert.match(chat,/AD_LINES/);
 assert.match(chat,/setInterval\(rollAd, 3000\)/);
 assert.match(css,/\.q0c-ad-track\.rolling\{transition:transform \.4s ease;transform:translateY\(-20px\)\}/);
 assert.match(chat,/clearInterval\(adInterval\)/);
 assert.doesNotMatch(chat,/matchMedia\('\(prefers-reduced-motion/);
 // 16图标功能按钮：hover淡蓝渐变边框、点击选中+QQ风提示窗暂不支持、单弹窗、确定/Esc清选中
 for(const name of ['视频聊天','语音聊天','传送文件','发送邮件','多方聊天','远程协助','游戏',
   '字体','表情','魔法表情','聊天记录','发送图片','音乐','礼物','截图','消息记录'])
   assert.ok(chat.includes(name),name);
 assert.match(css,/\.q0c-tool:hover,\.q0c-fmt:hover,\.q0c-history:hover\{[^}]*linear-gradient\(180deg,#f2fbff/);
 assert.match(css,/border-color:#7cc9f2/);
 assert.match(css,/\.q0c-tool\.sel,\.q0c-fmt\.sel,\.q0c-history\.sel\{[^}]*linear-gradient\(180deg,#dff4fe/);
 assert.match(css,/\.q0c-pop\{[^}]*width:300px/);
 assert.match(css,/\.q0c-pop-title\{[^}]*linear-gradient\(180deg,#95edfe/);
 assert.ok(chat.includes('暂不支持这个功能。'));
 assert.match(chat,/classList\.toggle\('sel', b === btn\)/);
 assert.match(chat,/if \(!emoPanel\.hidden\) closeEmo\(\);/);
 for(const line of ['贾君鹏，你妈妈喊你回家吃饭','开心农场：半夜起来偷菜啦','3G上网来啦，手机也能冲浪',
   '甲流防控：勤洗手，多通风','国庆六十周年，举国同庆','植物大战僵尸，你种豌豆了吗',
   'QQ秀上新，夏日装扮抢先穿','校内网改名人人网，老同学快来','贴吧热帖：沙发板凳前排占座'])
   assert.ok(chat.includes(line),line);
 assert.match(chat,/appendMsg\('雪美', frag, true\)/);
 assert.match(chat,/e\.shiftKey \|\| e\.ctrlKey/);
 assert.match(chat,/side-collapsed/);
 // 原图两条红线齐平：广告条32使QQ秀上边缘=消息区上边缘，推广块163上边缘=格式栏上边缘
 assert.match(css,/\.q0c-ad-top\{flex:none;height:32px/);
 assert.match(css,/\.q0c-promo\{flex:none;height:163px/);
 // 分隔线折叠小椭圆把手10×36低调淡青白垂直居中QQ秀区，展开三角右收起、折叠三角左展开，hover加深
 assert.match(css,/\.q0c-side-toggle\{[^}]*right:163px;top:154px;width:10px;height:36px/);
 assert.match(css,/\.q0c-side-toggle\{[^}]*border:1px solid #a8d8f0/);
 assert.match(css,/\.q0c-side-toggle i\{[^}]*border-left:5px solid #5b84a0/);
 assert.match(css,/\.q0c\.side-collapsed \.q0c-side-toggle\{right:7px\}/);
 assert.match(css,/\.q0c\.side-collapsed \.q0c-side-toggle i\{[^}]*border-right:5px solid #5b84a0/);
 assert.match(css,/\.q0c-side-toggle:hover\{border-color:#7cc4ea/);
 assert.doesNotMatch(chat,/toggle\.textContent/);
 assert.match(chat,/q0c-cap-min/); assert.match(chat,/XP\.minimize\(w\)/);
 assert.match(chat,/q0c-cap-max/); assert.match(chat,/XP\.maximize\(w\)/);
 assert.match(chat,/q0c-close-btn/);
});

test('QQ incoming message: control queue, avatar diagonal bounce, group flash',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),
   css=read('q0-main.css'),control=read('control.html');
 assert.match(html,/q0-main\.css\?v=28/); assert.match(html,/js\/q0-main\.js\?v=20/);
 // 控制台 QQ 来消息+好友状态两区各17人下拉（13好友+4测试人）+文字+发送，写同源队列，像素宋体现状
 assert.match(control,/QQ 来消息/);
 assert.equal((control.match(/<option value="(c\d+|star)">/g)||[]).length,34);
 assert.match(control,/xp-q0-msg-queue/);
 assert.match(control,/WinXP SimSun Pixel/);
 // 主面板收取：播 msg.mp3、未读加类、storage+轮询、中文限定
 assert.match(main,/MSG_QUEUE_KEY = 'xp-q0-msg-queue'/);
 assert.match(chat,/assets\/q02008\/sounds-qq2006\/msg\.mp3/); // 收消息统一播
 assert.match(main,/addEventListener\('storage', onMsgStorage\)/);
 assert.match(main,/if \(!XP\.zhEdition\) return;/);
 assert.match(main,/row\.classList\.add\('q0m-unread'\)/);
 // 单击不停跳、双击打开停跳
 assert.match(main,/r\.classList\.remove\('q0m-unread'\);\s*\n\s*applyList\(\);\s*\n\s*window\.Q0Chat\?\.open\(m\)/);
 // 聊天窗开着直达不跳、没开存 pending 打开补上
 assert.match(chat,/receive: receiveMsg/);
 assert.match(chat,/existing && !existing\.minimized/);
 assert.match(chat,/pendingMsgs\.set\(friend\.id, list\)/);
 assert.match(chat,/drainPending\(friend\)/);
 // 斜跳动画：老大调慢调小，0.9s循环、斜向位移2-3px，发丝边框伪元素同跳；折叠组标题闪
 assert.match(css,/@keyframes q0m-avatar-bounce/);
 assert.match(css,/25%\{transform:translate\(2px,calc\(-50% - 2px\)\)\}/);
 assert.match(css,/50%\{transform:translate\(0,calc\(-50% - 3px\)\)\}/);
 assert.match(css,/75%\{transform:translate\(-2px,calc\(-50% - 2px\)\)\}/);
 assert.match(css,/\.q0m-row\.q0m-unread img,\.q0m-row\.q0m-unread::before\{animation:q0m-avatar-bounce \.9s ease-in-out infinite\}/);
 // 托盘头像闪烁显隐（经典QQ式）：未读时托盘恒为发送者头像src，
 // 1s周期亮0.5s→消失空白0.5s（灭相位不切换企鹅）、多人每周期轮换、
 // 单击托盘（亮/灭都可点）开当前轮换者停闪、全部已读恢复企鹅静止
 assert.match(main,/PENGUIN_SRC = 'assets\/q02008\/main\/nav_penguin_avatar\.png'/);
 assert.match(main,/trayRotateTimer = setInterval\(trayRotate, 1000\)/);
 assert.match(main,/showTrayAvatar\(unread\[\(i \+ 1\) % unread\.length\]\)/);
 assert.match(main,/img\.src = m\.avatar; trayShownId = m\.id;/);
 assert.match(main,/img\.style\.animation = 'none'; void img\.offsetWidth; img\.style\.animation = '';/);
 assert.doesNotMatch(main,/trayBounce|q0m-tray-bounce|q0m-tray-flash/);
 assert.doesNotMatch(css,/q0m-tray-bounce/);
 assert.match(main,/trayBtn\.onclick = onTrayClick/);
 assert.match(main,/const onTrayClick = \(\) => \{[\s\S]*?window\.Q0Chat\?\.open\(m\);[\s\S]*?updateTrayBlink\(\);/);
 assert.match(main,/if \(!unread\.length\) \{ XP\.focus\(w\); return; \}/);
 assert.match(css,/@keyframes q0m-tray-blink\{\s*0%,49\.9%\{opacity:1;visibility:visible\}\s*50%,100%\{opacity:0;visibility:hidden\}\}/);
 assert.match(css,/\.tray \.tray-q0\.q0m-tray-blink img\{width:18px;height:18px;object-fit:cover;filter:none;\s*animation:q0m-tray-blink 1s linear infinite\}/);
 assert.match(html,/q0-main\.css\?v=28/);
 assert.match(html,/js\/q0-main\.js\?v=20/);
 assert.match(html,/js\/q0-chat\.js\?v=15/);
 // 全状态：主面板X最小化到托盘不退出、托盘右键退出QQ、单击托盘先恢复主面板再开聊天
 assert.match(main,/\$\('\.q0m-cap-close'\)\.onclick = \(\) => XP\.minimize\(w\);/);
 assert.match(main,/trayBtn\.oncontextmenu/);
 assert.match(main,/\{label: '退出QQ', action: \(\) => \{ window\.Q0Chat\?\.closeAll\?\.\(\); w\.close\(\); \}\}/);
 assert.match(main,/XP\.focus\(w\); \/\/ 主面板最小化\/关到托盘时先恢复/);
 // 聊天窗最小化后任务栏还原聚焦补消息并通知主面板已读；未读持久化刷新恢复
 assert.match(chat,/w\.onFocus = \(\) => drainPending\(friend\);/);
 assert.match(chat,/new CustomEvent\('q0-chat-read'/);
 assert.match(main,/addEventListener\('q0-chat-read', onChatRead\)/);
 assert.match(chat,/PENDING_KEY = 'xp-q0-unread'/);
 assert.match(chat,/pendingIds:/);
 assert.match(main,/window\.Q0Chat\?\.pendingIds\?\.\(\)/);
 assert.match(css,/@keyframes q0m-group-flash/);
 assert.match(css,/\.q0m-group\.q0m-flash\{animation:q0m-group-flash \.6s ease-in-out infinite\}/);
 assert.match(main,/classList\.toggle\('q0m-flash'/);
});


test('QQ away status: yellow clock, count/sort, dark-grey auto reply once per window',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),
   css=read('q0-main.css'),chatCss=read('q0-chat.css');
 assert.match(html,/q0-main\.css\?v=28/); assert.match(html,/js\/q0-main\.js\?v=20/);
 assert.match(html,/q0-chat\.css\?v=16/); assert.match(html,/js\/q0-chat\.js\?v=15/);
 // 样例离开好友：无心╰☆╮、乖乖猪╭⌒☆（CONTACTS 第三项 'away'）
 assert.match(main,/\['无心╰☆╮', '嗯哼…作业写完了吗', 'away'\]/);
 assert.match(main,/\['乖乖猪╭⌒☆', '早起的鸟儿有虫吃，早起的虫儿被鸟吃', 'away'\]/);
 // 离开算在线计数、头像彩色（online=true 且不加 off 类）；排序在线>离开>离线
 assert.match(main,/const status = statusOf\('c' \+ m,/);
 assert.match(main,/status, online: status !== 'offline'/);
 assert.match(main,/const rank = m => m\.status === 'online' \? 0 : m\.status === 'away' \? 1 : 2;/);
 assert.match(main,/\.sort\(\(a, b\) => rank\(a\) - rank\(b\)\)/);
 // 头像右下角小黄时钟11px盖边框角，未读同速斜跳
 assert.match(main,/clock\.className = 'q0m-away-clock'/);
 assert.match(css,/\.q0m-away-clock\{position:absolute;left:31\.5px;top:50%;margin-top:6px;width:11px;height:11px;/);
 assert.match(css,/@keyframes q0m-away-bounce/);
 assert.match(css,/\.q0m-row\.q0m-unread \.q0m-away-clock\{animation:q0m-away-bounce \.9s ease-in-out infinite\}/);
 // 聊天窗昵称旁[离开]；发消息约1秒深灰自动回复原文，同窗只回一次
 assert.match(chat,/tag\.className = 'q0c-away-tag'; tag\.textContent = '\[离开\]'/);
 assert.match(chat,/friend\.status === 'away' && !autoReplied/);
 assert.match(chat,/queueReply\(friend, \{delay: 1000, gap: 0, typing: false, kind: 'auto',\s*texts: \['\[自动回复\]您好，我现在有事不在，一会再和您联系。'\]\}\)/);
 assert.match(chatCss,/\.q0c-msg\.auto \.q0c-msg-head,\.q0c-msg\.auto \.q0c-msg-text\{color:#555\}/);
 // 托盘闪烁头像放大一档18x18对比版（16版已认可，节奏/灭相位空白不变）
 assert.match(css,/\.tray \.tray-q0\.q0m-tray-blink img\{width:18px;height:18px;object-fit:cover;filter:none;\s*animation:q0m-tray-blink 1s linear infinite\}/);
});

test('QQ test people: fast/slow/pig/away patterns, typing, queued delayed replies',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),
   chatCss=read('q0-chat.css'),control=read('control.html');
 assert.match(html,/js\/q0-main\.js\?v=20/); assert.match(html,/js\/q0-chat\.js\?v=15/);
 assert.match(html,/q0-chat\.css\?v=16/);
 // 测试组在陌生人前，4人昵称签名写清pattern，离开测试员 away
 assert.match(main,/\['秒回小雪', '测试：1秒延时回复', 1, 'fast'\]/);
 assert.match(main,/\['慢回阿夜', '测试：5秒慢回复', 1, 'slow'\]/);
 assert.match(main,/\['话痨小猪', '测试：连发三条', 1, 'pig'\]/);
 assert.match(main,/\['离开测试员', '测试：离开自动回复', 'away', 'away-test'\]/);
 assert.match(main,/\{id: 'gtest', name: '测试', members: \[12, 13, 14, 15\]\},\s*\{id: 'g5', name: '陌生人'/);
 assert.match(main,/pattern: CONTACTS\[m\]\[3\] \|\| null/);
 // 头像 avatar-14..17 由下标公式生成（m+1），文件存在性在headless验
 assert.match(main,/avatar-\$\{String\(m >= 12 \? m \+ 2 : m \+ 1\)\.padStart\(2, '0'\)\}\.jpg/);
 // 三种延时pattern参数与关键词
 assert.match(chat,/case 'fast':\s*return \{delay: 1000/);
 assert.match(chat,/case 'slow':\s*return \{delay: 5000/);
 assert.match(chat,/return \{delay: 1500, gap: 1000, typing: true, texts: \[opener, \.\.\.pair\]\}/);
 for(const s of ['在的在的','你好呀','哈哈哈哈','拜拜~','嗯嗯，然后呢？','刚看到'])
   assert.ok(chat.includes(s),s);
 // 队列排队不重叠、正在输入显隐、关窗/最小化回复变未读事件
 assert.match(chat,/const tail = \(replyQueues\.get\(friend\.id\) \|\| Promise\.resolve\(\)\)\.then\(run, run\)/);
 assert.match(chat,/typingEl\.textContent = '对方正在输入…'/);
 assert.match(chatCss,/\.q0c-nick \.q0c-typing\{font-size:12px/);
 assert.match(chat,/new CustomEvent\('q0-incoming', \{detail: \{friendId: friend\.id\}\}\)/);
 assert.match(main,/addEventListener\('q0-incoming', onChatIncoming\)/);
 assert.match(chat,/sounds-qq2006\/msg\.mp3/); // 收到消息统一在receive播msg音
 // 普通好友无pattern不自动回复：触发条件只认 pattern 或 away
 assert.match(chat,/if \(friend\.pattern && friend\.pattern !== 'away-test'\)/);
 // 窗口状态规则：可见且聚焦直达，失焦/最小化任务栏静态淡橙黄，点开聚焦恢复蓝色
 const core=read('js/core.js'),mainCss=read('q0-main.css');
 assert.match(chat,/existing && !existing\.minimized && XP\.active === existing\.id/);
 assert.match(chat,/if \(existing\) XP\.setTaskAlert\?\.\(existing, true\)/);
 assert.match(core,/function setTaskAlert\(win,on\)\{if\(!win\)return;win\.taskAlert=!!on;renderTasks\(\);\}/);
 assert.match(core,/win\.taskAlert=false;active=win\.id/);
 assert.match(core,/\$\{win\.taskAlert\?'task-alert':''\}/);
 assert.doesNotMatch(mainCss,/@keyframes q0-task-alert/);
 assert.match(mainCss,/#task-buttons \.task-button\.task-alert\{animation:none;\s*background:linear-gradient\(#fde9bd 0%,#f9d488 35%,#f7c873 62%,#f0a83e 100%\);/);
 // 导演台切状态：队列+持久化+变在线敲门（无上线弹窗）、离线离开不响、聊天同步
 assert.match(control,/id="statusFriend"/);
 assert.match(control,/class="status-btn" data-status="online"/);
 assert.match(control,/xp-q0-status-queue/);
 assert.match(main,/const STATUS_QUEUE_KEY = 'xp-q0-status-queue'/);
 assert.match(main,/localStorage\.setItem\(STATUS_KEY, JSON\.stringify\(statusOverrides\)\)/);
 assert.match(main,/if \(next === 'online' && old !== 'online'\) \{\s*try \{ new Audio\('assets\/q02008\/q0-online-knock\.wav'\)/);
 assert.doesNotMatch(main,/上线了|online-pop|q0-online-popup/);
 assert.match(chat,/addEventListener\('q0-friend-status', onFriendStatus\)/);
 // 导演台来消息名单含测试人
 for(const id of ['c12','c13','c14','c15'])
   assert.ok(control.includes(`value="${id}"`),id);
});
