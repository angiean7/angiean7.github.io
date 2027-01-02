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
 assert.match(start,/XP\.zhEdition\|\|!\['ttplayer','q0','vicecity','pvz','goldminer','pps','xunlei','qqspeed','cs16','richman','sayonara'\]\.includes\(i\.id\)/);
 assert.match(login,/XP\.register\('q0'/);
 assert.match(login,/if \(!XP\.zhEdition\) return;/);
 assert.match(login,/title: 'QQ2009'/);
 assert.match(login,/assets\/q02008\/q0-login\.svg/);
 assert.match(login,/q0-account" type="text" value="836198725"/); // 默认号码：林江雪的 QQ 号
 // 登录窗固定尺寸贴合面板：不可拉伸、最大化禁用
 assert.match(login,/width: 346, height: 253, minWidth: 346, minHeight: 253, fixed: true/);
 assert.match(html,/js\/q0-login\.js\?v=10/);
 assert.match(html,/q0\.css\?v=14/);
 assert.match(html,/styles\.css\?v=150/);
 assert.match(read('styles.css'),/\.calendar-time-input\{[^}]*WinXP SimSun Pixel Large/);
 assert.match(read('styles.css'),/\.calendar-heading,\.calendar-grid[^}]*WinXP SimSun Pixel[^}]*font-size:12px/);
 assert.doesNotMatch(read('styles.css'),/\.calendar-time-input\{[^}]*Lucida Console/);
 assert.match(read('styles.css'),/\.status-bar\{[^}]*padding:2px 19px 2px 3px/);
 // 桌面右键刷新：全部图标短暂消失再重绘（XP 经典闪烁 150ms，减动效 30ms）
 assert.match(start,/\{label:t\("text_refresh"\),action:refreshDesktopIcons\}/);
 assert.match(start,/desktop-refreshing[\s\S]*?reduced\?30:150/);
 assert.match(read('styles.css'),/#desktop-icons\.desktop-refreshing\{visibility:hidden\}/);
 assert.match(read('styles.css'),/\.desktop-icon\[data-icon-id="vicecity"\] img\{width:40px;height:40px;margin-bottom:3px\}/);
 assert.match(read('styles.css'),/\.desktop-icon\[data-icon-id="qqspeed"\] img\{width:40px;height:40px;margin-bottom:3px;image-rendering:auto\}/);
 assert.match(read('styles.css'),/\.desktop-icon\[data-icon-id="qqspeed"\]\.shortcut:before\{z-index:2;width:12px;height:12px;background-size:100% 100%;left:calc\(50% - 22px\);top:37px\}/);
 assert.match(read('styles.css'),/\.desktop-icon\[data-icon-id="vicecity"\]\.shortcut:before\{z-index:2;width:12px;height:12px;background-size:100% 100%;left:calc\(50% - 20px\);top:32px\}/);
 // 罪恶都市假图标双击弹 XP 报错窗（非模态，进任务栏）
 assert.match(start,/fakeErrorWin/);
 assert.match(start,/无法启动此程序。缺少文件 vorbisFile\.dll/);
 assert.match(start,/createWindow\(\{title:item\.label,icon:'vice-city',app:'vicecity'/);
 assert.match(html,/js\/start\.js\?v=104/);
 // 祖玛/7-Zip 已删：图标表与箭头规则无残留，默认格位排齐填满空位（第二列上移补位、迅雷补第二列底、第三列上移）
 assert.doesNotMatch(start,/'7zip'|'zuma'/);
 assert.doesNotMatch(read('styles.css'),/data-icon-id="(?:7zip|zuma)"/);
 assert.match(start,/DEFAULT_ICON_POS=\{pvz:\{col:1,row:4\},goldminer:\{col:1,row:5\},pps:\{col:1,row:6\},xunlei:\{col:1,row:7\},qqspeed:\{col:2,row:0\},cs16:\{col:2,row:1\},richman:\{col:2,row:2\},'photo-img3847':\{col:2,row:3\},'photo-dsc02134':\{col:2,row:4\},'photo-a8f3k2':\{col:2,row:5\},'txt-email':\{col:2,row:6\},'txt-schedule':\{col:2,row:7\},'txt-memo':\{col:3,row:0\},sayonara:\{col:3,row:1\},'txt-rightmemo':\{col:3,row:2\}\}/);
 // 植物大战僵尸/黄金矿工/PPS/迅雷/QQ飞车假图标：中文版专属，双击沙漏不弹窗
 // 七个假图标 48 像素位图 pixelated，QQ飞车高清 128 平滑
 for(const [id,label,src] of [['xunlei','迅雷','xunlei'],['cs16','反恐精英1.6','cs16'],['richman','大富翁','richman']])
  assert.ok(start.includes(`{id:'${id}',label:'${label}',icon:'${src}',shortcut:true,fake:'silent',pixel:true,iconSrc:'assets/icons/${src}.png'}`),id);
 // PPS网络电视是状态快照入口：双击打开存档框（保存/读取），导演台数据不进快照
 assert.ok(start.includes("{id:'pps',label:'PPS网络电视',icon:'pps',shortcut:true,fake:'snapshot',pixel:true,iconSrc:'assets/icons/pps.png'}"));
 assert.match(start,/item\.fake==='snapshot'[\s\S]*?XP\.open\('pps-snapshot'\)/);
 assert.match(html,/js\/snapshot\.js\?v=1/);
 const snapshot=read('js/snapshot.js');
 assert.match(snapshot,/register\('pps-snapshot'/);
 assert.match(snapshot,/xp-snapshots-v1/);
 assert.match(snapshot,/startsWith\('xp-director-'\)/); // 导演台片段/规则不进快照
 assert.match(snapshot,/snap-save/); assert.match(snapshot,/snap-load/);
 // 黄金矿工是副屏遥控打字入口：双击弹 remote.html（BroadcastChannel 同机通讯）
 assert.ok(start.includes("{id:'goldminer',label:'黄金矿工',icon:'gold-miner',shortcut:true,fake:'remote',pixel:true,iconSrc:'assets/icons/gold-miner.png'}"));
 assert.match(start,/item\.fake==='remote'[\s\S]*?wakeRemote\(\);/); // 双击与 Alt+T 共用唤醒
 // 植物大战僵尸是导演控制台入口：双击弹 control.html；红心大战不再是入口、恢复正常游戏
 // 对你说再见：双击开游戏窗口（乱码标题/右键菜单），视频上传位在我的文档/个人
 assert.ok(start.includes("{id:'sayonara',label:'对你说再见',icon:'sayonara',app:'sayonara',shortcut:true,pixel:true,iconSrc:'assets/icons/sayonara.png'}"));
 const sayonara=read('js/sayonara-game.js');
 assert.match(sayonara,/¶ÔÄãËµÔÙ¼ûSayonara wo oshiete/);
 assert.match(sayonara,/对你说再见-游戏录像\.mp4/);
 assert.match(sayonara,/indexedDB\.open/);
 for(const label of ['ÂÔ¹ýÎÄ×Ö','Ïû³ýÎÄ×Ö','±£´æµµ°¸','¶ÁÈ¡µµ°¸','ÒôÁ¿Éè¶¨','ÓïÒôÉè¶¨','»­ÃæÉè¶¨','Ñ¡ÔñÉè¶¨','ÎÄ×ÖËÙ¶È','×Ô¶¯Ç°½ø','½áÊøÓÎÏ·'])assert.ok(sayonara.includes(label),label);
 assert.match(html,/js\/sayonara-game\.js\?v=5/);
 // 上传录像音量放大一倍：WebAudio 增益 2x，音量大/中/小为 2/1.2/0.6
 assert.match(sayonara,/VOLUME_BOOST = 2/);
 assert.match(sayonara,/createMediaElementSource\(video\)/);
 assert.match(sayonara,/gainNode\.gain\.value = level \* VOLUME_BOOST/);
 assert.match(sayonara,/SLOT_COUNT = 15/);
 assert.ok(sayonara.includes('0000/00/00(00:00) £-£-£-£-£-£-£-£-£-£-'));
 assert.match(sayonara,/state\.sayonaraSaves/);
 assert.ok(sayonara.includes("'sayonara-menu'"));
 assert.match(read('styles.css'),/\.popup-menu\.sayonara-menu[^{]*\{font-family:"WinXP SimSun Pixel",SimSun,serif;font-size:12px/);
 assert.match(html,/js\/storage\.js\?v=8/);
 assert.match(read('js/storage.js'),/'text','image','folder','shortcut','video'/);
 assert.ok(start.includes("{id:'pvz',label:'植物大战僵尸',icon:'pvz',shortcut:true,fake:'director',pixel:true,iconSrc:'assets/icons/pvz.png'}"));
 assert.match(start,/item\.fake==='director'[\s\S]*?window\.open\('control\.html','xp-mail-control'/);
 assert.doesNotMatch(read('js/cardgames.js'),/control\.html|xp-mail-control/);
 assert.match(html,/js\/cardgames\.js\?v=13/);
 assert.match(read('styles.css'),/\.desktop-icon img\.pixel-icon\{image-rendering:pixelated\}/);
 assert.ok(start.includes("{id:'qqspeed',label:'QQ飞车',icon:'qq-speed',shortcut:true,fake:'silent',iconSrc:'assets/icons/qq-speed.png'}"));
 assert.match(read('styles.css'),/\[data-icon-id="cs16"\]\.shortcut:before[,\{]/);
 assert.match(read('styles.css'),/\[data-icon-id="richman"\]\.shortcut:before[,\{]/);
 assert.doesNotMatch(read('styles.css'),/\.desktop-icon\.shortcut[^{]*\{position:relative\}/);
 // 快捷箭头压图标左下角：图标贴顶（button 默认居中会顶下8px），通用/文件夹箭头底边与图标底边齐平
 // 桌面乱码名图片文件：中文版播种一次，XP 图片文件图标（assets/icons/image-file.png，shell32 照片叠图，经 fileIcon；pictures.png 是图片收藏文件夹图标不用于文件），双击进图片查看器（type:image）
 const core=read('js/core.js');
 assert.match(core,/zhEdition\(\)&&!state\.desktopPhotosAdded/);
 for(const name of ['IMG_3847.jpg','DSC02134.JPG','a8f3k2.jpg'])assert.ok(core.includes(name),name);
 assert.match(core,/zhEdition\(\)&&!state\.desktopTxtAdded/);
 assert.match(core,/desktopRightMemoAdded/);assert.match(core,/右键备忘录\.txt/);assert.match(core,/略过文字\\n消除文字/);assert.match(core,/画面设定 ＞\\n选择设定/);
 for(const name of ['邮箱地址.txt','课表.txt','备忘录.txt'])assert.ok(core.includes(name),name);
 assert.match(core,/:'notepad-file';/);
 assert.match(start,/photo\|txt\|zip/);
 assert.doesNotMatch(start,/thumb:true/); assert.doesNotMatch(read('styles.css'),/thumb-icon/); assert.match(core,/file\.type==='image'\?'image-file'/);
 assert.match(html,/js\/core\.js\?v=80/);
 // XP 时钟可控：双击任务栏时钟开日期时间属性，设定后 XP.now/nowMs 按设定走（任务栏/文件时间/存档槽位），可恢复真实时间
 assert.match(core,/const nowMs=\(\)=>Date\.now\(\)\+\(Number\(state\.clockOffset\)\|\|0\)/);
 assert.match(core,/new Date\(2009,8,15,20,0,0\)/); // 中文版默认日期 2009/9/15 20:00，拨过的存档优先
 assert.match(core,/modified:nowMs\(\)/);assert.match(read('js/sayonara-game.js'),/time: XP\.nowMs\(\)/);
 assert.match(read('js/utilities.js'),/data-real-time/);assert.match(read('js/utilities.js'),/draft\.time\.length===5/);
 assert.match(read('lang/zh.js'),/text_restore_real_time/);
assert.match(read('js/utilities.js'),/\['flandre','フランドール'\]/);assert.match(core,/name==='flandre'&&zhEdition\(\)\?'assets\/wallpapers\/flandre\.jpg'/);
 // 备份功能已禁用：不加载 backup.js、无托盘警告/通知、无开始菜单/控制面板/磁盘工具/帮助/导入入口；自动保存保持
 assert.doesNotMatch(html,/js\/backup\.js/);
 assert.doesNotMatch(start,/text_backup/);
 assert.doesNotMatch(read('js/utilities.js'),/text_backup|data-backup-now/);
 assert.doesNotMatch(read('js/import.js'),/data-open="backup"|text_backup/);
 assert.doesNotMatch(core,/text_save_recovery|text_save_conflict/);
 assert.doesNotMatch(read('styles.css'),/#save-warning/);
 assert.match(read('styles.css'),/\.desktop-icon\{display:flex;flex-direction:column;align-items:center;justify-content:flex-start\}/);
 assert.match(read('styles.css'),/\.desktop-icon\.shortcut:before\{left:calc\(50% - 16px\);top:25px\}/);
 assert.match(read('styles.css'),/\.file-item\.shortcut:before\{left:calc\(50% - 18px\);top:30px\}/);
 // 快捷方式小箭头：白底圆角方块+纯黑弯箭头（照 QQ飞车参考图形状，黑白版，箭头无渐变）
 assert.match(read('styles.css'),/\.desktop-icon\.shortcut:before,\.file-item\.shortcut:before\{[^}]*background:url\('assets\/icons\/shortcut-arrow\.png'\) center\/100% 100% no-repeat;border:0;border-radius:0/);
 const css=read('styles.css'),q0css=read('q0.css');
 // 中文开始按钮斜黑体「开始」，英文仍原图；快捷小箭头在图标左下角
 assert.match(css,/html\[lang="zh"\] body:not\(\[data-theme="classic"\]\) #start-button span\{[^}]*italic 800 22px[^}]*"PingFang SC","Microsoft YaHei","SimHei","Noto Sans CJK SC"[^}]*translate\(5px,0\) skewX\(-13deg\)/);
 assert.match(css,/color:rgba\(255,255,255,\.80\);text-shadow:1px 1px 0 #072605/);
 assert.doesNotMatch(css,/Start Fangsong/);
 assert.match(html,/styles\.css\?v=150/);
 // stage-43 固定舞台：窄屏/粗指针 media 规则不得在手机视口误触发（欢迎屏竖排等）
 assert.match(css,/body:not\(\.stage-43\) \.welcome-login\{gap:20px;flex-direction:column/);
 assert.match(css,/body:not\(\.stage-43\) \.quick-launch\{display:none\}/);
 assert.match(css,/body:not\(\.stage-43\) \.title-bar\{height:34px\}/);
 assert.doesNotMatch(css,/@media\(max-width:700px\)\{\.quick-launch/);
 // 记事本正文复古像素字只中文版（英文原Lucida Console），14px/1.5白底黑字关平滑
 assert.match(css,/html\[data-edition="zh"\] \.notepad-text\{font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif;font-size:14px;line-height:1\.5;color:#000;background:#fff;-webkit-font-smoothing:none/);
 assert.match(css,/\.notepad-text\{[^}]*font:14px "Lucida Console",Consolas,monospace/);
 // 全项目默认：中文像素宋体、英文数字 Fusion Latin 点阵（unicode-range 只 ASCII）；品牌/等宽例外保留
 assert.match(css,/@font-face\{font-family:'Fusion Pixel Latin';src:url\('assets\/fonts\/fusion-pixel-12px-zh-hans-subset\.woff2\?v=2'\) format\('woff2'\);font-weight:400;font-style:normal;font-display:swap;unicode-range:U\+0020-007E\}/);
 assert.match(css,/body\{font:12px "Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.match(css,/html\[lang="zh"\] \.welcome-user strong\{font-family:"SimHei","PingFang SC","Microsoft YaHei"/); // 欢迎界面用户名/Guest 黑体
 assert.match(read('js/web-2009.js'),/最终更新：2009年6月30日/); // 翻译页最终更新日期
 assert.match(read('web-2009.css'),/\.fy-logo\{font-family:SimSun,"Songti SC","STSong",serif/); // 翻译页标题宋体
 assert.match(read('web-2009.css'),/\.sn-article h1\{font-family:"SimHei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;[^}]*-webkit-font-smoothing:antialiased/); // 新闻标题黑体平滑不用点阵
 assert.match(read('web-2009.css'),/\.fy\{background:#fff;font-family:"MS PGothic","MS Gothic"/); // 翻译页正文 MS Gothic
 assert.match(read('web-2009.css'),/\.fy-text\{[^}]*font:13px\/1\.7 "MS PGothic","MS Gothic"/); // 翻译框内 MS Gothic
 assert.match(read('index.html'),/web-2009\.css\?v=46/);
 assert.match(read('director-editor.css'),/font: 12px\/1\.5 "Fusion Pixel Latin", "WinXP SimSun Pixel", SimSun, serif/); // 导演控制台 XP 像素宋体统一字号
 assert.match(read('control.html'),/director-editor\.css\?v=12/); // 控制台 XP 风格侧边页
 assert.match(read('ime.css'),/#ime-cand \.ime-py\{display:block;font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.match(read('web-2009.css'),/\.baidu-form input\{[^}]*font:16px "Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.doesNotMatch(read('player.css'),/Arial/);
 assert.match(read('mail.css'),/\.mail-logo\{[^}]*font-family:Arial,Helvetica,sans-serif/);
 assert.match(read('ttplayer.css'),/\.tt-time\{font-family:"Courier New",monospace/);
 assert.match(q0css,/\.desktop-icon\[data-icon-id="q0"\]\.shortcut:before\{top:25px\}/);
 // 真登录控件：帐号/密码/勾选/状态/登录按钮 + 敲门声，淡蓝阴影改淡
 assert.match(login,/class="q0-field q0-account" type="text"/);
 assert.match(login,/class="q0-field q0-password" type="password"/);
 // 密码圆点自绘层：大黑圆紧凑间隔，输入框字号正常光标不粗大
 assert.match(login,/q0-password-dots/); assert.match(login,/q0-password-caret/); assert.match(q0css,/caret-color:transparent/); assert.match(q0css,/q0-caret-blink/);
 assert.match(q0css,/\.q0-password\{[^}]*letter-spacing:1\.64cqw;color:transparent;caret-color:transparent\}/);
 assert.match(q0css,/\.q0-password-dots\{[^}]*radial-gradient\(circle at 50% 50%,#12222e 1\.2cqw/);
 assert.doesNotMatch(q0css,/-webkit-text-security/);
 // 登录中禁用密码栏时原生掩码点不能显形（否则与自绘圆点叠出多余小点）
 assert.match(q0css,/\.q0-password:disabled\{color:transparent;-webkit-text-fill-color:transparent\}/);
 assert.match(login,/q0-online-knock\.wav/);
 assert.match(login,/请输入帐号/);
 assert.match(q0css,/\.q0-field\{[^}]*rgba\(124,201,242,\.14\)/);
 // 记住密码/自动登录是普通静态勾选框，不吃全局状态雪碧图的滑动移位
 assert.match(q0css,/\.q0-login-frame input\.q0-check\[type="checkbox"\]\{[^}]*background-image:none[^}]*transition:none[^}]*transform:none/);
 assert.match(q0css,/input\.q0-check\[type="checkbox"\]:checked:hover/);
});

test('Alpaca keyboard typing sound is Chinese-edition only with separate big keys',()=>{
 const kb=read('js/keyboard-sound.js'),html=read('index.html');
 assert.match(html,/js\/keyboard-sound\.js\?v=7/);
 // 快捷键操作不响：Alt+T 唤醒面板/Esc 收起是导演操作，响了穿帮；
 // 正常打字与遥控上屏（无 Alt/Ctrl/Meta）照常响，Shift 真打字不静默
 assert.match(kb,/function isSilentShortcut\(e\) \{\s*return e\.altKey \|\| e\.ctrlKey \|\| e\.metaKey \|\| e\.key === 'Escape';/);
 assert.match(kb,/if \(silentHeld\.delete\(id\)\) return;/);
 // 导演台键盘声 mute 开关：只 mute 物理键盘(isTrusted)，合成打字声保留，
 // 状态 localStorage 持久化+storage 跨窗口同步，默认开
 assert.match(kb,/const MUTE_KEY = 'xp-keyboard-sound-muted';/);
 assert.match(kb,/const isMutedPhysical = e => physicalMuted && e\.isTrusted;/);
 assert.match(kb,/if \(isSilentShortcut\(e\) \|\| isMutedPhysical\(e\)\) \{ silentHeld\.add\(id\); return; \}/);
 assert.match(kb,/if \(isMutedPhysical\(e\)\) \{ held\.delete\(id\); return; \}/);
 assert.match(kb,/window\.addEventListener\('storage', e => \{\s*if \(e\.key === MUTE_KEY\) physicalMuted = e\.newValue === '1';/);
 const control=read('control.html'),editor=read('js/director-editor.js');
 assert.match(control,/id="deKbMute" aria-pressed="false"/);
 assert.match(control,/🔊 键盘声：开/);
 assert.match(control,/js\/director-editor\.js\?v=16/);
 assert.match(editor,/const KB_MUTE_KEY = 'xp-keyboard-sound-muted';/);
 assert.match(editor,/btn\.textContent = muted \? '🔇 键盘声：关' : '🔊 键盘声：开';/);
 assert.match(editor,/\$\('deKbMute'\)\?\.\addEventListener\('click'/);
 assert.match(kb,/PRESS_VOLUME = 1\.0/);
 assert.match(kb,/RELEASE_VOLUME = 0\.8/);
 assert.match(kb,/BACKSPACE_PRESS_VOLUME = 0\.65/);
 assert.match(kb,/BACKSPACE_RELEASE_VOLUME = 0\.5/);
 assert.match(kb,/MASTER_GAIN = 1\.45/); // 整体明显放大+45%，等效1.45/1.16/0.9425/0.725
 assert.match(kb,/createGain\(\)/); assert.match(kb,/gain\.gain\.value = volume \* MASTER_GAIN/);
 assert.match(kb,/createWaveShaper\(\)/); // 软限幅，压缩器makeup会压小低电平样本弃用
 assert.match(kb,/LIMITER = \{knee: 0\.7, ceiling: 0\.98\}/);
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
 assert.match(html,/js\/ttplayer.js\?v=17/);
 assert.match(html,/ttplayer\.css\?v=35/);
 // 1.5x size: 341×530 window, shell at natural size (no 2/3 scale)
 assert.match(tt,/width:341,height:530,minWidth:300,minHeight:420/);
 assert.doesNotMatch(read('ttplayer.css'),/scale\(\.6667\)/);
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
 assert.match(html,/js\/q0-main\.js\?v=43/);
 assert.match(main,/avatars-classic\//);
 assert.match(main,/avatar: AVATAR_BASE \+ row\.avatar/); // 头像取CSV avatar列
 assert.match(read('data/contacts.csv'),/^star,88886666,[^,]*,g4,[^,]*,online,avatar-13\.jpg,/m);
 assert.doesNotMatch(main,/avatar_\$\{String/);
 // 在线头像彩色微提饱和、离线全灰（主面板）
 assert.match(css,/\.q0m-row img\{[^}]*filter:saturate\(1\.15\)/);
 assert.match(css,/\.q0m-row\.off img\{filter:grayscale\(1\);opacity:\.72\}/);
 assert.match(html,/q0-main\.css\?v=54/);
 // 联系人昵称黑色、个性签名深灰区别开；离线昵称#777签名再浅一档#ababab
 assert.match(css,/\.q0m-row \.q0m-n\{[^}]*color:#000\}/);
 assert.match(css,/\.q0m-row \.q0m-s\{[^}]*color:#6e6e6e\}/);
 assert.match(css,/\.q0m-row\.off \.q0m-n\{color:#777\}/);
 assert.match(css,/\.q0m-row\.off \.q0m-s\{color:#ababab\}/);
 // 点阵黑体：好友昵称签名+分组名计数改名框+资料卡全部文字 Fusion；其余中文像素宋体、英文数字 Latin 点阵
 assert.match(css,/@font-face\{font-family:'Fusion Pixel 12px';src:url\('assets\/fonts\/fusion-pixel-12px-zh-hans-subset\.woff2\?v=2'\)/);
 assert.match(css,/\.q0m-row \.q0m-n\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-row \.q0m-s\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-name\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-count\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m-group-edit\{[^}]*font-family:'Fusion Pixel 12px'[^}]*font-size:12px;font-weight:400/);
 assert.match(css,/\.q0m\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.match(css,/\.q0m-nick\{[^}]*font-size:12px;font-weight:700/);
 assert.match(css,/\.q0m-search input\{[^}]*font-size:13px;letter-spacing:\.5px/);
 assert.equal((css.match(/font-family:'Fusion Pixel 12px'/g)||[]).length,11); // @font-face1+联系人5+资料卡1+群页4处(子标签/+/群名/在线数)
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
 assert.match(main,/width: 212, height: 540/);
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
 for(const g of ['挥霍，青春。','の━━━＞','我们，无奈。','珍惜，那情。']) assert.ok(read('data/contacts.csv').includes(g),g);
 assert.ok(main.includes('陌生人')); // 空分组代码补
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
 assert.match(main,/XP\.openIE\('user\.qzone\.qq\.com\/836198725'\)/); // 主面板星星仍开主人空间
 assert.match(css,/\.q0m-qzone,\.q0m-qqmail\{[^}]*left:9px;top:71px;width:22px;height:22px[^}]*cursor:pointer/);
 // 信封热区与星星同宽22、居中对齐信封图标，高22不压搜索框（旧left:37/width:24/height:27右偏下扩）
 assert.match(css,/\.q0m-qqmail\{left:31px;top:72px;width:22px;height:22px\}/);
 assert.match(css,/\.q0m-qzone:hover,\.q0m-qqmail:hover\{border-color:#b9e6fa/);
 const internet=read('js/internet.js');
 assert.match(html,/js\/internet\.js\?v=40/);
 assert.match(internet,/XP\.openIE=url=>/);
 assert.match(internet,/existing\.openWebTab/);
 assert.match(internet,/else newTab\(url\)/);
 // sima两页收藏种子：首页/单条新闻只加一次、英文版隐藏（ZH_FAVORITE_URLS含新闻页）
 assert.match(internet,/favoritesSeededSima/);
 assert.match(internet,/\['新浪首页','www\.sima\.com\.cn'\]/);
 assert.match(internet,/\['全国3名患者注射多多药业双黄连后死亡','news\.sima\.com\.cn\/h\/2009-09-18\/183118680393\.shtml'\]/);
 assert.match(internet,/ZH_FAVORITE_URLS=\[[^\]]*'news\.sima\.com\.cn\/h\/2009-09-18\/183118680393\.shtml'/);
 // IE跳转白闪：导航统一走flashRender，内容区先白150ms再显示新页，快速连点取消前一次
 assert.match(internet,/function flashRender\(after\)/);
 assert.match(internet,/view\.classList\.add\('ie-refreshing'\)/);
 assert.match(internet,/reduced\?30:150/);
 assert.match(internet,/pos\+\+;flashRender\(\(\)=>\{state\.browserCurrent/);
 assert.match(internet,/current=history\[--pos\];flashRender\(\);/);
 assert.match(internet,/current=history\[\+\+pos\];flashRender\(\);/);
 // 单条新闻模版：数据与渲染分离，以后新文章只换 SN_NEWS_ARTICLE 式数据
 const web2009=read('js/web-2009.js');
 assert.match(web2009,/单条新闻模版/);
 assert.match(web2009,/const SN_NEWS_ARTICLE = \{/);
 assert.match(web2009,/const snNewsRender = \(article = SN_NEWS_ARTICLE\) =>/);
 assert.match(web2009,/江北省淮明市淮明中学/); assert.doesNotMatch(web2009,/江苏|淮安|淮阴|钵池湖|清河区|淮海北路/); // 地名虚构化：网页不出现真实地名
 assert.match(html,/js\/web-2009\.js\?v=56/);
 // 淮明两条新闻：张梦雨(8/8失联,8/23废弃民房,高二)替换旧投湖页，贾妮(疑似8/21投湖,9/12发现,身份确认,高二)新页
 assert.match(web2009,/SN_NEWS_URL_2 = 'news\.sima\.com\.cn\/s\/2009-08-24\/082410261835\.shtml'/);
 assert.match(web2009,/江北省淮明市16岁女生失联半月 被发现在废弃民房内死亡/);
 assert.match(web2009,/张梦雨8月8日中午离家/); assert.match(web2009,/8月23日下午，淮明市城郊一处废弃民房/);
 assert.match(web2009,/高二（5）班学生/);
 assert.match(web2009,/SN_NEWS_URL_3 = 'news\.sima\.com\.cn\/s\/2009-09-13\/091309424716\.shtml'/);
 assert.match(web2009,/id: 'sina-news-3'/);
 assert.match(web2009,/贾妮，今年16岁/); assert.match(web2009,/死亡时间在8月21日前后/);
 assert.match(web2009,/9月12日晚，江北省淮明市明镜湖中发现一具女尸/);
 assert.match(web2009,/高二（5）班学生/); assert.match(web2009,/身份已经确认/);
 assert.doesNotMatch(web2009,/高三5班|张梦雨被发现死于明镜湖/);
 // 百度搜索是条目库打分：一条一条的条目按关键词捞出来拼页，每页10条
 assert.match(web2009,/搜索结果条目库/);
 assert.match(web2009,/条目库打分/);
 assert.match(web2009,/scored\.slice\(0, 10\)/);
 assert.match(web2009,/article\.related\.map\(\(\[t, d, u\]\)/);
 assert.match(internet,/favoritesSeededNewsHM/);
 assert.match(internet,/ZH_FAVORITE_URLS=\[[^\]]*'news\.sima\.com\.cn\/s\/2009-08-24\/082410261835\.shtml'[^\]]*'news\.sima\.com\.cn\/s\/2009-09-13\/091309424716\.shtml'/);
 assert.match(html,/web-2009\.css\?v=46/);
 // 中日翻译在线：左上下双框（上日文下中文）、右2cha广告GIF、10段示例假翻译、收藏种子只加一次
 assert.match(web2009,/id: 'fanyi', title: '中日翻译在线 - 东州翻译网', url: 'www\.dongzhou-fanyi\.com'/);
 assert.match(web2009,/const FY_SAMPLES = \[/);
 assert.equal((web2009.match(/data-fy-sample/g)||[]).length>=2,true);
 assert.match(web2009,/东州外国语大学陈建国教授研究室/);
 assert.match(web2009,/assets\/2cha-soudan-orig\/46860\.gif/);
 assert.match(web2009,/data-fy="ja2zh"/); assert.match(web2009,/data-fy="zh2ja"/);
 assert.match(internet,/favoritesSeededFanyi/);
 assert.match(internet,/\{title:'中日翻译在线',url:'www\.dongzhou-fanyi\.com'\}/);
 assert.match(internet,/ZH_FAVORITE_URLS=\[[^\]]*'www\.dongzhou-fanyi\.com'\]/);
});

test('QQ2009 chat window opens on friend double-click, Chinese-edition only',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),css=read('q0-chat.css');
 assert.match(html,/js\/q0-chat\.js\?v=38/);
 assert.match(html,/q0-chat\.css\?v=46/);
 // 聊天窗顶部同一张经典头像，离线加 off 灰度、在线彩色
 assert.match(chat,/q0c-avatar\$\{friend\.online \? '' : ' off'\}/);
 assert.match(css,/\.q0c-head \.q0c-avatar\{[^}]*filter:saturate\(1\.15\)/);
 assert.match(css,/\.q0c-msgs\{[^}]*user-select:text/); assert.match(chat,/msgs\.addEventListener\('contextmenu'/);
 assert.match(css,/\.q0c-head \.q0c-avatar\.off\{filter:grayscale\(1\);opacity:\.72\}/);
 // 双击好友开窗，单击仍只选中；同好友单窗聚焦，不同好友各一窗
 assert.match(main,/r\.ondblclick/);
 assert.match(main,/window\.Q0Chat\?\.open\(m\)/);
 assert.match(chat,/openChats\.get\(friend\.id\)/);
 assert.match(chat,/XP\.focus\(existing\)/);
 assert.match(chat,/if \(!XP\.zhEdition \|\| !friend\) return null;/);
 // 620×540、主面板同套青蓝渐变、切图本地化
 assert.match(chat,/width: 558, height: 486/);
 assert.match(css,/\.q0c\{[^}]*width:620px;height:540px/);
 // 聊天窗默认中文像素宋体、英文数字 Latin 点阵（字号布局不变），已定点阵区保持 Fusion 全字
 assert.match(css,/\.q0c\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.equal((css.match(/Fusion Pixel/g)||[]).length,22); // 群相关 Fusion 全字9处+注释2处+Latin点阵栈11处（含消息记录查看器）
 assert.match(css,/\.q0c-msgs\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel"[^}]*font-size:12px;line-height:18px/);
 assert.match(css,/\.q0c-msg-head\{[^}]*font-size:13px;line-height:17px/);
 assert.match(css,/\.q0c-nick\{[^}]*font-size:17px;line-height:22px;font-weight:700/);
 // 私聊左上ID+QQ号古早细宋体400不合成加粗（英文数字 Latin 点阵）；群窗标题/副行Fusion Pixel点阵400，私聊签名像素宋体15px
 assert.match(css,/\.q0c:not\(\.q0c-group\) \.q0c-nick\{font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif;\s*font-weight:400;font-synthesis:none;-webkit-font-smoothing:none;text-rendering:optimizeSpeed\}/);
 assert.match(css,/\.q0c:not\(\.q0c-group\) \.q0c-nick span\{font-weight:400\}/);
 assert.doesNotMatch(css,/\.q0c-group \.q0c-nick\{[^}]*font-family:"(Fusion Pixel Latin|WinXP SimSun Pixel)"/);
 assert.match(css,/\.q0c-group \.q0c-nick\{[^}]*font-weight:400;\s*font-family:'Fusion Pixel 12px'[^}]*-webkit-font-smoothing:none/);
 assert.match(css,/\.q0c-group \.q0c-sig\{[^}]*font-family:'Fusion Pixel 12px'[^}]*-webkit-font-smoothing:none/);
 assert.match(css,/\.q0c-sig\{[^}]*font-size:15px;line-height:19px/);
 assert.match(css,/\.q0c-notice\{[^}]*font-size:12\.5px/);
 assert.match(css,/\.q0c-input\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif;[^}]*font-size:16px;line-height:23px;color:#111;[^}]*-webkit-font-smoothing:none/);
 assert.match(css,/\.q0c-msg-text\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif;font-size:16px;line-height:23px/); // 输入框与消息正文同字体字号行高
 assert.match(css,/\.q0c-ad\{[^}]*font-size:13px;line-height:20px/);
 assert.match(css,/\.q0c-pop\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 assert.match(css,/\.q0c-emo-panel\{[^}]*font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif/);
 // 登录窗回退原样：DOM原字号、SVG中文恢复<text>原渲染（无路径烘入）
 const loginCss=read('q0.css'),loginSvg=read('assets/q02008/q0-login.svg');
 assert.match(html,/q0\.css\?v=14/); assert.match(html,/js\/q0-login\.js\?v=10/);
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
 assert.ok(!chat.includes('很高兴和你做朋友'));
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
 assert.match(chat,/appendMsg\(ownNick\(\), frag, true\)/);
 assert.match(chat,/e\.shiftKey \|\| e\.ctrlKey/);
 assert.match(chat,/side-collapsed/);
 // 原图两条红线齐平：广告条32使QQ秀上边缘=消息区上边缘，推广块163上边缘=格式栏上边缘
 assert.match(css,/\.q0c-ad-top\{flex:none;height:32px/);
 assert.match(css,/\.q0c-promo\{flex:none;height:163px/);
 // 分隔线折叠小椭圆把手10×36低调淡青白垂直居中QQ秀区，展开三角右收起、折叠三角左展开，hover加深
 assert.match(css,/\.q0c-side-toggle\{[^}]*right:169px;top:154px;width:10px;height:36px/);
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
 assert.match(html,/q0-main\.css\?v=54/); assert.match(html,/js\/q0-main\.js\?v=43/);
 // 控制台 QQ 来消息+好友状态两区各16人下拉（12好友+4测试人）+文字+发送，写同源队列，像素宋体现状
 assert.match(control,/QQ 来消息/);
 assert.equal((control.match(/<option value="(c\d+|star)">/g)||[]).length,32);
 assert.match(control,/xp-q0-msg-queue/);
 assert.match(control,/data-page="qq"/); // 控制台 XP 风格侧边页：发 QQ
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
 assert.match(main,/img\.src = item\.avatar; trayShownId = item\.key;/);
 assert.match(main,/img\.style\.animation = 'none'; void img\.offsetWidth; img\.style\.animation = '';/);
 assert.doesNotMatch(main,/trayBounce|q0m-tray-bounce|q0m-tray-flash/);
 assert.doesNotMatch(css,/q0m-tray-bounce/);
 assert.match(main,/trayBtn\.onclick = onTrayClick/);
 assert.match(main,/const onTrayClick = \(\) => \{[\s\S]*?item\.open\(\);[\s\S]*?updateTrayBlink\(\);/);
 assert.match(main,/if \(!unread\.length\) \{ XP\.focus\(w\); return; \}/);
 assert.match(css,/@keyframes q0m-tray-blink\{\s*0%,49\.9%\{opacity:1;visibility:visible\}\s*50%,100%\{opacity:0;visibility:hidden\}\}/);
 assert.match(css,/\.tray \.tray-q0\.q0m-tray-blink img\{width:18px;height:18px;object-fit:cover;filter:none;\s*animation:q0m-tray-blink 1s linear infinite\}/);
 assert.match(html,/q0-main\.css\?v=54/);
 assert.match(html,/js\/q0-main\.js\?v=43/);
 assert.match(html,/js\/q0-chat\.js\?v=38/);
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
   css=read('q0-main.css'),chatCss=read('q0-chat.css'),csv=read('data/contacts.csv');
 assert.match(html,/q0-main\.css\?v=54/); assert.match(html,/js\/q0-main\.js\?v=43/);
 assert.match(html,/q0-chat\.css\?v=46/); assert.match(html,/js\/q0-chat\.js\?v=38/);
 // 样例离开好友：无心╰☆╮、乖乖猪╭⌒☆（CSV status=away）
 assert.match(csv,/^c3,无心╰☆╮,[^,]*,g1,[^,]*,away,/m);
 assert.match(csv,/^c4,乖乖猪╭⌒☆,[^,]*,g2,[^,]*,away,/m);
 // 离开算在线计数、头像彩色（online=true 且不加 off 类）；排序在线>离开>离线
 assert.match(main,/const status = statusOf\(id, row\.status\);/);
 assert.match(main,/status, online: status !== 'offline'/);
 assert.match(main,/const rank = m => m\.status === 'online' \? 0 : m\.status === 'away' \? 1 : 2;/);
 assert.match(main,/\.sort\(\(a, b\) => rank\(a\) - rank\(b\)\)/);
 // 头像右下角白底深蓝线时钟12.5px（照手画图：白底圆+深蓝细线，一针上12一针右3），未读同速斜跳
 assert.match(main,/clock\.className = 'q0m-away-clock'/);
 assert.match(main,/width="12\.5" height="12\.5" viewBox="0 0 12\.5 12\.5"/); // 白底灰蓝1.0细线像素风
 assert.match(main,/<circle cx="6\.25" cy="6\.25" r="5\.35" fill="#ffffff" stroke="#5f708c" stroke-width=\"1\"\/>/); assert.match(main,/shape-rendering="crispEdges"/); // 像素画细线
 assert.match(main,/<path d="M6\.25 2\.7 V6\.25 H9\.8" fill="none" stroke="#5f708c"/); // 针朝上朝右
 assert.doesNotMatch(main,/ffd94a|fff3b0|e8a812/); // 无黄色无渐变
 // 主人状态离开小图标同款白底深蓝线
 assert.match(main,/'离开': \{label: '\[离开\]', stops: \['#ffffff', '#ffffff', '#ffffff'\], ring: '#5f708c'/);
 assert.match(css,/\.q0m-away-clock\{position:absolute;left:24px;top:14px;margin-top:0;width:12\.5px;height:12\.5px;/); // 徽标12.5px贴头像框右下角内收0.5px不超出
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
   chatCss=read('q0-chat.css'),control=read('control.html'),csv=read('data/contacts.csv');
 assert.match(html,/js\/q0-main\.js\?v=43/); assert.match(html,/js\/q0-chat\.js\?v=38/);
 assert.match(html,/q0-chat\.css\?v=46/);
 // 测试组在陌生人前，4人签名写清pattern，reply_pattern列驱动延时回复
 assert.match(csv,/^c12,秒回小雪,.*测试：1秒延时回复.*fast$/m);
 assert.match(csv,/^c13,慢回阿夜,.*测试：5秒慢回复.*slow$/m);
 assert.match(csv,/^c14,话痨小猪,.*测试：连发三条.*pig$/m);
 assert.match(csv,/^c15,离开测试员,.*away.*测试：离开自动回复.*away-test$/m);
 assert.match(main,/pattern: row\.reply_pattern \|\| null/);
 // 头像 avatar-14..17 由下标公式生成（m+1），文件存在性在headless验
 assert.match(main,/avatar: AVATAR_BASE \+ row\.avatar/); // 头像取CSV avatar列
 // 三种延时pattern参数与关键词
 assert.match(chat,/case 'fast':\s*return \{delay: 1000/);
 assert.match(chat,/case 'slow':\s*return \{delay: 5000/);
 assert.match(chat,/return \{delay: 1500, gap: 1000, typing: true, texts: \[opener, \.\.\.pair\]\}/);
 for(const s of ['在的在的','你好呀','哈哈哈哈','拜拜~','嗯嗯，然后呢？','刚看到'])
   assert.ok(chat.includes(s),s);
 // 队列排队不重叠、正在输入显隐、关窗/最小化回复变未读事件
 assert.match(chat,/const tail = \(replyQueues\.get\(friend\.id\) \|\| Promise\.resolve\(\)\)\.then\(run, run\)/);
 assert.match(chat,/typingEl\.textContent = '对方正在输入…'/);
 assert.match(chatCss,/\.q0c-nick \.q0c-typing\{font-family:"Fusion Pixel Latin","WinXP SimSun Pixel",SimSun,serif;[^}]*font-size:12px/);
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

test('QQ friend profile card: hover avatar, VIP sample, flip clamp, qzone link',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),css=read('q0-main.css'),chatCss=read('q0-chat.css');
 assert.match(html,/q0-main\.css\?v=54/); assert.match(html,/js\/q0-main\.js\?v=43/); assert.match(html,/q0-chat\.css\?v=46/);
 // 56人确定性资料（含同学40人）、会员样例3位（( ´Д`)玉･~~VIP1/-恋☆梦-VIP2/秒回小雪VIP1）
 const csv=read('data/contacts.csv'),dataJs=read('js/contacts-data.js'),gen=read('tools/gen-contacts.mjs');
 assert.match(html,/js\/contacts-data\.js\?v=7/);
 assert.match(main,/window\.Q0_CONTACTS/);
 assert.doesNotMatch(main,/const CONTACTS =|const PROFILE =|const ACCOUNTS =/);
 const csvLines=csv.trim().split('\n');
 assert.equal(csvLines.length,57); // 表头+56人
 for(const col of ['id','nickname','account','group','status','avatar','signature','qqshow',
   'member','vip_level','red_diamond','red_diamond_level','yellow_diamond','blue_diamond',
   'pink_diamond','green_diamond','paipai','qq_music','location','weather','level_sun',
   'level_moon','level_star','online_days','upgrade_days','space_mood','space_log_title',
   'space_log_time','qzone_url','reply_pattern'])
   assert.ok(csvLines[0].split(',').includes(col),col);
 assert.equal((dataJs.match(/"nickname":/g)||[]).length,56); // 联系人56（群id另计）
 assert.match(dataJs,/window\.Q0_GROUPS/);
 assert.equal((csv.match(/,1,[12],/g)||[]).length>=3,true); // 会员3人member=1
 assert.match(gen,/data\/contacts\.csv/); assert.match(gen,/js\/contacts-data\.js/);
 assert.match(main,/const p = m\.profile;/);
 assert.match(main,/p\[key\]/); // 底部图标按钻石/业务列显隐
 // QQ秀同聊天窗分配、底部业务条裁自参考图、相册5图
 assert.match(main,/assets\/q02008\/qqshow\//);
 assert.match(main,/const BIZ = \[/);
 assert.doesNotMatch(main,/q0p-album|ALBUM/); // 相册行已去掉不留占位
 // 悬停头像满1秒出卡（不足1秒不出）、移开300ms消失、移到卡保持
 assert.match(main,/bindProfileHover\(im, m\)/);
 assert.match(main,/setTimeout\(\(\) => showProfileCard\(m, img\), 1000\)/);
 assert.doesNotMatch(main,/card\.hidden \? 600/);
 assert.match(main,/cardHideTimer = setTimeout\(hideProfileCard, 300\)/);
 assert.match(main,/card\.addEventListener\('mouseenter'/);
 assert.match(main,/cardBridgeMove/); // 头像→卡走廊移动顺延消失不闪断
 // 滚动/折叠搜索(applyList)/双击开聊天/最小化关闭消失
 assert.match(main,/list\.addEventListener\('scroll', \(\) => \{ if \(!card\.hidden \|\| cardTimer\) hideProfileCard\(\); \}/);
 assert.match(main,/hideProfileCard\(\); \/\/ 折叠分组\/搜索\/状态重排时资料卡消失/);
 assert.match(main,/hideProfileCard\(\); \/\/ 双击开聊天时资料卡消失/);
 assert.match(main,/if \(w\.minimized \|\| !w\.el\.isConnected\) hideProfileCard\(\)/);
 // 贴边翻转钳制不超屏、点QQ空间开IE、拍拍/底部暂不支持弹窗、离线离开标记
 // 定位紧贴头像一侧间隙6px、优先空间够的一边、纵向与头像中心对齐钳制
 assert.match(main,/const gap = 6;/);
 assert.match(main,/if \(aLeft - gap - cw >= 4\) left = aLeft - gap - cw;/);
 assert.match(main,/else if \(aRight \+ gap \+ cw <= dw - 4\) left = aRight \+ gap;/);
 assert.match(main,/let top = aCenterY - ch \/ 2;/);
 assert.match(main,/XP\.openIE\('user\.qzone\.qq\.com\/836198725'\)/); // 主面板星星仍开主人空间
 // 资料卡QQ空间标签+底排空间星都开该好友个人空间（CSV qzone_url）
 assert.match(main,/const openFriendQzone = \(\) => \{/);
 assert.match(main,/p\.qzone_url \|\| \('user\.qzone\.qq\.com\/' \+ m\.account\)/);
 assert.match(main,/btn\.dataset\.key === 'qzone' \? openFriendQzone/);
 assert.match(main,/esc\(p\.location\)/); // 资料卡城市行读所在地列
 // CSV：QQ号固定唯一、qzone_url与account逐行一致、location非空（生成脚本校验）
 assert.match(gen,/account\(QQ号\) 有重复/);
 assert.match(gen,/qzone_url 与 account 不一致/);
 assert.match(gen,/location\(所在地\) 为空/);
 assert.equal((csv.match(/http:\/\/user\.qzone\.qq\.com\/\d+/g)||[]).length,56);
 assert.match(csv,/河北 石家庄/);
 // IE路由 user.qzone.qq.com/<号> 好友空间页、未知号空间不存在、地址栏完整链接
 const internetJs=read('js/internet.js'),webQzone=read('js/web-qzone.js');
 assert.match(html,/js\/internet\.js\?v=40/); assert.match(html,/js\/web-qzone\.js\?v=7/);
 assert.match(html,/qzone\.css\?v=4/);
 assert.match(internetJs,/user\\\.qzone\\\.qq\\\.com\\\//);
 assert.match(internetJs,/id:'qzone-friend',account:qzm\[1\]/);
 assert.match(webQzone,/id: 'qzone-friend'/);
 assert.match(webQzone,/http:\/\/user\.qzone\.qq\.com\/\$\{entry/);
 assert.match(webQzone,/空间不存在/);
 assert.match(webQzone,/window\.Q0_CONTACTS/);
 assert.match(webQzone,/esc\(c\.location\)/);
 assert.match(main,/拍拍购物暂不支持这个功能。/);
 assert.match(main,/\[离线\]/); assert.match(main,/\[离开\]/);
 assert.match(css,/\.q0p-card\{position:absolute;z-index:999;width:476px;height:320px/);
 assert.match(css,/\.q0p-bottom\{position:absolute;left:0;bottom:0;width:476px;height:38px;display:flex/);
 // 资料卡横轴收约15%：内部476×320基准scale(.5)显示238×160高不变，小桌面再等比缩小
 assert.match(main,/const fit = Math\.min\(0\.5, \(dw - 8\) \/ 476, \(dh - 8\) \/ 320\);/);
 assert.match(main,/const cw = 476 \* fit, ch = 320 \* fit;/);
 assert.match(main,/card\.style\.transform = `scale\(\$\{fit\}\)`;/);
 // 红企鹅是会员标志：会员卡才有红企鹅+VIP+绿箭头+加速中，底部首图标随会员显隐；
 // 主面板会员昵称后小红企鹅14px，非会员没有
 assert.match(csv,/^c0,\( ´Д`\)玉･~~,[^,]*,g0,好朋友,online,avatar-07\.jpg,[^,]*,[^,]*,1,1,/m); assert.match(csv,/^c11,-恋☆梦-,[^,]*,g4,[^,]*,online,[^,]*,[^,]*,[^,]*,1,2,/m); assert.match(csv,/^c12,秒回小雪,[^,]*,gtest,[^,]*,online,[^,]*,[^,]*,[^,]*,1,1,/m);
 assert.match(main,/\.filter\(\(\[, , key\]\) => !key \|\| p\[key\]\)/); // 底排只排有的图标左对齐挨着排、缺的不占位
 assert.doesNotMatch(main,/q0p-biz-lv|q0p-biz-off/); assert.doesNotMatch(css,/q0p-biz-lv/); // 无数字等级角标
 assert.match(css,/\.q0p-biz\{flex:0 0 38px;width:38px;height:38px/);
 assert.match(css,/\.q0p-biz img\{height:25px;width:auto;max-width:34px/); // 底排图标统一显示高25(半卡12.5)
 assert.match(css,/\.q0p-show\{position:relative;width:128px;height:207px/); // QQ秀框按原比例140x226收高(半卡64x103.5)
 assert.match(css,/\.q0p-show img\{[^}]*object-fit:contain/); // QQ秀完整等比不裁两侧头脚全在
 assert.match(css,/\.q0p-city\{[^}]*height:42px/); // 城市行贴框下加高补下部留白
 assert.match(css,/\.q0p-left\{flex:none;width:128px;margin-top:12px\}/); // 左栏QQ秀+城市整体下移内部12px(半卡6px)
 assert.match(css,/\.q0p-main\{display:flex;gap:20px/); // 文字右移
 assert.match(css,/\.q0p-nick\{font-size:21px/); // 名字QQ号缩小一档 assert.match(main,/\['biz-vip-penguin', 'QQ会员', 'member'\]/);
 assert.match(main,/badge\.className = 'q0m-vip-badge'/);
 assert.match(css,/\.q0m-row img\.q0m-vip-badge\{position:static;flex:none;width:14px;height:16px/);
 // 会员红名三处#e60012、离线暗红灰、签名不变
 assert.match(css,/\.q0m-row \.q0m-n\.vip\{color:#e60012\}/);
 assert.match(css,/\.q0m-row\.off \.q0m-n\.vip\{color:#a85a5a\}/);
 assert.match(css,/\.q0p-nick\.vip \.q0p-nick-name\{color:#e60012\}/);
 assert.match(chat,/nickName\.className = 'q0c-nick-name' \+ \(friend\.vip \? ' vip' : ''\)/);
 assert.match(chatCss,/\.q0c-nick \.q0c-nick-name\.vip\{color:#e60012\}/);
 assert.match(chatCss,/\.q0c-nick \.q0c-nick-name\.vip\.off\{color:#a85a5a\}/);
 // 抠图素材：VIP企鹅/VIP字/绿箭头/太阳月亮/绿时钟/星/天气/签名图标（逐个重抠放宽裁框）；LV角标老大定去掉
 for(const f of ['vip-penguin','vip-text','up-arrow','level-sun','level-moon','green-clock',
   'shuo-star','weather-sun','sig-icon'])
   assert.ok(main.includes(`\${PROFILE_BASE}${f}.png`),f);
 // 资料卡纯淡蓝底无云雾纹理、卡内全点阵字、QQ空间/拍拍购物隐形按钮悬停才显淡蓝底
 assert.doesNotMatch(css,/cloud-bg/); assert.doesNotMatch(main,/lv-badge|q0p-lv/); assert.doesNotMatch(css,/q0p-lv/);
 assert.match(css,/\.q0p-card\{[^}]*font-family:'Fusion Pixel 12px'[^}]*background:linear-gradient\(180deg,#eef7fd,#d9eefb\)/);
 assert.match(css,/\.q0p-tab\.sel\{background:transparent;box-shadow:none\}/);
 assert.match(css,/\.q0p-tab:hover\{background:rgba\(160,205,240,\.35\)\}/);
 assert.doesNotMatch(main,/sunSvg|moonSvg|clockSvg|wxSvg|vipSvg/); // 不再CSS/SVG画图标
 // 资料卡直角四角：外框/QQ秀框/标签/底排按钮/提示窗border-radius全0，边框阴影保留
 for(const sel of ['q0p-card','q0p-show','q0p-tab','q0p-biz','q0p-pop','q0p-pop-close','q0p-pop-ok'])
   assert.match(css,new RegExp('\\.'+sel+'\\{[^}]*border-radius:0[;}]'),sel);
 assert.doesNotMatch(css,/\.q0p-[a-z-]+\{[^}]*border-radius:(?!0[;}])/);
 assert.match(css,/\.q0p-card\{[^}]*border:1px solid #8fb8d4;border-radius:0;\s*\n\s*box-shadow:2px 4px 14px/);
});

test('QQ group chat: groups.csv table, group tab list, group window, unread/tray',()=>{
 const main=read('js/q0-main.js'),chat=read('js/q0-chat.js'),html=read('index.html'),
   css=read('q0-main.css'),chatCss=read('q0-chat.css'),control=read('control.html'),
   groupsCsv=read('data/groups.csv'),gen=read('tools/gen-contacts.mjs'),
   dataJs=read('js/contacts-data.js');
 assert.match(html,/q0-main\.css\?v=54/); assert.match(html,/js\/q0-main\.js\?v=43/);
 assert.match(html,/q0-chat\.css\?v=46/); assert.match(html,/js\/q0-chat\.js\?v=38/);
 assert.match(html,/js\/contacts-data\.js\?v=7/);
 // 群表3群+1讨论组(type列)：动漫20人/老同学5人/游戏开黑5人含测试人/
 // 周末补番讨论组6人，群号固定唯一
 const gl=groupsCsv.trim().split('\n');
 assert.equal(gl.length,5);
 assert.equal(gl[0],'id,name,number,avatar,members,announcement,owner_id,type');
 assert.match(groupsCsv,/^grp-anime,动漫交流群,87654321,[^,]*,c0;c1;c11;c8;c9;c3;c2;s01;s02;s03;s04;s05;s06;s07;s08;s09;s10;s11;s12;s13,[^,]*,c0,group$/m);
 assert.match(groupsCsv,/^grp-class,老同学群,65432198,[^,]*,c4;c5;c7;c10;c3,[^,]*,c4,group$/m);
 assert.match(groupsCsv,/^grp-game,游戏开黑群,99887766,[^,]*,c12;c14;c13;c15;star,[^,]*,star,group$/m);
 assert.match(groupsCsv,/^disc-anime,周末补番讨论组,70000001,[^,]*,c1;c8;c3;c2;c5;c10,[^,]*,c1,discussion$/m);
 assert.match(dataJs,/window\.Q0_GROUPS/);
 assert.equal((dataJs.match(/"owner_id":/g)||[]).length,4);
 assert.match(gen,/type 非法/); // type只许group/discussion
 // 生成脚本校验成员/群主存在、群号唯一，并同步导演台群名单
 assert.match(gen,/data\/groups\.csv/);
 assert.match(gen,/members 含不存在的联系人 id/);
 assert.match(gen,/number\(群号\) 有重复/);
 assert.match(gen,/owner_id 不在 members 里/);
 assert.match(gen,/select#groupId/); assert.match(gen,/GROUP_DATA_START/);
 // 主面板群标签切群列表、联系人切回、第三标签保持原样；搜索搜群
 assert.match(main,/window\.Q0_GROUPS/);
 assert.match(main,/let listMode = 'contacts'/);
 assert.match(main,/const next = tab === 1 \? 'groups' : 'contacts'/);
 assert.match(main,/search\.placeholder = next === 'groups' \? '搜索群'/);
 assert.match(main,/r\.dataset\.search = \(group\.name/);
 // 群页照参考图：子标签QQ群蓝底白字无下小尖文字上下居中/讨论组、右上+暂不支持、
 // 我的QQ群[3]/我的讨论组[1]三角展开折叠、群行默认双人头像+皇冠40px
 assert.match(main,/q0m-subtabs/); assert.match(main,/data-sub="discussion"/);
 assert.match(main,/创建群暂不支持/);
 assert.match(main,/'我的QQ群'/); assert.match(main,/'我的讨论组'/);
 assert.match(main,/groupSectionOpen/);
 assert.match(main,/group-avatar\.png/); assert.match(main,/group-crown\.png/);
 assert.match(css,/\.q0m-subtab\.sel\{background:linear-gradient\(180deg,#d3ecfa,#aedcf6\);color:#0a0a0a/);
 assert.doesNotMatch(css,/\.q0m-subtab\.sel::after/);
 assert.match(css,/\.q0m-subtabs\{position:relative;height:23px;display:flex;align-items:center/);
 assert.match(css,/\.q0m-subtab\{[^}]*display:flex;align-items:center;justify-content:center;[^}]*line-height:1;/s);
 assert.match(css,/\.q0m-group-row\{position:relative;height:40px/);
 assert.match(css,/\.q0m-group-avatar\{flex:none;width:30px;height:30px/);
 assert.match(css,/\.q0m-subtabs\{position:relative;height:23px/);
 assert.match(css,/\.q0m-subtab\{position:relative;height:16px/);
 assert.match(css,/\.q0m-group-section \.q0m-group-name/);
 assert.match(chatCss,/\.q0g-dynamic-head\{flex:none;font-family:'Fusion Pixel 12px'/);
 assert.match(chatCss,/\.q0g-member-search\{[^}]*font-family:'Fusion Pixel 12px'/s);
 assert.match(chatCss,/\.q0g-msg \.q0c-msg-head\{color:#1b3fae;/);
 assert.match(chatCss,/\.q0g-msg\.own \.q0c-msg-head\{color:#0a7a42\}/); // 群自己头行绿=私聊自己行同款
 assert.match(chatCss,/\.q0c-msg\.own \.q0c-msg-head\{color:#0a7a42\}/);
 assert.match(chatCss,/\.q0g-msg \.q0c-msg-head\{color:#1b3fae;[^}]*font-family:'Fusion Pixel 12px'[^}]*transform:scaleY\(\.93\);transform-origin:left center;/s);
 assert.doesNotMatch(chatCss,/\.q0g-msg-account\{color:/); assert.doesNotMatch(chatCss,/\.q0g-msg-time\{color:/);
 assert.match(chatCss,/\.q0g-msg-text\{padding-left:18px;font-family:"Fusion Pixel Latin","WinXP SimSun Pixel"/);
 assert.match(css,/\.q0m-group-row\.q0m-unread \.q0m-group-avatar\{animation:q0m-away-bounce/);
 assert.match(main,/updateGroupCounts/); // [在线/总数]离开算在线、状态变更同步
 // 群聊窗680x540照参考图：标题头群名+（普通群）/讨论组：主题-××两行、
 // 工具图标行、消息无头像「昵称(QQ号) 时间」一行+正文缩进、右栏群动态公告白框+
 // 群成员(在线/总数)+搜索群成员真过滤、成员选中蓝底、底部A/表情/图片
 assert.match(chat,/function openGroup\(group\)/);
 assert.match(chat,/讨论组：主题-\$\{group\.name\} - QQ2009/);
 assert.match(chat,/\$\{group\.name\}\(\$\{group\.members\.length\}\) - QQ2009/);
 assert.match(chat,/width: 612, height: 486/);
 assert.match(chatCss,/\.q0c\.q0c-group\{width:680px\}/);
 assert.match(chat,/'（普通群）'/); assert.match(chat,/主题-\$\{group\.name\}/);
 assert.match(chat,/q0g-tools/); assert.match(chat,/q0g-msg-account/);
 assert.match(chat,/member\.account/); assert.doesNotMatch(chat,/q0g-msg-avatar/);
 assert.doesNotMatch(chatCss,/q0g-msg-avatar/); assert.match(chatCss,/\.q0g-msg-text\{padding-left:18px;/);
 assert.match(chat,/群动态/); assert.match(chat,/群公告：\$\{group\.announcement\}/);
 // 群动态大框占右栏约40%（设计面192高），成员列表剩余高度滚动
 assert.match(chatCss,/\.q0g-dynamic\{flex:none;height:163px;margin:-1px 6px 0/);
 assert.match(chatCss,/\.q0g-dynamic-body\{flex:1;min-height:0;overflow-y:auto/);
 assert.match(chat,/搜索群成员/); assert.match(chat,/memberQuery/);
 assert.match(chat,/讨论成员/); assert.match(chat,/群成员/);
 assert.match(chatCss,/\.q0g-member\.sel\{background:linear-gradient\(180deg,#4aa8dd,#2b8ac9\)\}/);
 assert.match(chat,/\['fmt-font', 'fmt-face', 'fmt-image'\]/);
 assert.match(chat,/q0g-side-head/); assert.match(chat,/（群主）/);
 assert.doesNotMatch(chat,/q0g-owner-tag/); assert.doesNotMatch(chatCss,/q0g-owner-tag/); // 群主无黄牌
 assert.match(chatCss,/\.q0g-owner-note\{flex:none;font-size:11px;line-height:14px;color:#555/);
 assert.match(chatCss,/\.q0g-side-head\{[^}]*color:#111;/); // 群成员(3/6)标题整行黑色
 // 消息滚动条滑块高按比例自适应：轨道×可视/总高，最小16内部px(显示约14.4)极长兜底，
 // 新消息(MO)/缩放(RO)/图片load/字体ready+loadingdone都重算
 assert.match(chat,/Math\.max\(16, Math\.round\(trackH \* msgs\.clientHeight \/ msgs\.scrollHeight\)\)/);
 assert.match(chatCss,/\.q0c-scroll-thumb\{[^}]*min-height:16px;/);
 assert.match(chat,/document\.fonts\.ready\.then\(queue\)/);
 assert.match(chat,/addEventListener\?\.\('loadingdone', queue\)/);
 // 成员行窄版：行高26内部(显示23.4)头像21(显示18.9)昵称点阵13(显示11.7)
 assert.match(chatCss,/\.q0g-member\{position:relative;height:26px;/);
 assert.match(chatCss,/\.q0g-member-av\{position:relative;flex:none;width:21px;height:21px\}/);
 assert.match(chatCss,/\.q0g-member-nick\{[^}]*font-size:13px;/);
 assert.match(chat,/group\.bindHover\(im, m\)/); // 成员头像悬停资料卡
 assert.match(chat,/group\.onPrivate\?\.\(m\)/); // 双击成员私聊
 assert.match(chatCss,/\.q0g-member-nick\.vip\{color:#e60012\}/);
 assert.doesNotMatch(chatCss,/q0g-vip-name/); assert.doesNotMatch(chat,/q0g-vip-name/); // 群消息区会员名不红，成员列表红名保留
 // 群里发消息后无自动回复（老大删）；群窗标题不显示谁正在输入，私聊保留
 assert.ok(!chat.includes('queueGroupReplies'));
 assert.ok(!chat.includes('GROUP_DAILY'));
 assert.doesNotMatch(chat,/q0g-typing/); assert.doesNotMatch(chat,/\$\{member\.nick\} 正在输入/);
 assert.match(chat,/typingEl\.textContent = '对方正在输入…'/);
 // 导演台群消息区+队列；来群消息未读pending键group:<id>、任务栏淡橙、
 // 托盘群头像闪点开清未读、收到必响
 assert.match(control,/id="groupId"/); assert.match(control,/id="groupMember"/);
 assert.match(control,/xp-q0-group-queue/);
 assert.match(main,/const GROUP_QUEUE_KEY = 'xp-q0-group-queue'/);
 assert.match(main,/consumeGroupQueue/);
 assert.match(chat,/const groupKey = group => 'group:' \+ group\.id/);
 assert.match(chat,/function receiveGroup\(group, member, text\)/);
 assert.match(chat,/XP\.setTaskAlert\?\.\(existing, true\)/);
 assert.match(main,/const unreadItems = \(\) => \[/);
 assert.match(main,/key: 'group:' \+ g\.id, avatar: 'assets\/q02008\/group\/group-avatar\.png', label: g\.name/);
 assert.match(main,/rowForKey\(item\.key\)/);
 // 群行右键菜单照参考图7项：发送开窗/查看资料小窗/修改备注行内改名
 // 持久化，其余暂不支持；群头像高清重绘统一行/托盘/任务栏/标题头
 for(const label of ['发送群组消息','访问群空间','查看群组资料','成员管理',
   '群消息设置','查看消息记录','修改备注名称'])
   assert.ok(main.includes(label),label);
 assert.match(main,/q0-group-remark/);
 assert.match(main,/q0g-info/);
 assert.match(chat,/icon: 'q0-group'/); // 任务栏按钮群头像
 assert.match(chat,/group-avatar\.png/); // 群窗标题头
 // 尺寸校准1024×768基准缩10%：主面板212×540/私聊558×486/群612×486，
 // 左上内部头像36/ID17/签名15（显示32.4/15.3/13.5），QQ秀栏内部164（显示148）
 assert.match(chatCss,/\.q0c-head \.q0c-avatar\{[^}]*width:36px;height:36px/);
 assert.match(chatCss,/\.q0c-nick\{[^}]*left:60px[^}]*font-size:17px/);
 assert.match(chatCss,/\.q0c-sig\{[^}]*left:60px[^}]*font-size:15px/);
 assert.match(chatCss,/\.q0c-side\{flex:none;width:164px/);
 // 聊天记录持久化：每会话key带版本/结构化parts防XSS/最近500条/
 // 种子只无记录时/打开滚到底/关窗收到先入记录saved防重复
 assert.match(chat,/xp-q0-history-v1:/);
 assert.match(chat,/HISTORY_MAX = 500/);
 assert.match(chat,/const loadHistory = conv =>/);
 assert.match(chat,/const saveHistory = \(conv, rec\) =>/);
 assert.match(chat,/cleanParts/);
 assert.match(chat,/assets\/q0-emoticons\/old\/\$\{x\.id\}\.gif/);
 assert.match(chat,/if \(history\.length\)/);
 assert.ok(!chat.includes('seedLines'));
 assert.match(chat,/saved: true/);
 assert.match(chat,/const nearBottom = msgs =>/);
 assert.match(chat,/scrollBottom\(msgs\); \/\/ 打开滚到底看最新/);
});

test('QQ chat header shift + custom message scrollbar (private/group/discussion)',()=>{
 const chat=read('js/q0-chat.js'),chatCss=read('q0-chat.css');
 // 头部整块右移下移：头像16/13、名字60/9、描述60/35，头高56不变
 assert.match(chatCss,/\.q0c-head\{[^}]*height:56px/);
 assert.match(chatCss,/\.q0c-head \.q0c-avatar\{position:absolute;left:16px;top:13px;width:36px;height:36px/);
 assert.match(chatCss,/\.q0c-nick\{position:absolute;left:60px;top:9px/);
 assert.match(chatCss,/\.q0c-sig\{position:absolute;left:60px;top:35px/);
 // 消息框自绘滚动条：藏原生、只留上下两个箭头块、轨道滑块、输入框不加
 assert.match(chatCss,/\.q0c-msgs\{[^}]*scrollbar-width:none/);
 assert.match(chatCss,/\.q0c-msgs::-webkit-scrollbar\{display:none\}/);
 assert.match(chatCss,/\.q0c-scrollbar\{position:absolute;right:1px;top:1px;bottom:1px;width:18px/);
 assert.doesNotMatch(chatCss,/q0c-scroll-end/);
 // 滑块与上下箭头块一模一样：同宽18左右无内缩、同渐变同边框同直角，hover/拖动同箭头 hover/active
 assert.match(chatCss,/\.q0c-scroll-btn\{flex:none;width:18px;[^}]*background:linear-gradient\(180deg,#fdfefe,#d9f1fd 55%,#b9e4f9\);\s*box-shadow:inset 0 0 0 1px rgba\(143,208,238,\.75\),inset 0 1px 0 #fff\}/);
 assert.match(chatCss,/\.q0c-scroll-thumb\{position:absolute;left:0;top:0;width:18px;[^}]*border-radius:0;[^}]*background:linear-gradient\(180deg,#fdfefe,#d9f1fd 55%,#b9e4f9\);\s*box-shadow:inset 0 0 0 1px rgba\(143,208,238,\.75\),inset 0 1px 0 #fff\}/);
 assert.match(chatCss,/\.q0c-scroll-thumb:hover\{background:linear-gradient\(180deg,#fff,#e6f6fe 55%,#c9ecfc\)\}/);
 assert.match(chatCss,/\.q0c-scrollbar\.dragging \.q0c-scroll-thumb\{cursor:grabbing;\s*background:linear-gradient\(180deg,#b9e4f9,#d9f1fd\)\}/);
 assert.match(chat,/const MSGS_HTML/);
 assert.match(chat,/q0c-scroll-up/); assert.match(chat,/q0c-scroll-down/);
 assert.doesNotMatch(chat,/q0c-scroll-end|跳到最新消息|endBtn/);
 assert.equal((chat.match(/\n    attachMsgScrollbar\(w, msgs\);/g)||[]).length,2);
 assert.equal((chat.match(/\$\{MSGS_HTML\}/g)||[]).length,2);
 // 括号QQ号超链接蓝+下划线只样式不跳转
 assert.match(chatCss,/\.q0g-msg-account\{[^}]*color:#0050d8;text-decoration:underline/);
 assert.match(chat,/account\.className = 'q0g-msg-account'/);
});

test('Google home has no Hungarian scope; SSH file exchange runs inside cmd, Chinese-edition only',()=>{
 const internet=read('js/internet.js'),ssh=read('js/ssh.js'),start=read('js/start.js'),html=read('index.html'),apps=read('js/apps.js');
 assert.doesNotMatch(internet,/text_pages_in_hungarian|value="hu"/);
 assert.match(internet,/name="scope" value="web" checked/);
 assert.match(html,/js\/ssh\.js\?v=6/); assert.match(html,/ssh\.css\?v=2/);
 assert.doesNotMatch(ssh,/register\('ssh'/); // 没有独立窗口/桌面图标
 assert.doesNotMatch(start,/文件交换/); // 桌面图标和开始菜单入口都去掉
 assert.match(ssh,/XP\.sshConnect = /);
 assert.match(ssh,/if \(!XP\.zhEdition\) return false/);
 assert.match(apps,/cmd==='ssh'\|\|cmd==='scp'\)&&XP\.zhEdition/);
 assert.match(apps,/SSH guest@exchange-server/); // cmd help 里有一行 ssh 用法
 assert.match(ssh,/XP\.scpRun = /); // cmd 里 scp 一条命令传文件
 assert.match(apps,/cmd==='scp'/);
 assert.match(apps,/SCP guest@exchange-server:文件 \./); // cmd help 里有一行 scp 用法
 assert.match(apps,/zhEdition\?\['ssh','scp'\]/); // Tab 补全只中文版有 ssh/scp
 assert.match(ssh,/No such file or directory/); // scp 错文件/错目录报错
 assert.match(ssh,/usage: scp/); // 裸 scp 给 usage
 assert.match(ssh,/xp-ssh-server-v1/); // 服务器文件列表持久化
 assert.match(ssh,/default\.rar/); // 服务器上只有 default.rar
 assert.match(ssh,/54958182/); // 52.4MB
 assert.match(ssh,/'1980-01-01'/); // 日期 1980-01-01
 assert.match(ssh,/defaultRarV1/); // 老存档迁移清空服务器只留 default.rar
 assert.doesNotMatch(ssh,/示例文件/);
 assert.match(ssh,/parent: 'documents'/); // get 落到我的文档
 assert.match(ssh,/dataset\.ime = phase === 'password' \? 'off'/); // 密码不走输入法
 assert.match(read('js/ime.js'),/el\.dataset\.ime === 'off'/);
});

test('QQ mail 2009 seed: clinical school, homework, anime resources, ads',()=>{
 const mail=read('js/web-mail.js'),html=read('index.html');
 assert.match(html,/js\/web-mail\.js\?v=11/);
 assert.match(mail,/const SEED3 = \[/);
 assert.match(mail,/seedVer3/);
 for(const s of ['临床医学','见习分组','甲型H1N1','期末考试安排','催交','实验报告','钢之炼金术师','海贼王','轻音少女','淘宝','瑞星杀毒'])assert.ok(mail.includes(s),s);
 const dates=[...mail.matchAll(/date:'(2009-\d\d-\d\d)/g)].map(m=>m[1]);
 assert.ok(dates.length>=50);
});

test('QQ main profile: dblclick avatar picker (default + 96 classic), click sig edit',()=>{
 const main=read('js/q0-main.js'),css=read('q0-main.css'),html=read('index.html');
 assert.match(html,/q0-main\.css\?v=54/);
 assert.match(html,/js\/q0-main\.js\?v=43/);
 assert.match(main,/q0-profile/); // 头像/昵称/签名 localStorage 持久化
 assert.ok(main.includes("profile.nick = '*～雪～*'")); // 昵称默认
 assert.ok(main.includes("profile.avatar = 'girl-07.jpg'")); // 头像默认紫头发女孩（原包女生7）
 assert.ok(main.includes("profile.sig = '每天都是晴天＜（＾－＾）＞'")); // 签名默认
 assert.match(main,/q0ap-nick-input/); // 换头像面板里改昵称
 assert.match(main,/applyNick\(\)/); // 改完主面板同步
 assert.match(css,/\.q0ap-nick-input\{/);
 assert.match(main,/\['girl', 26/); assert.match(main,/\['animal', 38/); // 原包96张全可选
 assert.match(main,/avatars-classic\/full\/' \+ file/);
 assert.match(main,/更换头像/);
 assert.match(main,/avatarImg\.addEventListener\('dblclick'/);
 assert.match(main,/sigEl\.addEventListener\('click'/);
 assert.match(main,/q0m-sig-input/);
 assert.match(css,/\.q0ap-grid\{/);
 assert.match(css,/\.q0m-sig-input\{/);
});

test('QQ main envelope icon opens QQ mail logged in as 836198725',()=>{
 const main=read('js/q0-main.js'),mail=read('js/web-mail.js'),html=read('index.html');
 assert.match(html,/js\/web-mail\.js\?v=11/);
 assert.match(main,/q0m-qqmail/);
 assert.match(main,/qqMailAutoLogin\('836198725'\)/);
 assert.match(main,/openIE\('mail\.qq\.com'\)/);
 assert.match(mail,/XP\.qqMailAutoLogin = /);
 assert.match(mail,/view = 'home'/);
});

test('Owner QQ zone URL carries account suffix 836198725',()=>{
 const main=read('js/q0-main.js'),net=read('js/internet.js'),qz=read('js/web-qzone.js'),html=read('index.html');
 assert.match(html,/js\/internet\.js\?v=40/);
 assert.match(html,/js\/web-qzone\.js\?v=7/);
 assert.match(main,/user\.qzone\.qq\.com\/836198725/);
 assert.match(net,/favoritesQzoneOwner/); // 旧收藏迁移
 assert.match(qz,/urlFor: \(\) => 'http:\/\/user\.qzone\.qq\.com\/836198725'/);
 assert.match(qz,/String\(account\) === '836198725'\) return render\(\)/);
});

test('Mojibake translator zip extract exe shortcut flow',()=>{
 const moji=read('js/mojibake-translator.js'),core=read('js/core.js'),start=read('js/start.js'),
  explorer=read('js/explorer.js'),storage=read('js/storage.js'),html=read('index.html');
 assert.match(html,/js\/mojibake-translator\.js\?v=5/);
 assert.match(moji,/JIS解码器\.zip/); assert.match(moji,/title: 'JIS解码器'/); // 定名 JIS解码器，标题就这个
 assert.match(moji,/mojibakeZipAdded/); // 只播种一次
 assert.match(moji,/type: 'archive', parent: zipParent\(\)/); // zip 放我的文档/个人（与好友联系人.txt 同路径），桌面不再播种
 assert.match(moji,/folder-personal/); assert.match(moji,/mojibakeZipInPersonal/); // 老存档桌面 zip 一次性迁移到个人
 assert.doesNotMatch(start,/'zip-mojibake':\{col/); // 桌面默认位置不再留 zip
 assert.match(moji,/解压到当前文件夹/);
 assert.match(moji,/type: 'program', icon: 'mojibake', parent: folder\.id/); // 文件夹里一个 exe
 assert.match(moji,/register\('mojibake'/);
 assert.doesNotMatch(moji,/外国语|陈建国|监修|研究室/); // 面板简简单单，不要署名
 assert.match(moji,/japaneseToMojibake/); assert.match(moji,/mojibakeToJapanese/); // 日文和乱码互相转换
 assert.match(moji,/'shift_jis'/); assert.match(moji,/'gbk'/); // Shift_JIS 字节按 GBK 误读、反之亦然
 assert.match(moji,/日文 → 乱码/); assert.match(moji,/乱码 → 日文/);
 assert.match(moji,/さよならを教えて/); assert.match(moji,/ゲームを終了する/); // 示例日文可互转
 assert.match(read('styles.css'),/\.mojibake-input,\.mojibake-output\{[^}]*"MS PGothic","MS Gothic","ＭＳ Ｐゴシック","ＭＳ ゴシック",Osaka/); // 面板日文/乱码框 MS Gothic
 assert.match(read('styles.css'),/\.mojibake-examples\{[^}]*"MS PGothic","MS Gothic","ＭＳ Ｐゴシック","ＭＳ ゴシック",Osaka/); // 示例下拉日文 MS Gothic
 assert.match(core,/file\.type==='archive'&&apps\['mojibake-extract'\]/);
 assert.match(core,/file\.type==='program'&&apps\.mojibake/);
 assert.match(storage,/'archive','program'/);
 assert.match(start,/mojibakeMenuItems/); // 桌面右键解压
 assert.match(explorer,/mojibakeMenuItems/); // 资源管理器右键解压
 assert.match(core,/file\.type==='archive'\?'archive':/); // 压缩包用 WinRAR 三色书图标 assets/icons/archive.png（用户原图抠透明底），桌面/资源管理器共用 fileIcon
 assert.match(moji,/正在解压/); // 解压过程进度条窗口
 assert.match(moji,/mojibake-progress-fill/);
 assert.match(moji,/剩余时间/);
 assert.match(moji,/icon: 'mojibake'/); // exe/面板用行书「JIS解码器」图标 assets/icons/mojibake.png（无边框无装饰透明底）
 assert.match(core,/file\.type==='program'\?\(file\.icon\|\|'windows'\)/);
 assert.match(html,/js\/core\.js\?v=80/);
});
