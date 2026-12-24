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
 assert.match(html,/js\/q0-login\.js\?v=4/);
 assert.match(html,/q0\.css\?v=6/);
 const css=read('styles.css'),q0css=read('q0.css');
 // 中文开始按钮斜体「开始」，英文仍原图；快捷小箭头在图标左下角
 assert.match(css,/html\[lang="zh"\] body:not\(\[data-theme="classic"\]\) #start-button span\{[^}]*italic[^}]*skewX\(-13deg\)/);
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

test('QQ2009 main panel v9 opens directly after login, Chinese-edition only',()=>{
 const login=read('js/q0-login.js'),main=read('js/q0-main.js'),html=read('index.html'),css=read('q0-main.css');
 assert.match(html,/js\/q0-main\.js\?v=7/);
 assert.match(main,/avatar_\$\{String\(m \+ 1\)\.padStart\(2, '0'\)\}\.png\?v=2/);
 assert.match(html,/q0-main\.css\?v=9/);
 // 点登录短暂登录中后直接跳主面板关登录窗，不停成功中间页
 assert.match(login,/window\.Q0Main\?\.open\(\{account: name, status: st\}\)/);
 assert.doesNotMatch(login,/q0-success/);
 assert.match(login,/XP\.singleton\('q0-main'\)/);
 // 只中文系统；295×600 定版；素材本地化
 assert.match(main,/if \(!XP\.zhEdition\) return;/);
 assert.match(main,/width: 295, height: 600/);
 assert.match(main,/assets\/q02008\/main\//);
 assert.doesNotMatch(main,/https?:\/\//);
 assert.match(css,/\.q0m\{[^}]*width:295px;height:600px/);
 // 状态四档文字与颜色、侧栏/标签/搜索/三按钮/托盘
 for(const label of ['[我在线上]','[隐身]','[忙碌]','[离开]']) assert.ok(main.includes(label),label);
 assert.match(main,/q0m-cap-min/); assert.match(main,/XP\.minimize\(w\)/);
 assert.match(main,/q0m-cap-max/); assert.match(main,/XP\.maximize\(w\)/);
 assert.match(main,/q0m-cap-close/); assert.match(main,/tray-q0/);
 assert.match(main,/dataset\.search\.includes\(q\)/);
 // 好友分组：默认收起、点标题展开、计数实算、改名持久化、右键只重命名
 for(const g of ['挥霍，青春。','の━━━＞','我们，无奈。','珍惜，那情。','陌生人']) assert.ok(main.includes(g),g);
 assert.match(main,/expanded: false/);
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
});
