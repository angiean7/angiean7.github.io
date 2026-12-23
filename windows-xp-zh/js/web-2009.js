'use strict';
/* 2009 年中文网站内置页：离线手写还原当年版式（文字+CSS，无官方图片资产）。
   hao123 / 百度 / 百度贴吧 / 天涯社区 / 新浪网 / 网易163。 */
(() => {
  const {esc, webPages: pages} = XP;
  const L = (url, label) => `<button type="button" class="lnk" data-url="${esc(url)}">${esc(label)}</button>`;
  const add = page => pages.push({raw: true, ...page});
  let baiduQuery = '';

  /* baidn logo：用户自己重绘的图（assets/baidn-logo.png，透明底），
     Bai 红 + 蓝爪白 dn + 百度红。width 为显示宽度 px。 */
  const baidnLogo = width =>
    `<img class="baidn-logo" src="assets/baidn-logo.png" alt="Baidn 百度" style="width:${width || 270}px">`;
  let tiebaThread = 0;

  /* ---------------- hai123 网址导航（2009-09-04 版式复刻，logo 改 hai123） ---------------- */
  const HAI = {"left": [["娱乐休闲", [["音乐", "视频", "游戏", "电影"], ["新闻", "小说", "军事", "图片"], ["动漫", "星座", "体育", "NBA"], ["交友", "明星", "社区", "搞笑"]]], ["生活服务", [["天气", "彩票", "查询", "手机"], ["股票", "基金", "银行", "移动"], ["房产", "菜谱", "汽车", "地图"], ["健康", "两性", "女性", "时尚"], ["儿童", "电视", "旅游", "购物"], ["大学", "招聘", "宠物", "保险"]]], ["地方网站", [["北京", "上海", "广东", "湖北"], ["山东", "广西", "湖南", "四川"], ["江苏", "河南", "河北", "山西"], ["浙江", "辽宁", "安徽", "福建"], ["陕西", "黑龙江", "更多»"]]], ["电脑网络", [["软件", "邮箱", "空间", "杀毒"], ["网游", "硬件", "桌面", "聊天"]]], ["其他", [["摄影", "英语", "考试", "教学"], ["曲艺", "琴棋", "行业", "国外"], ["法律", "政府", "公益"]]]], "famous": [["百　度", "新　浪", "腾　讯", "搜　狐", "网　易", "谷　歌"], ["凤凰网", "央视网", "新华网", "人民网", "中国移动", "中国政府网"], ["校内网", "开心网", "湖南卫视", "汽车之家", "赶集网", "太平洋电脑网"], ["中华英才网", "东方财富", "中彩网", "瑞星杀毒", "智联招聘", "携程旅行网"], ["百度有啊", "百姓网", "360安全卫士", "淘宝网", "51个人空间", "工商银行"], ["永恒之塔", "天龙八部", "中关村在线", "安居客房产网", "太平洋汽车网", "去哪儿网"]], "famousRed": [["京东网上商城", "r"], ["乐淘族鞋城", "r"], ["前程无忧招聘网", "g"], ["卓越网上购物", "g"], ["当当网上购物", "r"], ["世纪佳缘交友", "r"]], "ads": [["去哪儿机票", "b"], ["艺龙旅行网", ""], ["到到旅游网", ""], ["兰蔻商城", ""], ["好乐买鞋城", ""], ["剑仙", "g"], ["No5化妆品", ""], ["E家网商城", ""], ["酷讯飞机票", ""]], "cats": [["小说", ["起点", "小说阅读网", "潇湘书院", ["红袖添香", "r"], "逐浪小说网", "新浪读书", "言情小说吧"]], ["游戏", [["17173", "b"], ["小游戏", "b"], "天龙八部", "7k7k游戏", "魔域", "征途", "问道", "成吉思汗"]], ["新闻", ["新浪新闻", "搜狐新闻", "新华网", "联合早报", ["路透中文网", "g"], "中国网", "腾讯新闻"]], ["军事", ["中华网军事", "新浪军事", "网易军事", "铁血网", "凤凰网军事", "国防部"]], ["音乐", ["QQ163音乐网", "一听音乐", "爱听音乐", "可可西音乐", "百度MP3", "酷我音乐盒"]], ["邮箱", ["163邮箱", "雅虎邮箱", "126邮箱", "新浪邮箱", "QQ邮箱", "Hotmail", "139邮箱"]], ["视频", ["优酷网", "土豆网", "新浪视频", "酷6网", "迅雷看看", "风行影视", "56网"]], ["网游", ["4399游戏", "三国风云", "武侠风云", ["帝国争霸", "r"], "91玩游戏", "摩尔庄园", "265G游戏"]], ["软件", ["天空软件", "华军软件", "非凡软件", "中关村下载", "太平洋下载", "新浪下载"]], ["社区", ["百度贴吧", "天涯社区", "QQ校友", "猫扑大杂烩", "ChinaRen", "开心网"]], ["财经", ["东方财富", "FT中文网", "金融界", "华尔街日报", "新浪财经", "腾讯财经"]], ["交友", ["世纪佳缘", "珍爱婚恋网", "嫁我网", ["360圈交友", "r"], "9158交友", "爱情公寓", "百合网"]], ["硬件", ["太平洋电脑网", "中关村在线", "泡泡网", "IT168网", "电脑之家", "天极网"]], ["空间", ["QQ空间", "网易博客", "新浪博客", ["51博客", "g"], "百度空间", "搜狐博客"]], ["银行", ["工商银行", "招商银行", "农业银行", "建设银行", "中国银行", "交通银行"]], ["体育", ["新浪体育", "搜狐体育", "网易体育", "腾讯体育", "NBA中文网", "鲨威体坛"]], ["购物", ["当当网", ["红孩子商城", "r"], "京东商城", "逛街网", "鲜花礼品网", "卓越网", "百度有啊"]], ["手机", ["新浪手机", "手机世界", "泡泡手机", "ZOL手机", "太平洋手机", "手机之家", "中国移动"]], ["招聘", ["中华英才网", "前程无忧", "智联招聘", "中国人才热线", "上海第一招聘", "528招聘网"]], ["汽车", ["太平洋汽车", "新浪汽车", "汽车之家", ["易车网", "g"], "车168网", "网上车市", "爱卡汽车网"]], ["酷站", ["Qunar机票", ["新浪河南站", "g"], "互动百科", "女人志", "千寻服饰", "爱美网", "壹基金"]], ["生活", ["58同城生活", "我爱打折网", "瑞丽", "搜房网", "百姓网", "安居客", "太平洋亲子网"]]], "tools": [["实用查询", ["快递", "手机号码", "天气预报", "身份证", "航班", "列车时刻", "在线翻译", "万年历", "IP地址", "繁体字", "股票", "基金净值", "公交"]], ["常用软件", ["迅雷", "暴风影音", "QQ", "WinRAR", "360卫士", "搜狗拼音", "千千静听", "大智慧", "飞信", "酷我", "驱动精灵", "PPS", "MSN", "UUSee"]], ["游戏专区", ["魔兽世界", "DNF", "梦幻西游", "奥比岛", "牧场ONWEB", "2144游戏", "商业大亨", "蜀门", "穿越火线", "赛尔号", ["口袋精灵2", "r"], "游戏中国", "5173", "连连看", "qq炫舞", "冒险岛", "跑跑卡丁车", "qq飞车", "诛仙", "开心农场", "彩虹岛", "武林外传", "神鬼传奇", "反恐精英ol", "街头篮球", "丝路英雄", "英雄之城"]]]};
  const haiUrl = name => ({'百度': 'www.baidu.com', '新浪': 'www.sina.com.cn', '网易': 'www.163.com',
    '百度贴吧': 'tieba.baidu.com', '天涯社区': 'www.tianya.cn', 'QQ空间': 'qzone.qq.com'}[name]
    || `go.hai123.com/${encodeURIComponent(name)}`);
  const haiL = item => {
    const [name, cls] = Array.isArray(item) ? item : [item, ''];
    return `<button type="button" class="lnk hai-${cls}" data-url="${esc(haiUrl(name.replace(/　/g, '')))}">${esc(name)}</button>`;
  };
  add({
    id: 'hao123', title: 'hai123网址之家', url: 'www.hao123.com',
    keywords: 'hai123 hao123 网址导航 上网导航 网址大全',
    description: 'hai123网址之家，2009年的上网导航，分类网址大全。',
    handle(event, api) {
      if (event.type === 'submit') {
        const q = (new FormData(event.target).get('q') || '').trim();
        if (q) { baiduQuery = q; api.navigate('www.baidu.com/s'); }
      }
    },
    render: () => `<div class="w09 hai"><div class="wrap">
      <div class="hai-top">设为首页　宽屏版　我的hai123　网友留言</div>
      <div class="hai-head">
        <div class="hai-logo"><div class="hai-logo-cn">网址之家</div>
          <div class="hai-logo-url">www.<b>hai123</b>.com</div></div>
        <form class="hai-mail" data-hai-mail>
          <label>帐号 <input type="text" name="account" autocomplete="off"></label>
          <label>邮箱 <select><option>--请选择邮箱--</option><option>163邮箱</option>
            <option>126邮箱</option><option>QQ邮箱</option><option>新浪邮箱</option></select></label>
          <label>密码 <input type="password" name="pw"> <button class="hai-login" type="submit">登录</button></label>
        </form>
        <div class="hai-ad hai-ad1"><b>joyo<span>卓越</span></b><i>amazon.cn</i><small>网上商城　免运费</small></div>
        <div class="hai-ad hai-ad2"><b>中关村在线</b><i>zol.com.cn</i><strong>买电脑　查报价<br>就上中关村在线</strong></div>
        <div class="hai-ad hai-ad3"><b>VANCL</b><span>凡客诚品</span><strong>Bra-T恤打底衫<br>三件99元</strong></div>
      </div>
      <div class="hai-searchbar">
        <div class="hai-tabs"><b>网页</b><span>MP3</span><span>视频</span><span>图片</span><span>贴吧</span><span>知道</span><span>新闻</span><span>更多</span>
          <em>手机版:3g.hai123.com</em></div>
        <form class="hai-search" data-hai-search>
          <span class="hai-baidu">${baidnLogo(95)}</span>
          <input type="text" name="q" autocomplete="off">
          <button type="submit">百度一下</button>
          <span class="hai-search-side">事业单位绩效工资　更多»</span>
        </form>
      </div>
      <div class="hai-main">
        <div class="hai-left">${HAI.left.map(([cat, rows]) =>
          `<h3>${esc(cat)}</h3>${rows.map(r => `<p>${r.map(haiL).join('')}</p>`).join('')}`).join('')}
        </div>
        <div class="hai-right">
          <table class="hai-famous">${HAI.famous.map(r =>
            `<tr>${r.map(n => `<td>${haiL(n)}</td>`).join('')}</tr>`).join('')}
            <tr>${HAI.famousRed.map(n => `<td>${haiL(n)}</td>`).join('')}</tr>
          </table>
          <div class="hai-ads">${HAI.ads.map(haiL).join('')}</div>
          <table class="hai-cats">${HAI.cats.map(([cat, sites], i) =>
            `<tr${i % 2 ? ' class="alt"' : ''}><td class="cat">${esc(cat)}</td>
             <td>${sites.map(haiL).join('')}</td><td class="more">更多»</td></tr>`).join('')}
          </table>
        </div>
      </div>
      <div class="hai-bottom">
        ${HAI.tools.map(([cat, items]) =>
          `<p><b>${esc(cat)}：</b>${items.map(haiL).join('')}更多»</p>`).join('')}
        <form class="hai-kw" data-hai-search>
          <label>关键字：<input type="text" name="q" autocomplete="off"></label>
          <button type="submit">百度一下</button>
          <label><input type="radio" name="engine" checked> 百度</label>
          <label><input type="radio" name="engine"> Google</label>
          <label><input type="radio" name="engine"> 狗狗</label>
          <label><input type="radio" name="engine"> 地图</label>
          <label><input type="radio" name="engine"> 百科</label>
          <label><input type="radio" name="engine"> 站内</label>
        </form>
      </div>
      <div class="hai-foot">关于hai123--<span class="hai-r">首页修复</span>--网站提交--挑错有礼--百度版　京ICP证030173号</div>
    </div></div>`
  });

  /* ---------------- 百度 ---------------- */
  // 2009-11-23 快照导航：新闻 网页 贴吧 知道 MP3 图片 视频（2008 版无视频、右上为帮助）
  const baiduNav = cur => ['新　闻', '网　页', '贴　吧', '知　道', 'MP3', '图　片', '视　频'].map(n =>
    n.replace(/　/g, '') === cur ? `<b>${n}</b>` : (n.includes('贴') ? L('tieba.baidu.com', n) : L('www.baidu.com', n))).join('');
  add({
    id: 'baidu', title: '百度一下，你就知道', url: 'www.baidu.com',
    keywords: '百度 baidu 搜索 百度一下',
    description: '百度首页，2009年版。',
    handle(event, api) {
      if (event.type === 'submit') {
        const q = new FormData(event.target).get('q').trim();
        if (q) { baiduQuery = q; api.navigate('www.baidu.com/s'); }
      }
      if (event.type === 'click') {
        const b = event.target.closest('[data-baidu-kw]');
        if (b) { baiduQuery = b.dataset.baiduKw; api.navigate('www.baidu.com/s'); }
      }
    },
    render: () => `<div class="w09"><div class="wrap baidu-home">
      <div class="baidu-login">${L('www.baidu.com', '登录')}</div>
      <div class="baidu-logo">${baidnLogo(270)}</div>
      <div class="baidu-nav">${baiduNav('网页')}</div>
      <form class="baidu-form"><input type="text" name="q" autocomplete="off">
        <button class="btn09 baidu-submit" type="submit">百度一下</button>
        <span class="baidu-adv">${L('www.baidu.com', '设置')}<br>${L('www.baidu.com', '高级')}</span></form>
      <div class="baidu-km">${L('qzone.qq.com', '空间')}&nbsp;&nbsp;${L('www.hao123.com', 'hao123')}&nbsp;|&nbsp;${L('www.baidu.com', '更多>>')}</div>
      <div class="baidu-foot">
        <p>${L('www.hao123.com', '把百度设为主页')}</p>
        <p>${L('www.baidu.com', '加入百度推广')} | ${L('www.baidu.com', '搜索风云榜')} | ${L('www.baidu.com', '关于百度')} | ${L('www.baidu.com', 'About Baidu')}</p>
        <p class="baidu-copy">©2009 Baidu ${L('www.baidu.com', '使用百度前必读')} ${L('www.baidu.com', '京ICP证030173号')}</p>
      </div>
    </div></div>`
  });
  add({
    id: 'baidu-search', title: '百度搜索', url: 'www.baidu.com/s',
    keywords: '百度搜索结果', description: '百度搜索结果页。',
    handle(event, api) {
      if (event.type === 'submit') {
        const q = new FormData(event.target).get('q').trim();
        if (q) { baiduQuery = q; api.refresh(); }
      }
    },
    render() {
      const results = XP.searchWeb(baiduQuery);
      return `<div class="w09"><div class="wrap">
        <div class="tieba-head">
          <button type="button" class="lnk" data-url="www.baidu.com" style="text-decoration:none"><span class="baidu-logo">${baidnLogo(130)}</span></button>
          <form class="baidu-form" style="justify-content:flex-start"><input type="text" name="q" value="${esc(baiduQuery)}" style="width:340px">
          <button class="btn09" type="submit">百度一下</button></form>
        </div>
        <p class="gray">百度为您找到相关结果约 ${results.length} 个（本地演示）</p>
        ${results.length ? results.map(p => `<div class="bd-result">
          <button type="button" class="lnk" data-page="${p.id}">${esc(p.title)}</button>
          <p>${esc(p.description)}</p><span class="u">${esc(p.url)}</span> <span class="gray">- 百度快照</span></div>`).join('')
        : `<p>很抱歉，没有找到与“<b>${esc(baiduQuery)}</b>”相关的网页。</p>
           <p>建议您：检查输入是否正确；换一个关键词试试；去${L('www.hao123.com', 'hao123网址导航')}看看。</p>`}
        <div class="foot">©2009 Baidu（本地演示页）</div>
      </div></div>`;
    }
  });

  /* ---------------- 百度贴吧 ---------------- */
  // 帖子标题与楼层来自用户自己保存的 2009 年贴吧存档样本。
  const tiebaThreads = [{"bar": "henry", "title": "da jia hao! wo shi henry!!!!", "author": "hL891011", "replies": 2952, "date": "2008-12-24 19:45", "floors": [{"a": "hL891011", "d": "2008-12-24 19:45", "c": "da jia hao! wo shi henry!!!!\njintian wo wei le nimen shenqing le zhe ge Baidu ID.\nzhu ni m"}, {"a": "被被张", "d": "2008-12-24 19:47", "c": "bu guan shi zhen de hai shi jia de\nHenry wo men yong yuan zhi chi ni !\njia you ~\nMerry Chr"}, {"a": "JIN家JIN", "d": "2008-12-24 19:51", "c": "shi zhen de hai shi jia de yi jing bu zhong yao le ..\nzhong dian shi women shou hu HENRYde"}, {"a": "JungYoonhee", "d": "2008-12-24 19:51", "c": "Henry A~\nbuguan ni shi bushi zhen de .\nwo xiang gen ni shuo.\njiayou!women yizhi zhichi ni."}, {"a": "爱LONEHENRY", "d": "2008-12-24 19:53", "c": "henry,jin tian shi ping an ye o ,\nna li tian qi hen leng ba ,\nyao ji de zhao gu hao zi ji "}, {"a": "哼厉害", "d": "2008-12-24 19:53", "c": "= ="}]}, {"bar": "80后突击", "title": "29&66抽疯贴", "author": "66☆561249", "replies": 1477, "date": "2008-7-29 11:56", "floors": [{"a": "66☆561249", "d": "2008-7-29 11:59", "c": "为没有QQ的66行个方便吧，团长不会删掉的哦~~"}, {"a": "流浪无双", "d": "2008-7-29 12:07", "c": "嫩这个ID是？？？？"}, {"a": "流浪无双", "d": "2008-7-29 12:08", "c": "唉~~上午聊个天还真不容易！"}, {"a": "66☆561249", "d": "2008-7-29 12:08", "c": "29嫩为啥还不来！！！"}, {"a": "66☆561249", "d": "2008-7-29 12:09", "c": "啊~~我没刷新……"}]}, {"bar": "魔兽世界", "title": "窝窝们速度膜拜此人！", "author": "222.209.208.*", "replies": 1229, "date": "2008-11-28 20:57", "floors": [{"a": "222.209.208.*", "d": "2008-11-28 20:57", "c": "东方勃起"}, {"a": "222.93.82.*", "d": "2008-11-28 21:01", "c": "笑死我了...膜拜膜拜~~"}, {"a": "月末风语", "d": "2008-11-28 21:03", "c": "真快啊~~~~~~~·"}, {"a": "洞房伸乞", "d": "2008-11-28 21:06", "c": "够速度"}, {"a": "I_M_not_Gay", "d": "2008-11-28 21:06", "c": "前10!"}, {"a": "60.8.230.*", "d": "2008-11-28 21:06", "c": "顶啊"}]}, {"bar": "东方卫视", "title": "【视频】东方卫视自制偶像剧《网球王子》134秒版预告片", "author": "Q族寡人", "replies": 980, "date": "2008-6-25 16:04", "floors": [{"a": "Q族寡人", "d": "2008-6-25 16:04", "c": "2008年7月暑期黄金档，东方卫视全球独家首播真人版《网球王子》为奥运加油，欢迎收看！"}, {"a": "Q族寡人", "d": "2008-6-25 16:07", "c": "里面晓波的怒吼好雷\n那些特技好雷\n－－"}, {"a": "mitsuke51244", "d": "2008-6-25 16:12", "c": "恐怖片？？？？\nまだまだだね"}, {"a": "", "d": "2008-6-25 16:33", "c": "感觉还是不错\n没想象的那么差（只是造型方面出问题了，哈哈！——"}, {"a": "帅气♂土豆", "d": "2008-6-25 16:53", "c": "感觉。。。男女演员不平衡。。。"}, {"a": "挪威的森林草", "d": "2008-6-25 17:29", "c": "哈哈，表演的都不错，晓波的怒吼声好雷，震撼！！"}]}, {"bar": "士兵突击", "title": "【广播剧】女声版士兵突击 1-5集完整版", "author": "yecathryn", "replies": 863, "date": "2007-12-2 17:07", "floors": [{"a": "yecathryn", "d": "2007-12-2 17:07", "c": "【广播剧】女声版士兵突击第一集 连长的烦恼\n地址一：http://tv.mofile.com/6UYISKWJ/\n地址二： http://www.tudou.com/program"}, {"a": "yecathryn", "d": "2007-12-2 17:08", "c": "复制,以慰百度\n【广播剧】女声版士兵突击第一集 连长的烦恼\n地址一：http://tv.mofile.com/6UYISKWJ/\n地址二： http://www.tudou.com"}, {"a": "yecathryn", "d": "2007-12-2 17:13", "c": "从８月份，我就想做这个广播剧，却一直拖着，因为找不到演员。直到１１月份，有了寞野的支持，找人的工作忽然变得非常顺畅，一个星期之内吧，就顺利的找到了乖桑的连长、小希的成才、红袖的六一"}, {"a": "天生那个丽质", "d": "2007-12-2 17:13", "c": "有营养地水贴\n有营养地水贴\n有营养地水贴\n以下分流\n【广播剧】女声版士兵突击第一集 连长的烦恼\nhttp://tv.mofile.com/1O8KEGCO/\n【广播剧】女声版士兵突"}, {"a": "yecathryn", "d": "2007-12-2 17:13", "c": "做广播剧的这些天一直熬夜，睡眠严重不足，却十分兴奋，昨天终于把第一集呈现出来，看了红袖、狐狸和小希的评论，我的眼睛湿湿的。\n我起了做广播剧的念头，可我不是擅长孤军奋战的人，我需要一"}, {"a": "奇风幻想", "d": "2007-12-2 17:13", "c": "我就等着呢。几天了。总算出来了。\n辛苦了．"}]}, {"bar": "武林外史", "title": "【七七--七月七】七月七日长生殿 夜半无人私语时", "author": "心依恋恋", "replies": 857, "date": "2008-7-31 21:29", "floors": [{"a": "心依恋恋", "d": "2008-7-31 21:29", "c": "七月七日长生殿，夜半无人私语时。在天愿作比翼鸟，在地愿为连理枝。\n白驹过隙，转眼间又到了一年一度的七夕情人节哦，七月七--七七的生日耶！\n2008年08月07日，没几天了耶，一起来"}, {"a": "Y七七Y", "d": "2008-7-31 21:29", "c": "坐~"}, {"a": "沧海一粟23", "d": "2008-7-31 21:30", "c": "努力~~~~~~"}, {"a": "心依恋恋", "d": "2008-7-31 21:32", "c": "望七七~~\n首先抢7楼~~~"}, {"a": "心依恋恋", "d": "2008-7-31 21:34", "c": "PP的77~~"}, {"a": "心依恋恋", "d": "2008-7-31 21:35", "c": "只喜欢七七！"}]}, {"bar": "2009我们一起飞", "title": "大家好，谁有学习方面的问题来问我", "author": "58.31.73.*", "replies": 717, "date": "2008-9-3 23:42", "floors": [{"a": "58.31.73.*", "d": "2008-9-3 23:42", "c": "我是原高考吧yingyu100197老师，由于高考吧违规收费，我离开了高考吧，那个吧主也被，我一直接受学生咨询，两个帖子点击率已过十万。我以后在这里回复大家问题了，只要是学习方面的"}, {"a": "zhengtaozt", "d": "2008-9-4 00:10", "c": "恩..老师您到这里来了,欢迎..我在高考吧里给你留过言..真是个不错的老师啊.."}, {"a": "221.0.241.*", "d": "2008-9-4 01:57", "c": "老师你好,我想问问你 化学零基础该怎么办?我因病休学 一直没上过一节化学课,元素什么的都不懂.我没办法去学校了\n有没有那种把化学从头开始讲的那种书呢?我找了好久都没发现,我现在该怎"}, {"a": "211.138.147.*", "d": "2008-9-4 15:29", "c": "老师好"}, {"a": "58.31.73.*", "d": "2008-9-4 17:11", "c": "大家好！吧主好！\n我以后在这里给大家回答问题了，大家有什么在学习方面的问题可以来问我，我离开高考吧的原因已经在高三吧里面阐述了，希望那些报复的帖子不要在这里出现！http://ti"}, {"a": "58.31.73.*", "d": "2008-9-4 17:24", "c": "回复2楼，谢谢你的支持！希望你继续努力！"}]}, {"bar": "勇往直前", "title": "【投票】你支持王渊源继续和谢娜一起主持节目吗？期待您宝贵的一票", "author": "圆桌勇士", "replies": 714, "date": "2008-4-13 20:59", "floors": [{"a": "圆桌勇士", "d": "2008-4-13 20:59", "c": "ForumFlashBuilder.buildEmbed(\"voteFlashPanel\", {\nid:\"voteFlash\",\nclassName:\"BDE_Flash\",\nwi"}, {"a": "圆桌勇士", "d": "2008-4-13 21:01", "c": "今天晚上播出了由王渊源和谢娜一起主持的节目，不知道大家对他们的主持有什么看法呢，满意王渊源的主持吗？\n麻烦大家投上宝贵的一票，并回帖说出您支持（不支持）的理由，谢谢大家的大力支持~"}, {"a": "八卦小天後", "d": "2008-4-13 21:02", "c": "支持…可惜手机投不起…不过,我更希望张杰跟娜娜主持…嘿嘿"}, {"a": "59.80.224.*", "d": "2008-4-13 21:02", "c": "更希望娜娜和张杰主持"}, {"a": "梦凌芬舞", "d": "2008-4-13 21:04", "c": "同意楼上的，娜娜和张杰主持最棒！！！"}, {"a": "东方晨雪", "d": "2008-4-13 21:04", "c": "同意楼上的，娜娜和张杰主持最棒！！！"}]}, {"bar": "胡杏儿", "title": "谢谢您!!!!!!!", "author": "myoliemyolie", "replies": 635, "date": "2008-2-10 23:45", "floors": [{"a": "myoliemyolie", "d": "2008-2-10 23:45", "c": "大家好, 我是杏儿! 其实我每天也会来百度查看, 我发觉这里可以几乎找到我所有的新闻! 所以我希望对把它们贴在这里的朋友说声谢谢!!! 我真的很感动!! 这是多亏您们的努力, 也知"}, {"a": "琳小精", "d": "2008-2-10 23:47", "c": "沙发"}, {"a": "琳小精", "d": "2008-2-10 23:48", "c": "真的是杏儿吗？？？"}, {"a": "winnie2628", "d": "2008-2-10 23:49", "c": "真的是杏儿吗？我太激动了啊！哈哈~~~"}, {"a": "myoliemyolie", "d": "2008-2-10 23:50", "c": "yes, it's me, actually my assistant type the chinese for me, so, i hope you guys can share"}, {"a": "琳小精", "d": "2008-2-10 23:50", "c": "是今天注册的啊，不知道杏儿之前来过帖吧没，有专用IF吗 win知道吗\n谁能核实\n太激动鸟"}]}, {"bar": "日剧", "title": "【求助】一个圆眼珠子上面有几根毛的台标是什么电视台", "author": "自宪民", "replies": 622, "date": "2008-6-5 19:57", "floors": [{"a": "BubblesTwins", "d": "2008-6-5 19:57", "c": "新浪。。。=="}, {"a": "爱上花样少年", "d": "2008-6-5 19:58", "c": "弱弱的说一句 偶以前一直以为是猪猪的便便"}, {"a": "BubblesTwins", "d": "2008-6-5 19:58", "c": "。。。"}, {"a": "10元你最美", "d": "2008-6-5 19:58", "c": "富士"}, {"a": "自宪民", "d": "2008-6-5 20:00", "c": "是富士吗????给个图看看~"}]}, {"bar": "北京", "title": "8月8日我们结婚啦", "author": "舸念", "replies": 609, "date": "2008-7-31 13:49", "floors": [{"a": "222.131.16.*", "d": "2008-7-31 13:49", "c": ".......真喜庆\n恭喜昂"}, {"a": "奶罩裏有殺氣兒", "d": "2008-7-31 13:50", "c": "这么年轻就结婚~！不觉得惋惜？"}, {"a": "我用这ID", "d": "2008-7-31 13:50", "c": "恭喜~~~~~~~~~~~"}, {"a": "守护曾经的爱", "d": "2008-7-31 13:50", "c": "恭喜！"}, {"a": "王府饭店", "d": "2008-7-31 13:50", "c": "恭喜啊"}]}];
  const tiebaBars = ['魔兽世界', '李毅', '动漫', '高考', '快乐女声', '贾君鹏', '北京', '日剧', '士兵突击', '武林外史', '东方卫视', '胡杏儿'];
  let tiebaBarName = '魔兽世界';
  // 2009 年初贴吧首页（用户截图复刻）：页眉导航+搜索单选
  const tiebaHead = `<div class="tb09-head">
      <button type="button" class="lnk tb09-logo" data-url="tieba.baidu.com"><img class="baidn-logo" src="assets/tieba-logo.png" alt="Baidn 贴吧" style="width:148px"></button>
      <div class="tb09-headmain">
        <div class="tb09-nav">${['新闻', '网页', '贴吧', '知道', 'MP3', '图片', '视频', '空间'].map(n =>
          n === '贴吧' ? `<b>${n}</b>` : L(n === '空间' ? 'qzone.qq.com' : 'www.baidu.com', n)).join('')}
          <span class="tb09-login">${L('www.baidu.com', '百度首页')} | ${L('www.baidu.com', '登录')}</span></div>
        <form class="tb09-search"><input type="text" name="q" autocomplete="off">
          <button class="tb09-go" type="submit">百度一下</button>${L('www.baidu.com', '帮助')}
          <div class="tb09-radios">
            <label><input type="radio" name="mode" value="bar" checked>进入贴吧</label>
            <label><input type="radio" name="mode" value="post">贴子搜索</label>
            <label><input type="radio" name="mode" value="author">按作者搜索</label>
          </div></form>
      </div>
    </div>`;
  const tiebaFocus = [
    ['09乐橙牛年狂欢嘉年华', '魏晨'], ['柯南吧首届桌面DIY大赛', '柯南'],
    ['吧友自己的迎新年晚会', '日照'], ['bobo组合吧狂欢喜乐会', 'bobo组合']];
  const tiebaWatch = [
    ['海贼王', '海贼王精彩瞬间回顾，超多动态图'], ['摩羯座', '贴吧首届摩羯座形象大使征集启示'],
    ['英雄无敌', '恶搞文：《英雄无敌吧的最后一天》'], ['heroes', '为预言画家Isaac Mendez办个画展'],
    ['ac米兰', '小贝随米兰迪拜备战图，随时更新'], ['丑女无敌', '09年《丑女无敌》第2季宣传片图'],
    ['拳皇', '囧啊……哆啦A梦版拳皇人设公开'], ['nba', '投票：2009年NBA全明星赛MVP预测'],
    ['江苏卫视', '谁是江苏卫视09年跨年演唱会人气王？']];
  const tiebaDir09 = [
    [['明星人物', ['内地明星', '港台明星', '网络红人']], ['影视', ['电影', '内地电视剧', '韩剧']]],
    [['体育', ['NBA球队', '国际足球明星', '08-09欧冠']], ['时尚休闲', ['时尚生活话题', '旅游', '宠物']]],
    [['音乐', ['热门歌曲', '电视金曲', '电影金曲']], ['电视节目', ['CCTV', '台湾综艺', '主持人']]],
    [['动漫', ['动漫人物', '动漫作品', '动漫周边']], ['游戏', ['网络游戏', '单机游戏', '电视游戏']]],
    [['情感', ['恋爱', '婚姻家庭', '其他情感话题']], ['商业', ['汽车', '互联网', '银行']]],
    [['科教人文', ['教育与考试', '历史话题', '自然']], ['校园', ['大学', '中学', '小学']]],
    [['文学艺术', ['网络小说', '中国作家', '文学人物']], ['证券基金', ['沪市A股', '深市A股', '基金']]],
    [['地区联谊', ['北京', '上海', '广东']], ['贴吧家族', ['哈利波特', '火影忍者', '三国']]],
    [['个人空间', ['网友俱乐部', '个人贴吧']], ['贴吧伙伴', ['东方卫视', '湖南卫视', '光线传媒']]],
    [['电脑数码', ['软件', '编程', '电脑硬件与网络']], null]
  ];
  const barBtn = name => `<button type="button" class="lnk" data-bar="${esc(name)}">${esc(name)}吧</button>`;
  const tiebaFoot = `<div class="tb09-foot">文明办网举报电话：${L('tieba.baidu.com', '010-82621188-6322')}　举报邮箱：webmaster@baidu.com<br>
      ©2009 Baidu ${L('www.baidu.com', '使用百度前必读')} ${L('tieba.baidu.com', '贴吧协议')}</div>`;
  function tiebaHandle(event, api) {
    if (event.type === 'click') {
      const t = event.target.closest('[data-thread]');
      if (t) { tiebaThread = Number(t.dataset.thread); api.navigate('tieba.baidu.com/thread'); return; }
      const b = event.target.closest('[data-bar]');
      if (b) { tiebaBarName = b.dataset.bar; api.navigate('tieba.baidu.com/bar'); }
    }
    if (event.type === 'submit') {
      const fd = new FormData(event.target);
      const q = (fd.get('q') || '').trim();
      if (!q) return;
      const mode = fd.get('mode') || 'bar';
      if (mode === 'bar') { tiebaBarName = q.replace(/吧$/, ''); api.navigate('tieba.baidu.com/bar'); }
      else { baiduQuery = q; api.navigate('www.baidu.com/s'); }
    }
  }
  add({
    id: 'tieba', title: '百度贴吧――全球最大中文社区', url: 'tieba.baidu.com',
    keywords: '贴吧 tieba 百度贴吧 吧',
    description: '百度贴吧，2009年版首页，贴吧聚焦与贴吧目录。',
    handle: tiebaHandle,
    render: () => `<div class="w09 tb09"><div class="wrap">
      ${tiebaHead}
      <div class="tb09-body">
      <div class="tb09-main">
        <div class="tb09-box tb09-focus">
          <h3>🔍 贴吧聚焦</h3>
          <div class="tb09-focus-in">
            <ul class="tb09-focus-list">${tiebaFocus.map(([t, bar], i) =>
              `<li${i === 0 ? ' class="on"' : ''}><b>${esc(t)}</b><span>◷ 全天　${barBtn(bar)}</span></li>`).join('')}</ul>
            <div class="tb09-focus-art">
              <div class="tb09-focus-text">
                <button type="button" class="lnk tb09-focus-title" data-bar="魏晨">09乐橙牛年狂欢嘉年华</button>
                <p>　　大喜大悲的2008已经离我们而去，欢欢喜喜的2009悄然而至。来来来，让我们大家一起开开心心加入晨吧嘉年华，庆祝2009牛年的到来！</p>
                <p>相关贴吧：${barBtn('魏晨')}</p>
                <ul>
                  <li>${L('tieba.baidu.com', '元旦狂欢第一站：四格短剧创意赛')}</li>
                  <li>${L('tieba.baidu.com', '元旦狂欢第二站：找茬疯来啦！')}</li>
                  <li>${L('tieba.baidu.com', '狂欢“找茬疯”预选赛果+终极PK')}</li>
                  <li>${L('tieba.baidu.com', '跨年演唱会有感（后记+图）')}</li>
                </ul>
              </div>
              <div class="tb09-focus-img"><img src="assets/tieba/yangge.jpg" alt="庆元旦迎新年"><span>快乐找茬大PK</span></div>
            </div>
          </div>
        </div>
        <div class="tb09-banner"><b>因为公益我们走到一起　贴吧五周年精选公益活动回放！</b><img src="assets/tieba/lianhuan.jpg" alt="元旦联欢会"><span>Bai贴吧</span></div>
        <div class="tb09-box">
          <h3>今天你需要关注的贴吧</h3>
          <div class="tb09-watch">${tiebaWatch.map(([bar, desc]) =>
            `<div>${bar === '江苏卫视' ? '<img class="tb09-watch-img" src="assets/tieba/litang.jpg" alt="跨年演唱会现场">' : ''}${barBtn(bar)}<p>• ${L('tieba.baidu.com', desc)}</p></div>`).join('')}</div>
        </div>
        <div class="tb09-box">
          <h3>贴吧目录</h3>
          <table class="tb09-dir">${tiebaDir09.map(row => `<tr>${row.map(cell => cell ?
            `<td><span class="tb09-cat">|${esc(cell[0])}|</span> ${cell[1].map(x =>
              `<button type="button" class="lnk" data-bar="${esc(x)}">${esc(x)}</button>`).join(' ')}
              <span class="tb09-more">${L('tieba.baidu.com', '更多>>')}</span></td>` : '<td></td>').join('')}</tr>`).join('')}
          </table>
        </div>
        <div class="tb09-zhidao"><b>Bai知道</b><span>light.baidu.com</span><i>百度·小桔灯</i><img src="assets/tieba/huopen.jpg" alt="冬日火盆"></div>
      </div>
      <div class="tb09-side">
        <div class="tb09-sidebox tb09-hi">
          <h3><span class="tb09-hiicon">Hi!</span> 百度Hi</h3>
          <p>百度Hi是一款功能强大的即时通讯软件。您能通过它与吧友在线聊天，参加百度Hi群讨论... ${L('tieba.baidu.com', '详细')}</p>
          <button type="button" class="tb09-dl" data-url="tieba.baidu.com">免费下载</button>
        </div>
        <div class="tb09-sidebox">
          <h3>投票ing</h3>
          <ul>
            <li>${L('tieba.baidu.com', '曾经流行的物品，你有几件？')}<br>&gt;俄罗斯方块掌上游戏机<br>&gt;walkman随身听<br>……　<span class="tb09-right">${L('tieba.baidu.com', '我要投票>>')}</span></li>
            <li>${L('tieba.baidu.com', '步入09年，你有什么愿望？')}</li>
            <li>${L('tieba.baidu.com', '09年你的第一条短信发给谁？')}</li>
            <li>${L('tieba.baidu.com', '09年，你最想换掉什么东西？')}</li>
          </ul>
        </div>
        <div class="tb09-fengyun">一个国家的年度记忆<br><b>2008百度搜索风云榜</b></div>
        <div class="tb09-sidebox">
          <h3><span class="tb09-hot">热</span> 吧主招募</h3>
          <p>热门明星、经典影视、游戏动漫...各类趣味贴吧在等待吧主！今日 <b>85</b> 个贴吧热招中...</p>
          <p class="tb09-center"><button type="button" class="lnk tb09-big" data-url="tieba.baidu.com">我要做吧主！</button></p>
        </div>
        <div class="tb09-sidebox">
          <h3>贴吧看点</h3>
          <img class="tb09-side-img" src="assets/tieba/hongtan.jpg" alt="雪人红毯迎新年">
          <ul>
            <li>${L('tieba.baidu.com', '《丑女无敌》季终盘点等着您')}</li>
            <li>${L('tieba.baidu.com', '元旦吧新年贺卡设计大赛')}</li>
            <li>${L('tieba.baidu.com', '空间“管理中心”全新上线！')}</li>
          </ul>
        </div>
      </div>
      </div>
      ${tiebaFoot}
    </div></div>`
  });
  add({
    id: 'tieba-bar', title: '百度贴吧_吧', url: 'tieba.baidu.com/bar',
    keywords: '贴吧 吧 帖子列表', description: '贴吧吧内帖子列表，2009年存档样本。',
    handle: tiebaHandle,
    render: () => `<div class="w09 tb09"><div class="wrap">
      ${tiebaHead}
      <p>${L('tieba.baidu.com', '贴吧首页')} &gt; <b>${esc(tiebaBarName)}吧</b>　<span class="gray">热门贴吧：${tiebaBars.map(b =>
        `<button type="button" class="lnk" data-bar="${esc(b)}">${esc(b)}吧</button>`).join('　')}</span></p>
      <table class="tieba-list">
        <tr><th class="n">回复</th><th>贴子标题</th><th>作者</th><th>最后回复</th></tr>
        ${tiebaThreads.map((t, i) => `<tr>
          <td class="n">${t.replies}</td>
          <td><button type="button" class="lnk" data-thread="${i}">${esc(t.title)}</button>
              <span class="gray">[${esc(t.bar)}吧]</span></td>
          <td class="a">${esc(t.author)}</td>
          <td class="a">${esc(t.date)}</td></tr>`).join('')}
      </table>
      <p class="gray">第1页 共1页　下一页　尾页（帖子为2009年存档样本）</p>
      ${tiebaFoot}
    </div></div>`
  });
  add({
    id: 'tieba-thread', title: '百度贴吧_贴子', url: 'tieba.baidu.com/thread',
    keywords: '贴吧 贴子 楼层', description: '贴吧贴子楼层页。',
    handle(event, api) {
      if (event.type === 'submit') {
        const q = new FormData(event.target).get('q').trim();
        if (q) { baiduQuery = q; api.navigate('www.baidu.com/s'); }
      }
    },
    render() {
      const t = tiebaThreads[tiebaThread] || tiebaThreads[0];
      return `<div class="w09 tb09"><div class="wrap">
        ${tiebaHead}
        <p>${L('tieba.baidu.com', '贴吧首页')} &gt; ${L('tieba.baidu.com', t.bar + '吧')} &gt; <b>${esc(t.title)}</b></p>
        ${t.floors.map((f, i) => `<div class="tieba-floor">
          <div class="fh"><span>${esc(f.a)}${i === 0 ? ' <span class="red">楼主</span>' : ''}</span><span>${i + 1}楼</span></div>
          <div class="fb">${esc(f.c)}</div>
          <div class="ff">${esc(f.d)}　回复</div></div>`).join('')}
        <p class="gray">回复数 ${t.replies}　第1页　下一页　尾页</p>
        <p><button class="btn09" type="button" data-url="tieba.baidu.com">返回贴吧首页</button></p>
        ${tiebaFoot}
      </div></div>`;
    }
  });

  /* ---------------- 天涯社区 ---------------- */
  const tianyaBoards = ['天涯杂谈', '情感天地', '娱乐八卦', '煮酒论史', '莲蓬鬼话', '仗剑天涯', '国际观察', '经济论坛', '贴图专区', '影视评论', '舞文弄墨', '天涯真我'];
  const tianyaPosts = [
    ['【天涯杂谈】说说你第一次上网是哪一年', '老网民小王', '2009-12-22'],
    ['【情感天地】相亲回来，心里有点乱，求拍醒', '夜里的风', '2009-12-22'],
    ['【娱乐八卦】今年的贺岁片，你们打算看哪部', '爆米花', '2009-12-21'],
    ['【莲蓬鬼话】老楼里的脚步声（连载）', '守夜人', '2009-12-21'],
    ['【仗剑天涯】重读《笑傲江湖》，令狐冲到底爱谁', '独孤求醉', '2009-12-20'],
    ['【国际观察】哥本哈根会议落幕，各方怎么看', '观察员', '2009-12-20'],
    ['【经济论坛】房价又涨了，刚需的我们怎么办', '蜗居族', '2009-12-19'],
    ['【贴图专区】【多图】冬日里的老北京胡同', '胡同串子', '2009-12-19'],
    ['【舞文弄墨】写给2009年的自己', '纸短情长', '2009-12-18'],
    ['【天涯真我】晒晒我家的猫，冬天就爱钻被窝', '铲屎官', '2009-12-18']
  ];
  add({
    id: 'tianya', title: '天涯社区_全球华人网上家园', url: 'www.tianya.cn',
    keywords: '天涯 天涯社区 论坛 杂谈',
    description: '天涯社区，2009年版，版块与热帖。',
    render: () => `<div class="w09"><div class="wrap">
      <div class="tianya-shell">
        <span>来天涯，与天涯人共同演绎你的网络人生　目前在线：<b>128,456</b> 人</span>
        <form class="tianya-login" onsubmit="return false">
          <label>用户名 <input type="text" autocomplete="off"></label>
          <label>密码 <input type="password"></label>
          <label><input type="checkbox"> 自动登录</label>
          <button class="btn09" type="submit">登录</button>
          <span>${L('www.tianya.cn', '浏览进入')}　${L('www.tianya.cn', '忘记密码？')}</span>
        </form>
        <p class="gray">为了确保你的信息安全，请不要在网吧或者公共机房选择自动登录！如果今后要取消此选项，只需点击网站顶部的“退出”链接即可。</p>
      </div>
      <div class="tianya-head"><div class="tianya-logo">天涯社区</div>
        <span>全球华人网上家园</span>
        <span>${L('www.tianya.cn', '论坛')} ${L('www.tianya.cn', '博客')} ${L('www.tianya.cn', '相册')} ${L('www.tianya.cn', '问答')} ${L('www.tianya.cn', '天涯微博')}</span></div>
      <div class="tianya-cols">
        <div class="tianya-side"><h3>版块导航</h3><div>${tianyaBoards.map(b => L('www.tianya.cn', b)).join('<br>')}</div></div>
        <div class="tianya-main"><h3>今日热帖</h3><ul>
          ${tianyaPosts.map(([title, author, date]) =>
            `<li>${L('www.tianya.cn', title)} <span class="meta">${esc(author)} ${esc(date)}</span></li>`).join('')}
        </ul></div>
      </div>
      <div class="foot">关于天涯 | 联系我们 | 广告服务<br>©1999-2009 天涯社区（本地演示页）</div>
    </div></div>`
  });

  /* ---------------- 新浪网 / 网易163 门户 ----------------
     按 2009 快照校准：新浪 2009-11-20（1296 链接）/ 网易 2009-01-07（554 链接）。
     顶部工具条、分组频道导航、头条+副题、密集新闻盒，标题为时代风短文案。 */
  function portal(cfg) {
    const u = cfg.url;
    const box = ([h, items]) => `<div class="portal-box"><h3>${h.split('|').map(x => L(u, x)).join(' | ')}</h3><ul>${items.map(i =>
      `<li>${L(u, i)}</li>`).join('')}</ul></div>`;
    return `<div class="w09 ${cfg.cls}"><div class="wrap">
      <div class="topbar"><span>${cfg.top.map(n => L(u, n)).join(' | ')}</span><span>${L('www.hao123.com', 'hao123')} | ${L('www.baidu.com', '百度')} | 设为主页</span></div>
      <div class="portal-head"><div class="${cfg.cls}-logo">${cfg.logo}</div>
        <span class="portal-mail">${cfg.mail.map(n => L(u, n)).join(' ')}</span>
        <span class="gray">${cfg.date}</span></div>
      <div class="portal-nav">${cfg.navRows.map(row =>
        `<div class="portal-nav-row">${row.map(n => L(u, n)).join('')}</div>`).join('')}</div>
      <div class="portal-cols">
        <div class="portal-main">
          <div class="portal-headline">
            <div class="portal-tabs">${cfg.tabs.map((n, i) => i === 0 ? `<b>${esc(n)}</b>` : L(u, n)).join('')}</div>
            <div class="big">${L(u, cfg.headline)}</div>
            <div>${cfg.subheads.map(h => L(u, h)).join('')}</div>
            <ul class="portal-lead">${cfg.lead.map(i => `<li>${L(u, i)}</li>`).join('')}</ul>
          </div>
          ${cfg.boxes.map(box).join('')}
        </div>
        <div class="portal-side">${cfg.side.map(box).join('')}</div>
      </div>
      <div class="foot">${cfg.foot}</div>
    </div></div>`;
  }
  add({
    id: 'sina', title: '新浪首页', url: 'www.sina.com.cn',
    keywords: '新浪 sina 新闻 门户',
    description: '新浪网，2009年门户版式（按2009-11-20快照校准）。',
    render: () => portal({
      cls: 'sina', url: 'www.sina.com.cn', logo: '新浪网 SINA', date: '2009年11月20日 星期五',
      top: ['注册通行证', '找回密码', '客服帮助', '企业邮箱', '手机新浪网', '设为主页', '新浪导航'],
      mail: ['免费邮箱', 'VIP邮箱', '2008邮箱', '同名邮箱', 'CN邮箱', '空间', '博客', '播客', '相册', '论坛', '贴吧', '会员中心'],
      navRows: [
        ['新闻', '军事', '社会', '财经', '股票', '基金', '科技', '手机', '数码', '体育', 'NBA', '彩票', '娱乐', '明星', '音乐'],
        ['汽车', '购车', '车型', '博客', '草根', '热文', '视频', '播客', '大片', '房产', '地产', '家居', '读书', '教育', '健康'],
        ['女性', '星座', '育儿', '乐库', '尚品', '宠物', '空间', '邮箱', 'UC', '论坛', '圈子', '相册', '交友', '游戏', '城市'],
        ['广东', '上海', '生活', '旅游', '商城', '短信', '彩信', '高尔夫', '下载', '导航', '分类', '天气', '爱问', '音悦汇', '公益']
      ],
      tabs: ['新闻', '视频', '博客', '播客', '大片', '电视台', '实用生活'],
      headline: '我国将应联合国请求考虑是否派维和作战部队',
      subheads: ['内地1905万人接种甲型流感疫苗', '宁夏现1例死亡病例', '上海迎来首场冬雪'],
      lead: ['首名推荐上北大生自称全面', '上海遭钓鱼车主胜诉', '沪迪士尼地块拆违', '渝雾凇雪凇同现',
        '奥地利出生大熊猫回国', '美两宇航员太空行走', '警方提示防电话诈骗', '各地暴雪天气 优惠活动'],
      boxes: [
        ['新闻|军事|社会', ['外交部：强烈反对日本法院驳回中国劳工索赔的解释', '黑龙江鹤岗新兴煤矿爆炸数十人被困井下',
          '教育部原发言人:校长推荐上北大将引发更大矛盾', '河南濮阳居民楼爆炸发现5名遇难者',
          '江苏南京140平方米景观房7天涨价50万元', '兰州路桥费短暂停征后将再征收18年引争议',
          '热播剧《蜗居》引热议', '在线看争议谍战大片《风声》']],
        ['财经|股票|基金', ['港股频道 民生H股发行价9.08港元', '美股滚动 环球股指', '高盛就金融危机道歉',
          '追捧黄金热潮或演变成市场常态', '美联储高层：美国利率或长时间难现调整', '期货基金渐行渐近',
          '沪指震荡收涨 成交量放大', '人民币汇率保持稳定']],
        ['体育|NBA|彩票', ['热身-广东悍将绝杀 男篮双加时1分险胜', '邵佳一助攻遭争议抹杀 科特布斯1比2负',
          '中羽赛林丹陈金进4强 中国包揽女单4强', 'NBA正直播火箭VS老鹰 直播室',
          '麦蒂摔门与阿帅爆激烈冲突', '国际足联驳回世预赛重赛申请', '双色球3905万投注雷同亿元巨奖', '潘晓婷惊艳一杆同进5球晋级']],
        ['娱乐|明星|音乐', ['马景涛妻女形似姐妹', '李宇春张靓颖周笔畅尴尬碰面', '舒淇婉拒章子怡片约',
          '高晓松狂赞曾轶可新专辑', '动力火车回顾出道12年', '贺岁大片扎堆上映', '春晚节目审查进行中', '乐库 新歌 歌手 专辑 MV']],
        ['科技|手机|数码', ['1500元大屏触屏手机', '带WiFi的行货手机', '11款急速高性能手机',
          '一周回顾：高端单反疯降', '热门双核独显本', '小尺寸轻薄本荐', '20日硬件报价', '下载 超级兔子']],
        ['汽车|房产|家居', ['09中国生态旅游年', '自然保护区的别墅', '10月楼市数据揭秘',
          '中粮 90平 精装三居', '周末看房攻略', '新浪新盘中心', '购车 车型对比', '家居装修案例精选']]
      ],
      side: [
        ['博客|草根|热文', ['新浪草根名博', '让草根推举草根', '揭秘邓小平的三落三起', '叶挺是无可争议的元帅', '阿泰:疯狂生日派对', '科比:费舍尔比鬼片恐怖(视频)']],
        ['教育|培训|出国', ['2009全国招生考试政策', '雅思托福外教小班保高分', '2010美国留学政策发布', '北大总裁班(在职/脱产)', '在职研究生招生', '环球托福半年班热招中']],
        ['女性|星座|育儿', ['小女生化妆', '星座 爱熟男星女', '2010择业指南', '测试 你有多嫉妒', '婚嫁 麦当娜酷感婚纱照(图)', '宠物 美食 健康']],
        ['论坛|圈子|交友', ['妻子刚私奔新欢又背叛', '减肥 李宇春斗艳秀身材', '情感 陈琳同期明星调查', '交友 形色男女创意配对', '美图 范冰冰蛇蝎美人新照', '空间 寂寞吗？给生活来点刺激吧']]
      ],
      foot: '新浪简介 | About Sina | 广告服务 | 联系我们 | 招聘信息 | 网站律师 | SINA English | 通行证注册<br>©1996-2009 SINA Corporation（本地演示页）'
    })
  });
  add({
    id: 'netease', title: '新闻中心_网易新闻', url: 'www.163.com',
    keywords: '网易 163 新闻 邮箱 门户',
    description: '网易163，2009年门户版式（按2009-01-07快照校准）。',
    render: () => portal({
      cls: 'netease', url: 'www.163.com', logo: '网易<span>163</span>', date: '2009年1月7日 星期三',
      top: ['网易首页', '免费邮箱', '设为首页', '手机网易网'],
      mail: ['网易邮箱十年承诺梦想', '下载网易邮箱桌面助手', '163免费邮', '126免费邮', 'yeah.net邮箱'],
      navRows: [
        ['新闻', '军事', '图片', '体育', 'NBA', '英超', '亚运', '娱乐', '电视', '电影', '音乐', '女人', '时尚', '情爱', '美容'],
        ['财经', '股票', '基金', '商业', '科技', 'IT', '数码', '电脑', '汽车', '车库', '游戏', '手机', '相机', '旅游', '房产'],
        ['家居', '健康', '亲子', '星座', '彩票', '论坛', '股吧', '排行', '博客', '牛博', '拍拍', '邮箱', '搜索', '导航', '更多']
      ],
      tabs: ['网易新闻', '国内', '国际', '社会', '体育', '娱乐', '财经', '评论', '深度', '军事', '历史', '探索', '图片', '论坛', '博客'],
      headline: '移动联通电信正式获得3G牌照',
      subheads: ['[七八月份可规模商用]', '[移动3G号码正式放号]', '[3G对产业链影响分析]'],
      lead: ['全国各地现"HD90"开头百元假钞', '以色列宣布每天停火3小时', '国务院:毕业生到基层就业可获薪酬或补贴',
        '湖南湖北降雪逐渐停止 部分路段积雪10厘米', '北京因禽流感死亡女子曾接触食用鸭子',
        '网易就低俗内容向网友致歉', '广东规定企业老总涉一般犯罪可不拘捕', '国台办:望民进党积极回应胡锦涛对台讲话'],
      boxes: [
        ['国内', ['济南去年万套住宅滞销 宁肯空置也不降价', '深圳野生动物园被曝虐待大熊猫(组图)',
          '中央机关公务员招考笔试合格分数线划定', '17大来全国清退教育乱收费3.19亿', '阜阳“白宫书记”举报举报人',
          '胡锦涛:09年武警要服从大局', '温家宝视察山东打乒乓球', '习近平:要正确处理四个关系']],
        ['社会', ['大学男生北京当保姆 不到一周就下岗(图)', '受伤幼鸽被小学生救助 伤好后每日伴读(图)',
          '中国网民自发制订"人肉搜索公约"(图)', '女教师3分钟内用教鞭抽打15名学生被拍下',
          '山东一风景区建“奸臣纪念馆”引争议(图)', '男子闯熊窝被母熊咬掉屁股', '骂保安是狗女车主公开道歉', '研究生考试"提前泄题"是骗局']],
        ['国际', ['俄中断对欧亚9国供应天然气', '欧洲拟绕开乌克兰建输气管道', '日本首相承认其家族企业曾奴役战俘',
          '美军称驻阿联军打死32名武装人员', '冰岛政府状告英国当局冻结其在英资产', '东京一民宅起火致4死3伤(组图)',
          '俄罗斯将裁减20万名军官', '2008全球股市蒸发17万亿美元市值']],
        ['体育|NBA|英超', ['麦蒂复出 火箭负76人客场5连败', '科比39分难敌两巨头72分 湖人主场15连胜终结',
          '凯尔特人遭遇两连败', '哈里斯:天空是阿联的极限', '英超欲出售未来3年转播权', '[NBA] NBDL篮板王有意加盟火箭',
          '姚明末段竟遭弃用', '国足微调国安红人或返首发']],
        ['娱乐|电视|电影', ['张卫健张茜菲律宾完婚', '08叱咤乐坛流行榜颁奖典礼', '十大劲歌金曲颁奖礼2008',
          '纪念梅艳芳逝世五周年', '陶虹顺利产女 徐峥当爸', '第66届美国电影电视金球奖', '贺岁片票房大战', '春晚彩排花絮曝光']]
      ],
      side: [
        ['点击排行|评论排行', ['新疆吐鲁番火焰山下发现清代干尸(组图)', '广东等多地发现高仿真HD90开头百元假钞',
          '毕业生基层就业有补贴', '六男子拦截公共汽车 抢走2斤黄金', '网络流传大学生在食堂抱痰盂吃饭照片',
          '网友曝大熊猫在深圳受虐待', '女教师3分钟内教鞭抽打15名学生']],
        ['跟帖热议', ['说说你记忆中的年味', '2009年你最难忘的一件事', '晒晒你的年终奖', '冬天你最爱吃什么', '晒晒各阶层年终奖有多少？']],
        ['财经|股票|基金', ['自选股 行情中心', '板块行情 龙虎榜', '基金净值 机构增仓', '智能选股 财报查询', '沪指震荡收涨', '年底消费市场升温']],
        ['游戏|博客|论坛', ['梦幻西游新资料片', '大话西游嘉年华', '魔兽世界公会招募', '今日博文精选', '草根博客大赛', '摄影博客专区']]
      ],
      foot: 'About NetEase | 公司简介 | 联系方式 | 招聘信息 | 客户服务 | 隐私政策 | 广告服务 | 网站地图<br>©1997-2009 网易公司（本地演示页）'
    })
  });
})();
