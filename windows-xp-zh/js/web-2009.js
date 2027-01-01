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
  const HAI = {"left": [["娱乐休闲", [["音乐", "视频", "游戏", "电影"], ["新闻", "小说", "军事", "图片"], ["动漫", "星座", "体育", "NBA"], ["交友", "明星", "社区", "搞笑"]]], ["生活服务", [["天气", "彩票", "查询", "手机"], ["股票", "基金", "银行", "移动"], ["房产", "菜谱", "汽车", "地图"], ["健康", "两性", "女性", "时尚"], ["儿童", "电视", "旅游", "购物"], ["大学", "招聘", "宠物", "保险"]]], ["地方网站", [["北京", "上海", "广东", "湖北"], ["山东", "广西", "湖南", "四川"], ["江北", "河南", "河北", "山西"], ["浙江", "辽宁", "安徽", "福建"], ["陕西", "黑龙江", "更多»"]]], ["电脑网络", [["软件", "邮箱", "空间", "杀毒"], ["网游", "硬件", "桌面", "聊天"]]], ["其他", [["摄影", "英语", "考试", "教学"], ["曲艺", "琴棋", "行业", "国外"], ["法律", "政府", "公益"]]]], "famous": [["百　度", "新　浪", "腾　讯", "搜　狐", "网　易", "谷　歌"], ["凤凰网", "央视网", "新华网", "人民网", "中国移动", "中国政府网"], ["校内网", "开心网", "湖南卫视", "汽车之家", "赶集网", "太平洋电脑网"], ["中华英才网", "东方财富", "中彩网", "瑞星杀毒", "智联招聘", "携程旅行网"], ["百度有啊", "百姓网", "360安全卫士", "淘宝网", "51个人空间", "工商银行"], ["永恒之塔", "天龙八部", "中关村在线", "安居客房产网", "太平洋汽车网", "去哪儿网"]], "famousRed": [["京东网上商城", "r"], ["乐淘族鞋城", "r"], ["前程无忧招聘网", "g"], ["卓越网上购物", "g"], ["当当网上购物", "r"], ["世纪佳缘交友", "r"]], "ads": [["去哪儿机票", "b"], ["艺龙旅行网", ""], ["到到旅游网", ""], ["兰蔻商城", ""], ["好乐买鞋城", ""], ["剑仙", "g"], ["No5化妆品", ""], ["E家网商城", ""], ["酷讯飞机票", ""]], "cats": [["小说", ["起点", "小说阅读网", "潇湘书院", ["红袖添香", "r"], "逐浪小说网", "新浪读书", "言情小说吧"]], ["游戏", [["17173", "b"], ["小游戏", "b"], "天龙八部", "7k7k游戏", "魔域", "征途", "问道", "成吉思汗"]], ["新闻", ["新浪新闻", "搜狐新闻", "新华网", "联合早报", ["路透中文网", "g"], "中国网", "腾讯新闻"]], ["军事", ["中华网军事", "新浪军事", "网易军事", "铁血网", "凤凰网军事", "国防部"]], ["音乐", ["QQ163音乐网", "一听音乐", "爱听音乐", "可可西音乐", "百度MP3", "酷我音乐盒"]], ["邮箱", ["163邮箱", "雅虎邮箱", "126邮箱", "新浪邮箱", "QQ邮箱", "Hotmail", "139邮箱"]], ["视频", ["优酷网", "土豆网", "新浪视频", "酷6网", "迅雷看看", "风行影视", "56网"]], ["网游", ["4399游戏", "三国风云", "武侠风云", ["帝国争霸", "r"], "91玩游戏", "摩尔庄园", "265G游戏"]], ["软件", ["天空软件", "华军软件", "非凡软件", "中关村下载", "太平洋下载", "新浪下载"]], ["社区", ["百度贴吧", "天涯社区", "QQ校友", "猫扑大杂烩", "ChinaRen", "开心网"]], ["财经", ["东方财富", "FT中文网", "金融界", "华尔街日报", "新浪财经", "腾讯财经"]], ["交友", ["世纪佳缘", "珍爱婚恋网", "嫁我网", ["360圈交友", "r"], "9158交友", "爱情公寓", "百合网"]], ["硬件", ["太平洋电脑网", "中关村在线", "泡泡网", "IT168网", "电脑之家", "天极网"]], ["空间", ["QQ空间", "网易博客", "新浪博客", ["51博客", "g"], "百度空间", "搜狐博客"]], ["银行", ["工商银行", "招商银行", "农业银行", "建设银行", "中国银行", "交通银行"]], ["体育", ["新浪体育", "搜狐体育", "网易体育", "腾讯体育", "NBA中文网", "鲨威体坛"]], ["购物", ["当当网", ["红孩子商城", "r"], "京东商城", "逛街网", "鲜花礼品网", "卓越网", "百度有啊"]], ["手机", ["新浪手机", "手机世界", "泡泡手机", "ZOL手机", "太平洋手机", "手机之家", "中国移动"]], ["招聘", ["中华英才网", "前程无忧", "智联招聘", "中国人才热线", "上海第一招聘", "528招聘网"]], ["汽车", ["太平洋汽车", "新浪汽车", "汽车之家", ["易车网", "g"], "车168网", "网上车市", "爱卡汽车网"]], ["酷站", ["Qunar机票", ["新浪河南站", "g"], "互动百科", "女人志", "千寻服饰", "爱美网", "壹基金"]], ["生活", ["58同城生活", "我爱打折网", "瑞丽", "搜房网", "百姓网", "安居客", "太平洋亲子网"]]], "tools": [["实用查询", ["快递", "手机号码", "天气预报", "身份证", "航班", "列车时刻", "在线翻译", "万年历", "IP地址", "繁体字", "股票", "基金净值", "公交"]], ["常用软件", ["迅雷", "暴风影音", "QQ", "WinRAR", "360卫士", "搜狗拼音", "千千静听", "大智慧", "飞信", "酷我", "驱动精灵", "PPS", "MSN", "UUSee"]], ["游戏专区", ["魔兽世界", "DNF", "梦幻西游", "奥比岛", "牧场ONWEB", "2144游戏", "商业大亨", "蜀门", "穿越火线", "赛尔号", ["口袋精灵2", "r"], "游戏中国", "5173", "连连看", "qq炫舞", "冒险岛", "跑跑卡丁车", "qq飞车", "诛仙", "开心农场", "彩虹岛", "武林外传", "神鬼传奇", "反恐精英ol", "街头篮球", "丝路英雄", "英雄之城"]]]};
  const haiUrl = name => ({'百度': 'www.baidu.com', '新浪': 'www.sima.com.cn', '网易': 'www.163.com',
    '百度贴吧': 'tieba.baidu.com', '天涯社区': 'www.tianya.cn', 'QQ空间': 'user.qzone.qq.com/836198725'}[name]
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
        <div class="hai-ad hai-ad1"><b>joyo 卓越</b><i>amazon.cn</i><strong>卓越亚马逊<br>天天低价</strong></div>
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
      <div class="baidu-km">${L('user.qzone.qq.com/836198725', '空间')}&nbsp;&nbsp;${L('www.hao123.com', 'hao123')}&nbsp;|&nbsp;${L('www.baidu.com', '更多>>')}</div>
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
      let results = XP.searchWeb(baiduQuery);
      // 搜索结果条目库：一条一条单独写的条目（标题/摘要/网址/日期），
      // 按组标关键词；搜索时按词打分捞条目拼结果页，每页10条
      const R = (title, url, description, date, id) =>
        ({id: id || 'baidu', title, url, description, date});
      const SETS = [
        ['张梦雨 贾妮 淮明中学 同学', [
          R('淮明中学高二女生张梦雨被发现在废弃民房_新闻中心_新浪网', 'news.sima.com.cn/s/2009-08-24/082410261835.shtml', '江北省淮明市16岁女生张梦雨8月8日左右离家后失联，8月23日被发现在城郊一处废弃民房内，已经死亡。死者生前就读于淮明中学高二年级，警方初步排除他杀。', '2009-8-24', 'sina-news-2'),
          R('淮明中学高二女生贾妮投湖身亡 身份已确认_新闻中心_新浪网', 'news.sima.com.cn/s/2009-09-13/091309424716.shtml', '江北省淮明市16岁女生贾妮被发现死于明镜湖中，疑似8月21日前后投湖轻生，9月12日晚被发现。死者生前就读于淮明中学高二年级，身份已经家属确认。', '2009-9-13', 'sina-news-3'),
          R('淮明市中学生美术作品展获奖名单公布', 'www.hmzx.net/news/20090530.htm', '淮明市中学生美术作品展评选结果揭晓，淮明中学贾妮、张梦雨等同学的作品分获一、二等奖。颁奖仪式于5月30日在市青少年宫举行。', '2009-5-30'),
          R('淮明中学高二(5)班班级主页', 'www.hmzx.net/class/gao2-5.htm', '高二(5)班班级主页：班级公告、活动照片、同学留言。班主任寄语：好好学习，天天向上。', '2009-9-6'),
          R('张梦雨_百度百科', 'baike.baidu.com/view/2903114.htm', '张梦雨，歌手，代表作品有《》等。1990年出生于……（消歧义页：本词条介绍的是歌手张梦雨）', '2009-7-19'),
          R('贾妮的QQ空间', 'user.qzone.qq.com/4xxxxxxx', '贾妮的个人空间：日志、相册、留言板。最近访客……', '2009-8-2'),
          R('淮明中学吧_百度贴吧', 'tieba.baidu.com/f?kw=淮明中学', '淮明中学吧，淮明学子的网上家园。在校生、校友都来发帖吧！', '2009-9-12'),
          R('淮明市教育局关于加强学生心理健康教育的通知', 'www.hmedu.gov.cn/2009/0910.htm', '各县区教育局、市直各学校：近期我市接连发生学生意外事件，现就进一步加强学生心理健康教育工作通知如下……', '2009-9-10'),
          R('明镜湖边发现女尸 警方呼吁知情者提供线索', 'www.hmnews.com.cn/2009/0913.htm', '9月12日晚，明镜湖边发现一具女尸，身份已经确认。警方呼吁8月下旬在湖边活动过的市民提供线索。', '2009-9-13'),
          R('江北省淮明中学', 'www.hmzx.net', '江北省淮明中学官方网站。学校新闻、招生信息、教学科研、校园文化、校友之窗。', '2009-9-10'),
        ]],
        ['1980 压缩包 zip 日期', [
          R('为什么压缩包里的文件日期是1980年1月1日？_百度知道', 'zhidao.baidu.com/question/102938475.html', '最佳答案：ZIP格式记录文件时间用的是DOS日期格式，最早只能表示到1980年1月1日。打包的时候如果文件没有时间信息，就会显示这个默认日期，不代表文件真的是那一年做的。', '2009-3-14'),
          R('1980年1月1日是星期几_百度知道', 'zhidao.baidu.com/question/88412036.html', '1980年1月1日是星期二。', '2008-11-2'),
          R('1980年1月1日_百度百科', 'baike.baidu.com/view/19800101.htm', '1980年1月1日，星期二。这一天……', '2009-6-21'),
          R('ZIP文件格式详解 DOS日期与时间字段', 'blog.sina.com.cn/s/blog_4a2b3c4d0100.html', 'ZIP本地文件头里的时间字段沿用DOS格式，年份从1980年起算，7位表示，所以1980年1月1日0点就是这个格式能表示的最早时间。', '2008-8-19'),
          R('WinRAR压缩包文件时间显示1980年是怎么回事', 'bbs.pcbeta.com/thread-412098-1-1.html', '楼主：下载的压缩包解压出来文件日期全是1980-01-01，是不是病毒啊？回复：不是，源文件没带时间信息就这样。', '2009-5-7'),
          R('1980年大事记', 'www.people.com.cn/GB/historic/1980.htm', '1980年1月1日……', '2004-1-5'),
          R('文件修改日期变成1980年1月1日怎么恢复', 'zhidao.baidu.com/question/110293847.html', '最佳答案：一般是压缩或拷贝的时候时间信息丢了，内容没事，改不回来了。', '2009-8-30'),
          R('DOS日期格式_百度百科', 'baike.baidu.com/view/2918473.htm', 'DOS日期格式以1980年1月1日为起点，用16位表示年月日……', '2009-4-11'),
          R('1980年1月1日出生的人今年多大', 'zhidao.baidu.com/question/92384756.html', '2009年的话29岁。', '2009-1-18'),
          R('为什么很多电子产品默认日期是1980年', 'zhidao.baidu.com/question/120384756.html', '最佳答案：早期系统时钟的起点就设在1980年，没电了或者没设置就回到这个日期。', '2009-9-2'),
        ]],
        ['自杀 江北 淮明 新闻', [
          R('江北一月内发生7起自杀事件 专家呼吁关注心理健康', 'news.sima.com.cn/s/2009-09-14/091402938475.shtml', '记者统计发现，8月中旬以来江北省已发生7起自杀事件，其中淮明市3起。心理专家提醒，青少年出现情绪异常应及时疏导。', '2009-9-14'),
          R('淮明中学高二女生贾妮投湖身亡 身份已确认_新闻中心_新浪网', 'news.sima.com.cn/s/2009-09-13/091309424716.shtml', '江北省淮明市16岁女生贾妮被发现死于明镜湖中，疑似8月21日前后投湖轻生，9月12日晚被发现。身份已经家属确认。', '2009-9-13', 'sina-news-3'),
          R('淮明中学高二女生张梦雨被发现在废弃民房_新闻中心_新浪网', 'news.sima.com.cn/s/2009-08-24/082410261835.shtml', '江北省淮明市16岁女生张梦雨8月8日左右离家后失联，8月23日被发现在城郊一处废弃民房内，已经死亡。警方初步排除他杀。', '2009-8-24', 'sina-news-2'),
          R('江北某高校一研究生坠楼身亡 警方排除他杀', 'www.jbnews.com.cn/2009/0905.htm', '9月4日晚，江北某高校一名研二学生从宿舍楼坠亡。据同学反映，该生近期情绪低落，事发前曾与家人通过电话。', '2009-9-5'),
          R('淮明一对母女家中身亡 警方介入调查', 'www.hmnews.com.cn/2009/0831.htm', '8月30日，淮明市一小区内一对母女被发现在家中身亡。邻居称女儿上个月刚出事，母亲一直走不出来。', '2009-8-31'),
          R('江北男子在妻子去世后一个月自缢身亡', 'news.sima.com.cn/s/2009-09-08/090811293847.shtml', '江北省某县一名男子在妻子意外去世一个月后自缢身亡，留下遗书称“活着没意思”。', '2009-9-8'),
          R('全国自杀率呈下降趋势 青少年心理问题引关注', 'www.people.com.cn/GB/10293847.html', '卫生部数据显示我国自杀率逐年下降，但青少年心理健康问题仍需重视，学校应配备心理咨询教师。', '2009-9-10'),
          R('江北省心理危机干预热线开通', 'www.jbnews.com.cn/2009/0912.htm', '江北省心理危机干预热线正式开通，24小时免费接听，为有心理困扰的市民提供帮助。', '2009-9-12'),
          R('淮明市教育局关于加强学生心理健康教育的通知', 'www.hmedu.gov.cn/2009/0910.htm', '各县区教育局、市直各学校：近期我市接连发生学生意外事件，现就进一步加强学生心理健康教育工作通知如下……', '2009-9-10'),
          R('自杀_百度百科', 'baike.baidu.com/view/103847.htm', '自杀是指个体蓄意或自愿采取各种手段结束自己生命的行为……如有轻生念头，请拨打心理危机干预热线。', '2009-9-1'),
        ]],
        ['日全食 日食 2009年7月22日', [
          R('2009年7月22日日全食_百度百科', 'baike.baidu.com/view/1729384.htm', '2009年7月22日发生日全食，全食带经过印度、尼泊尔、不丹、孟加拉国、缅甸、中国、日本等地，是21世纪持续时间最长的一次日全食。', '2009-7-23'),
          R('五百年一遇日全食7月22日上演 我国多地可观测', 'news.sima.com.cn/c/2009-07-20/072010293847.shtml', '7月22日上午，500年一遇的日全食将在我国长江流域上演，上海、杭州、武汉、成都等地可观测到全食。', '2009-7-20'),
          R('日全食观测地图：哪些城市能看到全食', 'tech.sima.com.cn/d/2009-07-15/071510293847.shtml', '本次全食带宽约250公里，经过我国西藏、云南、四川、重庆、湖北、湖南、江西、安徽、江北、浙江、上海等地。', '2009-7-15'),
          R('日本南部岛屿观测到日全食 持续6分多钟', 'news.sima.com.cn/w/2009-07-22/072210293847.shtml', '7月22日，日本鹿儿岛县奄美大岛等地观测到日全食，天空完全变暗持续数分钟，大批游客专程前往观看。', '2009-7-22'),
          R('日全食期间天色骤暗 动物出现异常行为', 'news.sima.com.cn/s/2009-07-23/072310293847.shtml', '日全食期间多地天色骤暗，动物园里的动物出现回巢、鸣叫等异常行为，专家称属正常反应。', '2009-7-23'),
          R('古代人怎么看日食 天狗吃日传说', 'baike.baidu.com/view/1038475.htm', '古人认为日食是天狗把太阳吃了，要敲锣打鼓把天狗吓走。各地都有关于日食的传说和记载。', '2009-6-30'),
          R('日食_百度百科', 'baike.baidu.com/view/10384.htm', '日食是月球运动到太阳和地球中间，三者正好成一条直线时，月球挡住太阳射向地球的光……', '2009-8-14'),
          R('2009日全食照片精选 网友实拍', 'tieba.baidu.com/f?kz=612938475', '大家把拍到的日全食照片都发上来吧！上海的已经全黑了，太震撼了！', '2009-7-22'),
          R('日全食会不会对人体有害_百度知道', 'zhidao.baidu.com/question/109384756.html', '最佳答案：不会，只要不直视太阳就行，要用专门的观测眼镜。', '2009-7-18'),
          R('下一次日全食是什么时候', 'zhidao.baidu.com/question/112938475.html', '我国下一次能看到日全食要等到2034年了。', '2009-7-25'),
        ]],
        ['精神病院 行为异常 家人', [
          R('家人突然行为异常 是不是精神出问题了_百度知道', 'zhidao.baidu.com/question/112847563.html', '最佳答案：先去医院精神科检查一下，排除器质性问题。家人多陪陪，不要刺激他。', '2009-9-6'),
          R('我妈自从我爸去世后整个人都变了 求助', 'tieba.baidu.com/f?kz=623847561', '我爸上个月走了，我妈一开始哭得不行，这几天突然跟没事人一样，还总说我爸没走，半夜对着空气说话。我该怎么办……', '2009-9-9'),
          R('精神病院探视时间规定', 'www.jbjsby.com/tanshi.htm', '探视时间：每周三、周日下午2:00-4:00。探视人员需携带身份证登记。', '2009-4-2'),
          R('家人有精神病史 会遗传吗_百度知道', 'zhidao.baidu.com/question/102847563.html', '最佳答案：有一定遗传倾向，但不是必然的，环境因素也很重要。', '2009-5-21'),
          R('江北省精神卫生中心', 'www.jbjsby.com', '江北省精神卫生中心是集医疗、教学、科研为一体的三级甲等精神专科医院。', '2009-8-17'),
          R('把家人送进精神病院需要什么手续', 'zhidao.baidu.com/question/108475632.html', '最佳答案：需要直系亲属签字，医院评估后收治。', '2009-7-30'),
          R('亲人去世后出现幻觉是正常的吗', 'zhidao.baidu.com/question/113847562.html', '最佳答案：丧亲后短期出现幻听幻视在心理学上叫哀伤反应，多数会慢慢好转，严重的话要看医生。', '2009-9-11'),
          R('精神分裂症早期症状有哪些', 'baike.baidu.com/view/1038476.htm', '精神分裂症早期可表现为性格改变、行为异常、幻听、多疑等……', '2009-6-15'),
          R('我弟弟最近总说有人跟着他 怎么办', 'tieba.baidu.com/f?kz=618475632', '我弟弟今年高三，最近总说放学有人跟着他，家里人去接他他又说不用。成绩也掉得厉害，是不是压力太大了……', '2009-9-3'),
          R('心理咨询和精神科有什么区别', 'zhidao.baidu.com/question/104756382.html', '最佳答案：精神科是医生，能开药；心理咨询不能开药，主要是谈话疏导。', '2009-3-27'),
        ]],
        ['淮明中学 江北 淮明 学校', [
          {id: 'baidu', title: '江北省淮明中学', url: 'www.hmzx.net',
           description: '江北省淮明中学官方网站。学校新闻、招生信息、教学科研、校园文化、校友之窗。地址：江北省淮明市清江区淮明北路。',
           date: '2009-9-10'},
          {id: 'baidu', title: '江北省淮明中学_百度百科', url: 'baike.baidu.com/view/1846327.htm',
           description: '江北省淮明中学创建于1902年，位于江北省淮明市，是江北省首批四星级高中。学校占地300余亩，在校学生5000余人，教职工400余人。',
           date: '2009-8-27'},
          {id: 'baidu', title: '淮明中学吧_百度贴吧', url: 'tieba.baidu.com/f?kw=淮明中学',
           description: '淮明中学吧，淮明学子的网上家园。在校生、校友都来发帖吧！吧主招募中，欢迎大家踊跃报名。',
           date: '2009-9-12'},
          {id: 'baidu', title: '淮明中学2009年高考再创佳绩 本一达线人数创新高', url: 'www.hmzx.net/news/20090625.htm',
           description: '2009年高考成绩揭晓，我校本一达线人数再创历史新高，多名同学被清华大学、北京大学录取，谨向全校师生报喜。',
           date: '2009-6-25'},
          {id: 'baidu', title: '淮明中学2009年高一新生招生简章', url: 'www.hmzx.net/zhaosheng/2009.htm',
           description: '2009年我校计划招收高一新生1200人，其中统招生、指标生、择校生比例按市教育局文件执行，欢迎广大考生报考。',
           date: '2009-5-18'},
          {id: 'baidu', title: '淮明中学举行2009年秋季开学典礼', url: 'www.hmzx.net/news/20090901.htm',
           description: '9月1日上午，我校隆重举行2009年秋季开学典礼。校长寄语高三学子：珍惜时间，冲刺高考，为母校争光。',
           date: '2009-9-1'},
          {id: 'baidu', title: '江北省淮明中学2009年公开招聘教师公告', url: 'www.hmrs.gov.cn/2009/0320.htm',
           description: '因教学需要，淮明中学面向社会公开招聘语文、数学、英语教师若干名，要求本科及以上学历，有教师资格证。',
           date: '2009-3-20'},
          {id: 'baidu', title: '淮明中学地址电话_淮明地图', url: 'map.baidu.com/淮明/淮明中学',
           description: '江北省淮明中学地址：淮明市清江区淮明北路62号。电话：0xxx-8xxxxxx。公交：1路、12路、22路淮明中学站下车即到。',
           date: '2009-7-14'}
        ]],
        ['淮明 明镜湖 湖 尸体 警方 失踪', [
          R('明镜湖风景区介绍_淮明旅游网', 'www.hmtour.com/mingjinghu.htm', '明镜湖位于淮明市南郊，水面开阔，湖边有垂柳和凉亭，是市民周末游玩的好去处。门票免费。', '2009-6-18'),
          R('淮明市明镜湖水质监测结果公布', 'www.hmepb.gov.cn/2009/0702.htm', '市环保局公布二季度明镜湖水质监测结果，各项指标均达到地表水三类标准。', '2009-7-2'),
          R('明镜湖边发现女尸 警方呼吁知情者提供线索', 'www.hmnews.com.cn/2009/0913.htm', '9月12日晚，明镜湖边发现一具女尸，身份已经确认。警方呼吁8月下旬在湖边活动过的市民提供线索。', '2009-9-13'),
          R('淮明一少女失踪多日 家人悬赏寻人', 'www.hmnews.com.cn/2009/0818.htm', '淮明中学高二女生张梦雨8月8日离家后失联，家人多方寻找无果，悬赏征集线索。', '2009-8-18'),
          R('失踪人口报案需要等24小时吗_百度知道', 'zhidao.baidu.com/question/114756382.html', '最佳答案：不用等24小时，公安机关接到失踪报案应当立即受理。未成年人失踪更要马上报警。', '2009-8-25'),
          R('淮明市公安局发布暑期安全提醒', 'www.hmga.gov.cn/2009/0715.htm', '暑期来临，市公安局提醒广大学生注意游泳安全，不要到无安全设施的水域游泳。', '2009-7-15'),
          R('投湖轻生被救起 淮明一男子因家庭矛盾想不开', 'www.hmnews.com.cn/2009/0527.htm', '5月26日晚，一名男子在明镜湖边投湖轻生，被巡逻民警救起。据了解该男子因家庭矛盾一时想不开。', '2009-5-27'),
          R('法医怎么推定死亡时间_百度知道', 'zhidao.baidu.com/question/104756381.html', '最佳答案：主要看尸僵、尸斑、角膜混浊程度和胃内容物消化情况，时间越久误差越大。', '2009-9-8'),
          R('淮明中学高二女生贾妮投湖身亡 身份已确认_新闻中心_新浪网', 'news.sima.com.cn/s/2009-09-13/091309424716.shtml', '江北省淮明市16岁女生贾妮被发现死于明镜湖中，疑似8月21日前后投湖轻生，9月12日晚被发现。身份已经家属确认。', '2009-9-13', 'sina-news-3'),
          R('淮明市地图_百度地图', 'map.baidu.com/淮明', '淮明市地图，公交线路查询，周边搜索。', '2009-9-1'),
        ]],
        ['绘画 美术 获奖 比赛 奖状', [
          R('淮明市中学生美术作品展获奖名单公布', 'www.hmzx.net/news/20090530.htm', '淮明市中学生美术作品展评选结果揭晓，淮明中学贾妮、张梦雨等同学的作品分获一、二等奖。颁奖仪式于5月30日在市青少年宫举行。', '2009-5-30'),
          R('淮明中学美术特长生招生简章', 'www.hmzx.net/zhaosheng/art2009.htm', '我校2009年招收美术特长生30名，专业考试科目为素描、色彩。', '2009-3-12'),
          R('素描入门教程 零基础学画画', 'www.huahua.com/rumen.htm', '素描是绘画的基础，从排线、透视开始练起，每天坚持半小时。', '2009-7-20'),
          R('全国青少年书画大赛征稿启事', 'www.qsnsh.com/2009/zhenggao.htm', '第十届全国青少年书画大赛开始征稿，截稿日期10月31日，获奖作品将在北京展出。', '2009-8-5'),
          R('贾妮的QQ空间', 'user.qzone.qq.com/4xxxxxxx', '贾妮的个人空间：日志、相册、留言板。最近访客……', '2009-8-2'),
        ]],
        ['服务器 压缩包 密码 rar zip 解压', [
          R('WinRAR怎么给压缩包加密码_百度知道', 'zhidao.baidu.com/question/104756380.html', '最佳答案：右键文件添加到压缩文件，在高级选项卡里设置密码。记得勾选加密文件名。', '2009-6-14'),
          R('rar密码忘了怎么办 能破解吗', 'zhidao.baidu.com/question/114756380.html', '最佳答案：rar加密很强，密码忘了基本解不开，只能慢慢试自己常用的密码组合。', '2009-9-4'),
          R('服务器是什么东西_百度知道', 'zhidao.baidu.com/question/94756382.html', '最佳答案：简单说就是一台一直开着的电脑，别人可以连上去存文件、放网站。', '2009-4-19'),
          R('怎么把文件传到服务器上 ftp教程', 'blog.sina.com.cn/s/blog_5a2b3c4d0100.html', '用FTP软件填上服务器地址、账号、密码，连接后把文件拖过去就行。', '2009-7-11'),
          R('zip和rar有什么区别', 'zhidao.baidu.com/question/104756379.html', '最佳答案：rar压缩率更高一点，zip通用性好，Windows自带就能打开zip。', '2009-5-23'),
          R('default.rar是什么文件', 'zhidao.baidu.com/question/114756379.html', '最佳答案：就是个普通的rar压缩包，名字叫default而已，看内容要解压。', '2009-9-10'),
        ]],
        ['东京 日本 留学生 自杀 新闻', [
          R('日本自杀人数连续11年超过3万人', 'news.sima.com.cn/w/2009-06-18/061810293847.shtml', '日本警察厅公布，2008年日本自杀人数为32249人，连续11年超过3万人，经济不景气是主要原因。', '2009-6-18'),
          R('东京电车人身事故频发 乘客苦不堪言', 'news.sima.com.cn/w/2009-08-29/082910293847.shtml', '东京圈电车人身事故今年明显增多，JR东日本表示将加装站台门。', '2009-8-29'),
          R('在日本留学一个月要花多少钱_百度知道', 'zhidao.baidu.com/question/104756378.html', '最佳答案：东京的话房租加生活费一个月10万日元左右，打工能补贴一部分。', '2009-7-26'),
          R('日本留学生论坛 新生答疑汇总', 'bbs.ribenliuxue.com/thread-102938.html', '刚到日本的新生看这里：办外国人登录证、国民健康保险、手机签约全攻略。', '2009-9-7'),
          R('东京租房攻略 留学生必看', 'www.dongjingzufang.com/gonglue.htm', '东京租房要付礼金押金，留学生一般住学校宿舍或者合租。', '2009-8-21'),
        ]],
        ['论坛 贴吧 求助 家人 异常 幻听 失眠 做梦', [
          R('我妈自从我爸去世后整个人都变了 求助', 'tieba.baidu.com/f?kz=623847561', '我爸上个月走了，我妈一开始哭得不行，这几天突然跟没事人一样，还总说我爸没走，半夜对着空气说话。我该怎么办……', '2009-9-9'),
          R('最近总是做同一个梦 是怎么回事', 'zhidao.baidu.com/question/114756378.html', '最佳答案：压力大或者心里有事就会反复做梦，放松心情，睡前别想太多。', '2009-9-5'),
          R('失眠好几天了 怎么办', 'zhidao.baidu.com/question/104756377.html', '最佳答案：白天多运动，晚上别喝茶和咖啡，实在不行去医院看看。', '2009-8-30'),
          R('总觉得有人在看我 是不是心理问题', 'tieba.baidu.com/f?kz=618475631', '最近在宿舍总觉得有人盯着我，回头又没人。室友说我想多了，可是那种感觉特别真实。', '2009-9-6'),
          R('幻听是怎么回事_百度知道', 'zhidao.baidu.com/question/104756376.html', '最佳答案：幻听是精神症状的一种，压力大、睡不好也可能出现，持续的话要去医院检查。', '2009-7-14'),
          R('亲人去世后出现幻觉是正常的吗', 'zhidao.baidu.com/question/113847562.html', '最佳答案：丧亲后短期出现幻听幻视在心理学上叫哀伤反应，多数会慢慢好转，严重的话要看医生。', '2009-9-11'),
          R('我弟弟最近总说有人跟着他 怎么办', 'tieba.baidu.com/f?kz=618475632', '我弟弟今年高三，最近总说放学有人跟着他，家里人去接他他又说不用。成绩也掉得厉害，是不是压力太大了……', '2009-9-3'),
          R('镜子里的人和我动作不一样 是我眼花吗', 'tieba.baidu.com/f?kz=624756382', '昨晚洗脸照镜子，总觉得镜子里的人比我慢半拍。可能是太累了，发出来问问有没有人也这样。', '2009-9-12'),
        ]],
        ['古籍 传说 日食 古代 记载 志怪', [
          R('古代日食记载 中国最早的日食记录', 'baike.baidu.com/view/1038477.htm', '我国是世界上最早记录日食的国家之一，甲骨文中就有日食记载。古人认为日食是上天示警。', '2009-7-19'),
          R('天狗吃日传说各地版本', 'www.minjianchuanshuo.com/tiangou.htm', '天狗吃日的传说在各地都有流传，人们敲锣打鼓、放鞭炮，想把天狗吓跑，把太阳救回来。', '2008-12-3'),
          R('搜神记原文及译文', 'www.gushiwen.org/soushenji.htm', '《搜神记》是东晋干宝所著志怪小说集，记载了许多神仙鬼怪故事。', '2009-5-16'),
          R('古代瘟疫记载 明末大疫', 'baike.baidu.com/view/1038478.htm', '明末崇祯年间华北发生大瘟疫，死者无数，史书记载“人鬼错杂，日暮人不敢行”。', '2009-8-8'),
          R('日本古代传说 百物语', 'baike.baidu.com/view/1038479.htm', '百物语是日本江户时代的怪谈游戏，点一百根蜡烛轮流讲鬼故事，讲完一个吹灭一根。', '2009-6-27'),
          R('山海经里的怪物图鉴', 'tieba.baidu.com/f?kz=512938475', '整理一下山海经里记载的异兽，配图，有兴趣的进来看看。', '2009-4-15'),
        ]],
        ['高二 高考 学习 压力 心理 咨询', [
          R('高二学习压力大怎么办_百度知道', 'zhidao.baidu.com/question/104756375.html', '最佳答案：高二是分水岭，制定计划，一步一步来，别和别人比。', '2009-9-8'),
          R('淮明中学高二(5)班班级主页', 'www.hmzx.net/class/gao2-5.htm', '高二(5)班班级主页：班级公告、活动照片、同学留言。班主任寄语：好好学习，天天向上。', '2009-9-6'),
          R('青少年心理咨询热线', 'www.xinli123.com/hotline.htm', '全国青少年心理咨询热线，免费保密，有心事可以打来聊聊。', '2009-8-19'),
          R('抑郁症的症状有哪些', 'baike.baidu.com/view/1038480.htm', '抑郁症主要表现为情绪低落、兴趣减退、精力不足，持续两周以上应就医。', '2009-7-29'),
          R('淮明中学2009年高考再创佳绩 本一达线人数创新高', 'www.hmzx.net/news/20090625.htm', '2009年高考成绩揭晓，我校本一达线人数再创历史新高，多名同学被清华大学、北京大学录取。', '2009-6-25'),
        ]],
        ['天气 菜谱 歌词 小说 游戏 日常', [
          R('淮明天气预报一周', 'www.weather.com.cn/html/weather/101190801.shtml', '淮明未来一周天气预报：多云转晴，气温18到27度。', '2009-9-14'),
          R('红烧肉的家常做法', 'www.meishij.net/zuofa/hongshaorou.htm', '五花肉切块焯水，炒糖色，加生抽老抽料酒，小火慢炖四十分钟。', '2009-8-16'),
          R('青花瓷歌词 周杰伦', 'music.baidu.com/song/青花瓷', '素胚勾勒出青花笔锋浓转淡，瓶身描绘的牡丹一如你初妆……', '2009-7-8'),
          R('斗破苍穹最新章节', 'www.qidian.com/Book/1209977.aspx', '斗破苍穹最新章节更新，萧炎……', '2009-9-13'),
          R('植物大战僵尸攻略 全关卡', 'games.sima.com.cn/pvz/gonglue.htm', '植物大战僵尸全关卡攻略，僵尸博士怎么打，坚果墙放哪排。', '2009-8-27'),
          R('QQ空间装扮免费代码', 'www.qzone8.com/zhuangban.htm', '最新QQ空间免费装扮代码，复制粘贴就能用，黄钻免费。', '2009-9-11'),
        ]],
      ];
      // 条目库打分：标题命中最重，摘要次之，组标签最轻；同网址去重
      const seen = new Set(), entries = [];
      for (const [tags, list] of SETS) for (const e of list) {
        if (seen.has(e.url)) continue;
        seen.add(e.url); entries.push({...e, tags});
      }
      const words = baiduQuery.split(/\s+/).filter(Boolean);
      const scored = entries.map(e => {
        let score = 0;
        for (const w of words) {
          if (e.title.includes(w)) score += 10;
          if (e.description.includes(w)) score += 4;
          if (e.tags.includes(w)) score += 2;
        }
        return {e, score};
      }).filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score || String(b.e.date).localeCompare(String(a.e.date)));
      if (scored.length) results = scored.slice(0, 10).map(x => x.e);

      return `<div class="w09"><div class="wrap">
        <div class="tieba-head">
          <button type="button" class="lnk" data-url="www.baidu.com" style="text-decoration:none"><span class="baidu-logo">${baidnLogo(130)}</span></button>
          <form class="baidu-form" style="justify-content:flex-start"><input type="text" name="q" value="${esc(baiduQuery)}" style="width:340px">
          <button class="btn09" type="submit">百度一下</button></form>
        </div>
        <p class="gray">百度为您找到相关结果约 ${results.length} 个（本地演示）</p>
        ${results.length ? results.map(p => `<div class="bd-result">
          <button type="button" class="lnk" data-page="${p.id}">${esc(p.title)}</button>
          <p>${esc(p.description)}</p><span class="u">${esc(p.url)}</span> <span class="gray">- 百度快照${p.date ? ' - ' + esc(p.date) : ''}</span></div>`).join('')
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
  let tiebaBarName = '日剧';
  // 2009 年初贴吧首页（用户截图复刻）：页眉导航+搜索单选
  const tiebaHead = `<div class="tb09-head">
      <button type="button" class="lnk tb09-logo" data-url="tieba.baidu.com"><img class="baidn-logo" src="assets/tieba-logo.png" alt="Baidn 贴吧" style="width:148px"></button>
      <div class="tb09-headmain">
        <div class="tb09-nav">${['新闻', '网页', '贴吧', '知道', 'MP3', '图片', '视频', '空间'].map(n =>
          n === '贴吧' ? `<b>${n}</b>` : L(n === '空间' ? 'user.qzone.qq.com/836198725' : 'www.baidu.com', n)).join('')}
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
    ['江北卫视', '谁是江北卫视09年跨年演唱会人气王？']];
  const tiebaDir09 = [
    [['明星人物', ['内地明星', '港台明星', '网络红人']], ['影视', ['电影', '内地电视剧', '韩剧', '日剧']]],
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
  // 地址带吧名（tieba.baidu.com/日剧、/bar?kw=动漫）时由 IE navigate 调用
  XP.tiebaSetBar = name => { tiebaBarName = String(name || '').replace(/吧$/, '') || '日剧'; };
  const barBtn = name => `<button type="button" class="lnk" data-bar="${esc(name)}">${esc(name)}吧</button>`;
  const tiebaFoot = `<div class="tb09-foot">文明办网举报电话：${L('tieba.baidu.com', '010-82621188-6322')}　举报邮箱：webmaster@baidu.com<br>
      ©2009 Baidu ${L('www.baidu.com', '使用百度前必读')} ${L('tieba.baidu.com', '贴吧协议')}</div>`;
  function tiebaHandle(event, api) {
    if (event.type === 'click') {
      const tab = event.target.closest('[data-tb-tab]');
      if (tab) {
        tbBarState.tab = tab.dataset.tbTab;
        tab.closest('.tbbar-tabs').querySelectorAll('.tbbar-tab')
          .forEach(b => b.classList.toggle('on', b === tab));
        return;
      }
      const pg = event.target.closest('[data-tb-page]');
      if (pg) {
        const v = pg.dataset.tbPage;
        tbBarState.page = v === 'next' ? Math.min(10, tbBarState.page + 1)
          : v === 'last' ? 10 : Number(v);
        pg.closest('.tbbar-pages').querySelectorAll('[data-tb-page]').forEach(b =>
          b.classList.toggle('on', Number(b.dataset.tbPage) === tbBarState.page));
        return;
      }
      if (event.target.closest('[data-tb-newpost]')) {
        const input = event.target.closest('.tbbar').querySelector('.tbbar-post-title');
        input.scrollIntoView({block: 'center'}); input.focus(); return;
      }
      const th = event.target.closest('[data-tb-thread]');
      if (th) {
        const kz = tbOpenThread(th.dataset.bar || tiebaBarName || '日剧',
          th.dataset.title || tbThreadState.title);
        api.navigate(tbThreadUrl(kz)); return;
      }
      if (event.target.closest('[data-tth-reply]')) {
        const ta = event.target.closest('.tbth').querySelector('.tbth-reply-text');
        ta.scrollIntoView({block: 'center'}); ta.focus(); return;
      }
      const tp = event.target.closest('[data-tth-page]');
      if (tp) {
        const v = tp.dataset.tthPage;
        tbThreadState.page = v === 'next' ? Math.min(10, tbThreadState.page + 1)
          : v === 'last' ? 10 : Number(v);
        event.target.closest('.tbth').querySelectorAll('[data-tth-page]').forEach(b => {
          const n = Number(b.dataset.tthPage);
          b.classList.toggle('on', n === tbThreadState.page);
          if (n) b.textContent = n === tbThreadState.page ? String(n) : `[${n}]`;
        });
        return;
      }
      if (event.target.closest('[data-tth-bar]')) {
        api.navigate(tbBarUrl(tbThreadState.bar)); return;
      }
      const t = event.target.closest('[data-thread]');
      if (t) {
        tiebaThread = Number(t.dataset.thread);
        const th = tiebaThreads[tiebaThread];
        const kz = th ? tbOpenThread(th.bar, th.title) : tbThreadState.kz;
        api.navigate(tbThreadUrl(kz)); return;
      }
      if (event.target.closest('[data-tb-insearch]')) {
        const form = event.target.closest('.tbbar,.tbth').querySelector('.tbbar-search');
        const radio = form.querySelector('input[name="mode"][value="post"]');
        if (radio) radio.checked = true;
        const input = form.querySelector('input[name="q"]');
        input.focus(); input.select(); return;
      }
      const b = event.target.closest('[data-bar]');
      if (b) {
        tbBarState.tab = 'bar'; tbBarState.page = 1;
        api.navigate(tbBarUrl(b.dataset.bar));
      }
    }
    if (event.type === 'submit') {
      if (event.target.classList.contains('tbth-reply')) {
        const ta = event.target.querySelector('.tbth-reply-text');
        const text = ta.value.trim();
        if (!text) { ta.focus(); return; }
        const now = new Date();
        const d = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()} ` +
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const floor = {a: '匿名', d, c: text};
        tbThreadState.extra.push(floor);
        const n = (tbThreadState.floors || tbThreadFloors).length + tbThreadState.extra.length;
        const list = event.target.closest('.tbth').querySelector('.tbth-floors');
        list.insertAdjacentHTML('beforeend', tbFloorHtml(n, floor));
        ta.value = '';
        list.lastElementChild.scrollIntoView({block: 'center'});
        return;
      }
      if (event.target.classList.contains('tbbar-post')) {
        const title = event.target.querySelector('.tbbar-post-title');
        const text = title.value.trim();
        if (!text) { title.focus(); return; }
        const now = new Date();
        const hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        const row = [0, 0, text, '匿名', hh, '----'];
        tbBarState.extra.unshift(row);
        const tbody = event.target.closest('.tbbar').querySelector('.tbbar-list tbody');
        tbody.insertAdjacentHTML('afterbegin', tbRow(row));
        title.value = '';
        event.target.querySelector('.tbbar-post-content').value = '';
        tbody.querySelector('tr').scrollIntoView({block: 'center'});
        return;
      }
      const fd = new FormData(event.target);
      const q = (fd.get('q') || '').trim();
      if (!q) return;
      const mode = fd.get('mode') || 'bar';
      if (mode === 'bar' || mode === 'ibar') {
        tbBarState.tab = 'bar'; tbBarState.page = 1;
        api.navigate(tbBarUrl(q));
      } else {
        // 贴子/作者搜索：吧内搜索结果页（同一帖子模板入口），点标题进帖子页
        tbSearchState.q = q; tbSearchState.mode = mode;
        tbSearchState.bar = event.target.closest('.tbth') ? tbThreadState.bar : (tiebaBarName || '日剧');
        api.navigate('tieba.baidu.com/search');
      }
    }
  }
  /* 百度贴吧首页（2009 年初原首页恢复）：tieba.baidu.com 与收藏夹入口。
     日剧吧只是其中一个吧，点吧名/分类/搜索吧名进吧首页（下方通用模板）。 */
  function tiebaHomeRender() {
    return `<div class="w09 tb09"><div class="wrap">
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
            `<div>${bar === '江北卫视' ? '<img class="tb09-watch-img" src="assets/tieba/litang.jpg" alt="跨年演唱会现场">' : ''}${barBtn(bar)}<p>• ${L('tieba.baidu.com', desc)}</p></div>`).join('')}</div>
        </div>
        <div class="tb09-box">
          <h3>贴吧目录</h3>
          <table class="tb09-dir">${tiebaDir09.map(row => `<tr>${row.map(cell => cell ?
            `<td><button type="button" class="lnk tb09-cat" data-bar="${esc(cell[0])}">|${esc(cell[0])}|</button> ${cell[1].map(x =>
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
    </div></div>`;
  }
  /* 吧首页通用模板（日剧吧 2010-02-18 截图一比一复刻为默认示例；
     任意吧名动态替换，动漫吧有完整自有数据） */
  const tbBarRows = [
    [237538,1713,'【举报】日剧吧垃圾帖子举报[精品][置顶]','东迷就是我','17:12','----'],
    [23829,157,'【活动】日剧吧2009年度日剧大票选：3强争霸冠军淘汰赛[终][投票][置顶]','jolin_jay','17:14','下一站の失忆'],
    [39,5,'【水】亮亮id','亚麻是神','17:23','66来了'],
    [746,63,'【水】我想看看大家的书包，有没有好看的推荐？','星光の泪','17:23','shelter_7'],
    [1304,74,'【水】黑人终于向范范求婚了~','墨尔本晴','17:23','破烂小铁'],
    [143,10,'【崇拜水】我凹凸了！！！申雪赵宏博03年的《图兰朵》太震撼...','肚子不饿煎鸡蛋','17:23','肚子不饿煎鸡蛋'],
    [4,0,'【白痴水】鬼来电3里面的安奴居然是张根锡','贫乏栗子','17:23','贫乏栗子'],
    [1523,118,'【餐具】有半个多月没洗澡的吗','番茄小岚','17:23','墨尔本晴'],
    [270,20,'【水】万能日剧吧赐我个英文名吧，英语帝速入!!!','99.232.32.*','17:23','KT夏日の横杠君'],
    [159,23,'吧里喜欢恭子的多不多？','吖恒','17:23','水野太太'],
    [14980,577,'【水】控系列之最终回（昭和明星のloli正太时期）不喜勿入','p小呆 仁小胖','17:23','呆子de宝贝莱莱'],
    [441,29,'【求】此图是哪部日剧','超绝对可怜小孩','17:22','墨尔本晴'],
    [548,21,'洞房神器赴美 加入“迈克杰克逊的送葬乐队”J家全体效送','谈琴说爱','17:22','183.163.19.*'],
    [768,42,'【水】你们知道现在天朝最冷的地方在哪里吗，是广东！！！！','218.13.166.*','17:22','兰州真可爱'],
    [112,5,"[Johnny's] Hey! Say! JUMP山田凉介拍摄电视剧的感性演技",'122.234.62.*','17:22','灸亓长茗·芭'],
    [15289,392,'【图楼】各位SAMA的幼齿期','阿粒有点希','17:22','墨尔本晴'],
    [2243,51,'【八卦水】岚樱井翔疑与原早安少女安倍夏美秘密拍拖','60.185.183.*','17:22','破烂小铁'],
    [728,39,'【杯具还是洗具】谁的哭戏你想笑！','119.96.18.*','17:21','Athenaaoao'],
    [1490,45,'【极度餐具水】有半个月没H的吗','218.200.129.*','17:21','墨尔本晴'],
    [518,18,'大家都错了...LG和CB的结局其实是这样的','阿黄不爱我','17:21','119.96.168.*'],
    [20804,671,'木村的《change》,好看。恩，是的。','MSN气死QQ','17:20','BabyFace♀有天'],
    [1838,79,'【发现水】「决定不哭的日子」主题歌[PV]VS兔斯基表情~喜感！','你长得为所欲为','17:20','哆啦A梦的腹肌'],
    [107940,11902,'【Code Blue2】蓝色羽翼·耕作の急诊室~\\(≥▽≤)/~','p酱 形仔','17:20','卡臂团是我本命'],
    [620,27,'【岚水】纪晓岚4里，杨千嬅那一集，她妈叫岚，他爹叫山风.....','fyzlxl','17:19','山Pの决定子yi'],
    [3259,78,'【视频】话说岚的中文也很好啊，这个看一次感动一次','XC0929','17:19','三乘十七Sung'],
    [1121,36,'杰尼斯事务所 艾回与SM三方达成一致 将推出限定组合','山下智久的妹妹','17:19','兰州真可爱'],
    [3860,83,'本人正式向日剧吧宣布：我不再追血色星期一了！！！！！！！','202.105.27.*','17:19','仙人掌团子'],
    [527,30,'谁有我的ID强我就管谁叫爸！','鳖哥人生很虐剧','17:19','简调'],
    [1271,35,'日本新生代男星中还有没有竹野内丰这种类型的？','123.145.190.*','17:18','茶茶滴'],
    [2583,50,'被萌到了~~~芒果经济台的<<源氏物语>>~~~~~','隔壁的多多洛','17:18','吉光·羽'],
    [35670,924,'【图楼】截图君，你太不厚道了！idol被截残的截图楼~较真勿进','66来了','17:18','yamapcomeon'],
    [1659,53,'(抄袭水)《古灵精探》有谁看过？','123.183.47.*','17:18','shir0512'],
    [127,8,'【水】大家推荐个贴吧吧','墨尔本晴','17:18','灸亓长茗·芭'],
    [482,21,'【杯具】有半个多月没洗头的吗','1m_lu','17:18','113.86.172.*'],
    [53699,1194,'【山风BEST】山城十年筑，风雨戏人生[精品]','云居雁','17:18','樱井家小媳妇'],
    [45477,366,'言情小说封面上的日本男人','老囧囧','17:17','amira'],
    [216,11,'【水】这种图是不是有专门的生成地- -','红啊黄啊肥肥肥','17:17','灸亓长茗·芭'],
    [2552,99,'喜欢堂本刚的同学们，我想问......','萌谁不是萌呀','17:17','幽幽紫月儿'],
    [668,12,'有没有男主角生病的日剧啊？','无所不在713','17:17','兰州真可爱'],
    [13375,1633,'【版聊】日剧吧版聊区『10.02.14～02.20专用』[欢度新春]','俺看上砂糖君了','17:16','125.84.150.*'],
    [141,15,'【百度日剧吧】谁还记得手足情深的~','东迷就是我','17:16','wtd52112'],
    [2520,90,'【水】今天买了一包大白兔','阿拉有点希','17:15','小小十月'],
    [4082,252,'发现最近CTKT越来越好看了','222.210.127.*','17:15','蹄蹄forever'],
    [13513,354,'【贴图楼】八一八日本艺能界的90后','爱兆兆的PP','17:15','weilaidaoyou'],
    [7660,91,'【非黑】日本演艺圈哪些CP，可信度最低，可能是炒作[投票]','淘宝由里子','17:14','218.206.252.*'],
    [349,24,'这图是动漫吗？叫什么名字的？','横山君','17:14','伞哥の熊猫君'],
    [157,8,'【水】猛然发觉霓虹的纯音乐真不是盖的','116.30.222.*','17:13','KT夏日の横杠君'],
    [370,17,'冬季档的劳模君~','大野智の纯颜饭','17:12','玻璃蓝莓'],
    [210,9,'【日音水】NEWS新单改时间了','以ka之名','17:12','以ka之名'],
    [325,21,'【Out 水】囧囧有神的图~','红豆米粥不加糖','17:12','红豆米粥不加糖']
  ];
  const tbBarData = {"动漫": {"owners": ["樱花飘落时", "二次元守望者"], "memberCount": "28654", "topics": "96412", "posts": "3120456", "engine": ["【百度动漫吧】百度动漫吧发贴规则和版规", "【百度动漫吧】新番导视", "【百度动漫吧】动漫在线", "【百度动漫吧】Easy官网", "【百度动漫吧】同人专区"], "friends": ["火影忍者", "海贼王", "死神", "银魂", "轻音少女"], "jing": ["本吧吧务", "投票讨论", "动漫贴图", "下载资源", "同人作品", "声优情报", "新番推荐", "相关资料"], "calendar": {"title": "2009年12月", "on": "12-25", "rows": [["12-21", "周一"], ["12-22", "周二"], ["12-23", "周三"], ["12-24", "周四"], ["12-25", "周五"], ["12-26", "周六"], ["12-27", "周日"]]}, "threadTitle": "【讨论】2009年最让你感动的动画是哪一部？大家都来说说吧[精品][置顶]", "rows": [[98231, 3421, "【置顶】动漫吧版规与新人报到帖——发帖前先看这里[置顶]", "樱花飘落时", "21:58", "团长大人"], [45678, 1876, "【讨论】2009年最让你感动的动画是哪一部？大家都来说说吧[精品][置顶]", "二次元守望者", "21:55", "小樱桃丸子"], [31046, 869, "【新番】轻音少女第二季到底还出不出啊 等得花都谢了", "宅男一枚", "21:52", "补番狂魔"], [30509, 852, "【求推荐】看完《龙与虎》心里空空的 求类似的校园番", "小樱桃丸子", "21:49", "月光下的猫"], [29972, 835, "【图楼】自己画的凉宫同人图 画了三天求轻拍[精品]", "夜行者阿宅", "21:46", "雪之下"], [29435, 818, "【投票】本季新番你追了几部？进来投个票[投票]", "萌系生物", "21:43", "追番少女"], [28898, 801, "【水】今天学校停电 回家把银魂从头补了一遍", "纸片人老婆", "21:40", "阿宅的日常"], [28361, 784, "【声优】钉宫理惠的声音为什么这么有魔性啊", "补番狂魔", "21:37", "星空物语"], [27824, 767, "【COS】上周漫展拍的照片整理好了 大家看看还原度", "月光下的猫", "21:34", "萌系生物"], [27287, 750, "【讨论】钢之炼金术师FA更新到哪了 漫画党别剧透", "动漫小王子", "21:31", "夜行者阿宅"], [26750, 733, "【求资源】谁有《夏日大作战》的清晰版啊 画质太糊了", "雪之下", "21:28", "团长大人"], [26213, 716, "【水】我妈问我为什么对着电脑傻笑 我说我在看日常番", "团长大人", "21:25", "小樱桃丸子"], [25676, 699, "【同人】写了个火影同人短篇 佐助视角的 进来看看", "阿宅的日常", "21:22", "补番狂魔"], [25139, 682, "【新番】化物语的台词量也太大了 看一集要暂停好几次", "星空物语", "21:19", "月光下的猫"], [24602, 665, "【求推荐】有没有那种一集一个故事的治愈番", "小透明君", "21:16", "雪之下"], [24065, 648, "【图楼】收集的EVA壁纸打包分享 桌面换起来", "追番少女", "21:13", "追番少女"], [23528, 631, "【讨论】海贼王顶上战争这段 漫画看得我手都在抖", "老白干", "21:10", "阿宅的日常"], [22991, 614, "【水】贴吧等级又升了 每天签到水经验的日子", "风见幽香", "21:07", "星空物语"], [22454, 597, "【声优】花泽香菜唱歌居然这么好听 之前都不知道", "宅在家中", "20:04", "萌系生物"], [21917, 580, "【COS】想出一次炮姐的COS 假发在哪买比较好", "漫画收藏家", "20:01", "夜行者阿宅"], [21380, 563, "【讨论】CLANNAD后半段我哭了三次 你们呢", "樱花飘落时", "20:58", "团长大人"], [20843, 546, "【求助】电脑里存的番太多了 硬盘快满了怎么办", "二次元守望者", "20:55", "小樱桃丸子"], [20306, 529, "【新番】东之伊甸剧场版什么时候上映啊", "宅男一枚", "20:52", "补番狂魔"], [19769, 512, "【水】同桌把我的漫画书借走一个月了 还不还", "小樱桃丸子", "20:49", "月光下的猫"], [19232, 495, "【图楼】手绘的初音未来 铅笔稿 求大神指点", "夜行者阿宅", "20:46", "雪之下"], [18695, 478, "【投票】最想去的动漫圣地是哪里？[投票]", "萌系生物", "20:43", "追番少女"], [18158, 461, "【讨论】火影佩恩篇动画做得怎么样 我觉得还行", "纸片人老婆", "20:40", "阿宅的日常"], [17621, 444, "【同人】画了张银魂全员的贺图 提前祝大家新年快乐", "补番狂魔", "20:37", "星空物语"], [17084, 427, "【求推荐】机战番看腻了 求点轻松搞笑的", "月光下的猫", "20:34", "萌系生物"], [16547, 410, "【声优】杉田智和的吐槽为什么总是这么精准", "动漫小王子", "20:31", "夜行者阿宅"], [16010, 393, "【水】冬天窝在被子里看番是最幸福的事情了", "雪之下", "20:28", "团长大人"], [15473, 376, "【新番】狼与香辛料第二季看完了 赫萝还是那么可爱", "团长大人", "20:25", "小樱桃丸子"], [14936, 359, "【讨论】天元突破的热血台词 哪句最戳你", "阿宅的日常", "20:22", "补番狂魔"], [14399, 342, "【图楼】自制动漫吧吧刊封面 投票选一张吧", "星空物语", "20:19", "月光下的猫"], [13862, 325, "【求资源】《穿越时空的少女》原声带谁有啊", "小透明君", "20:16", "雪之下"], [13325, 308, "【COS】漫展门票涨价了 学生党伤不起", "追番少女", "20:13", "追番少女"], [12788, 291, "【水】今天把《寒蝉鸣泣之时》补完了 晚上睡不着了", "老白干", "19:10", "阿宅的日常"], [12251, 274, "【讨论】宫崎骏的电影里你最喜欢哪一部", "风见幽香", "19:07", "星空物语"], [11714, 257, "【同人】写了首动漫风的歌词 求谱曲的大神合作", "宅在家中", "19:04", "萌系生物"], [11177, 240, "【求推荐】给妹妹推荐动画 她今年十岁 看什么好", "漫画收藏家", "19:01", "夜行者阿宅"], [10640, 223, "【新番】潘多拉之心结局没看懂 谁来给我讲讲", "樱花飘落时", "19:58", "团长大人"], [10103, 206, "【声优】小野大辅和神谷浩史的广播节目太好笑了", "二次元守望者", "19:55", "小樱桃丸子"], [9566, 189, "【图楼】晒晒我的手办柜 攒了两年才这么点", "宅男一枚", "19:52", "补番狂魔"], [9029, 172, "【水】期末考试前把番都删了 考完又下回来了", "小樱桃丸子", "19:49", "月光下的猫"], [8492, 155, "【讨论】字幕组翻译哪家强 大家平时看哪家的", "夜行者阿宅", "19:46", "雪之下"], [7955, 138, "【投票】2009年最佳OP是哪首？进来选[投票]", "萌系生物", "19:43", "追番少女"], [7418, 121, "【求助】想学日语看生肉 有没有入门的方法", "纸片人老婆", "19:40", "阿宅的日常"], [6881, 104, "【同人】原创角色设定图 名字还没想好帮我想想", "补番狂魔", "19:37", "星空物语"], [6344, 87, "【水】吧里有没有一起去冬漫展的 组个队啊", "月光下的猫", "19:34", "萌系生物"], [5807, 890, "【讨论】十年后我们还会像现在这样看动画吗", "动漫小王子", "19:31", "夜行者阿宅"]], "floors": [{"a": "樱花飘落时", "d": "2009-12-20 20:14", "c": "今年看的番不少，真要说最感动的，我投《CLANNAD》后半段一票。\n\n小汐那段我一个大老爷们在宿舍哭得稀里哗啦，室友还以为我失恋了。"}, {"a": "小樱桃丸子", "d": "2009-12-20 20:21", "c": "轻音少女！放学后茶会那几个人太治愈了，每天写完作业看一集，整个人都放松了。\n\n唯抱着吉他傻笑的样子我能看一百遍。"}, {"a": "补番狂魔", "d": "2009-12-20 20:33", "c": "钢炼FA必须有名字。休斯那集我直接关了电脑缓了十分钟。\n\n等价交换这个设定越想越难受，什么都想要，什么都得付出代价。"}, {"a": "月光下的猫", "d": "2009-12-20 20:47", "c": "《夏日大作战》！奶奶打电话那段我哭了，老人家一个个打电话拜托大家，那种大家一起努力的感觉太好了。"}, {"a": "团长大人", "d": "2009-12-20 21:02", "c": "楼上说的都对，但我选《龙与虎》圣诞节那集。大河哭着喊龙儿的时候，我心里咯噔一下。\n\n傲娇不是重点，重点是她终于敢说真话了。"}, {"a": "雪之下", "d": "2009-12-20 21:15", "c": "化物语其实也挺感动的，就是台词太密了。战场原说那句「我把体重都交给你了」的时候，我暂停了好久。"}, {"a": "宅男一枚", "d": "2009-12-20 21:28", "c": "海贼王梅丽号那段算吗？虽然是前几年的了，但我今年重看还是哭。\n\n「对不起，我本来想载大家去更远的地方」——这谁顶得住啊。"}, {"a": "追番少女", "d": "2009-12-20 21:41", "c": "狼与香辛料第二季！赫萝和罗伦斯吵架又和好那段，两个人明明都在意得要命还嘴硬。\n\n这种成年人的感情写得真好，不狗血。"}, {"a": "阿宅的日常", "d": "2009-12-20 21:56", "c": "东之伊甸结局我看了两遍。泷泽最后那个选择，我觉得特别帅。\n\n不是拯救世界那种帅，是普通人决定站出来的帅。"}, {"a": "星空物语", "d": "2009-12-20 22:10", "c": "《穿越时空的少女》我每年都要重看一次。真琴一次次跳回去想改掉后悔的事，最后发现有些事改不了。\n\n「我在未来等你」这句台词我记了三年。"}, {"a": "萌系生物", "d": "2009-12-20 22:24", "c": "潘多拉之心！奥兹和吉尔的友情我哭死。\n\n虽然结局有点赶，但中间那段回忆杀太狠了，音乐一响我就绷不住。"}, {"a": "纸片人老婆", "d": "2009-12-20 22:37", "c": "说个冷门的，《空中秋千》你们看过吗？画风怪怪的，但每一集看完心里都暖暖的。\n\n医生那个人虽然不靠谱，但他是真的在帮人。"}, {"a": "夜行者阿宅", "d": "2009-12-20 22:51", "c": "天元突破卡米纳那集不算感动算燃哭。\n\n「我的钻头是突破天际的钻头」——我高考前把这句写在笔记本第一页，现在大一了还留着。"}, {"a": "动漫小王子", "d": "2009-12-20 23:05", "c": "银魂将军理发那集我笑到肚子疼，但银魂认真起来也是真催泪。\n\n红樱篇阿银说「我的灵魂」那段，我直接起立了。"}, {"a": "小透明君", "d": "2009-12-20 23:18", "c": "我选《悬崖上的金鱼姬》，虽然是去年的电影。宗介说「不管波妞是鱼还是人我都喜欢」的时候，\n\n小孩子的喜欢就是这么简单直接，大人反而想太多。"}, {"a": "老白干", "d": "2009-12-20 23:32", "c": "火影自来也那段。\n\n他倒下去之前想的不是自己，是鸣人。写了大半辈子故事的人，最后把故事托付给了徒弟。这一集我看了三遍，三遍都哭。"}, {"a": "风见幽香", "d": "2009-12-20 23:47", "c": "寒蝉祭囃篇大家一起努力打破轮回那段，之前虐了那么久，终于看到希望的时候我鸡皮疙瘩都起来了。\n\n梨花等这一天等了多少年啊。"}, {"a": "漫画收藏家", "d": "2009-12-21 00:03", "c": "EVA破！真嗣最后那一下我整个人从椅子上站起来了。\n\n以前总觉得他懦弱，这次他是真的为了一个人拼命了。等下一部等得我头发都要白了。"}, {"a": "二次元守望者", "d": "2009-12-21 00:19", "c": "看了大家的回复，感觉2009年真是个好年份，什么类型的番都有。\n\n我自己的答案是轻音，理由很简单：它让我想起了自己的高中生活，虽然我们放学后只会去小卖部。"}, {"a": "樱花飘落时", "d": "2009-12-21 00:26", "c": "没想到这么多人回帖，谢谢大家。\n\n看完大家的答案我列了个补番清单，寒假有的看了。明年也一起追番吧，这个帖子我置顶一段时间，大家继续聊。"}]}};
  const tbBarState = {tab: 'bar', page: 1, extra: []};
  const tbTag = title => esc(title)
    .replace(/\[(精品|置顶)\]/g, '[<span class="tbbar-red">$1</span>]')
    .replace(/\[(投票)\]/g, '[<span class="tbbar-green">$1</span>]');
  const tbWho = name => /^[\d.]+\*$/.test(name) || name === '----'
    ? esc(name) : `<button type="button" class="lnk tbbar-who" data-url="tieba.baidu.com/bar">${esc(name)}</button>`;
  const tbRow = (r, bar) => `<tr><td class="c1">${r[0]}</td><td class="c2">${r[1]}</td>
    <td class="c3"><button type="button" class="lnk tbbar-title" data-tb-thread data-bar="${esc(bar || tiebaBarName || '日剧')}" data-kz="${tbRegisterThread(bar || tiebaBarName || '日剧', r[2])}" data-title="${esc(r[2])}">${tbTag(r[2])}</button></td>
    <td class="c4">${tbWho(r[3])}</td><td class="c5">${esc(r[4])}</td><td class="c6">${tbWho(r[5])}</td></tr>`;
  const tbSideBox = (title, inner, cls) =>
    `<div class="tbbar-box ${cls || ''}"><h4>${title}</h4><div class="tbbar-box-in">${inner}</div></div>`;
  const tbOwners = bar => (tbBarData[bar] && tbBarData[bar].owners)
    || (bar === '日剧' ? ['东迷就是我', 'jolin_jay']
    : bar === '赵敏' ? ['冰璃儿', '敷衍★破碎', '流云逐烟'] : [`${bar}吧吧主`]);
  const tbBarLink = name => `<button type="button" class="lnk" data-bar="${esc(name.replace(/吧$/, ''))}">${esc(name)}</button>`;
  const tbBarSide = bar => { const d = tbBarData[bar] || {}; return `
    ${tbSideBox('<span class="tbbar-ico">▦</span>本吧信息', `
      <p>吧主：${tbOwners(bar).map((o, i) => i === 0 ? L('tieba.baidu.com/bar', o)
        : `<br><span class="tbbar-indent">${L('tieba.baidu.com/bar', o)}</span>`).join('')}</p>
      <p>会员：<span class="tbbar-orange">${esc(bar)}迷</span>${L('tieba.baidu.com/bar', d.memberCount || '13472')}</p>
      <p><button type="button" class="tbbar-apply" data-url="tieba.baidu.com/bar">申请加入</button> ${L('tieba.baidu.com/bar', '了解会员特权')}</p>
      <p class="tbbar-dirline">目录：${L('tieba.baidu.com/bar', bar)}</p>`)}
    ${tbSideBox('<span class="tbbar-ico tbbar-ico-diamond">◆</span>引擎', `<ul class="tbbar-links">${
      (d.engine || (bar === '日剧'
        ? ['【百度日剧吧】[01.28更新]百度日剧吧发贴规则和版规', '【百度日剧吧】俱乐部[doraclub]',
           '【百度日剧吧】日剧在线', '【百度日剧吧】Easy官网', '【百度日剧吧】九州在线日娱频道']
        : [`【百度${bar}吧】百度${bar}吧发贴规则和版规`, `【百度${bar}吧】俱乐部`,
           `【百度${bar}吧】${bar}在线`, `【百度${bar}吧】Easy官网`, `【百度${bar}吧】相关频道`]))
        .map(t => `<li>${L('tieba.baidu.com/bar', t)}</li>`).join('')}</ul>`)}
    ${tbSideBox('<span class="tbbar-ico">▦</span>' + L('tieba.baidu.com/bar', '视界奇妙物语'), `
      <div class="tbbar-film"><div class="tbbar-film-in">
        <div class="tbbar-film-cell"><span class="tbbar-film-q">?</span><i>亚瑟和他的迷你王国</i></div>
        <div class="tbbar-film-cell"><i>岚[麒麟之翼]</i></div>
      </div></div>
      <p class="tbbar-count">目前共有 ${L('tieba.baidu.com/bar', '2169')} 个视频</p>`)}
    ${tbSideBox('<span class="tbbar-ico tbbar-ico-green">▣</span>' + L('tieba.baidu.com/bar', bar + '吧封面女郎'), `
      <div class="tbbar-cover"><div class="tbbar-cover-ring"><span>△</span></div><i>参数错误</i></div>
      <p class="tbbar-count">目前共有 ${L('tieba.baidu.com/bar', '20647')} 张图片</p>`)}
    ${tbSideBox('友情贴吧', `<ul class="tbbar-links tbbar-links-plain">${
      (d.friends || ['恐怖片', '叫他第一名', '血色星期一', '决定不哭的日子', '动漫', '日剧'])
        .map(t => `<li>${t === '日剧'
          ? '<button type="button" class="lnk" data-bar="日剧">日剧吧相关链接</button>' : tbBarLink(t)}</li>`).join('')}</ul>`)}
    ${tbSideBox('<span class="tbbar-ico tbbar-ico-star">★</span>' + L('tieba.baidu.com/bar', '同一屋檐下'), `
      <ul class="tbbar-links tbbar-links-plain">${['云吞面', '水野太太', '池内豆腐店']
        .map(t => `<li>${tbBarLink(t)}</li>`).join('')}</ul>`)}
    ${tbSideBox('<span class="tbbar-cal-ico">31</span>' + L('tieba.baidu.com/bar', '日历'), `
      <div class="tbbar-cal-head"><span>◀</span><b>${(d.calendar || {}).title || '2010年02月'}</b><span>▶</span></div>
      ${((d.calendar || {}).rows || [['02-15', '周一'], ['02-16', '周二'], ['02-17', '周三'], ['02-18', '周四'],
         ['02-19', '周五'], ['02-20', '周六'], ['02-21', '周日']])
        .map(([dd, w]) => `<div class="tbbar-cal-row${dd === ((d.calendar || {}).on || '02-18') ? ' on' : ''}">${dd}　${w}</div>`).join('')}
      <p class="tbbar-cal-all">${L('tieba.baidu.com/bar', '查看全部日历>>')}</p>`)}
    ${tbSideBox('<span class="tbbar-ico">▦</span>' + L('tieba.baidu.com/bar', '遥远的羁绊') +
      '<span class="tbbar-box-num">(2)</span><span class="tbbar-box-right">' + L('tieba.baidu.com/bar', '下载Hi') + '</span>', `
      <p><span class="tbbar-hi">Hi</span> 百度${esc(bar)}吧1群_满：${L('tieba.baidu.com/bar', '1097246')}</p>
      <p><span class="tbbar-hi">Hi</span> 百度${esc(bar)}吧2群：${L('tieba.baidu.com/bar', '1030688')}</p>`)}
    ${tbSideBox('<span class="tbbar-ico tbbar-ico-diamond">◆</span>精品区', `
      <div class="tbbar-jing">${(d.jing || ['本吧吧务', '投票讨论', bar + '贴图', '下载资源',
        '明星贴图', '美文剧评', bar + '推荐', '相关资料'])
        .map(t => L('tieba.baidu.com/bar', t)).join('')}</div>`)}`; };
  function tiebaBarRender() {
    const bar = tiebaBarName || '日剧';
    const bd = tbBarData[bar] || {};
    const rows = [...tbBarState.extra, ...(bd.rows || tbBarRows)].map(r => (bar === '日剧' || bd.rows) ? r
      : [r[0], r[1], r[2].replace(/日剧吧/g, bar + '吧').replace(/日剧/g, bar), r[3], r[4], r[5]]);
    return `<div class="w09 tb09 tbbar"><div class="wrap tbbar-wrap">
      <div class="tbbar-top"><span style="float:left"><button type="button" class="lnk" data-url="tieba.baidu.com">百度贴吧</button> &gt; <button type="button" class="lnk" data-bar="${esc(bar)}">${esc(bar)}吧</button></span>${L('www.baidu.com', '注册')} | ${L('www.baidu.com', '登录')}</div>
      <div class="tbbar-head">
        <button type="button" class="lnk tbbar-logo" data-url="tieba.baidu.com" aria-label="Baidn贴吧"><img src="assets/tieba-logo.png" alt="Baidn 贴吧"></button>
        <div class="tbbar-headmain">
          <div class="tbbar-nav">${['新闻', '网页', '贴吧', '知道', 'MP3', '图片', '视频', '百科'].map(n =>
            n === '贴吧' ? `<b>${n}</b>` : L('www.baidu.com', n)).join('')}</div>
          <form class="tbbar-search"><input type="text" name="q" value="${esc(bar)}" autocomplete="off">
            <button class="tbbar-go" type="submit">百度一下</button>
            <button type="button" class="lnk" data-tb-insearch>吧内搜索</button> | ${L('www.baidu.com', '帮助')}
            <div class="tbbar-radios">
              <label><input type="radio" name="mode" value="bar" checked>进入贴吧</label>
              <label><input type="radio" name="mode" value="ibar">进入i贴吧</label>
              <label><input type="radio" name="mode" value="post">贴子搜索</label>
            </div></form>
        </div>
      </div>
      <div class="tbbar-cols">
      <div class="tbbar-main">
        <div class="tbbar-banner">
          <div class="tbbar-banner-left">
            <div class="tbbar-banner-btn">登贴吧收豆豆</div>
            <p>没有百度账号？${L('www.baidu.com', '注册')}</p>
          </div>
          <div class="tbbar-banner-text">
            <p class="tbbar-banner-title">立即登录贴吧，抢收贴吧豆！<span class="tbbar-banner-red">贴吧开发团队给您拜年了！</span></p>
            <p>· 登录贴吧进行各种操作，即可${L('tieba.baidu.com/bar', '收获贴吧豆')}。春节期间，2月7号到19号，奖励双倍贴吧豆。</p>
            <p>· 3月份，贴吧商城将闪亮登场，你可以通过贴吧豆购买各种神奇道具。</p>
          </div>
        </div>
        <div class="tbbar-tabs">
          <button type="button" class="tbbar-tab${tbBarState.tab === 'bar' ? ' on' : ''}" data-tb-tab="bar">${esc(bar)}吧</button>
          <button type="button" class="tbbar-tab${tbBarState.tab === 'jing' ? ' on' : ''}" data-tb-tab="jing">精品区</button>
          <span class="tbbar-tab-sep">|</span>
          <button type="button" class="tbbar-tab${tbBarState.tab === 'vote' ? ' on' : ''}" data-tb-tab="vote">投票区</button>
          <button type="button" class="tbbar-newpost" data-tb-newpost>发表新帖</button>
        </div>
        <table class="tbbar-list">
          <colgroup><col class="w1"><col class="w2"><col><col class="w4"><col class="w5"><col class="w6"></colgroup>
          <thead><tr><th>点击</th><th>回复</th><th>标题</th><th>作者</th><th colspan="2">最后回复</th></tr></thead>
          <tbody>${rows.map(r => tbRow(r, bar)).join('')}</tbody>
        </table>
        <div class="tbbar-stats">共有主题数<span class="tbbar-red">${bd.topics || '183447'}</span>个，贴子数<span class="tbbar-red">${bd.posts || '5208984'}</span>篇，
          ${L('tieba.baidu.com/bar', bar + '迷')}数<span class="tbbar-red">${bd.memberCount || '13472'}</span>
          <span class="tbbar-stats-right">${L('tieba.baidu.com/bar', '贴吧投诉')}</span></div>
        <div class="tbbar-pages">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n =>
          `<button type="button" class="tbbar-page${tbBarState.page === n ? ' on' : ''}" data-tb-page="${n}">${n}</button>`).join('')}
          <button type="button" class="tbbar-page" data-tb-page="next">下一页</button>
          <button type="button" class="tbbar-page" data-tb-page="last">尾页</button></div>
        <form class="tbbar-post">
          <div class="tbbar-post-row"><label>标　题：</label><input type="text" name="title" class="tbbar-post-title" autocomplete="off"></div>
          <div class="tbbar-post-row"><label>内　容：</label><textarea name="content" class="tbbar-post-content" rows="4"></textarea></div>
          <div class="tbbar-post-row"><label>用户名：</label><span>您目前是匿名发表 ${L('www.baidu.com', '登录')} | ${L('www.baidu.com', '注册')}</span></div>
          <div class="tbbar-post-row"><label></label><button type="submit" class="tbbar-publish">发表</button></div>
        </form>
      </div>
      <aside class="tbbar-side">${tbBarSide(bar)}</aside>
      </div>
      <div class="tbbar-foot">©2010 Baidu ${L('tieba.baidu.com/bar', '贴吧协议')} ${L('www.baidu.com', '意见反馈')}</div>
    </div></div>`;
  }
  /* 赵敏吧帖子页（Wayback 2009-04-27 存档 kz=540802938 截图一比一复刻）：
     默认数据为该帖 32 楼；截图缺的 5,6,13-18,24-28 楼为同风格补齐。 */
  const tbThreadFloors = [
    {a: '冰璃儿', d: '2009-2-15 13:36', c: '', vote: true},
    {a: '冰璃儿', d: '2009-2-15 13:37', c: '死亡 衰老 后悔'},
    {a: '柔儿飞飞', d: '2009-2-15 13:44', c: '我最害怕的不是死亡，是求死不得。\n\n我常常跟人说，若将来能平安健康也就罢了。如果常年卧床累人累己，我宁愿安乐掉。\n\n当然，要想方设法避免这个。'},
    {a: '冰璃儿', d: '2009-2-15 13:48', c: '我忘了加其他了==\n\n大家多补充哈'},
    {a: '小敏敏', d: '2009-2-15 13:52', c: '孤单吧 一个人呆着的时候最怕了'}, // 补5楼
    {a: '敏迷小筑', d: '2009-2-15 14:05', c: '背叛，被最信任的人背叛'}, // 补6楼
    {a: 'e0982001', d: '2009-2-15 16:54', c: '绝望,还有一项,璃儿没写,就是寂寞,我不怕孤独,可我怕寂寞'},
    {a: '紫霄黄泉', d: '2009-2-15 18:40', c: '永恒'},
    {a: '梦幻绿柳', d: '2009-2-15 18:47', c: '后悔、人心\n\n恩，求死不得是挺郁闷'},
    {a: '红尘中的精灵', d: '2009-2-15 19:02', c: '轻视、孤单、绝望'},
    {a: '流云逐烟', d: '2009-2-15 19:09', c: '过去的才可怕'},
    {a: '清墨天下无双', d: '2009-2-15 20:02', c: '背叛\n绝望\n后悔\n人心\n死亡\nPS：死亡指的不是我\n而是我父母'},
    {a: '画眉鸟', d: '2009-2-15 20:21', c: '最怕老了以后没人陪'}, // 补13楼
    {a: '香榭丽舍', d: '2009-2-15 20:47', c: '疾病吧 躺在床上什么都做不了'}, // 补14楼
    {a: '敏儿乖乖', d: '2009-2-15 21:13', c: '我怕被遗忘，怕没人记得我来过'}, // 补15楼
    {a: '123.112.45.*', d: '2009-2-15 21:40', c: '死亡'}, // 补16楼
    {a: '夜未央', d: '2009-2-15 22:06', c: '绝望。没有希望的那种感觉最可怕'}, // 补17楼
    {a: '小楼听雨', d: '2009-2-15 23:18', c: '后悔，怕自己选错了路'}, // 补18楼
    {a: '叶中好淋', d: '2009-2-16 00:06', c: '绝望 20(10.8%)没有希望还好，有了绝望宁可死了好\n\n利用 10(5.4%)我不是谁的棋子'},
    {a: '倚天真英雄', d: '2009-2-16 09:45', c: '这个问题没想过，太深奥了'},
    {a: '金玉格', d: '2009-2-16 10:13', c: '死亡', sig: true},
    {a: '千山飞雪狐', d: '2009-2-16 13:34', c: '疾病 绝望 爱别离 求不得'},
    {a: '镜河无忌', d: '2009-2-16 19:12', c: '唉，最怕的是没人能懂我，知音难求啊……'},
    {a: '敏敏特穆尔', d: '2009-2-17 08:31', c: '怕失去现在拥有的一切'}, // 补24楼
    {a: '赵家小妹', d: '2009-2-18 12:04', c: '孤独终老吧，想想就难受'}, // 补25楼
    {a: '60.191.83.*', d: '2009-2-20 16:27', c: '背叛'}, // 补26楼
    {a: '倚天屠龙记', d: '2009-3-02 20:15', c: '人心最可怕，猜不透'}, // 补27楼
    {a: '画眉香榭', d: '2009-4-23 17:41', c: '顶一下，看看还有没有人怕的'}, // 补28楼
    {a: '从心忘记你', d: '2009-4-23 17:55', c: '背叛 死亡 后悔 我爱的人不爱我'},
    {a: 'er三四', d: '2009-4-23 18:01', c: '所有'},
    {a: '220.161.93.*', d: '2009-4-23 18:01', c: '疾病'},
    {a: '海的泪珠', d: '2009-4-23 18:04', c: '永恒多可怕'}
  ];
  const tbThreadState = {
    bar: '赵敏', title: '【画眉香榭】【调查】我们的心底最害怕什么？',
    kz: '540802938', page: 1, extra: []
  };
  const tbFloorHtml = (n, f) => `<div class="tbth-floor" data-floor="${n}">
      <div class="tbth-num">${n}</div>
      <div class="tbth-body">
        <div class="tbth-title">${n === 1 ? esc(tbThreadState.title) : '回复：' + esc(tbThreadState.title)}${
          f.vote ? `<button type="button" class="lnk tbth-vote" data-url="tieba.baidu.com/bar">查看本吧其它投票</button>` : ''}</div>
        ${f.c ? `<div class="tbth-text">${esc(f.c)}</div>` : ''}
        ${f.sig ? '<img class="tbth-sig" src="assets/tieba-sig-21.jpg" alt="金玉格签名图">' : ''}
        <div class="tbth-author"><span class="tbth-author-who">作者：${tbWho(f.a)}</span><span class="tbth-time">${esc(f.d)}</span><button type="button" class="lnk tbth-reply-link" data-tth-reply>回复此发言</button></div>
      </div>
    </div>`;
  const tbThreadPages = () => `<span class="tbth-pages">共有<span class="tbbar-red">445</span>篇贴子　${
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n =>
      `<button type="button" class="tbth-page${tbThreadState.page === n ? ' on' : ''}" data-tth-page="${n}">${
        tbThreadState.page === n ? n : `[${n}]`}</button>`).join(' ')}
    <button type="button" class="tbth-page" data-tth-page="next">下一页</button>
    <button type="button" class="tbth-page" data-tth-page="last">尾页</button></span>`;
  function tiebaThreadRender() {
    const bar = tbThreadState.bar || '赵敏';
    const owners = tbOwners(bar).map(o => L('tieba.baidu.com/bar', o)).join(' ');
    const floors = [...(tbThreadState.floors || tbThreadFloors), ...tbThreadState.extra];
    return `<div class="w09 tb09 tbth"><div class="wrap tbth-wrap">
      <div class="tbth-top">${L('www.baidu.com', '百度首页')} | ${L('www.baidu.com', '登录')}</div>
      <div class="tbbar-head">
        <button type="button" class="lnk tbbar-logo" data-url="tieba.baidu.com" aria-label="Baidn贴吧"><img src="assets/tieba-logo.png" alt="Baidn 贴吧"></button>
        <div class="tbbar-headmain">
          <div class="tbbar-nav">${['新闻', '网页', '贴吧', '知道', 'MP3', '图片', '视频', '百科'].map(n =>
            n === '贴吧' ? `<b>${n}</b>` : L('www.baidu.com', n)).join('')}</div>
          <form class="tbbar-search"><input type="text" name="q" value="${esc(bar)}" autocomplete="off">
            <button class="tbbar-go" type="submit">百度一下</button>
            <button type="button" class="lnk" data-tb-insearch>吧内搜索</button> | ${L('www.baidu.com', '帮助')}
            <div class="tbbar-radios">
              <label><input type="radio" name="mode" value="bar" checked>进入贴吧</label>
              <label><input type="radio" name="mode" value="post">贴子搜索</label>
              <label><input type="radio" name="mode" value="author">按作者搜索</label>
            </div></form>
        </div>
      </div>
      <div class="tbth-crumb"><span><button type="button" class="lnk" data-url="tieba.baidu.com">百度贴吧</button> &gt; <button type="button" class="lnk" data-tth-bar>${esc(bar)}吧</button> &gt; 浏览贴子</span><span class="tbth-owners">吧主：${owners}</span></div>
      <div class="tbth-bluebar"><span><button type="button" class="tbth-blue-link" data-url="tieba.baidu.com/bar">添加到搜藏</button> | <button type="button" class="tbth-blue-link" data-tth-reply>快速回复</button></span><button type="button" class="tbth-blue-link" data-url="tieba.baidu.com/bar">贴吧投诉</button></div>
      <div class="tbth-pagerow">${tbThreadPages()}<button type="button" class="tbth-newver" data-url="tieba.baidu.com/thread">切换到新版本&gt;&gt;</button></div>
      <div class="tbth-ad" aria-hidden="true">
        <div class="tbth-ad-top">年度大作</div>
        <div class="tbth-ad-title">成吉思汗</div>
        <div class="tbth-ad-nums"><span><b>135</b>元人民币</span><span><b>150</b>微暇星尘</span><span><b>100</b>无暇星尘</span><span><b>200</b>完美星尘</span></div>
        <div class="tbth-ad-wing">⌒⌒</div>
        <div class="tbth-ad-btn"><i>&gt;&gt;</i><span>免费领取</span><i>&lt;&lt;</i></div>
        <div class="tbth-ad-foot">Bai<span>du</span>玩吧</div>
      </div>
      <div class="tbth-floors">${floors.map((f, i) => tbFloorHtml(i + 1, f)).join('')}</div>
      <div class="tbth-pagerow tbth-pagerow-bottom">${tbThreadPages()}</div>
      <form class="tbth-reply">
        <div class="tbth-reply-head">发表回复</div>
        <div class="tbth-reply-row"><label>内　容：</label><textarea class="tbth-reply-text" name="content"></textarea></div>
        <div class="tbth-reply-row"><label>用户名：</label><span>您目前是匿名发表 ${L('www.baidu.com', '登录')} | ${L('www.baidu.com', '注册')}</span></div>
        <div class="tbth-reply-row"><label></label><button type="submit" class="tbth-publish">发表贴子</button></div>
      </form>
      <div class="tbth-foot">©2009 Baidu ${L('tieba.baidu.com/bar', '贴吧协议')}</div>
    </div></div>`;
  }
  const tbSearchState = {q: '', mode: 'post', bar: '日剧'};
  function tiebaSearchRender() {
    const {q, mode, bar} = tbSearchState;
    const all = [...tbBarState.extra, ...tbBarRows];
    const hits = all.filter(r => mode === 'author'
      ? (r[3].includes(q) || r[5].includes(q)) : r[2].includes(q));
    const rows = hits.length ? hits : all.slice(0, 10);
    return `<div class="w09 tb09 tbbar"><div class="wrap tbbar-wrap">
      <div class="tbbar-top">${L('www.baidu.com', '注册')} | ${L('www.baidu.com', '登录')}</div>
      <div class="tbbar-head">
        <button type="button" class="lnk tbbar-logo" data-url="tieba.baidu.com" aria-label="Baidn贴吧"><img src="assets/tieba-logo.png" alt="Baidn 贴吧"></button>
        <div class="tbbar-headmain">
          <div class="tbbar-nav">${['新闻', '网页', '贴吧', '知道', 'MP3', '图片', '视频', '百科'].map(n =>
            n === '贴吧' ? `<b>${n}</b>` : L('www.baidu.com', n)).join('')}</div>
          <form class="tbbar-search"><input type="text" name="q" value="${esc(q)}" autocomplete="off">
            <button class="tbbar-go" type="submit">百度一下</button>
            <button type="button" class="lnk" data-tb-insearch>吧内搜索</button> | ${L('www.baidu.com', '帮助')}
            <div class="tbbar-radios">
              <label><input type="radio" name="mode" value="bar">进入贴吧</label>
              <label><input type="radio" name="mode" value="post"${mode === 'post' ? ' checked' : ''}>贴子搜索</label>
              <label><input type="radio" name="mode" value="author"${mode === 'author' ? ' checked' : ''}>按作者搜索</label>
            </div></form>
        </div>
      </div>
      <div class="tbth-crumb"><span><button type="button" class="lnk" data-url="tieba.baidu.com">百度贴吧</button> &gt; <button type="button" class="lnk" data-bar="${esc(bar)}">${esc(bar)}吧</button> &gt; ${mode === 'author' ? '按作者搜索' : '贴子搜索'}</span></div>
      <p class="tbsearch-note">在${esc(bar)}吧内${mode === 'author' ? '按作者' : ''}搜索“${esc(q)}”，共找到 ${hits.length} 篇贴子${hits.length ? '' : '（无匹配，以下为吧内最新贴子）'}：</p>
      <table class="tbbar-list">
        <colgroup><col class="w1"><col class="w2"><col><col class="w4"><col class="w5"><col class="w6"></colgroup>
        <thead><tr><th>点击</th><th>回复</th><th>标题</th><th>作者</th><th colspan="2">最后回复</th></tr></thead>
        <tbody>${rows.map(r => tbRow(r, bar)).join('')}</tbody>
      </table>
      <div class="tbbar-foot">©2010 Baidu ${L('tieba.baidu.com/bar', '贴吧协议')} ${L('www.baidu.com', '意见反馈')}</div>
    </div></div>`;
  }

  /* ---- 2009 乱码地址：每个吧 f?kw=<吧名 GBK 百分号编码>，
     每个帖 f?kz=<唯一数字串>（同帖恒定，不同吧同名帖也不同） ---- */
  let tbGbkMap = null;
  function tbBuildGbkMap() {
    if (tbGbkMap) return tbGbkMap;
    tbGbkMap = new Map();
    try {
      const bytes = [];
      for (let lead = 0x81; lead <= 0xfe; lead++)
        for (let trail = 0x40; trail <= 0xfe; trail++) {
          if (trail === 0x7f) continue;
          bytes.push(lead, trail, 0x7c); // '|' 分隔
        }
      const text = new TextDecoder('gbk').decode(new Uint8Array(bytes));
      const parts = text.split('|');
      let i = 0;
      for (let lead = 0x81; lead <= 0xfe; lead++)
        for (let trail = 0x40; trail <= 0xfe; trail++) {
          if (trail === 0x7f) continue;
          const ch = parts[i++];
          if (ch && ch !== '\ufffd' && !tbGbkMap.has(ch))
            tbGbkMap.set(ch, [lead, trail]);
        }
    } catch (e) { /* 无 GBK 解码器时退回 UTF-8 编码 */ }
    return tbGbkMap;
  }
  const tbPct = b => '%' + b.toString(16).toUpperCase().padStart(2, '0');
  function tbGbkEncode(str) {
    const map = tbBuildGbkMap();
    let out = '';
    for (const ch of String(str)) {
      if (/[A-Za-z0-9\-._~]/.test(ch)) { out += ch; continue; }
      const pair = map.get(ch);
      if (pair) { out += tbPct(pair[0]) + tbPct(pair[1]); continue; }
      for (const b of new TextEncoder().encode(ch)) out += tbPct(b);
    }
    return out;
  }
  function tbDecodeKw(raw) {
    let s = String(raw || '').replace(/\+/g, ' ');
    if (!s.includes('%')) return s;
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '%' && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
        bytes.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2;
      } else for (const b of new TextEncoder().encode(s[i])) bytes.push(b);
    }
    const buf = new Uint8Array(bytes);
    let gbk = '';
    try { gbk = new TextDecoder('gbk').decode(buf); } catch (e) {}
    // UTF-8 百分号（如 /%E6%97%A5%E5%89%A7）也能认：能严格解出汉字且 GBK 解不出已知吧时优先
    try {
      const utf8 = new TextDecoder('utf-8', {fatal: true}).decode(buf);
      if (/[\u4e00-\u9fff\u3040-\u30ff]/.test(utf8) &&
          (!/[\u4e00-\u9fff]/.test(gbk) || gbk.includes('\ufffd'))) return utf8;
    } catch (e) {}
    if (gbk && !gbk.includes('\ufffd')) return gbk;
    return /[\u4e00-\u9fffA-Za-z0-9]/.test(gbk) ? gbk.replace(/\ufffd/g, '') : s;
  }
  const tbBarUrl = name =>
    'tieba.baidu.com/f?kw=' + tbGbkEncode(String(name || '日剧').replace(/吧$/, ''));
  const tbThreadUrl = kz => 'tieba.baidu.com/f?kz=' + kz;
  const tbKzRegistry = new Map();   // kz -> {bar, title}
  const tbThreadExtras = new Map(); // kz -> 本帖追加楼层（历史回退不丢）
  const tbBarExtras = new Map();    // 吧名 -> 本吧新发主题行
  const TB_KZ_FIXED = {
    '赵敏\0【画眉香榭】【调查】我们的心底最害怕什么？': '540802938',
    '动漫\0【讨论】2009年最让你感动的动画是哪一部？大家都来说说吧[精品][置顶]': '689123456'
  };
  function tbRegisterThread(bar, title) {
    bar = String(bar || '日剧').replace(/吧$/, '');
    title = String(title || '');
    const key = bar + '\0' + title;
    let kz = TB_KZ_FIXED[key];
    if (!kz) {
      let h = 0x811c9dc5;
      for (const ch of key) {
        h ^= ch.codePointAt(0);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      let n = 100000000 + (h % 899999999);
      kz = String(n);
      while (tbKzRegistry.has(kz) &&
             (tbKzRegistry.get(kz).bar !== bar || tbKzRegistry.get(kz).title !== title))
        kz = String(++n > 999999999 ? (n = 100000000) : n);
    }
    if (!tbKzRegistry.has(kz)) tbKzRegistry.set(kz, {bar, title});
    return kz;
  }
  function tbApplyThread(kz) {
    kz = String(kz || '540802938');
    const rec = tbKzRegistry.get(kz);
    if (rec && tbThreadState.kz === kz && tbThreadState.bar === rec.bar &&
        tbThreadState.title === rec.title) return;
    if (rec) {
      tbThreadState.bar = rec.bar;
      tbThreadState.title = rec.title;
      const bd = tbBarData[rec.bar];
      tbThreadState.floors = bd && rec.title === bd.threadTitle ? bd.floors : null;
    } else { // 未知 kz：通用帖子模板（默认样本），不报错
      tbThreadState.bar = '赵敏';
      tbThreadState.title = '【画眉香榭】【调查】我们的心底最害怕什么？';
      tbThreadState.floors = null;
    }
    tbThreadState.kz = kz;
    if (!tbThreadExtras.has(kz)) tbThreadExtras.set(kz, []);
    tbThreadState.extra = tbThreadExtras.get(kz);
    tbThreadState.page = 1;
  }
  function tbOpenThread(bar, title) {
    const kz = tbRegisterThread(bar, title);
    tbApplyThread(kz);
    return kz;
  }
  // 预注册已知吧的全部标题：手输复制来的 kz 冷启动也能进对应帖，
  // 且注册顺序固定，kz 分配每次一致。
  (function tbPreregister() {
    const bars = new Set(['日剧', '动漫', '赵敏', ...tiebaBars,
      '恐怖片', '叫他第一名', '血色星期一', '决定不哭的日子',
      '云吞面', '水野太太', '池内豆腐店',
      ...(tbBarData['动漫']?.friends || [])]);
    for (const [, bar] of tiebaFocus) bars.add(bar);
    for (const [bar] of tiebaWatch) bars.add(bar);
    for (const row of tiebaDir09) for (const cell of row) if (cell) {
      bars.add(cell[0]); for (const sub of cell[1]) bars.add(sub);
    }
    for (const bar of bars) {
      const bd = tbBarData[bar] || {};
      const rows = bd.rows || tbBarRows.map(r => bar === '日剧' ? r
        : [r[0], r[1], r[2].replace(/日剧吧/g, bar + '吧').replace(/日剧/g, bar), r[3], r[4], r[5]]);
      for (const r of rows) tbRegisterThread(bar, r[2]);
    }
    for (const th of tiebaThreads) tbRegisterThread(th.bar, th.title);
    tbRegisterThread(tbThreadState.bar, tbThreadState.title);
    tbBarExtras.set(tiebaBarName || '日剧', tbBarState.extra);
    tbThreadExtras.set(tbThreadState.kz, tbThreadState.extra);
  })();
  XP.tiebaDecodeKw = tbDecodeKw;
  XP.tiebaBarUrl = tbBarUrl;
  XP.tiebaThreadUrl = tbThreadUrl;
  XP.tiebaSetBar = name => {
    tiebaBarName = String(name || '').replace(/吧$/, '') || '日剧';
    if (!tbBarExtras.has(tiebaBarName)) tbBarExtras.set(tiebaBarName, []);
    tbBarState.extra = tbBarExtras.get(tiebaBarName);
  };
  XP.tiebaSetThread = kz => { tbApplyThread(kz); return tbKzRegistry.has(String(kz)); };
  add({
    id: 'tieba-search', title: '贴吧搜索_百度贴吧', url: 'tieba.baidu.com/search',
    titleFor: entry => `${(entry && entry.bar) || tbSearchState.bar}吧吧内搜索_百度贴吧`,
    snapshot: () => ({...tbSearchState}),
    restore: entry => { if (entry && entry.q !== undefined) Object.assign(tbSearchState, entry); },
    keywords: '贴吧 吧内搜索 贴子搜索', description: '百度贴吧吧内搜索结果。',
    handle: tiebaHandle,
    render: () => tiebaSearchRender()
  });
  add({
    id: 'tieba', title: '百度贴吧――全球最大中文社区', url: 'tieba.baidu.com',
    keywords: '贴吧 tieba 百度贴吧 吧',
    description: '百度贴吧，2009年版首页，贴吧聚焦与贴吧目录。',
    handle: tiebaHandle,
    render: () => tiebaHomeRender()
  });
  add({
    id: 'tieba-bar', title: '日剧吧_百度贴吧', url: 'tieba.baidu.com/bar',
    urlFor: entry => tbBarUrl((entry && entry.bar) || tiebaBarName || '日剧'),
    titleFor: entry => `${(entry && entry.bar) || tiebaBarName || '日剧'}吧_百度贴吧`,
    snapshot: () => ({bar: tiebaBarName || '日剧'}),
    restore: entry => { if (entry && entry.bar) XP.tiebaSetBar(entry.bar); },
    keywords: '贴吧 吧 帖子列表', description: '贴吧吧内帖子列表，2009年存档样本。',
    handle: tiebaHandle,
    render: () => tiebaBarRender()
  });
  add({
    id: 'tieba-thread', title: '百度_赵敏吧_【画眉香榭】【调查】我们的心底最害怕什么？',
    url: 'tieba.baidu.com/thread',
    urlFor: entry => tbThreadUrl((entry && entry.kz) || tbThreadState.kz),
    titleFor: entry => {
      const rec = entry && entry.kz && tbKzRegistry.get(String(entry.kz));
      return rec ? `百度_${rec.bar}吧_${rec.title}`
        : `百度_${tbThreadState.bar}吧_${tbThreadState.title}`;
    },
    snapshot: () => ({kz: tbThreadState.kz}),
    restore: entry => { if (entry && entry.kz) tbApplyThread(entry.kz); },
    keywords: '贴吧 贴子 楼层 赵敏吧',
    description: '百度贴吧赵敏吧帖子页，2009年4月27日存档版式复刻。',
    handle: tiebaHandle,
    render: () => tiebaThreadRender()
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
  /* ---------------- 新浪首页 + 新闻页（2009-09-18 快照复刻，本地版） ----------------
     按用户 Wayback 截图描图：950 版心、文字原样、图片切图 assets/sina-local/。
     首页「全国3名患者…」链到新闻页，其余为死链接。 */
  const SN_NEWS_URL = 'news.sima.com.cn/h/2009-09-18/183118680393.shtml';
  const snB = (t, c) => `<button type="button" class="lnk ${c || ''}">${esc(t)}</button>`;
  const snList = (items, c) => items.map(i =>
    `<li>${Array.isArray(i)
      ? `<button type="button" class="lnk ${c || ''}" data-url="${esc(i[1])}">${esc(i[0])}</button>`
      : snB(i, c)}</li>`).join('');
  const snNavGroups = [
    [['新闻', '军事', '社会'], ['财经', '股票', '基金'], ['科技', '手机', '数码']],
    [['体育', 'NBA', '彩票'], ['娱乐', '明星', '音乐'], ['汽车', '购车', '搜车']],
    [['博客', '草根', '热文'], ['视频', '播客', '大片'], ['房产', '家居', '健康']],
    [['读书', '教育', '出国'], ['女性', '星座', '育儿'], ['乐库', '尚品', '宠物']],
    [['空间', '邮箱', 'UC'], ['论坛', '圈子', '相册'], ['交友', '游戏', 'UT']],
    [['城市', '广东', '上海'], ['生活', '旅游', '商城'], ['短信', '彩铃', '彩信']],
    [['高尔夫', '下载', '导航'], ['分类', '天气', '爱问'], ['音悦汇', '公益', '爱答']]
  ];
  const snHomeRender = () => `<div class="w09 sn-home"><div class="sn-wrap">
    <div class="sn-banner"><img src="assets/sina-local/banner60.jpg" alt="新浪网 庆祝新中国成立60周年特别报道"></div>
    <div class="sn-login">
      <label>登录名 <input type="text"></label>
      <label>密码 <input type="password"></label>
      <select><option>选择去向</option><option>新浪邮箱</option><option>新浪博客</option><option>新浪空间</option></select>
      <span class="sn-login-links">${['注册通行证', '找回密码', '客服帮助', '企业邮箱'].map(t => snB(t)).join('')}
      <i>|</i>${['手机新浪网', '设为主页', '新浪导航'].map(t => snB(t)).join('<i>|</i>')}</span>
    </div>
    <div class="sn-head">
      <div class="sn-logo"><img src="assets/sina-local/logo.jpg" alt="sima新浪网 sima.com.cn">
        <div class="sn-weather">北京 ☀ 晴 -2℃～11℃</div></div>
      <div class="sn-nav">${snNavGroups.map(g =>
        `<div class="sn-nav-g">${g.map(row =>
          `<div>${row.map(t => snB(t, ['视频', '女性', '短信', '彩铃'].includes(t) ? 'sn-red' : '')).join('')}</div>`).join('')}</div>`).join('')}
      </div>
    </div>
    <div class="sn-cols">
      <div class="sn-rail">
        <div class="sn-rail-sec"><span class="sn-rail-tag">热<br>销</span><ul>${snList(
          ['精装庭院别墅92万', '观地产名博论战', '房贷理财全攻略', '买房就上楼盘超市', '低价户型全搜索'])}</ul></div>
        <div class="sn-rail-sec"><span class="sn-rail-tag">打<br>折</span><ul>${snList(
          ['俏来体验我的乐园', '情人节一礼定终身！', '测试你的缘分指数', '名牌服饰换季特卖'])}</ul></div>
        <div class="sn-rail-sec"><span class="sn-rail-tag">旅<br>游</span><ul>${snList(
          ['寻找到你的左邻右舍', '国庆出游全攻略', '特价机票酒店预订'])}</ul></div>
        <div class="sn-rail-sec"><span class="sn-rail-tag">新<br>盘</span><ul>${snList(
          ['城北新盘本周开盘', '地铁沿线楼盘导购', '现房特惠一口价'])}</ul></div>
        <div class="sn-rail-box"><div class="sn-rail-head">${['教育', '培训', '招生', '出国'].map(t => snB(t)).join('')}</div>
        <ul class="sn-rail-list">${snList(['2009新浪海外教育嘉年华', '免雅思英国名校“专升硕”',
          '复旦地产/私募创业板', '09人大商学院在职热招', '外经贸MBA热招', '北大创办私募PE千人所',
          '人大商学院MBA正在招生', '北京邮电大学EMBA！', '浙大港理大EMBA硕士招生',
          '北京大学MBA、EDP招生！', '北大传媒学研究生招生', '中考高考高中转北京户口',
          'LFM百杰评选进行中'])}</ul>
        <ul class="sn-rail-list sn-rail-gap">${snList(['新浪四川招聘经理', '新浪河南招聘经理',
          '博客大赛邀您共同成长', '最新考研信息一览'])}</ul></div>
        <img class="sn-rail-ad" src="assets/sina-local/fund-call.jpg" alt="新浪基金呼叫中心">
        <div class="sn-rail-box"><div class="sn-rail-head2">创业商机　创业讲堂</div>
        <ul class="sn-rail-list">${snList(['赚钱火火火 高利润行业', '99个好项目 1000元创业',
          '3158致富网 千元开小店', '清华少儿教育项目招商', '穷人创业赚 惊人财富',
          '液体壁纸火 华在家赚钱', '港台明星创业奇遇记', '一个稳稳当当赚钱的事业',
          '09年开什么店赚钱-赚钱', '只要你肯干月赚50万', '最稳10万！创业项目',
          '不打工开店 大学生创业', '小本投资项目精选', '加盟连锁品牌大全'])}</ul></div>
      </div>
      <div class="sn-main">
        <div class="sn-adcols">${[
          ['蓝岸别墅一期收官', 'MOMA新品景观大宅'], ['金融街现房20万', '小户型栋大院人家'],
          ['0.34纯栋样板', '水岸纯栋现房热销'], ['300万归墅天鹅湖', '新央视旁别墅华宅'],
          ['恒兴茂业碧海云居', '三环地铁精装公馆']].map(c =>
          `<div>${c.map(t => snB(t)).join('')}</div>`).join('')}
          <div class="sn-adright">${snList(['8：55出门上班', '泰禾红御CBD别墅', '东三环超值精装公寓',
            '泛海国际全球社区', '集体智慧快乐分享', '北京楼盘地图搜索', '蓝筹地产年度评选',
            '我的乐园我的家', '用日历分享每天快乐'])}</div>
        </div>
        <img class="sn-art" src="assets/sina-local/art-sign.jpg" alt="给名字一个机会，还自己一个奇迹！艺术签名">
        <div class="sn-adcols sn-adcols2">${[
          ['邻故宫观国礼大宅', '北方南锣宜居海湾'], ['北辰香麓西山叠墅', '西安安缦墅境'],
          ['宜住：国奥版小户型', '罗马湖畔水岸别墅'], ['北戴河·森林溪谷', 'CBD地铁LOFT下集'],
          ['中粮·祥云国际性面', '西二环花园阔邸']].map(c =>
          `<div>${c.map(t => snB(t)).join('')}</div>`).join('')}
        </div>
        <div class="sn-searchrow">
          <div class="sn-aiwen">
            <div class="sn-aiwen-tabs"><b class="sn-red">爱问搜索</b>${['网页', '新闻', '音乐', '图片',
              '地图', '知识人', '博客', '资料', '汽车', '楼盘', '铃声', '彩铃'].map((t, i) =>
              snB(t, i === 0 ? 'sn-tab-on' : '')).join('')}</div>
            <div class="sn-aiwen-box"><input type="text" value="请输入关键词">
              <button type="button" class="sn-search-btn">搜索</button>
              <img class="sn-google-img" src="assets/sina-local/google-logo.jpg" alt="Google谷歌">
              <span class="sn-aiwen-hot">${snB('首选女航天员')}</span></div>
          </div>
          <div class="sn-brand">
            <div class="sn-brand-head"><b class="sn-red">热门品牌专区</b><span>${snB('优惠活动')}</span></div>
            <div class="sn-brand-links">${['全盾', 'PPMEET', '震撼得', '馨生'].map(t => snB(t)).join('')}</div>
            <div class="sn-brand-links">${['京东商城', '淘宝网', '当当网', '卓越网'].map(t => snB(t)).join('')}</div>
            <div class="sn-brand-search"><input type="text" value="马自达5">
              <button type="button" class="sn-search-btn">搜索</button></div>
          </div>
        </div>
        <div class="sn-row2">
          <div class="sn-video">
            <div class="sn-sec-head"><b>▣ 视频</b><span>${['博客', '播客', '大片', '电视台', '新闻', '实用生活'].map(t => snB(t)).join('')}</span></div>
            <img class="sn-ruffle" src="assets/sina-local/ruffle.jpg" alt="给名字一个机会，还自己一个奇迹！艺术签名小雪">
            <div class="sn-video-sub">
              <figure><img src="assets/sina-local/video-thumb.jpg" alt=""><figcaption>${snB('国庆焰火图案披露')}</figcaption></figure>
              <div><div class="sn-video-news"><b>新闻</b> ${snB('▣外国导演真实记录抗日战役')}</div>
              <ul>${snList(['超震电子屏亮相天安门 墨西哥盛大阅兵', '伊朗胜者漂亮射击 印尼悲恐怖头目',
                '重庆打黑抓两千人 80后夫妻卖女儿嫖妓', '深圳夜捕街舞女 李宇春谈移动改变生活',
                '赵本山春晚搭档确定 快女签售现场失控 张学友搬运工',
                '搞笑：美女服务员恶搞男顾客 实拍麻辣老师大秀惹火舞姿',
                '八卦：十天明星节俭生活 林志玲模特施拉拉客交易曝星途'])}</ul></div>
            </div>
            <ul class="sn-video-more">${snList(['▣国庆阅兵装备方阵全记录 天安门广场花坛布置一新',
              '▣建国60周年晚会精彩回放 群众游行方阵巡礼'])}</ul>
          </div>
          <div class="sn-newsbox">
            <div class="sn-news-head"><b>新闻</b><span>·国家· 庆祝新中国成立60周年</span></div>
            <ul>${snList([
              '胡锦涛在十七届四中全会作重要讲话 全会公报',
              '动态：国庆庆祝大会联合演练落幕 所有演练活动结束',
              '策划：共和国纪事-2009年抗击非典 60年地标：唐山重生',
              '影响中国的文字·北岛《回答》 60年变迁 专家博友笔会',
              '互动：华人签名祝福 我爱天安门 征集：中国一日',
              '▣热播剧解放 50 49 48 47 46 45 44 观看全剧',
              '电视剧《解放》全新角度 周恩来扮演者专访',
              '美俄春在东欧建导弹防御基地 俄新部署导弹计划',
              '戴秉国与金正日会晤 转交胡锦涛信件',
              ['全国3名患者注射多多药业双黄连后死亡', SN_NEWS_URL],
              '央企去年实现利润6961.8亿 美股滚动 环球股指',
              '乌鲁木齐宣判一起针刺伤害群众案 警方通报详情'])}</ul>
          </div>
        </div>
        <div class="sn-row2">
          <div class="sn-ent">
            <div class="sn-sec-head"><b>娱乐</b><span>${snB('娱乐视频')} ${snB('东方卫视万人合唱')} ${snB('深圳广电金钟奖')}</span></div>
            <div class="sn-ent-top">
              <figure><img src="assets/sina-local/ent-thumb.jpg" alt=""><figcaption>${snB('酒井发誓不再染毒品')}</figcaption></figure>
              <ul>${snList(['策划：《建国大业》历史风云 观影调查', '专访“国母”许晴 总局严外籍演员',
                '《解放》新角度诠释历史 主演刘劲专访', '酒井法子正式获释 流泪发誓不再染毒'])}</ul>
            </div>
            <ul>${snList(['实录：谭盾奇想请杰克逊来世博 《红色电波》收视佳',
              '《毕业我们一起失恋》征主演 韩雪欲参加把舞剧《周璇》',
              '▣热播剧解放 50 49 48 47 46 45 44 43 观看全剧',
              '热点：解放 建国大业 走路上学 图兰朵 麦田 红色电波',
              '▣酒井法子公开道歉数度哽咽 ▣吴建豪拍戏先挨批',
              '博客 涉毒明星妻学酒井法子 车震女主角：我很委屈',
              '古天乐：演阴暗角色 莫文蔚：与歌迷合唱很HIGH'])}</ul>
          </div>
          <div class="sn-sports">
            <div class="sn-sec-head"><b>体育</b><span>${snB('NBA')} ${snB('手机看直播')} ${snB('体育视频')} ${snB('09北京国际马拉松')}</span></div>
            <div class="sn-ent-top">
              <figure><img src="assets/sina-local/sports-thumb.jpg" alt=""><figcaption>${snB('刘翔伊娃上海亮相')}</figcaption></figure>
              <ul>${snList(['欧锦赛-加索尔28分西班牙胜法国进四强', '曼联宣布续约朴智星 明22时视频播枪手',
                '穆罗李之争掩盖的下课原因 考虑去申花', '英德足彩 澳盘 4欧赔 10月足彩赛程'])}</ul>
            </div>
            <ul>${snList(['易建联全场选将缺席篮网新赛季开局 尼克斯宣布签约孙悦',
              '巴萨宣布续约梅西至2016 欧联杯罗马双雄落败 英西不败',
              '▣刘翔复出赛场都会力应 美网费德勒决赛战德约遭罚点',
              '亚锦赛-女篮半场风暴胜日本 中羽大赛韩羽险胜晋级4强',
              '▣新浪中超报道23期 NBA海选美女 因扎吉自评派对作陪',
              '博客 米卢在中国当教练不易 科比:破解NBA一哥之谜',
              '▣邹凯:男团决赛我已尽力 桑兰:我家保姆的问题'])}</ul>
          </div>
        </div>
        <div class="sn-row2 sn-forumrow">
          <div class="sn-forum">
            <div class="sn-forum-head">论坛 · 新锐社区　新浪吧</div>
            <ul>${snList(['热点 《建国大业》谁时髦 杨雅晴中国男人喊你回家接吻',
              '杂谈 武汉高校现骂人神贴 90后美女玩期货2年赚1亿',
              '情感 晒晒我上百双奢华美鞋 999结婚9.15我们就离了',
              '八卦 90后校花跳楼如此脆弱 章子怡将被39岁老女人夺夫',
              '体育 聚焦欧冠：凌晨的激情 国安李章洙上演中国式鸿鸽',
              '休闲 我心中的百家讲坛袁腾飞 新婚之夜新娘吟诗一首',
              '乐活 《建国大业》抢楼送票啦 周末欢乐团抢便宜游'])}</ul>
          </div>
          <div class="sn-forum">
            <div class="sn-forum-head">空间</div>
            <ul>${snList(['再婚之后 你可以接受爱人与前配偶保持一定的关系吗？',
              '是否会在乎爱人的手机来电 完美的爱情需要多久保质期',
              '通过什么途径容易结识异性 你们爱情的相知程度有多高',
              '哪类女人容易给男人戴绿帽 杀数型色男女里的80后美女',
              '打造激情婚姻的十大杀手锏 喜爱与人纠缠的星座前三名',
              '心情不好时会选择哪种饮料 喝醉之后希望谁会在你身边',
              '逗你玩儿 疯狂游戏 好友印象 型色男女 抢车位',
              '同城交友活动报名中 晒晒我的国庆出游计划',
              '星座运势每日更新 心理测试测测你的性格'])}</ul>
          </div>
        </div>
      </div>
    </div>
    <div class="sn-city"><b>新浪城市站：</b>${['河南', '重庆', '贵州', '杭州', '青岛', '本溪', '绵阳', '海口',
      '嵊州', '黔州', '通州', '吉林', '太原', '宿迁', '赤峰', '内江', '镇江', '苏州', '昆山花桥', '海门滨海', '无锡',
      '四川', '上海', '河北', '滨州', '邯郸', '江都', '如东', '泰兴', '靖江', '上虞', '启东', '射阳', '阳澄',
      '海安', '长兴', '遂宁', '六合', '滁州', '鄂尔多斯', '磐石镇', '哈尔滨'].map(t => snB(t)).join('')}</div>
    <div class="sn-foot">${['新浪简介', 'About Sima', '广告服务', '联系我们', '诚聘英才', '网站律师',
      'SIMA English', '会员注册', '产品答疑'].map(t => snB(t)).join('<i>|</i>')}</div>
  </div></div>`;
  add({
    id: 'sina', title: '新浪首页', url: 'www.sima.com.cn',
    keywords: '新浪 sima 新闻 门户',
    description: '新浪网，2009年9月18日首页复刻。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => snHomeRender()
  });

  /* 单条新闻模版（以后每篇单条新闻都用这个版式）：
     snNewsRender(article) 渲染整页，article 数据字段：
     channel 频道名（面包屑）/ title 标题 / sourceUrl 来源网址 / date 日期时间 /
     source 来源名 / body 正文段落数组（段内可含 <a> 等行内 HTML）/
     relatedKeywords 相关新闻关键词 / related 相关新闻 [标题, 时间] 数组。
     侧栏、广告、图铃/企业服务等版式块为模版固定内容，新文章只换数据即可。 */
  const SN_NEWS_ARTICLE = {
    channel: '健康',
    title: '全国3名患者注射多多药业双黄连后死亡',
    sourceUrl: 'http://www.sima.com.cn',
    date: '2009年09月18日18:31',
    source: '中国新闻网',
    body: [
      '中新网9月18日电 日前，国家食品药品监督管理局和卫生部联合发出通知，要求各地暂停销售使用标示为<a>多多药业</a>有限公司生产的<a>双黄连注射液</a>，据国家药品不良反应监测中心通报，今年9月以来，全国已有三人因不良反应死亡。',
      '今年9月7日、12日、15日，安徽、云南和江北省各有一名患者在使用过包括标示为黑龙江多多药业有限公司生产的双黄连注射液等多种药品后死亡，不排除与双黄连注射液的相关性。',
      '据了解，目前，黑龙江多多药业已经停止生产销售所有双黄连注射液，“涉嫌”的三个批次注射液均为20毫升装，已全部销售至全国各地。',
      '卫生部和国家食品药品监督管理局专家调查组已经赶到黑龙江，对事件原因进行调查，调查结果将于近期公布。'
    ],
    relatedKeywords: ['多多药业', '双黄连'],
    related: [
      ['视频：药监局叫停多多药业生产双黄连注射液', '2009-09-17 18:34'],
      ['药监局叫停多多药业生产双黄连注射液', '2009-09-17 09:05'],
      ['双黄连注射液成首批再评价品种', '2009-07-22 02:25'],
      ['药监局：双黄连注射剂有严重不良反应', '2009-05-20 15:10'],
      ['国家要求警惕双黄连注射剂的严重不良反应', '2009-05-19 15:50']
    ]
  };

  const SN_NEWS_URL_2 = 'news.sima.com.cn/s/2009-08-24/082410261835.shtml';
  const SN_NEWS_ARTICLE_2 = {
    channel: '社会',
    title: '江北省淮明市16岁女生失联半月 被发现在废弃民房内死亡',
    sourceUrl: 'http://www.sima.com.cn',
    date: '2009年08月24日10:26',
    source: '中国新闻网',
    body: [
      '中新网淮明8月24日电 记者24日从江北省淮明市公安局获悉，8月23日下午，淮明市城郊一处废弃民房内发现一具少女尸体。经家属辨认，死者为此前失联半个月的淮明中学高二女生张梦雨，今年16岁。警方初步调查排除他杀，推定其死亡时间在8月8日前后，具体情况仍在进一步调查中。',
      '据警方介绍，23日16时许，附近一名村民到该片区查看自家待拆迁的老屋时，察觉屋内有异常气味，随即拨打110报警。民警赶到后在民房二楼一间空置的卧室内发现死者，现场门窗完好，未发现明显打斗和外人闯入的痕迹，死者随身物品也未见翻动。法医随后赶到现场进行初步检验。',
      '经家属辨认确认，死者名叫张梦雨，16岁，江北省淮明市人，生前就读于淮明中学，为该校高二（5）班学生。据家属介绍，张梦雨8月8日中午离家后便一直联系不上，手机始终处于关机状态。家人当晚便向辖区派出所报了案，此后半个月里四处张贴寻人启事，并到学校、同学家中多方打听，一直没有消息。',
      '记者23日晚在现场看到，发现尸体的民房位于淮明市西郊一处拆迁片区，周边多户人家已经搬走，不少房屋门窗破损，院内杂草丛生，平时很少有人经过。警方已在民房周边拉起警戒线，附近几名居民站在警戒线外低声议论，有居民表示，这一片的空房子平时只有拾荒的人偶尔进去。',
      '淮明中学一名负责人24日接受记者采访时表示，学校得知消息后十分痛心，已安排班主任和心理老师对同班学生进行安抚，并配合警方了解情况。据介绍，张梦雨平时成绩中等，性格比较内向，暑假前参加了学校组织的暑期补课，补课结束后便一直在家。',
      '警方表示，目前初步排除他杀，死者系自杀的可能性较大，确切死因有待法医进一步鉴定。警方同时提醒，暑期是青少年心理问题的高发期，家长应多留意孩子的情绪变化，发现异常及时沟通，必要时可拨打当地心理援助热线求助。'
    ],
    relatedKeywords: ['张梦雨', '淮明中学'],
    related: [
      ['江北省淮明市16岁女生被发现死于湖中 疑似投湖轻生 身份已确认', '2009-09-13 09:42', 'news.sima.com.cn/s/2009-09-13/091309424716.shtml'],
      ['专家提醒：暑期关注青少年心理健康', '2009-08-25 14:03'],
      ['淮明市西郊拆迁片区空置房屋将统一登记管理', '2009-08-20 11:37'],
      ['江北省开展暑期学生安全教育活动', '2009-07-15 09:20']
    ]
  };

  const SN_NEWS_URL_3 = 'news.sima.com.cn/s/2009-09-13/091309424716.shtml';
  const SN_NEWS_ARTICLE_3 = {
    channel: '社会',
    title: '江北省淮明市16岁女生被发现死于湖中 疑似投湖轻生 身份已确认',
    sourceUrl: 'http://www.sima.com.cn',
    date: '2009年09月13日09:42',
    source: '中国新闻网',
    body: [
      '中新网淮明9月13日电 9月12日晚，江北省淮明市明镜湖中发现一具女尸。经警方调查并经家属辨认，死者身份已经确认，为淮明中学高二女生贾妮，今年16岁。法医初步推定其死亡时间在8月21日前后，警方初步判断死者系投湖轻生，具体情况仍在进一步调查中。',
      '据警方介绍，12日21时许，有市民在明镜湖东岸散步时发现湖面漂浮着一具尸体，随即报警。辖区派出所民警和消防人员赶到后将尸体打捞上岸，现场未发现明显打斗痕迹。事发水域靠近湖东岸的亲水平台，岸边护栏完好，警方当晚对平台周边进行了封锁和勘查，至23时许才解除封锁。',
      '经家属辨认确认，死者名叫贾妮，16岁，江北省淮明市人，生前就读于淮明中学，为该校高二（5）班学生。家属表示，贾妮8月下旬离家后便一直联系不上，家人曾向警方报案，并到亲戚、同学家中多方寻找。9月1日开学后，贾妮未到校报到，班主任也曾多次打电话到家中询问。',
      '记者13日上午在明镜湖东岸看到，亲水平台附近仍有市民驻足议论，湖边巡逻的保安比平时多了几名。附近一家小卖部的老板告诉记者，明镜湖东岸晚上散步的人很多，但亲水平台一带灯光较暗，平时很少有人注意到湖面情况。市园林部门表示，将加强湖区夜间巡逻，并在亲水平台增设照明和警示牌。',
      '淮明中学一名负责人表示，学校对此事深感痛心，已安排人员配合警方调查，并对贾妮所在班级的学生进行心理疏导。据介绍，贾妮平时成绩在班级中上游，性格比较文静，暑假期间曾参加学校组织的暑期补课。',
      '目前，警方正在对死者生前活动轨迹进行走访调查，死亡原因有待法医进一步鉴定。警方提醒市民，如在湖区发现异常情况，请及时拨打110报警；家长和学校也应关注青少年的心理状态，发现情绪异常应及时干预。'
    ],
    relatedKeywords: ['贾妮', '淮明中学'],
    related: [
      ['江北省淮明市16岁女生失联半月 被发现在废弃民房内死亡', '2009-08-24 10:26', 'news.sima.com.cn/s/2009-08-24/082410261835.shtml'],
      ['淮明中学举行开学典礼 高三学生宣誓冲刺高考', '2009-09-01 16:20'],
      ['江北省淮明市明镜湖周边加强夜间巡逻', '2009-08-28 10:15'],
      ['专家提醒：开学季关注青少年心理健康', '2009-08-25 14:03']
    ]
  };
  const snNewsRender = (article = SN_NEWS_ARTICLE) => `<div class="w09 sn-news"><div class="sn-wrap">
    <div class="sn-news-nav">${['首页', '新闻', '体育', '娱乐', '财经', '股票', '科技', '博客', '视频', '播客',
      '汽车', '房产', '游戏', '女性', '读书', '教育', '星座', '天气', '短信', '爱问', '邮箱', '导航', '通行证']
      .map(t => snB(t, ['视频', '播客', '汽车'].includes(t) ? 'sn-red' : '')).join('')}</div>
    <div class="sn-news-search">
      <span class="sn-hotword"><i>热词</i> ${snB('空军成立60年')} ${snB('上海钓鱼事件')} ${snB('诚聘副总编辑助理')}</span>
      <span class="sn-news-searchbox"><select><option>网页</option><option>新闻</option></select>
        <button type="button" class="sn-blue-btn">网页搜索</button>
        <img class="sn-google-img" src="assets/sina-local/google-logo.jpg" alt="Google谷歌"></span>
    </div>
    <div class="sn-news-cols">
      <div class="sn-article">
        <div class="sn-article-head">
          <img src="assets/sina-local/logo.jpg" alt="sima新浪网 sima.com.cn">
          <span class="sn-crumb">${snB('新闻中心')} &gt; ${snB(article.channel)} &gt; 正文</span>
          <img class="sn-chinanews" src="assets/sina-local/chinanews-logo.jpg" alt="中国新闻网">
        </div>
        <h1>${esc(article.title)}</h1>
        <div class="sn-source">${esc(article.sourceUrl)} ${esc(article.date)} <span class="sn-red">${esc(article.source)}</span></div>
        <div class="sn-body">
${article.body.map(par => `          <p>${par}</p>`).join('\n')}
          <div class="sn-comment">${snB('我要评论')}</div>
        </div>
        <div class="sn-article-search">
          <label><input type="radio" name="sn-s" checked> 网页</label>
          <label><input type="radio" name="sn-s"> 新闻</label>
          <button type="button" class="sn-blue-btn">搜索</button> Powered By Google
        </div>
        <div class="sn-article-tools">✉ ${snB('留言板')}　电话：010-82612286　|　${snB('保存')}　|　${snB('全文浏览')}　|　${snB('大 中 小')}　|　${snB('打印')}　|　${snB('关闭')}</div>
        <img class="sn-recharge" src="assets/sina-local/recharge.jpg" alt="10元充值卡 疯狂赠送！">
        <div class="sn-adlinks">${['睡眠减肥--狂瘦(视频)', '失眠-抑郁-专家新突破', '秋季女人--脸蛋推手！',
          '4.5岁以前神经不正常', '哑啦-气管炎-权威报道', '翁凤--风湿中医最奇效', '金钱vs美女男人选择',
          '腰椎颈椎病--别滥用药'].map(t => snB(t)).join('')}</div>
        <div class="sn-related">
          <div class="sn-related-head">更多关于 ${article.relatedKeywords.map(k => `<span class="sn-red">${esc(k)}</span>`).join(' ')} 的新闻</div>
          <ul>
${article.related.map(([t, d, u]) => `            <li>· ${u ? `<button type="button" class="lnk" data-url="${esc(u)}">${esc(t)}</button>` : snB(t)} <span>${esc(d)}</span></li>`).join('\n')}
          </ul>
        </div>
        <div class="sn-downloads">
          <div class="sn-dl-head"><b>图铃下载</b><span>新浪公益</span></div>
          <div class="sn-dl-cols">${[
            ['【短信】祝祖国生日快乐', '【图片】崔可唯 姜米', '【铃声】张国荣 祖伟', '【彩铃】小沈阳系列彩铃'],
            ['艺术签名趣味设计', '刘惜君 谭莉娜 陈怡', '王力宏 张雨生 张惠妹', '杨笑笑说唱系列彩铃'],
            ['精彩手机图铃', '淳静想 邹敏区 痘痘', '往事只能回味 诱你', '彩铃排行 彩铃明星'],
            ['手机贺卡 免费短信', '浴室春光 天降展运 卜场', '张靓颖 张敬轩 黑豹', '幽默搞笑 童音秀场']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
        </div>
        <div class="sn-enterprise">
          <div class="sn-ent-head">企业服务</div>
          <div class="sn-dl-cols">${[
            ['赵雅芝--年轻20岁秘诀', '狐臭--腋臭--专家支招', '台湾名模--狂瘦40斤秘诀', '09年开什么店赚钱大钱'],
            ['女性丰胸一大到尖叫(图)', '白发、脱发人士--必看！', '口臭口臭--怎么办？', '鼻炎一喷爽--怎么办？'],
            ['口臭口臭--有妙招！', '台湾名模--狂瘦秘笈', '女人更年期--怎么办？', '打呼噜非小--猝死事大！'],
            ['睡眠减肥--瘦到你尖叫！', '股骨头坏死--专家支招！', '关注健康远离糖尿病', '10大宝宝用品网购秘籍']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
          <div class="sn-ent-foot">${snB('城市热点节庆活动')}${snB('新浪《对话城市》')}${snB('诚招合作伙伴')}${snB('新企邮上线更优惠')}</div>
        </div>
        <img class="sn-longad" src="assets/sina-local/sagitar.jpg" alt="一汽大众速腾">
        <div class="sn-downloads">
          <div class="sn-dl-head"><b>健康资讯</b><span>养生保健</span></div>
          <div class="sn-dl-cols">${[
            ['秋季养生重在润燥', '感冒预防小常识', '合理膳食金字塔', '每天步行半小时'],
            ['换季皮肤护理指南', '睡眠质量自测表', '办公室颈椎保健操', '饮水健康有讲究'],
            ['中老年体检项目表', '儿童疫苗接种须知', '血压监测要注意', '心理健康热线汇总'],
            ['食品安全消费提示', '药品保存小窍门', '急救常识人人学', '健康食谱每周荐']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
        </div>
        <img class="sn-longad2" src="assets/sina-local/sina-tech.gif" alt="新浪科技 精准定位，一站查询">
        <div class="sn-downloads">
          <div class="sn-dl-head"><b>新闻排行</b><span>博客推荐</span></div>
          <div class="sn-dl-cols">${[
            ['国庆庆祝活动筹备就绪', '各地喜迎丰收佳节', '秋粮收购全面展开', '城市交通出行提示', '天气预报：晴转多云'],
            ['建国大业观影热潮', '阅兵训练场探访记', '老照片里的北京城', '国庆长假旅游指南', '节日市场供应充足'],
            ['草根名博精选推荐', '美食博客私房菜谱', '摄影博客秋日光影', '读书博客好书分享', '旅行博客行走中国'],
            ['汽车博客试驾报告', '科技博客新品速递', '财经博客理财课堂', '体育博客赛事点评', '娱乐博客明星动态']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
        </div>
      </div>
      <div class="sn-side">
        <img class="sn-side-art" src="assets/sina-local/art-sign-side.jpg" alt="给名字一个机会，还自己一个奇迹！艺术签名">
        <div class="sn-side-box">
          <div class="sn-side-head">热门博客</div>
          <div class="sn-side-pics">
            <figure><img src="assets/sina-local/blog1.jpg" alt=""><figcaption>${snB('荒漠地带印第安部落')}</figcaption></figure>
            <figure><img src="assets/sina-local/blog2.jpg" alt=""><figcaption>${snB('应采儿：内蒙古草原任奔')}</figcaption></figure>
          </div>
          <ul>${snList(['台湾音乐人：张韶涵父母为钱背叛女儿', '毛丹青：给中日学生上课发现的最大不同',
            '郑渊洁：89年第一次吃自助餐遭遇尴尬', '酒井法子案宅熊乱无比宛如垃圾场(图)',
            '郭华：“中式英语”也有山寨和正宗之分', '中国人从何时开始坐椅子不坐地上',
            '主持人王芳：给70后剩女9个建议', '抗美援朝时母亲把最好的粮食交国家'])}</ul>
        </div>
        <div class="sn-side-box sn-side-ad">
          <img class="sn-side-adimg" src="assets/sina-local/photographer.jpg" alt="">
          <div class="sn-side-adcols">${[
            ['美女-睡觉减肥(视频)', '怪事--美女喝汤丰胸！', '4.5岁以前神经不正常'],
            ['喝茶治鼻炎！神了！', '鼻炎--鼻炎--1贴见效', '口臭--口臭--有妙招！']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
        </div>
        <div class="sn-side-box">
          <div class="sn-side-tabs"><b>视频总排行</b>${['新闻视频', '播客视频', '博文排行'].map(t => snB(t)).join('')}</div>
          <ol class="sn-rank">${['凶猛猴子咬死老虎恐惧镜头', '催泪短片《想你--一起走》', '动物园用活牛喂老虎一幕',
            '圆明园十二生肖兽首今何在', '虎蜂激烈搏斗惨烈一幕', '外星人将现身人造卫星', '71岁老汉酷爱裸体出镜',
            '男子与鳄鱼及眼镜蛇的惊险表演'].map((t, i) =>
            `<li><i>${String(i + 1).padStart(2, '0')}</i>${snB(t)}<span class="sn-cam">▣</span></li>`).join('')}</ol>
        </div>
        <div class="sn-side-box">
          <div class="sn-side-head">热点专题</div>
          <div class="sn-side-adcols">${[
            ['温家宝与网友在线交流', '王菲卫机坠毁', '山西屯兰煤矿瓦斯爆炸', '中国船员在俄海域遇险'],
            ['圆明园兽首海外拍卖', '朝鲜发射人造卫星', '网友调查裸婚靠谱事件', '全球抗击金融危机']
          ].map(c => `<div><ul>${snList(c)}</ul></div>`).join('')}</div>
        </div>
        <div class="sn-side-box">
          <div class="sn-side-head">大片</div>
          <div class="sn-side-pics">
            <figure><img src="assets/sina-local/dapian1.jpg" alt=""><figcaption>${snB('吴宇森-赤壁(下)')}</figcaption></figure>
            <figure><img src="assets/sina-local/dapian2.jpg" alt=""><figcaption>${snB('宁浩-疯狂的赛车')}</figcaption></figure>
          </div>
          <ul>${snList(['纪录片《台北故宫》在线观看', '催泪大片《樱桃》在线观看',
            '经典红色热播剧《红日》(全30集)', '张国立新剧《中国往事》(全42集)',
            '2009热播大戏《走西口》(全52集)'])}</ul>
        </div>
        <div class="sn-side-box">
          <div class="sn-side-head">图片</div>
          <div class="sn-side-pics">
            <figure><img src="assets/sina-local/pic1.jpg" alt=""><figcaption>${snB('尼罗河第二大水电站')}</figcaption></figure>
            <figure><img src="assets/sina-local/pic2.jpg" alt=""><figcaption>${snB('奥运武将任北京拍卖')}</figcaption></figure>
          </div>
          <ul>${snList(['德国科隆大教堂倒塌9人失踪(组图)', '国庆天安门广场花坛组图',
              '各地群众喜迎国庆佳节(组图)'])}</ul>
        </div>
        <div class="sn-side-box sn-english">
          <p>${snB('2+4快速记忆法教程')}<br>自学2小时DVD课程+4小时特训,拥有超级记忆....</p>
          <p>${snB('30天 轻松搞定英语')}<br>每天半小时,只要听,张口就能说英语,每套298元....</p>
          <p>${snB('张合的代言多品牌卖场')}<br>张合的代言多品牌卖场，欢迎投资加盟！</p>
          <p>${snB('30天，一口流利英语')}<br>创造奇迹的革命性工具,右脑王英语学习机,问学...</p>
          <div class="sn-english-pages"><i>1</i><i>2</i><i>3</i></div>
        </div>
      </div>
    </div>
    <div class="sn-news-foot">
      <div>${['新浪简介', 'About Sima', '广告服务', '联系我们', '招聘信息', '网站律师',
        'SIMA English', '会员注册', '产品答疑'].map(t => snB(t)).join('<i>|</i>')}</div>
      <div class="sn-copy">| Copyright © 1996-2009 SIMA Corporation, All Rights Reserved</div>
      <div>新浪公司 版权所有</div>
    </div>
  </div></div>`;
  add({
    id: 'sina-news', title: `${SN_NEWS_ARTICLE.title}_新闻中心_新浪网`,
    url: SN_NEWS_URL,
    keywords: '新浪新闻 双黄连 多多药业 健康',
    description: '新浪新闻中心健康频道，2009年9月18日新闻页复刻。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => snNewsRender()
  });
  add({
    id: 'sina-news-2', title: '淮明中学高二女生张梦雨被发现在废弃民房_新闻中心_新浪网',
    url: SN_NEWS_URL_2,
    keywords: '江北省淮明市淮明中学 淮明中学 高二 张梦雨 身亡 废弃民房 失联',
    description: '江北省淮明市16岁女生张梦雨8月8日左右离家后失联，8月23日被发现在城郊一处废弃民房内，已经死亡。死者生前就读于淮明中学高二年级，警方初步排除他杀。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => snNewsRender(SN_NEWS_ARTICLE_2)
  });
  add({
    id: 'sina-news-3', title: '淮明中学高二女生贾妮投湖身亡 身份已确认_新闻中心_新浪网',
    url: SN_NEWS_URL_3,
    keywords: '江北省淮明市淮明中学 淮明中学 高二 贾妮 身亡 明镜湖 投湖',
    description: '江北省淮明市16岁女生贾妮被发现死于明镜湖中，疑似8月21日前后投湖轻生，9月12日晚被发现。死者生前就读于淮明中学高二年级，身份已经家属确认。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => snNewsRender(SN_NEWS_ARTICLE_3)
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

  /* ---------------- 2ちゃんねろ首页（2009版式，商标已改） ---------------- */
  const cha2L = label => `<button type="button" class="lnk">${esc(label)}</button>`;
  const cha2Nav = labels => labels.map(cha2L).join('<span class="cha2-sep">|</span>');
  add({
    id: 'cha2-home', title: '2ちゃんねろ掲示板へようこそ', url: 'www.2cha.net',
    keywords: '2cha 掲示板', description: '2ちゃんねろ2009年首页。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => `<div class="w09 cha2">
      <header class="cha2-head">
        <img class="cha2-logo" src="assets/2cha-local/logo-nero.png?v=4" alt="2ちゃんねろ">
        <nav class="cha2-toplinks"><button type="button" class="lnk" data-url="menu.2cha.net/bbsmenu.html">掲示板</button><span class="cha2-sep">|</span>${cha2Nav(['imode', '携帯orz', 'ビューアp2'])}</nav>
        <form class="cha2-search">
          <input type="text" name="q" autocomplete="off" aria-label="検索">
          <select name="mode" aria-label="検索対象"><option>スレッドタイトル</option><option>本文</option><option>板名</option></select>
          <button type="submit" class="cha2-search-btn" aria-label="検索"><img src="assets/2cha-local/search-btn.png" alt="検索"></button>
          <img class="cha2-searchbadge" src="assets/2cha-local/search-badge.png" alt="powered by nero">
          <div class="cha2-search-sub">本文検索や検索設定は${cha2L('ログイン')}»${cha2L('詳細')}</div>
        </form>
      </header>
      <nav class="cha2-right">${cha2Nav(['ニュース', 'ヘッドライン', 'テレビ欄', '過去ログ倉庫'])}</nav>
      <img class="cha2-main" src="assets/2cha-local/top-main-nero.png?v=4" alt="2ちゃんねろ掲示板へ">
      <p class="cha2-under">${cha2L('懐かしの2ちゃんねろTシャツ再販売')}<br>${cha2L('コピペ推奨『コピペねろ』')}</p>
      <footer class="cha2-foot">
        <nav class="cha2-footlinks">${cha2Nav(['使い方＆注意', '削除ガイドライン', '拡張版メニュー', '管理人日記', '広告のご案内'])}</nav>
        <hr>
        <nav class="cha2-credit">扉絵： ${cha2L('青花瓷器')}<span class="cha2-sep">|</span>${cha2L('ゲームコミュ「ねろゲ」')}<span class="cha2-sep">|</span>${cha2L('ねろ通信')}</nav>
        <img class="cha2-banner cha2-banner1" src="assets/2cha-local/banner-1.jpg?v=3" alt="広告">
        <img class="cha2-banner" src="assets/2cha-local/banner-2.jpg?v=3" alt="広告">
        <p class="cha2-statement">2ちゃんねろのご利用は利用者各位のご判断にお任せしています<span class="cha2-sep">|</span>${cha2L('2chaのデータ利用について')}</p>
      </footer>
    </div>`
  });
  /* ---------------- 揭示板（bbsmenu+iyan 版式，商标已改） ---------------- */
  const cha2bMenu = () => {
    const d = XP.cha2BoardMenu || {pre: [], cats: []};
    const link = label => label === '人生相談'
      ? `<button type="button" class="cha2b-mlink" data-url="gimpo.2cha.net/jinsei">${esc(label)}</button>`
      : `<button type="button" class="cha2b-mlink">${esc(label)}</button>`;
    return `<img class="cha2b-menuad" src="assets/2cha-board-orig/menu-ad.gif" width="75" height="75" alt="">
      <form class="cha2b-menusearch"><input type="text" name="q" autocomplete="off" aria-label="検索"><button type="submit">検索</button></form>
      ${d.pre.map((l, i) => i === 0
        ? `<button type="button" class="cha2b-mlink" data-url="www.2cha.net">${esc(l)}</button>`
        : link(l)).join('')}
      ${d.cats.map(([cat, links]) => `<div class="cha2b-cat">${esc(cat)}</div>${links.map(link).join('')}`).join('')}
      <div class="cha2b-updated">${esc(d.updated || '')}</div>
      <img class="cha2b-menucounter" src="assets/2cha-board-orig/menu-counter.gif" width="88" height="31" alt="">`;
  };
  const cha2bAd = (src, alt, w) => `<img class="cha2b-ad" src="assets/2cha-board-orig/${src}" width="${w || 468}" height="60" alt="${esc(alt)}">`;
  const cha2bSb = () => `<div class="cha2b-sb" aria-hidden="true"><button type="button" class="cha2b-sb-btn cha2b-sb-up" tabindex="-1"></button><div class="cha2b-sb-track"><div class="cha2b-sb-thumb"></div></div><button type="button" class="cha2b-sb-btn cha2b-sb-down" tabindex="-1"></button></div>`;
  /* 常显像素滚动条：滑块按可视/内容比，拖拽/点轨道翻页/箭头步进/滚轮触摸跟随，两栏独立 */
  const cha2bInitSb = pane => {
    pane.dataset.sbInit = '1';
    const sc = pane.querySelector('.cha2b-scroll'), sb = pane.querySelector('.cha2b-sb');
    const track = sb.querySelector('.cha2b-sb-track'), thumb = sb.querySelector('.cha2b-sb-thumb');
    const metrics = () => {
      const trackH = track.clientHeight;
      const thumbH = Math.max(16, Math.min(trackH, Math.round(trackH * sc.clientHeight / Math.max(1, sc.scrollHeight))));
      return {trackH, thumbH, maxTop: Math.max(0, trackH - thumbH), maxScroll: Math.max(0, sc.scrollHeight - sc.clientHeight)};
    };
    const update = () => {
      const m = metrics();
      sb.style.display = m.maxScroll > 0 ? '' : 'none';
      thumb.style.height = m.thumbH + 'px';
      thumb.style.top = (m.maxScroll ? m.maxTop * sc.scrollTop / m.maxScroll : 0) + 'px';
    };
    sc.addEventListener('scroll', update, {passive: true});
    if (window.ResizeObserver) new ResizeObserver(update).observe(sc);
    [0, 300, 1000].forEach(t => setTimeout(update, t));
    const scale = () => { const r = track.getBoundingClientRect(); return track.clientHeight ? r.height / track.clientHeight : 1; };
    thumb.addEventListener('pointerdown', e => {
      e.preventDefault(); thumb.setPointerCapture(e.pointerId);
      const y0 = e.clientY, s0 = sc.scrollTop, m = metrics(), k = scale();
      const move = ev => { if (m.maxTop) sc.scrollTop = s0 + (ev.clientY - y0) / k / m.maxTop * m.maxScroll; };
      const up = () => { thumb.removeEventListener('pointermove', move); thumb.removeEventListener('pointerup', up); thumb.removeEventListener('pointercancel', up); };
      thumb.addEventListener('pointermove', move);
      thumb.addEventListener('pointerup', up);
      thumb.addEventListener('pointercancel', up);
    });
    track.addEventListener('pointerdown', e => {
      if (e.target === thumb) return;
      e.preventDefault();
      const r = thumb.getBoundingClientRect();
      sc.scrollTop += (e.clientY < r.top ? -1 : 1) * sc.clientHeight * 0.9;
    });
    sb.querySelectorAll('.cha2b-sb-btn').forEach(btn => {
      const dir = btn.classList.contains('cha2b-sb-up') ? -1 : 1;
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        const step = () => { sc.scrollTop += dir * 54; };
        step();
        const delay = setTimeout(() => { btn._sbRepeat = setInterval(step, 60); }, 350);
        const stop = () => { clearTimeout(delay); clearInterval(btn._sbRepeat); };
        btn.addEventListener('pointerup', stop, {once: true});
        btn.addEventListener('pointerleave', stop, {once: true});
        btn.addEventListener('pointercancel', stop, {once: true});
      });
    });
    update();
  };
  new MutationObserver(() => document.querySelectorAll('.cha2b-pane:not([data-sb-init])').forEach(cha2bInitSb))
    .observe(document.body, {childList: true, subtree: true});
  add({
    id: 'cha2-board', title: 'BBS MENU for 2cha', url: 'menu.2cha.net/bbsmenu.html',
    keywords: '掲示板 bbsmenu 板一覧', description: '2ちゃんねろ掲示板メニュー。',
    handle(event) { if (event.type === 'submit') event.preventDefault(); },
    render: () => `<div class="w09 cha2b">
      <div class="cha2b-pane cha2b-pane-menu"><aside class="cha2b-menu cha2b-scroll">${cha2bMenu()}</aside>${cha2bSb()}</div>
      <div class="cha2b-pane cha2b-pane-main"><main class="cha2b-main cha2b-scroll">
        <div class="cha2b-head">
          <form class="cha2b-search">
            <strong class="cha2b-station">2ちゃんねろ</strong>
            <input type="text" name="q" autocomplete="off" aria-label="検索">
            <select name="mode" aria-label="検索対象"><option>本文</option><option selected>スレタイ</option><option>投稿者</option></select>
            <button type="submit" class="cha2b-submit">　検索　</button>
            <button type="button" class="cha2b-hlink cha2b-setting">検索設定</button>
          </form>
          <div class="cha2b-login">本文検索や検索設定をするには<button type="button" class="cha2b-hlink">ログイン</button>が必要です</div>
          <nav class="cha2b-topnav"><button type="button" class="cha2b-hlink" data-url="www.2cha.net">TOP</button> − <button type="button" class="cha2b-hlink">GUIDE</button> − <button type="button" class="cha2b-hlink">FAQ</button></nav>
        </div>
        <div class="cha2b-desc">「ハッキング」から「今晩のおかず」までを手広くカバーする巨大掲示板群<br>
          『2ちゃんねろ』へようこそ！<br>
          『2ちゃんねろ』って何？という方は<button type="button" class="cha2b-hlink">インフォメーション</button>をご覧ください。</div>
        <div class="cha2b-pr">[PR]</div>
        ${cha2bAd('banner-midori.gif', 'カード現金化 みどりカード')}
        ${cha2bAd('banner-flash.jpg', '', 460)}
        ${cha2bAd('banner-yaesu.gif', 'ヤエスチケット')}
        ${cha2bAd('banner-isupport.gif', '信頼と実績の i-サポート')}
        <div class="cha2b-ad cha2b-broken" role="img" aria-label=""><svg width="20" height="20" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" fill="#fff" stroke="#9aa0a6"/><circle cx="6.5" cy="6.5" r="1.8" fill="#f9ab78"/><path d="M2 17 L8 10 L12 14 L15 11 L18 17 Z" fill="#8ab4f8"/><path d="M3 3 L17 17" stroke="#d93025" stroke-width="1.4"/></svg></div>
        ${cha2bAd('banner-buy.gif', '')}
        ${cha2bAd('banner-credit.gif', '')}
        <img class="cha2b-counter" src="assets/2cha-board-orig/counter.gif" width="88" height="31" alt="ちゃっかりカウンター">
      </main>${cha2bSb()}</div>
    </div>`
  });
  /* ---------------- 人生相談板（版式复刻，商标已改2ちゃんねろ） ---------------- */
  const cha2sMenu = () => {
    const d = XP.cha2BoardMenu || {pre: [], cats: []};
    const link = label => label === '人生相談'
      ? `<button type="button" class="cha2b-mlink" data-url="gimpo.2cha.net/jinsei">${esc(label)}</button>`
      : `<button type="button" class="cha2b-mlink">${esc(label)}</button>`;
    return `<img class="cha2b-menuad" src="assets/2cha-soudan-orig/7575.gif" width="75" height="75" alt="">
      <form class="cha2s-menuform"><input type="text" name="SEARCHWORD" size="10" autocomplete="off" aria-label="検索">
      <button type="submit" class="cha2s-menubtn">ウェブ検索</button>
      <button type="submit" class="cha2s-menubtn">2cha 検索</button></form>
      <button type="button" class="cha2b-mlink cha2s-word">今日のワード</button>
      ${d.pre.map(l => `<button type="button" class="cha2b-mlink"${l.includes('入り口') ? ' data-url="www.2cha.net"' : ''}>${esc(l)}</button>`).join('')}
      ${d.cats.map(([cat, links]) => `<div class="cha2b-cat">${esc(cat)}</div>${links.map(link).join('')}`).join('')}
      <div class="cha2b-updated">更新日08/12/18</div>
      <img class="cha2b-menucounter" src="assets/2cha-board-orig/menu-counter.gif" width="88" height="31" alt="">`;
  };
  const cha2sLS = 'xp-cha2s-v1';
  const cha2sModes = {};
  const cha2sLoad = () => { try { const s = JSON.parse(localStorage.getItem(cha2sLS) || '{}');
    return {name: s.name || '', mail: s.mail || '', replies: s.replies || {},
      threads: Array.isArray(s.threads) ? s.threads : [], opened: Array.isArray(s.opened) ? s.opened : []};
  } catch (e) { return {name: '', mail: '', replies: {}, threads: [], opened: []}; } };
  const cha2sSave = s => { try { localStorage.setItem(cha2sLS, JSON.stringify(s)); } catch (e) {} };
  const cha2sData = () => XP.cha2Soudan || {list: [], previews: []};
  /* 缺楼确定性生成：种子=スレkey+楼号，同楼每次一致；内容虚构，学原版口吻不抄原句 */
  const cha2sHash = str => { let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0; };
  const cha2sRng = seed => { let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const cha2sPools = {
    support: ['一人で抱え込まないで、誰かに話してみてほしい',
      '辛い時は休むのも大事だよ、無理はしないで',
      '専門家や相談窓口に頼るのは恥ずかしいことじゃない',
      'まずは信頼できる人に今の状態を伝えてみて',
      '極端な行動の前に、警察や医療機関に相談してほしい',
      '気持ちが落ち着くまで、大きな決断は先延ばしでいいと思う',
      'ここで吐き出すだけでも少し楽になるなら、どんどん書いて',
      '周りに味方がいないと感じる時ほど、公的な窓口が頼りになる',
      '睡眠と食事だけでも整えると、少し見え方が変わることがある',
      'あなたのせいだけじゃないと思う、環境の問題も大きい'],
    family: ['家族のことって、近い分だけ余計にしんどいよね',
      '親と距離を置くのも一つの手だと思う、物理的に離れるだけで違う',
      '同居してると小さな摩擦が積み重なるんだよね…',
      '家族会議みたいに一度きちんと話す場を作れないかな',
      '期待に応えようとしすぎると自分が潰れるよ',
      '兄弟と比べてしまう気持ちは分かるけど、人生は別々だし',
      '実家を出る計画を少しずつ立てるだけでも気が楽になるかも',
      '親の言動を全部真に受けなくていいと思う',
      '介護や家事の負担が偏ってるなら、外部のサービスも検討して',
      '家族だからって何でも許されるわけじゃない'],
    work: ['職場の人間関係って仕事そのものより消耗するよね',
      '上司に相談して駄目なら、更に上の窓口もあるはず',
      '転職を考えるのは逃げじゃないと思う、環境を変えるのも戦略',
      '残業続きだと判断力も落ちるし、まず休んでほしい',
      '給料と労力が見合ってないと感じるなら市場価値を確認してみて',
      '同僚と比べすぎるとキリがないよ、ペースは人それぞれ',
      '資格の勉強を始めたら少し自信が戻ってきた経験がある',
      '辞める前に有給を全部使うくらいの気持ちでいいと思う',
      'バイトでも正社員でも、合わない場所は合わない',
      '仕事の悩みは記録を残しておくと後で役立つ'],
    school: ['学校が辛いなら、保健室や相談室を逃げ場にしていいんだよ',
      '受験のプレッシャーは周りが思うより重いよね',
      '留年や浪人は人生の終わりじゃない、一年は長いようで短い',
      'いじめは受けてる側が悪いわけじゃない、先生や親に伝えて',
      '友達作りに焦らなくても、趣味の場で自然に増えることもある',
      '勉強法を変えるだけで伸びる科目もあるから試してみて',
      '進路は一度決めたら変えられないものじゃないよ',
      '部活やサークルが合わないなら辞める選択肢もある',
      '先生と合わない時は他の先生に相談するのも手',
      '学校以外の居場所があるとだいぶ楽になる'],
    love: ['相手の気持ちを考えすぎて疲れてしまうこと、あるよね',
      '連絡の頻度で愛情を測るとしんどくなる一方だと思う',
      '別れ際は綺麗にいかなくても、時間が解決してくれる部分は大きい',
      '自分を大事にできない関係は長続きしない気がする',
      '告白の返事を待つ時間って本当に長く感じる',
      '結婚は勢いも大事だけど生活の相性はもっと大事',
      '相手を変えようとするより自分の距離感を調整する方が早い',
      '片思いが辛い時は趣味に没頭する期間を作るといいかも',
      '浮気の疑いがあるなら証拠より自分の気持ちを優先して',
      '恋愛だけが人生じゃない、と言われても渦中では響かないよね'],
    money: ['お金の不安って夜に考えると余計に大きく感じる',
      '借金は一人で抱えず、法テラスや専門家に相談するのが早い',
      'パチンコやギャンブルは勝ち分より負けの記録を付けると現実が見える',
      '家計簿を付けるだけでも無駄遣いの傾向が分かるよ',
      '給料日前のピンチは誰にでもある、計画的に乗り切ろう',
      'ローンの返済計画は金融機関に相談すれば見直せる場合もある',
      '貯金は少額でも自動で積み立てる仕組みにすると続く',
      'お金を貸す時は返ってこない前提で、が鉄則だと思う',
      '副業より先に固定費の見直しが効くことが多い',
      '金銭感覚の合わない相手との生活は想像以上に擦れる'],
    health: ['体調が悪いと気分も引っ張られるよね、まず受診を',
      '睡眠が崩れると全部悪循環になるから、そこから整えてみて',
      'メンタル系は薬が合う合わないがあるから主治医と相談を続けて',
      '検査で異常なしでも辛さは本物だと思う',
      '運動は散歩程度でも気分転換になることがある',
      '病院を変えるのは悪いことじゃない、セカンドオピニオンもあり',
      '症状をメモしておくと診察で伝えやすいよ',
      '無理して出勤するより休む方が回復は早い場合が多い',
      '食事と日光は地味だけど効く、と経験者は語る',
      '完治を目指すより付き合い方を覚える方が楽なこともある'],
    human: ['人間関係の悩みって結局ここに集まるよね',
      '相手に期待しすぎないのが一番の自衛だと思う',
      '断る勇気を持つとだいぶ楽になるよ、最初は勇気が要るけど',
      '陰口を言う人はどこにでもいる、真に受けなくていい',
      '距離を置くのは冷たいことじゃない、自分のためだよ',
      '相談できる相手が一人いるだけで全然違う',
      '自分の意見を言えないまま溜め込むと爆発するから小出しに',
      '合わない人とは最低限の付き合いで十分だと思う',
      '謝るべき時は謝る、それで関係が壊れるならそこまでだよ',
      '他人の評価で自分の価値を決めなくていい'],
    generic: ['分かる、その気持ちはよく分かる',
      '似たような経験があるから他人事に思えない',
      'まずは状況を整理してみると糸口が見えるかも',
      '焦らなくていいと思う、時間が必要なこともある',
      '小さな一歩からで十分だよ',
      'ここに書けただけでも前進だと思う',
      '周りの意見も聞きつつ、最後は自分の納得感を大事に',
      'うまくいかない時期って誰にでもあるよね…',
      '記録を付けておくと後で振り返れるよ',
      '応援してる、また経過を聞かせてほしい','自分を責めすぎないで、環境のせいもあるよ','今日を乗り切れたらそれで十分だと思う','話せる相手が見つかるまでここで吐き出して','回復には波があるから、悪い日があっても後退じゃない','食事と睡眠が取れてるかだけでも確認してみて','専門家の予約が先でも、待つ間の支えはここにもある']
  };
  cha2sPools.support.push('生きてるだけで十分頑張ってると思う','相談先が分からなければ、まず身近な窓口に電話してみて','気持ちを言葉にすると少し整理できることがある','今日は無理せず、温かいものでも飲んで休んで','助けを求めるのは弱さじゃないよ','あなたの話を聞きたい人は必ずいるはず');
  cha2sPools.family.push('親の期待と自分の希望は分けて考えていい','帰省の頻度を減らすだけでも心が軽くなる','家族の愚痴を外で言える相手がいると救われる','同居のルールを紙に書いて決めると揉めにくい','子供の頃の記憶が今も引っかかること、あるよね','冠婚葬祭の付き合いも無理のない範囲でいい');
  cha2sPools.work.push('面接で落ちても人格否定じゃないからね','昼休みに外の空気を吸うだけでもリセットになる','残業代が出ないなら記録と相談窓口を','同僚の噂話に巻き込まれない距離感が大事','スキルを一つ磨くと選択肢が増える','辞めたい気持ちが続くなら理由を書き出してみて');
  cha2sPools.school.push('朝起きられない日があっても自分を責めすぎないで','成績は一時期のもので、人格とは関係ない','進学先は偏差値より通いやすさも大事だよ','先生に言えないことは相談員に話す手もある','友達の輪に入れない時期は誰にでもある','卒業したら環境がガラッと変わるから今が全てじゃない');
  cha2sPools.love.push('相手の返信速度に一喜一憂しすぎないで','価値観の違いは早めに分かった方が傷が浅い','元恋人のSNSを見ない期間を作ると回復が早い','好かれようと無理した自分は長く続かない','結婚相手は生活のパートナーとして見ると冷静になれる','片思いの期間も自分の時間は大事にして');
  cha2sPools.money.push('リボ払いだけは避けた方がいいと経験者は語る','固定費の見直しは一度やるとずっと効く','お金の貸し借りで友情が壊れる話は本当に多い','貯金ゼロからでも月千円で習慣が変わる','欲しい物は一晩置いてから判断すると失敗が減る','収入より支出の把握が先だと思う');
  cha2sPools.health.push('検査結果を待つ間が一番不安だよね','薬の副作用が辛いなら我慢せず主治医へ','体調日記を付けると波のパターンが見えてくる','休職は逃げじゃなく治療の一部だよ','周りに理解されにくい症状ほど記録が味方になる','回復は直線じゃない、波があって当たり前');
  cha2sPools.human.push('苦手な人とは挨拶だけの関係で十分','相談相手に依存しすぎないバランスも大事','自分の機嫌は自分で取る、が理想だけど難しいよね','悪口の輪に入らないと決めるだけで楽になる','謝罪と説明は分けて考えると伝わりやすい','去る人は追わない、が結局一番楽だと思う');
  cha2sPools.generic.push('経過報告ありがとう、気になってた','似た境遇の人がいて少し安心した','その選択、悪くないと思うよ','まずは一週間様子見でもいいんじゃないかな','書き出すと頭の中が整理されるよね','無理のない範囲で進めていこう');
  const cha2sTheme = title => {
    if (/自殺|死に|殺|レイプ|復讐|暴力|いじめ|ストーカー|虐待/.test(title)) return 'support';
    if (/父|母|親|兄|姉|弟|妹|家族|嫁|夫|子供|子ども|実家|介護/.test(title)) return 'family';
    if (/仕事|会社|職|バイト|上司|就職|無職|転職|働/.test(title)) return 'work';
    if (/学校|高校|大学|受験|留年|浪人|勉強|進路|部活/.test(title)) return 'school';
    if (/恋|彼女|彼氏|結婚|浮気|失恋|告白|愛/.test(title)) return 'love';
    if (/金|借金|パチンコ|ローン|給料|貯金|貧乏|収入/.test(title)) return 'money';
    if (/病|鬱|メンタル|体|健康|病院|薬|眠|癌|アレルギー|ハゲ/.test(title)) return 'health';
    if (/友|人間関係|陰口|孤独|寂し|相談|悩/.test(title)) return 'human';
    return 'generic';
  };
  const cha2sGenPost = (t, num) => {
    const rng = cha2sRng(cha2sHash(t.key + ':' + num));
    const pool = cha2sPools[cha2sTheme(t.title)];
    const generic = cha2sPools.generic;
    const nLines = rng() < 0.35 ? 1 : rng() < 0.55 ? 2 : rng() < 0.7 ? 3 : 4;
    const lines = [], used = new Set();
    for (let i = 0; i < nLines; i++) {
      const src = (i > 0 && rng() < 0.3) ? generic : pool;
      let idx = Math.floor(rng() * src.length), guard = 0;
      while (used.has(src[idx]) && guard++ < 8) idx = Math.floor(rng() * src.length);
      used.add(src[idx]);
      let line = src[idx];
      const vr = rng();
      if (vr < 0.18) line = ['正直、', 'なんか、', '結局、', '個人的には、'][Math.floor(rng() * 4)] + line;
      else if (vr < 0.3 && !/[。…]$/.test(line)) line += ['と思う', '気がする', 'ね', 'よ'][Math.floor(rng() * 4)];
      lines.push(' ' + line);
    }
    if (num > 2 && rng() < 0.12) {
      const target = 1 + Math.floor(rng() * (num - 1));
      lines[0] = ' >>' + target + ' ' + lines[0].trim();
    }
    if (rng() < 0.12) lines[lines.length - 1] += rng() < 0.5 ? ' w' : ' orz';
    const frac = t.count > 1 ? (num - 1) / (t.count - 1) : 0;
    const ms = t.startMs + (t.endMs - t.startMs) * frac + (rng() - 0.5) * 3600000;
    const dt = new Date(Math.min(Math.max(ms, t.startMs), t.endMs));
    const pad = n => String(n).padStart(2, '0');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let id = ''; for (let i = 0; i < 9; i++) id += chars[Math.floor(rng() * chars.length)];
    const date = `${dt.getFullYear()}/${pad(dt.getMonth() + 1)}/${pad(dt.getDate())}(${'日月火水木金土'[dt.getDay()]}) ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())} ID:${id}`;
    return {num, name: rng() < 0.9 ? 'マジレスさん' : '名無しさん', sage: rng() < 0.6, date, lines};
  };
  const cha2sParseDate = str => {
    const m = /(\d{4})\/(\d{2})\/(\d{2})\([^)]*\) (\d{2}):(\d{2}):(\d{2})/.exec(str || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : null;
  };
  const cha2sThreadObj = (key, st) => {
    const d = cha2sData();
    const ut = st.threads.find(t => t.key === key);
    if (ut) {
      const stored = {}; ut.posts.forEach(p => { stored[p.num] = p; });
      return {key, title: ut.title, count: ut.posts.length, stored, isUser: true,
        startMs: cha2sParseDate(ut.posts[0] && ut.posts[0].date) || Date.now(), endMs: Date.now()};
    }
    const li = d.list.find(t => t.key === key);
    if (!li) return null;
    const pv = d.previews[li.n - 1];
    const base = (pv && d.list[pv.idx - 1] && d.list[pv.idx - 1].key === key) ? pv.posts : [];
    const reps = st.replies[key] || [];
    const stored = {};
    [...base, ...reps].forEach(p => { stored[p.num] = p; });
    const keyMs = /^\d+$/.test(key) ? +key * 1000 : null;
    const firstMs = base.length ? cha2sParseDate(base[0].date) : null;
    const lastMs = base.length ? cha2sParseDate(base[base.length - 1].date) : null;
    const startMs = firstMs || keyMs || new Date(2008, 0, 1).getTime();
    let endMs = lastMs || new Date(2009, 0, 19).getTime();
    if (endMs <= startMs) endMs = startMs + 86400000;
    return {key, title: li.title, count: li.count + reps.length, stored, startMs, endMs};
  };
  const cha2sPostFor = (t, num) => t.stored[num] ||
    (num >= 1 && num <= 1000 && num <= t.count ? cha2sGenPost(t, num) : null);
  const cha2sListOrder = st => [...st.threads.map(t => t.key), ...cha2sData().list.map(t => t.key)];
  const cha2sDisplayIdx = (key, st) => cha2sListOrder(st).indexOf(key) + 1;
  const cha2sFilter = (t, mode) => {
    let nums = [];
    if (mode === 'all') {
      for (let n = 1; n <= Math.min(t.count, 1000); n++) nums.push(n);
      Object.keys(t.stored).forEach(n => { if (+n > 1000) nums.push(+n); });
    } else if (mode === 'l50' || mode === 'top') {
      const lim = mode === 'l50' ? 50 : 10;
      nums = [1];
      for (let n = Math.max(2, t.count - lim + 1); n <= t.count; n++) nums.push(n);
      nums = [...new Set(nums)].filter(n => n <= t.count);
    } else {
      const m = /^r(\d+)-(\d+)$/.exec(mode || '');
      if (m) for (let n = +m[1]; n <= Math.min(+m[2], t.count); n++) nums.push(n);
      else nums = [1];
    }
    return nums.map(n => cha2sPostFor(t, n)).filter(Boolean);
  };
  const cha2sBody = (lines, key) => lines.map(ln => esc(ln)
    .replace(/\u0001([^\u0002]*)\u0002/g, '<button type="button" class="cha2s-blink">$1</button>')
    .replace(/&gt;&gt;(\d+)/g, `<button type="button" class="cha2s-blink" data-anchor="$1" data-key="${key}">&gt;&gt;$1</button>`)).join('<br>');
  const cha2sPost = (p, key) => `<dt data-num="${p.num}"><button type="button" class="cha2s-num" data-res="${p.num}" data-key="${key}" title="&gt;&gt;${p.num}を書き込む">${p.num}</button> 名前：${p.sage
      ? `<button type="button" class="cha2s-sage"><b>${esc(p.name)}</b></button> ：`
      : `<font color="forestgreen"><b>${esc(p.name)}</b></font> `}${esc(p.date)}${p.own
      ? ` <button type="button" class="cha2s-blink cha2s-editlink" data-edit="${p.num}" data-key="${key}">編集</button>` : ''}</dt>
    <dd data-num-dd="${p.num}">${cha2sBody(p.lines, key)}<br><br></dd>`;
  const cha2sRangeLinks = t => { let s = '';
    for (let a = 101; a <= t.count; a += 100)
      s += ` <button type="button" class="cha2s-blink" data-mode="r${a}-${a + 99}" data-key="${t.key}">${a}-${a + 99}</button>`;
    return s; };
  const cha2sThreadHTML = (t, idx, prevKey, nextKey, st) => {
    const shown = cha2sFilter(t, cha2sModes[t.key] || 'top');
    return `<section class="cha2s-box cha2s-thread" id="cha2s-anchor-${t.key}" data-key="${t.key}"><div class="cha2s-boxin">
    <div class="cha2s-tnav"><button type="button" class="cha2s-jump" data-jump="menu">■</button><button type="button" class="cha2s-jump cha2s-prev" data-jumpkey="${prevKey || t.key}">▲</button><button type="button" class="cha2s-jump cha2s-next" data-jumpkey="${nextKey || t.key}">▼</button></div>
    <b><span class="cha2s-idxcount">【${idx}:${t.count}】</span><span class="cha2s-ttitle">${esc(t.title)}</span></b>
    <div class="cha2s-be"><button type="button" class="cha2s-blink">nero</button>チェック<input type="button" value="2BP" style="border-color:aliceblue;background-color:aliceblue;color:teal;border-style:inset;font-weight:bold"><input type="button" value="BRZ" style="border-color:chocolate;background-color:chocolate"><input type="button" value="PLT" style="border-color:darkslateblue;background-color:darkslateblue;color:khaki"><input type="button" value="DIA" style="border-color:brown;background-color:brown;color:khaki"><input type="button" value="S★" style="border-color:gold;background-color:gold;color:red"></div>
    <dl class="cha2s-dl">${shown.length ? shown.map(p => cha2sPost(p, t.key)).join('')
      : '<dd class="cha2s-nores">この範囲のレスはありません<br><br></dd>'}
    <dd><form class="cha2s-write" data-thread="${t.key}"><input type="submit" value="書き込む" name="submit"> 名前：<input type="text" name="FROM" size="19" value="${esc(st.name)}"> E-mail：<input type="text" name="mail" size="19" value="${esc(st.mail)}">
    <ul><textarea rows="5" cols="64" wrap="OFF" name="MESSAGE"></textarea><br>
    <b><button type="button" class="cha2s-blink" data-mode="all" data-key="${t.key}">全部読む</button> <button type="button" class="cha2s-blink" data-mode="l50" data-key="${t.key}">最新50</button> <button type="button" class="cha2s-blink" data-mode="r1-100" data-key="${t.key}">1-100</button>${cha2sRangeLinks(t)} <button type="button" class="cha2s-blink" data-jump="menu">板のトップ</button> <button type="button" class="cha2s-blink" data-reload="${t.key}">リロード</button></b></ul></form></dd></dl>
    </div></section>`;
  };
  const cha2sListHTML = st => cha2sListOrder(st).slice(0, 200).map((key, i) => {
    const t = cha2sThreadObj(key, st);
    return `<button type="button" class="cha2s-blink" data-soudan-open="${key}">${i + 1}:</button> <button type="button" class="cha2s-blink" data-soudan-open="${key}">${esc(t.title)} (${t.count})</button>`;
  }).join('　');
  const cha2sPreviewKeys = st => {
    const d = cha2sData();
    const keys = [...st.threads.map(t => t.key),
      ...d.previews.map(pv => d.list[pv.idx - 1] && d.list[pv.idx - 1].key).filter(Boolean)];
    for (const k of st.opened) if (!keys.includes(k) && cha2sThreadObj(k, st)) keys.push(k);
    return keys;
  };
  const cha2sScrollEl = (root, el, pad) => { const main = root.querySelector('.cha2s-main');
    if (main && el) main.scrollTop += el.getBoundingClientRect().top - main.getBoundingClientRect().top - (pad || 0); };
  const cha2sFixNav = root => { const secs = [...root.querySelectorAll('.cha2s-thread')];
    secs.forEach((sec, i) => { const n = secs.length;
      const pv = sec.querySelector('.cha2s-prev'), nx = sec.querySelector('.cha2s-next');
      if (pv) pv.dataset.jumpkey = secs[(i - 1 + n) % n].dataset.key;
      if (nx) nx.dataset.jumpkey = secs[(i + 1) % n].dataset.key; }); };
  const cha2sRefresh = (root, key, opts) => {
    const st = cha2sLoad(), t = cha2sThreadObj(key, st);
    const sec = root.querySelector(`.cha2s-thread[data-key="${key}"]`);
    if (!t || !sec) return null;
    const draft = (sec.querySelector('.cha2s-write textarea') || {}).value || '';
    const tmp = document.createElement('div');
    tmp.innerHTML = cha2sThreadHTML(t, cha2sDisplayIdx(key, st), key, key, st);
    const neu = tmp.firstElementChild;
    sec.replaceWith(neu);
    if (draft) neu.querySelector('.cha2s-write textarea').value = draft;
    cha2sFixNav(root);
    if (opts && opts.title) cha2sScrollEl(root, neu, 0);
    return neu;
  };
  const cha2sRenumber = root => { const st = cha2sLoad();
    root.querySelectorAll('.cha2s-thread').forEach(sec => {
      const t = cha2sThreadObj(sec.dataset.key, st), el = sec.querySelector('.cha2s-idxcount');
      if (t && el) el.textContent = `【${cha2sDisplayIdx(t.key, st)}:${t.count}】`; });
    const lf = root.querySelector('.cha2s-listitems');
    if (lf) lf.innerHTML = cha2sListHTML(st); };
  const cha2sHighlight = (root, key, num) => {
    const sec = root.querySelector(`.cha2s-thread[data-key="${key}"]`);
    const dt = sec && sec.querySelector(`dt[data-num="${num}"]`);
    if (!dt) return false;
    cha2sScrollEl(root, dt, 8);
    dt.classList.add('cha2s-hl');
    if (dt.nextElementSibling) dt.nextElementSibling.classList.add('cha2s-hl');
    setTimeout(() => { dt.classList.remove('cha2s-hl');
      if (dt.nextElementSibling) dt.nextElementSibling.classList.remove('cha2s-hl'); }, 1600);
    return true;
  };
  const cha2sStamp = () => { const now = XP.now(), pad = n => String(n).padStart(2, '0');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let id = ''; for (let i = 0; i < 9; i++) id += chars[Math.floor(Math.random() * chars.length)];
    return `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())}(${'日月火水木金土'[now.getDay()]}) ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ID:${id}`; };
  const cha2sOwnPost = (st, key, num) => {
    const ut = st.threads.find(t => t.key === key);
    const arr = ut ? ut.posts : (st.replies[key] || []);
    return arr.find(p => p.num === num && p.own) || null;
  };
  const cha2sNewBtnHTML = '<form class="cha2s-newform"><br><input type="submit" value="新規スレッド作成画面へ" name="submit"></form>';
  add({
    id: 'cha2-soudan', title: '人生相談＠2ちゃんねろ掲示板', url: 'gimpo.2cha.net/jinsei',
    keywords: '人生相談 jinsei 掲示板', description: '人生相談板（2ちゃんねろ）。',
    handle(event) {
      const root = event.target.closest && event.target.closest('.cha2s');
      if (!root) return;
      if (event.type === 'change') {
        const inp = event.target;
        if ((inp.name === 'FROM' || inp.name === 'mail') &&
            inp.closest('.cha2s-write, .cha2s-newform2')) {
          const st = cha2sLoad();
          st.name = inp.closest('form').FROM.value;
          st.mail = inp.closest('form').mail.value;
          cha2sSave(st);
          root.querySelectorAll('.cha2s-write, .cha2s-newform2').forEach(f => {
            if (f.FROM) f.FROM.value = st.name;
            if (f.mail) f.mail.value = st.mail;
          });
        }
        return;
      }
      if (event.type === 'click') {
        const b = event.target.closest('button');
        if (!b) return;
        const d = b.dataset;
        if (d.jump === 'menu') {
          cha2sScrollEl(root, root.querySelector('#cha2s-anchor-menu'), 0);
        } else if (d.jumpkey) {
          cha2sScrollEl(root, root.querySelector(`.cha2s-thread[data-key="${d.jumpkey}"]`), 0);
        } else if (d.soudanOpen) {
          const key = d.soudanOpen;
          let sec = root.querySelector(`.cha2s-thread[data-key="${key}"]`);
          if (!sec) {
            const st = cha2sLoad(), t = cha2sThreadObj(key, st);
            if (!t) return;
            if (!st.opened.includes(key)) { st.opened.push(key); cha2sSave(st); }
            const center = root.querySelector('.cha2s-newcenter');
            center.insertAdjacentHTML('beforebegin',
              cha2sThreadHTML(t, cha2sDisplayIdx(key, st), key, key, st) + '<br>');
            cha2sFixNav(root);
            sec = root.querySelector(`.cha2s-thread[data-key="${key}"]`);
          }
          cha2sScrollEl(root, sec, 0);
        } else if (d.mode) {
          cha2sModes[d.key] = d.mode;
          cha2sRefresh(root, d.key, {title: true});
        } else if (d.reload) {
          cha2sModes[d.reload] = 'top';
          cha2sRefresh(root, d.reload, {title: true});
        } else if (d.anchor) {
          const num = +d.anchor;
          if (!cha2sHighlight(root, d.key, num)) {
            const a = Math.floor((num - 1) / 100) * 100 + 1;
            cha2sModes[d.key] = `r${a}-${a + 99}`;
            cha2sRefresh(root, d.key);
            cha2sHighlight(root, d.key, num);
          }
        } else if (d.res) {
          const sec = root.querySelector(`.cha2s-thread[data-key="${d.key}"]`);
          const ta = sec && sec.querySelector('.cha2s-write textarea');
          if (ta) {
            ta.value += (ta.value && !ta.value.endsWith('\n') ? '\n' : '') + '>>' + d.res + '\n';
            ta.focus();
          }
        } else if (d.edit) {
          const key = d.key, num = +d.edit, st = cha2sLoad();
          const post = cha2sOwnPost(st, key, num);
          const sec = root.querySelector(`.cha2s-thread[data-key="${key}"]`);
          const dd = sec && sec.querySelector(`dd[data-num-dd="${num}"]`);
          if (!post || !dd || sec.querySelector('.cha2s-editform')) return;
          const wrap = document.createElement('div');
          wrap.innerHTML = `<dd><form class="cha2s-editform" data-thread="${key}" data-num="${num}">名前：<input type="text" name="FROM" size="19" value="${esc(post.name)}"><br><textarea rows="5" cols="64" wrap="OFF" name="MESSAGE">${esc(post.lines.join('\n'))}</textarea><br><input type="submit" value="保存"> <button type="button" class="cha2s-cancel" data-editcancel="1">キャンセル</button></form><br></dd>`;
          dd.after(wrap.firstElementChild);
          sec.querySelector('.cha2s-editform textarea').focus();
        } else if (d.editcancel) {
          const dd = b.closest('dd');
          if (dd) dd.remove();
        } else if (d.newcancel) {
          const form = b.closest('.cha2s-newform2');
          if (form) form.outerHTML = cha2sNewBtnHTML;
        }
        return;
      }
      if (event.type === 'submit') {
        event.preventDefault();
        const f = event.target;
        if (f.classList.contains('cha2s-newform')) {
          const st = cha2sLoad();
          f.outerHTML = `<form class="cha2s-newform2">タイトル：<input type="text" name="subject" size="40"><br>名前：<input type="text" name="FROM" size="19" value="${esc(st.name)}"> E-mail：<input type="text" name="mail" size="19" value="${esc(st.mail)}"><br><textarea rows="5" cols="64" wrap="OFF" name="MESSAGE"></textarea><br><input type="submit" value="書き込む"> <button type="button" class="cha2s-cancel" data-newcancel="1">キャンセル</button></form>`;
          root.querySelector('.cha2s-newform2 input[name=subject]').focus();
          return;
        }
        if (f.classList.contains('cha2s-newform2')) {
          const title = (f.subject.value || '').trim();
          const msg = (f.MESSAGE.value || '').trim();
          if (!title || !msg) return;
          const st = cha2sLoad();
          st.name = f.FROM.value; st.mail = f.mail.value;
          const key = 'u' + Date.now().toString(36);
          st.threads.unshift({key, title, posts: [{num: 1,
            name: (f.FROM.value || '').trim() || 'マジレスさん',
            sage: /sage/i.test(f.mail.value || ''), date: cha2sStamp(),
            lines: msg.split('\n'), own: true}]});
          cha2sSave(st);
          const t = cha2sThreadObj(key, st);
          const first = root.querySelector('.cha2s-thread');
          const html = cha2sThreadHTML(t, 1, key, key, st) + '<br>';
          if (first) first.insertAdjacentHTML('beforebegin', html);
          else root.querySelector('.cha2s-newcenter').insertAdjacentHTML('beforebegin', html);
          f.outerHTML = cha2sNewBtnHTML;
          cha2sFixNav(root);
          cha2sRenumber(root);
          root.querySelectorAll('.cha2s-write').forEach(x => {
            if (x.FROM) x.FROM.value = st.name;
            if (x.mail) x.mail.value = st.mail;
          });
          cha2sScrollEl(root, root.querySelector(`.cha2s-thread[data-key="${key}"]`), 0);
          return;
        }
        if (f.classList.contains('cha2s-editform')) {
          const key = f.dataset.thread, num = +f.dataset.num;
          const msg = (f.MESSAGE.value || '').trim();
          if (!msg) return;
          const st = cha2sLoad(), post = cha2sOwnPost(st, key, num);
          if (!post) return;
          post.name = (f.FROM.value || '').trim() || 'マジレスさん';
          post.lines = msg.split('\n');
          cha2sSave(st);
          cha2sRefresh(root, key);
          cha2sHighlight(root, key, num);
          return;
        }
        if (!f.classList.contains('cha2s-write')) return;
        const msg = (f.MESSAGE.value || '').trim();
        if (!msg) return;
        const key = f.dataset.thread, st = cha2sLoad(), t = cha2sThreadObj(key, st);
        if (!t) return;
        st.name = f.FROM.value; st.mail = f.mail.value;
        const num = t.count + 1;
        const post = {num, name: (f.FROM.value || '').trim() || 'マジレスさん',
          sage: /sage/i.test(f.mail.value || ''), date: cha2sStamp(),
          lines: msg.split('\n'), own: true};
        const ut = st.threads.find(x => x.key === key);
        if (ut) ut.posts.push(post);
        else (st.replies[key] = st.replies[key] || []).push(post);
        cha2sSave(st);
        if (/^r\d/.test(cha2sModes[key] || '')) cha2sModes[key] = 'top';
        cha2sRefresh(root, key);
        cha2sRenumber(root);
        root.querySelectorAll('.cha2s-write, .cha2s-newform2').forEach(x => {
          if (x.FROM) x.FROM.value = st.name;
          if (x.mail) x.mail.value = st.mail;
        });
        const ta = root.querySelector(`.cha2s-thread[data-key="${key}"] .cha2s-write textarea`);
        if (ta) ta.value = '';
        cha2sHighlight(root, key, num);
      }
    },
    render: () => {
      const st = cha2sLoad();
      const pkeys = cha2sPreviewKeys(st);
      return `<div class="w09 cha2b cha2s">
      <div class="cha2b-pane cha2s-pane-menu"><aside class="cha2b-menu cha2s-menu cha2b-scroll">${cha2sMenu()}</aside>${cha2bSb()}</div>
      <div class="cha2b-pane cha2b-pane-main"><main class="cha2s-main cha2b-scroll">
        <div class="cha2s-topbar"><span>&nbsp;&nbsp;2ちゃんねろ&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;<button type="button" class="cha2s-blink cha2s-small" data-url="menu.2cha.net/bbsmenu.html">掲示板一覧</button></span>
        <span>|&nbsp;&nbsp;<button type="button" class="cha2s-blink">ニュース速報＠2ちゃんねろ掲示板</button>&nbsp;</span></div>
        <div class="cha2s-banner"><img src="assets/2cha-local/jinsei-banner.png" width="400" height="86" alt="人生相談板"></div>
        <section class="cha2s-box"><div class="cha2s-boxin">
          <div class="cha2s-rulehead"><font size="+1"><b>人生相談＠2ちゃんねろ掲示板</b></font>
          <span class="cha2s-mode"><button type="button" class="cha2s-readcgi">read.nero.cgi モード切替</button>&nbsp; <button type="button" class="cha2s-jump" data-jump="menu">■</button><button type="button" class="cha2s-jump" data-jumpkey="${pkeys[0] || 'menu'}">▼</button></span></div>
          <center class="cha2s-small"><button type="button" class="cha2s-blink">ほのぼのニュース</button><br>いぢめる？</center>
          <br><br><br><b>人生相談板＠2ちゃんねろ掲示板　ローカルルール</b><br><br>
          <ul class="cha2s-rules">◆利用者のみなさんへ<br><br>
          人生相談板では　相談すること、それに答えること　このやりとりが大事です。<br>
          独り言や自説の主張・雑談・馴れ合いなどは禁止です。各々の専門板へ。<br><br>
          ●相談者の方へ<br>
          ・短期の質問・相談ではむやみにスレッドを立てず既存のスレを活用しましょう。<br>
          ・長期が見込まれる場合はタイトルとテンプレで相談趣旨の明確なスレッドを立てましょう。<br>
          ・類似内容の相談がないかまず検索、スレッドの重複・マルチポストは禁止されています。<br><br>
          ●回答者の方へ<br>
          ・相談・回答の趣旨から逸れたスレッドを立てることは認められていません。<br>
          ・スレッドは公共物です、閉鎖的使用にならぬよう常に心掛けましょう。<br><br>
          ●コテハンスレッドについて<br>
          ・コテハンスレッドは原則禁止です、認められているのは相談・回答を目的とするもののみです。<br>
          ・相談者・回答者ともにタイトルに固定ハンドルは入れられません。<br>
          ・テンプレ内に使用できるのは相談者本人の固定ハンドルのみです。<br>
          ・事前に本人承諾のないスレ立ては禁止です。<br><br>
          ■2ちゃんねろガイド、削除ガイドラインをよく読んでください。<br>
          ■その他、板利用についての質問は自治スレまで。</ul>
          <br>
          <center><b><button type="button" class="cha2s-blink">書き込む前に読んでね</button> ｜ <button type="button" class="cha2s-blink">2ちゃんねろガイド</button> | <button type="button" class="cha2s-blink">チャット</button> | <button type="button" class="cha2s-blink">ＦＡＱ</button></b></center>
        </div></section>
        <section class="cha2s-box cha2s-listlink"><div class="cha2s-boxin"><center><font size="2"><button type="button" class="cha2s-blink" data-url="menu.2cha.net/bbsmenu.html">■<b>掲示板一覧</b>■</button></font></center></div></section><br>
        <section class="cha2s-box"><div class="cha2s-boxin">
          <img src="assets/2cha-soudan-orig/46860.gif" width="468" height="60" alt="">
          <div class="cha2s-iframead" aria-hidden="true"></div>
        </div></section>
        <section class="cha2s-box"><div class="cha2s-boxin">
          <img src="assets/2cha-soudan-orig/ad-banner.gif" width="468" height="60" alt=""><br><br>
          <img src="assets/2cha-soudan-orig/asks468.gif" width="468" height="60" alt="フィルター"><br><br>
          <div class="cha2s-adout"><b><button type="button" class="cha2s-blink">広告出稿のお問い合わせ</button></b></div>
        </div></section>
        <section class="cha2s-box" id="cha2s-anchor-menu"><div class="cha2s-boxin cha2s-list"><font size="2" class="cha2s-listitems">${cha2sListHTML(st)}</font>
          <div class="cha2s-listall"><font size="2"><button type="button" class="cha2s-blink"><b>スレッド一覧はこちら</b></button></font></div>
        </div></section>
        <center><form class="cha2s-noticeform"><div class="cha2s-notice">
          <div class="cha2s-noticebody"><button type="button" class="cha2s-noticelink"><font size="2"><br><br>【大切なお知らせ】<br>2ちゃんねろのサーバーを1/4に減らします。</font></button></div>
          <div class="cha2s-noticefoot"><button type="button" class="cha2s-blink cha2s-tiny">レンタルサーバー nero-server.example</button></div>
          <div class="cha2s-redbar"><span><input type="text" size="20" name="kenken" value=""> <input type="submit" value="超スレタイ検索">
          <button type="button" class="cha2s-redlink">速報ヘッドライン</button> | <button type="button" class="cha2s-redlink">勢いTOP10</button> | <button type="button" class="cha2s-redlink">うさみみ</button> | <button type="button" class="cha2s-redlink">ろばみみ</button> | <button type="button" class="cha2s-redlink">ねこみみ</button></span>
          <span class="cha2s-powered">powered by <button type="button" class="cha2s-redlink">ねろかんこ</button></span></div>
        </div></form></center>
        <p><br></p>
        ${pkeys.map((key, i) => cha2sThreadHTML(cha2sThreadObj(key, st), cha2sDisplayIdx(key, st), pkeys[(i - 1 + pkeys.length) % pkeys.length], pkeys[(i + 1) % pkeys.length], st) + '<br>').join('')}
        <center class="cha2s-newcenter"><section class="cha2s-box cha2s-newthread"><div class="cha2s-boxin">
          <form class="cha2s-newform"><br><input type="submit" value="新規スレッド作成画面へ" name="submit"></form>
        </div></section><br><br>
        <img src="assets/2cha-soudan-orig/counter-jinsei.gif" width="88" height="31" alt=""><br>
        <b>どのような形の削除依頼であれ公開させていただきます</b><br></center><br>
        <div class="cha2s-foot"><button type="button" class="cha2s-blink" data-url="www.2cha.net">2ちゃんねろ</button> BBS.NERO - 2009/01/12 (NeroCGI) +<button type="button" class="cha2s-blink">NEROQ</button> +ByeNero=ON +NBM +Nero54/54M +Namba24=20<br> ページのおしまいだよ。。と</div>
      </main>${cha2bSb()}</div>
    </div>`;
    }
  });

  /* ---------------- 中日翻译在线（古早翻译站，假翻译：10段示例对照） ---------------- */
  const FY_SAMPLES = [
    ['天气预报', '明日は晴れるでしょう。最高気温は二十五度で、洗濯日和になりそうです。',
      '明天将会放晴。最高气温二十五度，看来会是个适合洗衣服的好天气。'],
    ['学校生活', '私は毎朝七時に起きて、自転車で学校へ行きます。授業は八時半から始まります。',
      '我每天早上七点起床，骑自行车去学校。课程从八点半开始。'],
    ['电车晚点', '人身事故の影響で、電車は三十分ほど遅れています。ご迷惑をおかけして申し訳ございません。',
      '受人身事故影响，电车晚点了大约三十分钟。给您带来不便，我们深表歉意。'],
    ['给朋友的信', 'お元気ですか。こちらはもうすっかり秋らしくなりました。近いうちにまた会いましょう。',
      '你好吗？这边已经完全是秋天的样子了。我们找个时间再见面吧。'],
    ['新闻报道', '市内では昨日、強い雨が降り、川の水位が上がりました。市役所は住民に注意を呼びかけています。',
      '市内昨天降下大雨，河流水位上涨。市政府呼吁居民注意防范。'],
    ['家常菜谱', 'まず野菜を洗って、一口大に切ります。フライパンに油を熱し、塩と醤油で味を調えます。',
      '先把蔬菜洗净，切成一口大小。在平底锅里热油，用盐和酱油调味。'],
    ['旅行计划', '来月、友達と京都へ旅行に行く予定です。古いお寺や庭園をゆっくり見て回りたいです。',
      '下个月我打算和朋友去京都旅行。想慢慢参观古老的寺庙和庭园。'],
    ['电脑故障', 'パソコンの電源が入らなくなりました。修理に出す前に、大切なデータを保存しておくべきでした。',
      '电脑开不了机了。送去修理之前，本应该先把重要数据保存好。'],
    ['四季', '春は桜、夏は海、秋は紅葉、冬は雪。日本の四季はそれぞれに美しいと思います。',
      '春天有樱花，夏天有大海，秋天有红叶，冬天有雪。我觉得日本的四季各有各的美。'],
    ['图书馆', '図書館では静かにしなければなりません。本を借りるときは、学生証を忘れないでください。',
      '在图书馆里必须保持安静。借书的时候，请不要忘记带学生证。']
  ];
  // 未收录文本的逐词拼凑词典（古早机器翻译感）
  const FY_DICT_JA = [['私','我'],['あなた','你'],['今日','今天'],['明日','明天'],['昨日','昨天'],
    ['学校','学校'],['先生','老师'],['友達','朋友'],['天気','天气'],['雨','雨'],['雪','雪'],
    ['電車','电车'],['本','书'],['映画','电影'],['音楽','音乐'],['ありがとう','谢谢'],
    ['おはよう','早上好'],['こんにちは','你好'],['さようなら','再见'],['日本','日本'],
    ['中国','中国'],['学生','学生'],['会社','公司'],['家','家'],['猫','猫'],['犬','狗'],
    ['は',''],['が',''],['を',''],['に','在'],['へ','去'],['と','和'],['の','的'],
    ['です','是'],['ます',''],['した','了'],['して',''],['。','。'],['、','，']];
  const FY_DICT_ZH = [['我','私'],['你','あなた'],['今天','今日'],['明天','明日'],['昨天','昨日'],
    ['学校','学校'],['老师','先生'],['朋友','友達'],['天气','天気'],['下雨','雨が降る'],
    ['电车','電車'],['书','本'],['电影','映画'],['音乐','音楽'],['谢谢','ありがとう'],
    ['早上好','おはようございます'],['你好','こんにちは'],['再见','さようなら'],
    ['日本','日本'],['中国','中国'],['学生','学生'],['公司','会社'],['家','家'],
    ['猫','猫'],['狗','犬'],['是','です'],['的','の'],['了','しました'],['去','へ行く'],
    ['在','に'],['和','と'],['。','。'],['，','、']];
  let fyJa = '', fyZh = '', fyMsg = '日文または中文を入力して「翻訳」ボタンを押してください。（请输入日文或中文，然后点击翻译按钮。）';
  const fyNorm = s => String(s || '').replace(/[\s　]+/g, '').replace(/[。．.！!？?、,，]/g, '');
  function fyTranslate(text, dir) {
    const input = String(text || '').trim();
    if (!input) return {out: '', msg: '※ 入力が空です。文章を入力してください。（输入为空，请先输入文章。）'};
    const n = fyNorm(input);
    const hit = FY_SAMPLES.find(([, ja, zh]) => {
      const s = fyNorm(dir === 'ja' ? ja : zh);
      return n === s || (n.length >= 6 && (s.includes(n) || n.includes(s)));
    });
    if (hit) return {out: dir === 'ja' ? hit[2] : hit[1],
      msg: `翻訳が完了しました。（翻译完成。示例「${hit[0]}」）`};
    const dict = dir === 'ja' ? FY_DICT_JA : FY_DICT_ZH;
    let out = input;
    for (const [from, to] of dict) out = out.split(from).join(to ? ` ${to} ` : ' ');
    out = out.replace(/\s+/g, ' ').replace(/ ([。，、！？])/g, '$1').trim();
    return {out, msg: '※ 辞書にない単語が含まれているため、一部そのまま表示されています。（含有词典未收录的词语，部分原文照样显示。建议使用下方示例文章。）'};
  }
  const FY_ADS = [
    ['assets/2cha-soudan-orig/46860.gif', '広告'],
    ['assets/2cha-board-orig/banner-credit.gif', '広告'],
    ['assets/2cha-soudan-orig/ad-banner.gif', '広告'],
    ['assets/2cha-board-orig/banner-buy.gif', '広告'],
    ['assets/2cha-board-orig/banner-isupport.gif', '広告']
  ];
  const FY_LINKS = [
    ['东州外国语大学陈建国教授研究室', 'www.dongzhou-fanyi.com'],
    ['东州外国语大学日本语学院', 'www.dongzhou-fanyi.com'],
    ['中日翻译研究会（东州分会）', 'www.dongzhou-fanyi.com'],
    ['日语能力考试报名中心', 'www.dongzhou-fanyi.com'],
    ['新编日汉词典 在线版', 'www.dongzhou-fanyi.com'],
    ['留学日本咨询室', 'www.dongzhou-fanyi.com'],
    ['2ちゃんねろ掲示板', 'www.2cha.net'],
    ['人生相談＠2ちゃんねろ', 'gimpo.2cha.net/jinsei']
  ];
  add({
    id: 'fanyi', title: '中日翻译在线 - 东州翻译网', url: 'www.dongzhou-fanyi.com',
    keywords: '翻译 中日翻译 日中翻译 在线翻译 日语 翻译网',
    description: '中日翻译在线，东州外国语大学陈建国教授研究室监修，2009年版。',
    handle(event, api) {
      if (event.type !== 'click') return;
      const sample = event.target.closest('[data-fy-sample]');
      if (sample) {
        const s = FY_SAMPLES[Number(sample.dataset.fySample)];
        if (s) { fyJa = s[1]; fyZh = ''; fyMsg = `示例「${s[0]}」を読み込みました。「日译中」を押してください。（已载入示例，请点击日译中。）`; api.refresh(); }
        return;
      }
      const btn = event.target.closest('[data-fy]');
      if (!btn) return;
      const jaBox = api.view.querySelector('[data-fy-ja]');
      const zhBox = api.view.querySelector('[data-fy-zh]');
      if (jaBox) fyJa = jaBox.value;
      if (zhBox) fyZh = zhBox.value;
      if (btn.dataset.fy === 'ja2zh') {
        const r = fyTranslate(fyJa, 'ja'); fyZh = r.out; fyMsg = r.msg;
      } else if (btn.dataset.fy === 'zh2ja') {
        const r = fyTranslate(fyZh, 'zh'); fyJa = r.out; fyMsg = r.msg;
      } else if (btn.dataset.fy === 'clear') {
        fyJa = ''; fyZh = ''; fyMsg = '入力を消去しました。（已清空输入。）';
      }
      api.refresh();
    },
    render: () => `<div class="w09 fy"><div class="wrap fy-wrap">
      <div class="fy-top"><span>${L('www.dongzhou-fanyi.com', '设为首页')} | ${L('www.dongzhou-fanyi.com', '加入收藏')} | ${L('www.dongzhou-fanyi.com', '联系我们')}</span>
        <span>东州外国语大学 陈建国教授研究室 监修</span></div>
      <div class="fy-head">
        <div class="fy-logo">中日翻译<span>在线</span></div>
        <div class="fy-headsub">日中翻訳オンライン　www.dongzhou-fanyi.com<br>
          <span class="gray">辞書収録語数 128,456語　最终更新：2009年6月30日</span></div>
        <div class="fy-counter">访问计数<br><img src="assets/2cha-board-orig/counter.gif" width="88" height="31" alt="counter"></div>
      </div>
      <div class="fy-nav">${['首页', '日译中', '中译日', '日汉词典', '汉日词典', '翻译论坛', '留学咨询', '关于本站'].map((n, i) =>
        i === 0 ? `<b>${n}</b>` : L('www.dongzhou-fanyi.com', n)).join('')}</div>
      <div class="fy-cols">
        <div class="fy-main">
          <div class="fy-boxhead"><b>■ 日文</b><span>（日本語を入力してください）</span>
            <span class="fy-count">${fyJa.length} 字</span></div>
          <textarea class="fy-text" data-fy-ja rows="7" spellcheck="false"
            placeholder="ここに日本語の文章を入力してください…">${esc(fyJa)}</textarea>
          <div class="fy-btns">
            <button type="button" class="fy-btn fy-btn-main" data-fy="ja2zh">▼ 日译中 翻訳</button>
            <button type="button" class="fy-btn fy-btn-main" data-fy="zh2ja">▲ 中译日 翻訳</button>
            <button type="button" class="fy-btn" data-fy="clear">清空 消去</button>
          </div>
          <div class="fy-boxhead"><b>■ 中文</b><span>（请输入中文文章）</span>
            <span class="fy-count">${fyZh.length} 字</span></div>
          <textarea class="fy-text" data-fy-zh rows="7" spellcheck="false"
            placeholder="在这里输入中文文章…">${esc(fyZh)}</textarea>
          <p class="fy-msg">${esc(fyMsg)}</p>
          <div class="fy-samples"><b>▼ 示例文章（点击载入日文框）：</b><br>
            ${FY_SAMPLES.map((s, i) =>
              `<button type="button" class="lnk" data-fy-sample="${i}">${i + 1}. ${esc(s[0])}</button>`).join('　')}
          </div>
          <div class="fy-note">※ 本站翻译结果仅供参考，正式文件请委托专业翻译机构。<br>
            ※ 翻訳結果は参考用です。正式な文書は専門機関にご依頼ください。</div>
        </div>
        <aside class="fy-side">
          <div class="fy-adlabel">- 广告 -</div>
          ${FY_ADS.map(([src, alt]) =>
            `<img class="fy-ad" src="${src}" width="468" height="60" alt="${alt}">`).join('')}
          <div class="fy-links"><h3>■ 相关链接</h3>
            ${FY_LINKS.map(([label, url]) => `<p>・${L(url, label)}</p>`).join('')}
          </div>
          <img class="fy-ad75" src="assets/2cha-soudan-orig/7575.gif" width="75" height="75" alt="広告">
          <div class="fy-side-note">広告出稿のお問い合わせ<br>广告投放请联系站长</div>
        </aside>
      </div>
      <div class="foot">东州翻译网 ©2005-2009 东州外国语大学陈建国教授研究室<br>
        地址：东州市学院路88号　电话：010-8888-2009　京ICP备09088888号</div>
    </div></div>`
  });
})();
