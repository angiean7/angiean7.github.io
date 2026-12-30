'use strict';
/* QQ空间（QZone）2009 年版内置页：装扮/日志/说说/留言板/相册/音乐盒。
   装扮素材来自用户保存的 v10101a/qzone-scrape 备份（qzone2000），
   素材版权归腾讯，仅个人怀旧演示用途。 */
(() => {
  const {esc, webPages: pages, state, persist} = XP;
  const A = 'assets/qzone/';
  // 主人昵称与 QQ 主面板同步（换头像面板里改，存 q0-profile，默认*～雪～*）
  const ownerNick = () => {
    try {
      const n = (JSON.parse(localStorage.getItem('q0-profile') || '{}') || {}).nick;
      return typeof n === 'string' && n.trim() ? n.trim() : '*～雪～*';
    } catch { return '*～雪～*'; }
  };

  const SKINS = [
    [16428, "小可爱"], [35351, "花开花落"], [35357, "我的天空"], [36019, "雪之华"], [33487, "绿色爱情"],
    [38720, "繁花迎新"], [39876, "舍不得放手"], [40490, "寂寞沉睡"], [41610, "悠悠心情"], [38972, "望春"],
    [42822, "男人歌"], [41673, "永恒的力量"], [41598, "爱的倒影"], [45500, "两心相悦"], [35741, "遇见"],
    [41915, "写意生活"], [39880, "誓言"], [43423, "教室回忆"], [44000, "诗情画意"], [33857, "沉沦"],
    [40373, "闲暇之余"], [44911, "童话之恋"], [42480, "方块世界"], [36095, "爱的记号"], [45629, "rest"],
    [44678, "夏梦"], [33580, "孤独街灯"], [45263, "花意"], [41961, "一路伴随"], [20246, "想你宝宝"],
    [20244, "睡宝宝"], [42100, "独自远走"], [45399, "七夕天空_七夕"], [44586, "舞恋"], [42401, "雨中舞"],
    [3394, "地狱神探"], [41887, "商务达人"], [44794, "伴你同行"], [40391, "灵感闪耀"], [42291, "心情天空"],
    [38896, "贪食猫猫"], [44496, "回首又见你"], [44183, "寂静蝉鸣"], [42642, "爱的给予"], [45405, "鹊桥之夜_七夕"],
    [25429, "功夫之王-王者之风"], [36836, "逝去的童真"], [41877, "孤单快乐_单身情人节"], [35796, "预感爱情"], [42285, "写意工作"]
  ];
  const TITLEBARS = [
    [38027, "粉色心情"], [37068, "我的天空"], [38202, "星语心愿"], [37516, "花香"], [37021, "梦幻之景"],
    [45146, "瞩目焦点"], [42863, "流逝"], [45198, "飘零"], [41957, "一路伴随"], [37997, "温馨"],
    [43979, "路上的感觉"], [41933, "转角线路"], [40474, "午后柠檬茶"], [38629, "快乐牛牛"], [36992, "罗曼史"],
    [42060, "大城小憩"], [45548, "猫咪的梦"], [42704, "亲情可贵"], [40440, "分分钟钟"], [41530, "时间脚步"],
    [40381, "都市白领"], [41802, "时光任茬"], [37660, "爱之影像"], [37283, "拍拖"], [38427, "写意晴天"],
    [44668, "人生的路"], [37941, "圣诞夜"], [45192, "灌篮达人"], [40468, "水世界"], [38108, "心要去旅行"],
    [42054, "路口风情"], [42090, "一路领先"], [44796, "夏的足迹"], [43022, "蝶影"], [45334, "绿茵地"],
    [37278, "灰雪"], [36996, "天使湖畔"], [40321, "第一场雪"], [37016, "爱是什么"], [39734, "期待爱"],
    [37903, "流星会聚"], [44067, "翱翔"], [39272, "春天的气息"], [39917, "绿意春萌"], [38124, "伴你一生"],
    [39976, "永远的朋友"], [44901, "孤单流浪"], [39295, "夜半心语"], [42135, "雨季"], [42786, "甜甜梦"]
  ];
  const PENDANTS = [
    [18, "明天的向日葵"], [20, "奇奇怪猫"], [34, "横行小螃蟹"], [558, "猫猫"], [2085, "迎宾熊熊"],
    [9093, "花蝴蝶"], [41678, "释怀希望"], [13142, "i love u"], [41557, "绚丽都市"], [7455, "繁盛"],
    [13110, "请留言"], [39739, "遗忘角落"], [11032, "开心一年"], [8346, "love"], [7453, "no-smoking"],
    [7793, "凝"], [15213, "写我深情"], [12696, "天使十字"], [15945, "蝶影情迷"], [39735, "期待爱"],
    [8936, "一次不中"], [7383, "斑块狗"], [26982, "黑夜之冠"], [11444, "go ready"], [21421, "千年的守候"],
    [10794, "新年快乐"], [9145, "星愿"], [12622, "刻骨铭心"], [45398, "七夕天空"], [7782, "piano"],
    [13338, "魔力药水"], [14600, "小盆栽"], [8540, "纪念相架"], [8347, "爱吧"], [38765, "快乐吊牌"],
    [14039, "蜕变"], [14030, "miss you"], [8348, "垂青"], [21072, "蝴思乱想"], [7773, "never forget"],
    [7803, "粉紫街"], [42063, "大城小憩"], [14785, "LOVE"], [15791, "爱定你"], [9398, "招福纳才"],
    [13813, "春天的新茶"], [7352, "CarMan"], [7342, "BlackMo"], [25249, "光影蝶"], [12358, "串串珠缘"]
  ];
  const FLOATIES = [
    [40, "豆豆"], [66, "冰晶星梦"], [222, "紫蝴蝶"], [613, "星星雨"], [1750, "泡泡鱼"],
    [144, "花之洋"], [669, "钟"], [662, "落果"], [26992, "贵族配"], [2093, "多彩心情"],
    [221, "羽毛"], [3833, "so much"], [12374, "雪纷飞"], [143, "和云有个约会"], [6946, "镜花源记"],
    [661, "蓝色精灵"], [1676, "lucky"], [1197, "快乐蟹蟹"], [1850, "下妻物语"], [15687, "翠婷蝶映"],
    [12373, "心心闪耀"], [4616, "星星的诱惑"], [1539, "饭团"], [664, "千鹤"], [1680, "秋叶"],
    [663, "喵"], [13429, "月夜星空"], [14314, "春天的花"], [4105, "资讯年代"], [6091, "电视生活"],
    [1678, "符号表情"], [3960, "花儿"], [45354, "可爱时候"], [4032, "花心"], [668, "纸飞机"],
    [13362, "缘分子"], [4515, "象棋"], [14657, "loveyou"], [4610, "保暖物"], [14316, "魔法仙草"],
    [1822, "情书一万封"], [4609, "爱漂亮的女孩"], [14194, "我爱眨眼"], [4615, "小女孩的最爱"], [607, "海洋之心"],
    [611, "袜子"], [665, "水母"], [3834, "爱之初体验"], [145, "七彩音符"], [6168, "时尚元素"]
  ];
  const CURSORS = [
    [149, "羊羊"], [184, "红心大使"], [1064, "粉兔兔"], [1148, "粉红猫咪"], [1156, "熊猫"],
    [7384, "斑块狗"], [6096, "钥匙指针"], [6093, "巴洛克指针"], [6095, "黑色指针no.3"], [13889, "便便"],
    [591, "铅笔"], [6099, "黑色芳草"], [6097, "黑色指针no.2"], [6094, "几何形指针"], [6101, "摇滚年代"],
    [7804, "粉紫街"], [6092, "绣花扇"], [598, "纸飞机"], [7375, "中国元素"], [6337, "照相机"],
    [7774, "never forget"], [13888, "发现了漂亮女人"], [6104, "蝙蝠之翼"], [6098, "黑色指针no.1"], [1174, "骨头"],
    [588, "鸟儿"], [13890, "I need to eat"], [696, "双子座"], [1161, "雨伞"], [7814, "风之海"],
    [1163, "蓝色小士兵"], [6107, "舞会面具"], [1171, "橡皮"], [1150, "可爱小狗"], [597, "钥匙"],
    [581, "弓箭"], [1165, "魔棒"], [6962, "神秘花园"], [593, "西瓜"], [5926, "仙人掌"],
    [45581, "刻骨铭心"], [700, "天蝎座"], [34172, "教师节_老师的钢笔"], [1882, "怀旧"], [584, "蝴蝶魔棒"],
    [7343, "BlackMo"], [1164, "麦克风"], [595, "小螃蟹"], [1167, "盘子"], [13892, "Pink pig"]
  ];
  // 配色方案：前 6 套为原有命名，其余按备份 color_schemes.json 真实色值补齐（仓库共 47 套）。
  const SCHEMES = [
    ["天空蓝", "#2C87C9", "#EEF7FF", "#B3E4EB", "#0E4F7D"], ["秋日橙", "#B45A06", "#FAF5E2", "#FF7B00", "#612A01"], ["樱花粉", "#F55E8C", "#FFF5F8", "#F8A8C0", "#C2185B"],
    ["葡萄紫", "#64338E", "#F3EAF9", "#B79AD1", "#4A2470"], ["森林绿", "#3E6B2F", "#EFF6E9", "#A8C69A", "#2C4F20"], ["深海灰", "#262F3E", "#EEF1F6", "#9CACC2", "#262F3E"],
    ["方案2", "#964102", "#FAF5E2", "#FF7B00", "#612A01"], ["方案3", "#303030", "#404040", "#A8A8A8", "#FFFFFF"], ["方案4", "#F55E8C", "#FFF5F8", "#ED1200", "#FFFFFF"],
    ["方案5", "#64338E", "#743AA5", "#9164B7", "#FBFFFF"], ["方案6", "#0B1508", "#334024", "#B99738", "#FBFFFF"], ["方案7", "#262F3E", "#677993", "#9CACC2", "#F5F8FF"],
    ["方案8", "#FF85E8", "#FFEBFF", "#FF9BEB", "#B70996"], ["方案9", "#2C87C9", "#80B0EA", "#97D0EE", "#1E5F03"], ["方案10", "#E12B17", "#F1E9E5", "#EB2F14", "#FBFFFF"],
    ["方案11", "#811110", "#FFEDF1", "#EB2F14", "#FBFFFF"], ["方案12", "#1D1D1D", "#404040", "#929292", "#E5E5E5"], ["方案15", "#904F1B", "#404040", "#FFE436", "#FFFFFF"],
    ["方案16", "#AAAAAB", "#CDDBF5", "#496C8C", "#0140A7"], ["方案17", "#213943", "#465A5B", "#6A7F80", "#FFFFFF"], ["方案18", "#E12B17", "#F496A6", "#D94D75", "#FFFFFF"],
    ["方案19", "#2C87C9", "#D0E289", "#CCCA26", "#2F5605"], ["方案20", "#0093A9", "#D5FFFE", "#65BACD", "#E5FBFF"], ["方案23", "#217B16", "#F2F9EE", "#ACD98C", "#FFFFFF"],
    ["方案25", "#4a9eff", "#4a9eff", "#4a9eff", "#106BAB"], ["方案26", "#4a9eff", "#4a9eff", "#4a9eff", "#1089a4"], ["方案27", "#4a9eff", "#4a9eff", "#4a9eff", "#ff7777"],
    ["方案28", "#4a9eff", "#4a9eff", "#4a9eff", "#FFFFFF"], ["方案30", "#4a9eff", "#4a9eff", "#4a9eff", "#0B1013"], ["方案31", "#4a9eff", "#4a9eff", "#4a9eff", "#CECECE"],
    ["方案50", "#4a9eff", "#4a9eff", "#4a9eff", "#A7D83D"], ["方案70", "#4a9eff", "#4a9eff", "#4a9eff", "#F5F5F5"], ["方案81", "#44394B", "#3E3E49", "#545266", "#E3E1E0"],
    ["方案82", "#495B70", "#E9F0F7", "#6982A0", "#FFFFFF"], ["方案83", "#691480", "#FFE8F2", "#CFB5D4", "#FFFFFF"], ["方案84", "#396506", "#E1F0A8", "#C3E96E", "#68666A"],
    ["方案85", "#DEDEDE", "#D1D2CD", "#7D7D7D", "#68666A"], ["方案88", "#4a9eff", "#F3F3F3", "#BBBBBB", "#5C6672"], ["方案100", "#4a9eff", "#4a9eff", "#4a9eff", "#0E4F7D"],
    ["方案150", "#4a9eff", "#F3F3F3", "#B0B8BB", "#5C6672"], ["方案151", "#5a75aa", "#f3f5f9", "#5a75aa", "#FFFFFF"]
  ];

  function seed() {
    return {
      skin: 35351, titlebar: 38027, pendant: 558, floaty: 222,
      cursor: 1148, scheme: 2,
      blogs: [
        {id: 'b1', title: '〆2009，最后的冬天', cat: '个人日记', date: '2009-12-20 21:36',
         views: 128, comments: 6,
         body: '记住该记住的，忘记该忘记的。\n改变能改变的，接受不能改变的。\n\n转眼就到年底了。窗外下着雪，宿舍里暖气开得很足，\nQQ 上大家都在说元旦去哪儿玩。\n\n今年学会了偷菜，学会了抢沙发，\n空间也换了新皮肤，粉粉的，很喜欢。\n明年也要开开心心的呀。'},
        {id: 'b2', title: '今天去吃火锅了！！', cat: '生活随笔', date: '2009-12-12 19:02',
         views: 86, comments: 11,
         body: '和同桌还有隔壁宿舍的几个人一起去吃了火锅。\n毛肚七上八下，鸭血嫩嫩的，最后还煮了方便面。\n\n吃完出来天都黑了，风呼呼的，\n大家挤在一起走回学校，一路说说笑笑。\n这样的冬天，好像也没那么冷了。'},
        {id: 'b3', title: '转载：写给未来的自己', cat: '转载收藏', date: '2009-11-28 22:15',
         views: 203, comments: 4,
         body: '如果雨后还是雨，如果忧伤之后还是忧伤，\n请让我们从容面对这离别之后的离别。\n\n微笑地去寻找一个不可能出现的你。\n\n—— 觉得写得很好，转过来存着。'},
        {id: 'b4', title: '空间开张啦~~', cat: '个人日记', date: '2009-09-01 20:44',
         views: 57, comments: 9,
         body: '新学期新气象，QQ空间也重新装修了一下！\n换了皮肤、挂件和鼠标，音乐盒里加了几首新歌。\n\n路过的朋友记得踩踩，留言板等你们哦~~'}
      ],
      shuoshuo: [
        {text: '开心过每一天', date: '2009-12-23 18:20'},
        {text: '中国加油，四川加油', date: '2009-12-18 12:03'},
        {text: '你简单的一个微笑、能让我甜蜜好久', date: '2009-12-10 21:47'},
        {text: 'り、 我 带你 回忆，曾经 快乐的 时空', date: '2009-12-02 23:11'},
        {text: '今天的雪好大，堆了个雪人，鼻子是胡萝卜的', date: '2009-11-25 16:30'}
      ],
      board: [
        {name: '同桌的你', date: '2009-12-22 20:14', text: '踩踩~~空间装扮得真好看，粉粉的！'},
        {name: '夜里的风', date: '2009-12-19 23:02', text: '回踩了，记得来我空间看看新日志哦'},
        {name: '小螃蟹', date: '2009-12-15 13:26', text: '沙发！火锅那篇看饿了，改天一起去吃'}
      ]
    };
  }
  if (!state.qzone || !Array.isArray(state.qzone.blogs)) {
    state.qzone = seed();
    persist();
  }
  const qz = () => state.qzone;

  let tab = 'home';       // home|blog|shuoshuo|album|board|music|dress
  let dressCat = 'skin';  // 装扮面板当前分类
  let dressPage = 0;      // 装扮面板当前页（每页 20 件）
  let blogId = null;      // 正在读的日志
  let editingId = null;   // 正在编辑的日志（'new' 为新建）
  const nowStr = () => {
    const d = XP.now(), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  function navHTML() {
    const items = [['home', '主页'], ['blog', '日志'], ['album', '相册'],
      ['shuoshuo', '说说'], ['board', '留言板'], ['music', '音乐盒'], ['dress', '装扮空间']];
    return `<div class="qz-nav">${items.map(([id, label]) =>
      `<button type="button" data-qz-tab="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`).join('')}
      <span class="qz-nav-r">黄钻贵族 · 空间等级 12 级</span></div>`;
  }
  function sideHTML() {
    const s = qz();
    const latest = s.shuoshuo[0];
    return `<div class="qz-side">
      <div class="qz-card">
        <div class="qz-avatar"><img src="${A}cursor/1148.png" alt="头像"></div>
        <div class="qz-nick">${esc(ownerNick())} <span class="qz-huangzuan">黄钻</span></div>
        <div class="qz-meta">QQ等级：☀☀🌙🌙⭐⭐⭐<br>空间人气：12,345<br>今日访客：23</div>
        ${latest ? `<div class="qz-latest">“${esc(latest.text)}”</div>` : ''}
      </div>
      <div class="qz-card">
        <h3>个人档</h3>
        <div class="qz-meta">昵称：${esc(ownerNick())}<br>性别：保密<br>生日：冬天<br>所在地：中国<br>爱好：听歌、写日志、装扮空间</div>
      </div>
      <div class="qz-card">
        <h3>最近访客</h3>
        <div class="qz-meta">同桌的你　12-23<br>夜里的风　12-22<br>小螃蟹　12-21<br>守夜人　12-20</div>
      </div>
    </div>`;
  }

  function homeHTML() {
    const s = qz();
    return `<div class="qz-box"><h3>最新日志 <button type="button" class="lnk" data-qz-tab="blog">更多&gt;&gt;</button></h3>
      <ul class="qz-list">${s.blogs.slice(0, 4).map(b =>
        `<li><button type="button" class="lnk" data-qz-blog="${b.id}">${esc(b.title)}</button>
         <span class="meta">${esc(b.date)} 阅读(${b.views}) 评论(${b.comments})</span></li>`).join('')}</ul></div>
      <div class="qz-box"><h3>最新说说 <button type="button" class="lnk" data-qz-tab="shuoshuo">更多&gt;&gt;</button></h3>
      <ul class="qz-list">${s.shuoshuo.slice(0, 3).map(x =>
        `<li>${esc(x.text)} <span class="meta">${esc(x.date)}</span></li>`).join('')}</ul></div>
      <div class="qz-box"><h3>留言板 <button type="button" class="lnk" data-qz-tab="board">更多&gt;&gt;</button></h3>
      <ul class="qz-list">${s.board.slice(0, 3).map(x =>
        `<li><b>${esc(x.name)}</b>：${esc(x.text)} <span class="meta">${esc(x.date)}</span></li>`).join('')}</ul></div>`;
  }

  function blogHTML() {
    const s = qz();
    if (editingId) {
      const b = editingId === 'new'
        ? {title: '', cat: '个人日记', body: ''}
        : s.blogs.find(x => x.id === editingId) || {title: '', cat: '个人日记', body: ''};
      return `<div class="qz-box"><h3>${editingId === 'new' ? '写日志' : '编辑日志'}</h3>
        <form data-qz-blog-form>
          <p>标题：<input type="text" name="title" value="${esc(b.title)}" style="width:420px" maxlength="60"></p>
          <p>分类：<select name="cat">${['个人日记', '生活随笔', '转载收藏', '心情故事'].map(c =>
            `<option ${c === b.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></p>
          <div class="qz-editor-bar"><span><b>B</b></span><span><i>I</i></span><span><u>U</u></span>
            <span>字体</span><span>字号</span><span>颜色</span><span>插入图片</span><span>插入表情</span><span>插入音乐</span></div>
          <textarea name="body" rows="16" class="qz-editor">${esc(b.body)}</textarea>
          <p><button class="btn09" type="submit">发表日志</button>
             <button class="btn09" type="button" data-qz-cancel-edit>取消</button></p>
        </form></div>`;
    }
    if (blogId) {
      const b = s.blogs.find(x => x.id === blogId);
      if (b) return `<div class="qz-box">
        <h3>${esc(b.title)}</h3>
        <p class="meta">${esc(b.date)}　分类：${esc(b.cat)}　阅读(${b.views})　评论(${b.comments})</p>
        <div class="qz-blog-body">${esc(b.body)}</div>
        <p><button type="button" class="lnk" data-qz-blog-list>返回日志列表</button>　
           <button type="button" class="lnk" data-qz-edit="${b.id}">编辑</button>　
           <button type="button" class="lnk" data-qz-del="${b.id}">删除</button></p></div>`;
    }
    return `<div class="qz-box"><h3>日志
      <button type="button" class="btn09" data-qz-new-blog style="float:right">写日志</button></h3>
      <table class="qz-table"><tr><th>标题</th><th>分类</th><th>发表时间</th><th>阅读/评论</th><th>操作</th></tr>
      ${s.blogs.map(b => `<tr>
        <td><button type="button" class="lnk" data-qz-blog="${b.id}">${esc(b.title)}</button></td>
        <td>${esc(b.cat)}</td><td class="meta">${esc(b.date)}</td>
        <td class="meta">${b.views}/${b.comments}</td>
        <td><button type="button" class="lnk" data-qz-edit="${b.id}">编辑</button>
            <button type="button" class="lnk" data-qz-del="${b.id}">删除</button></td></tr>`).join('')}
      </table>${s.blogs.length ? '' : '<p>还没有日志，点「写日志」写第一篇吧。</p>'}</div>`;
  }

  function shuoshuoHTML() {
    const s = qz();
    return `<div class="qz-box"><h3>说说</h3>
      <form data-qz-shuoshuo-form>
        <textarea name="text" rows="3" class="qz-editor" maxlength="140"
          placeholder="说点什么吧……"></textarea>
        <p><button class="btn09" type="submit">发表</button>
           <span class="meta">还可以输入140字</span></p>
      </form>
      <ul class="qz-list">${s.shuoshuo.map(x =>
        `<li><b>${esc(ownerNick())}</b>：${esc(x.text)} <span class="meta">${esc(x.date)}</span></li>`).join('')}</ul></div>`;
  }

  function boardHTML() {
    const s = qz();
    return `<div class="qz-box"><h3>留言板</h3>
      <form data-qz-board-form>
        <p>昵称：<input type="text" name="name" value="路过的朋友" maxlength="20"></p>
        <textarea name="text" rows="3" class="qz-editor" maxlength="300"
          placeholder="踩踩，留个脚印吧……"></textarea>
        <p><button class="btn09" type="submit">留言</button></p>
      </form>
      <ul class="qz-list">${s.board.map(x =>
        `<li><b>${esc(x.name)}</b> <span class="meta">${esc(x.date)}</span><br>${esc(x.text)}</li>`).join('')}</ul></div>`;
  }

  function albumHTML() {
    const pics = [
      ...SKINS.slice(0, 6).map(([id, name]) => [`${A}skin/${id}_top.jpg`, name]),
      ...PENDANTS.slice(0, 6).map(([id, name]) => [`${A}pendant/${id}.gif`, name])
    ];
    return `<div class="qz-box"><h3>相册 · 我的收藏</h3>
      <div class="qz-album">${pics.map(([src, name]) =>
        `<figure><img src="${src}" alt="${esc(name)}"><figcaption>${esc(name)}</figcaption></figure>`).join('')}
      </div></div>`;
  }

  function musicHTML() {
    const songs = ['素颜 - 许嵩', '有何不可 - 许嵩', '清明雨上 - 许嵩', '灰色头像 - 许嵩',
      '断桥残雪 - 许嵩', '庐州月 - 许嵩', '多余的解释 - 许嵩', '城府 - 许嵩'];
    return `<div class="qz-box"><h3>音乐盒</h3>
      <p class="meta">背景音乐：素颜 - 许嵩（黄钻专享）</p>
      <table class="qz-table"><tr><th>歌曲</th><th>操作</th></tr>
      ${songs.map(song => `<tr><td>${esc(song)}</td>
        <td><button type="button" class="lnk" data-app="player">播放</button></td></tr>`).join('')}
      </table></div>`;
  }

  const DRESS_CATS = [
    ['skin', '皮肤', SKINS, id => `${A}skin/${id}_top.jpg`],
    ['titlebar', '标题栏', TITLEBARS, id => `${A}titlebar/${id}.png`],
    ['pendant', '挂件', PENDANTS, id => `${A}pendant/${id}.gif`],
    ['floaty', '漂浮物', FLOATIES, id => `${A}floaty/${id}_1.gif`],
    ['cursor', '鼠标', CURSORS, id => `${A}cursor/${id}.png`],
    ['scheme', '配色方案', SCHEMES, null]
  ];
  const DRESS_PAGE_SIZE = 20;
  function dressHTML() {
    const s = qz();
    const cat = DRESS_CATS.find(c => c[0] === dressCat) || DRESS_CATS[0];
    const [kind, title, items, imgSrc] = cat;
    const pages = Math.max(1, Math.ceil(items.length / DRESS_PAGE_SIZE));
    dressPage = Math.min(dressPage, pages - 1);
    const slice = items.slice(dressPage * DRESS_PAGE_SIZE,
      dressPage * DRESS_PAGE_SIZE + DRESS_PAGE_SIZE);
    const pager = `<div class="qz-pager">
      <button type="button" class="lnk" data-qz-dress-page="${dressPage - 1}"
        ${dressPage === 0 ? 'disabled' : ''}>上一页</button>
      ${Array.from({length: pages}, (_, i) =>
        `<button type="button" class="lnk${i === dressPage ? ' on' : ''}"
           data-qz-dress-page="${i}">${i + 1}</button>`).join('')}
      <button type="button" class="lnk" data-qz-dress-page="${dressPage + 1}"
        ${dressPage >= pages - 1 ? 'disabled' : ''}>下一页</button>
      <span class="meta">共 ${items.length} 件</span></div>`;
    const grid = kind === 'scheme'
      ? slice.map(([name, nav], j) => {
          const i = dressPage * DRESS_PAGE_SIZE + j;
          return `<button type="button" class="qz-item${s.scheme === i ? ' on' : ''}"
             data-qz-scheme="${i}" title="${esc(name)}">
             <span class="qz-swatch" style="background:${nav}"></span><span>${esc(name)}</span></button>`;
        }).join('')
      : (kind === 'pendant' || kind === 'floaty' || kind === 'cursor'
          ? `<button type="button" class="qz-item${!s[kind] ? ' on' : ''}" data-qz-dress="${kind}:">
               <span class="qz-none">无</span><span>不使用</span></button>` : '') +
        slice.map(([id, name]) =>
          `<button type="button" class="qz-item${s[kind] === id ? ' on' : ''}"
             data-qz-dress="${kind}:${id}" title="${esc(name)}（${id}）">
             <img loading="lazy" src="${imgSrc(id)}" alt="${esc(name)}"><span>${esc(name)}</span></button>`).join('');
    return `<p class="meta">装扮商城 · 选好点一下就换上，自动保存（黄钻免费）</p>
      <div class="qz-dress-cats">${DRESS_CATS.map(([id, label, list]) =>
        `<button type="button" class="${id === kind ? 'on' : ''}"
           data-qz-dress-cat="${id}">${label}（${list.length}）</button>`).join('')}</div>
      <div class="qz-box"><h3>${title}</h3>
      <div class="qz-dress">${grid}</div>${pager}</div>`;
  }

  function render() {
    const s = qz();
    const scheme = SCHEMES[s.scheme] || SCHEMES[0];
    const main = {home: homeHTML, blog: blogHTML, shuoshuo: shuoshuoHTML,
      album: albumHTML, board: boardHTML, music: musicHTML, dress: dressHTML}[tab]();
    return `<div class="w09 qz" style="--qz-nav:${scheme[1]};--qz-tabbg:${scheme[2]};
        --qz-tabborder:${scheme[3]};--qz-nick:${scheme[4]};
        background-image:url('${A}skin/${s.skin}_bg.jpg');
        ${s.cursor ? `cursor:url('${A}cursor/${s.cursor}.png'),auto;` : ''}">
      <div class="qz-wrap">
        <div class="qz-topbar">
          <span><b>QQ空间</b>　${[['www.hao123.com', 'hao123'], ['www.baidu.com', '百度'],
            ['tieba.baidu.com', '贴吧']].map(([u, n]) =>
            `<button type="button" class="lnk" data-url="${u}">${n}</button>`).join(' | ')}</span>
          <span>${esc(ownerNick())}　装扮空间　退出</span>
        </div>
        <div class="qz-banner" style="background-image:url('${A}skin/${s.skin}_top.jpg')">
          <div class="qz-title">${esc(ownerNick())}的空间</div>
          <div class="qz-sign">开心过每一天 ♪ 欢迎来踩踩</div>
          ${s.pendant ? `<img class="qz-pendant" src="${A}pendant/${s.pendant}.gif" alt="">` : ''}
          ${s.floaty ? `<img class="qz-floaty" src="${A}floaty/${s.floaty}_1.gif" alt="">` : ''}
        </div>
        <img class="qz-titlebar" src="${A}titlebar/${s.titlebar}.png" alt="">
        ${navHTML()}
        <div class="qz-cols">${sideHTML()}<div class="qz-main">${main}</div></div>
        <div class="foot">QQ空间 · 本地演示页（装扮素材来自 qzone2000 备份，版权归腾讯）</div>
      </div></div>`;
  }


  // 好友个人空间首页：user.qzone.qq.com/<QQ号>，数据读 CSV 生成的
  // window.Q0_CONTACTS（昵称/签名/头像/QQ秀/所在地/说说/最新日志），
  // 版式复用主人空间素材；未知号码显示空间不存在。只读，不动主人空间状态。
  const friendOf = account => (window.Q0_CONTACTS || [])
    .find(c => String(c.account) === String(account));
  function friendHTML(account) {
    if (String(account) === '836198725') return render(); // 主人林江雪的空间
    const c = friendOf(account);
    const scheme = SCHEMES[0];
    const wrap = inner => `<div class="w09 qz" style="--qz-nav:${scheme[1]};--qz-tabbg:${scheme[2]};
        --qz-tabborder:${scheme[3]};--qz-nick:${scheme[4]};
        background-image:url('${A}skin/35351_bg.jpg')">
      <div class="qz-wrap">
        <div class="qz-topbar">
          <span><b>QQ空间</b>　${[['www.hao123.com', 'hao123'], ['www.baidu.com', '百度'],
            ['tieba.baidu.com', '贴吧'], ['user.qzone.qq.com/836198725', '我的空间']].map(([u, n]) =>
            `<button type="button" class="lnk" data-url="${u}">${n}</button>`).join(' | ')}</span>
          <span>${esc(ownerNick())}　退出</span>
        </div>
        ${inner}
        <div class="foot">QQ空间 · 本地演示页（装扮素材来自 qzone2000 备份，版权归腾讯）</div>
      </div></div>`;
    if (!c) return wrap(`<div class="qz-cols"><div class="qz-main">
      <div class="qz-box"><h3>空间不存在</h3>
      <p>您访问的QQ空间（${esc(account)}）不存在或已关闭，请核对QQ号码后重试。</p>
      <p><button type="button" class="lnk" data-url="user.qzone.qq.com/836198725">去我的QQ空间&gt;&gt;</button></p>
      </div></div></div>`);
    const seed = String(c.account).split('').reduce((a, d) => a + Number(d), 0);
    const skin = SKINS[seed % SKINS.length][0];
    const nav = ['主页', '日志', '相册', '说说', '留言板', '音乐盒']
      .map((n, i) => `<button type="button" class="${i === 0 ? 'on' : ''}">${n}</button>`).join('');
    return wrap(`
        <div class="qz-banner" style="background-image:url('${A}skin/${skin}_top.jpg')">
          <div class="qz-title">${esc(c.nickname)}的空间</div>
          <div class="qz-sign">${esc(c.signature)}</div>
        </div>
        <div class="qz-nav">${nav}<span class="qz-nav-r">${c.member ? '黄钻贵族 · ' : ''}空间人气 ${1000 + seed * 37}</span></div>
        <div class="qz-cols">
          <div class="qz-side">
            <div class="qz-card">
              <div class="qz-avatar"><img src="assets/q02008/avatars-classic/${esc(c.avatar)}" alt="头像"></div>
              <div class="qz-nick${c.member ? ' vip' : ''}">${esc(c.nickname)}${c.member ? ' <span class="qz-huangzuan">会员VIP' + c.vip_level + '</span>' : ''}</div>
              <div class="qz-meta">QQ号码：${esc(c.account)}<br>所在地：${esc(c.location)}<br>QQ等级：${'☀'.repeat(c.level_sun)}${'🌙'.repeat(c.level_moon)}${'⭐'.repeat(c.level_star)}<br>在线天数：${c.online_days}天</div>
              <div class="qz-latest">“${esc(c.space_mood)}”</div>
            </div>
            <div class="qz-card"><h3>QQ秀</h3>
              <div class="qz-friend-show"><img src="assets/q02008/qqshow/${esc(c.qqshow)}" alt="QQ秀"></div>
            </div>
            <div class="qz-card"><h3>个人档</h3>
              <div class="qz-meta">昵称：${esc(c.nickname)}<br>所在地：${esc(c.location)}<br>个性签名：${esc(c.signature)}</div>
            </div>
          </div>
          <div class="qz-main">
            <div class="qz-box"><h3>最新日志</h3>
              <ul class="qz-list"><li>${esc(c.space_log_title)}
                <span class="meta">(${esc(c.space_log_time)}</span></li></ul></div>
            <div class="qz-box"><h3>最新说说</h3>
              <ul class="qz-list"><li><b>${esc(c.nickname)}</b>：${esc(c.space_mood)}</li></ul></div>
            <div class="qz-box"><h3>留言板</h3>
              <ul class="qz-list"><li><b>${esc(ownerNick())}</b>：踩踩~~空间装扮得真好看！
                <span class="meta">2009-12-24 20:14</span></li></ul></div>
          </div>
        </div>`);
  }

  function handle(event, api, current) {
    if (current && current.id === 'qzone-friend') return; // 好友空间只读，不动主人状态
    const s = qz();
    if (event.type === 'submit') {
      const form = event.target;
      const data = new FormData(form);
      if (form.hasAttribute('data-qz-blog-form')) {
        const title = String(data.get('title') || '').trim() || '无标题';
        const body = String(data.get('body') || '');
        const cat = String(data.get('cat') || '个人日记');
        if (editingId === 'new') {
          const id = 'b' + Date.now();
          s.blogs.unshift({id, title, cat, body, date: nowStr(), views: 1, comments: 0});
          blogId = id;
        } else {
          const b = s.blogs.find(x => x.id === editingId);
          if (b) { b.title = title; b.cat = cat; b.body = body; blogId = b.id; }
        }
        editingId = null;
        persist(); api.refresh();
      } else if (form.hasAttribute('data-qz-shuoshuo-form')) {
        const text = String(data.get('text') || '').trim();
        if (text) { s.shuoshuo.unshift({text, date: nowStr()}); persist(); }
        api.refresh();
      } else if (form.hasAttribute('data-qz-board-form')) {
        const text = String(data.get('text') || '').trim();
        const name = String(data.get('name') || '').trim() || '路过的朋友';
        if (text) { s.board.unshift({name, text, date: nowStr()}); persist(); }
        api.refresh();
      }
      return;
    }
    if (event.type !== 'click') return;
    const b = event.target.closest('button');
    if (!b) return;
    if (b.dataset.qzTab) {
      tab = b.dataset.qzTab;
      if (tab !== 'blog') { blogId = null; editingId = null; }
      api.refresh();
    } else if (b.dataset.qzBlog) {
      const blog = s.blogs.find(x => x.id === b.dataset.qzBlog);
      if (blog) { blog.views++; persist(); }
      tab = 'blog'; blogId = b.dataset.qzBlog; editingId = null;
      api.refresh();
    } else if (b.hasAttribute('data-qz-blog-list')) {
      blogId = null; api.refresh();
    } else if (b.hasAttribute('data-qz-new-blog')) {
      tab = 'blog'; editingId = 'new'; blogId = null; api.refresh();
    } else if (b.dataset.qzEdit) {
      tab = 'blog'; editingId = b.dataset.qzEdit; api.refresh();
    } else if (b.dataset.qzDel) {
      s.blogs = s.blogs.filter(x => x.id !== b.dataset.qzDel);
      if (blogId === b.dataset.qzDel) blogId = null;
      persist(); api.refresh();
    } else if (b.hasAttribute('data-qz-cancel-edit')) {
      editingId = null; api.refresh();
    } else if (b.dataset.qzDressCat) {
      dressCat = b.dataset.qzDressCat; dressPage = 0; api.refresh();
    } else if (b.dataset.qzDressPage !== undefined) {
      dressPage = Math.max(0, Number(b.dataset.qzDressPage)); api.refresh();
    } else if (b.dataset.qzDress) {
      const [kind, id] = b.dataset.qzDress.split(':');
      s[kind] = id ? Number(id) : null;
      persist(); api.refresh();
    } else if (b.dataset.qzScheme !== undefined) {
      s.scheme = Number(b.dataset.qzScheme);
      persist(); api.refresh();
    }
  }

  pages.push({
    raw: true, id: 'qzone', title: '*～雪～*的空间 - QQ空间', url: 'qzone.qq.com',
    titleFor: () => `${ownerNick()}的空间 - QQ空间`,
    urlFor: () => 'http://user.qzone.qq.com/836198725',
    keywords: 'QQ空间 qzone 空间 日志 说说 装扮 黄钻',
    description: 'QQ空间，2009年版，可以换装扮、写日志、发说说。',
    render, handle
  });
  // 好友空间动态页：IE 路由 user.qzone.qq.com/<QQ号> 进这里（中文版限定，
  // raw 页英文版被 visiblePages 过滤）；地址栏显示完整个人链接，标题含昵称。
  pages.push({
    raw: true, hidden: true, id: 'qzone-friend', title: 'QQ空间',
    url: 'user.qzone.qq.com', keywords: '', description: '',
    titleFor: entry => {
      if (String(entry && entry.account) === '836198725') return `${ownerNick()}的空间 - QQ空间`;
      const c = friendOf(entry && entry.account);
      return c ? `${c.nickname}的空间 - QQ空间` : 'QQ空间';
    },
    urlFor: entry => `http://user.qzone.qq.com/${entry && entry.account ? entry.account : ''}`,
    render: entry => friendHTML(entry && entry.account),
    handle
  });
})();
