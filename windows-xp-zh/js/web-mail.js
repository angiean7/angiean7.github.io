'use strict';
/* QQ邮箱 2009 年版内置页：登录/首页/收发信/通讯录/设置，离线手写还原，
   版式照用户截图，logo 为文字排版，无官方图片资产。数据存 state.mail。 */
(() => {
  const {esc, webPages: pages, state, persist} = XP;
  // 主人昵称与 QQ 主面板同步（换头像面板里改，存 q0-profile，默认*～雪～*）
  const ownerNick = () => {
    try {
      const n = (JSON.parse(localStorage.getItem('q0-profile') || '{}') || {}).nick;
      return typeof n === 'string' && n.trim() ? n.trim() : '*～雪～*';
    } catch { return '*～雪～*'; }
  };
  const displayNick = s => String(s.account) === '836198725' ? ownerNick() : (s.nick || s.account);

  const SEED = [
    {folder:'inbox', from:'QQ会员 <vip@qq.com>', subject:'您的QQ会员已成功开通', date:'2009-12-20 10:24', unread:true, star:true,
     body:'尊敬的QQ会员：\n\n您好！您的QQ会员服务已成功开通，有效期至2010年1月20日。\n会员专享：红色昵称、会员图标、等级加速、魔法表情……\n\n感谢您对QQ会员的支持！\n\nQQ会员团队'},
    {folder:'inbox', from:'小雪 <xiaoxue2009@qq.com>', subject:'元旦去哪儿玩呀', date:'2009-12-22 21:03', unread:true, star:false,
     body:'在吗在吗~~\n\n元旦放假三天，我们宿舍打算去滑冰，你来不来？\n记得带手套，去年你冻得直哆嗦哈哈。\n\n回我邮件或者QQ上说都行！\n\n小雪'},
    {folder:'inbox', from:'QQ空间 <qzone@qq.com>', subject:'您有一条新的空间留言', date:'2009-12-22 18:47', unread:true, star:false,
     body:'您好：\n\n您的好友 〆雪美ゞ 在您的QQ空间留言板留了言：\n“踩踩，回踩哦~~空间换新皮肤啦”\n\n登录QQ空间即可查看回复。'},
    {folder:'inbox', from:'腾讯同学录 <tongxue@qq.com>', subject:'老同学邀请您加入班级', date:'2009-12-21 09:15', unread:false, star:false,
     body:'您好：\n\n您的老同学邀请您加入腾讯同学录的班级通讯录。\n加入后可以找到失散多年的老同学，查看班级相册和留言。\n\n腾讯同学录'},
    {folder:'inbox', from:'QQ邮箱订阅 <dingyue@qq.com>', subject:'《每日一笑》第128期', date:'2009-12-23 07:30', unread:true, star:false,
     body:'《每日一笑》第128期\n\n老师：小明，你为什么迟到？\n小明：我梦见自己去参加足球比赛，踢了加时赛。\n老师：那你呢，小刚？\n小刚：我梦见自己是裁判，等他踢完。\n\n——订阅刊物由QQ邮箱订阅中心发送'},
    {folder:'inbox', from:'系统管理员 <admin@qq.com>', subject:'QQ邮箱2G容量免费升级通知', date:'2009-12-18 12:00', unread:false, star:true,
     body:'尊敬的用户：\n\n您的QQ邮箱容量已免费升级至2048M！\n同时支持500M超大附件中转站，发送大文件更方便。\n\nQQ邮箱团队'},
    {folder:'inbox', from:'阿哲 <azhe_88@qq.com>', subject:'Re: 上次说的那首歌', date:'2009-12-17 23:41', unread:false, star:false, attachments:[{name:'有何不可.mp3',size:3870720}],
     body:'歌名想起来了，是许嵩的《有何不可》！\n我QQ空间音乐盒里就有，你去听听。\n\n对了，周末打球别忘了带球。'},
    {folder:'group', from:'高三(2)班群 <group@qq.com>', subject:'[群邮件] 元旦联欢会节目报名', date:'2009-12-22 20:12', unread:true, star:false,
     body:'各位同学：\n\n元旦联欢会节目开始报名啦！唱歌、跳舞、小品都可以。\n请在本周五之前把节目名报给文艺委员。\n\n班长'},
    {folder:'group', from:'动漫社群 <group@qq.com>', subject:'[群邮件] 周六社团活动通知', date:'2009-12-19 15:30', unread:false, star:false,
     body:'本周六下午两点，社团活动室，带上你们的画稿。\n这次主题是新年贺图，画好的可以贴到社团墙上。'},
    {folder:'sent', from:'我', to:'小雪 <xiaoxue2009@qq.com>', subject:'Re: 元旦去哪儿玩呀', date:'2009-12-22 21:20', unread:false, star:false,
     body:'去去去！滑冰我最喜欢了。\n手套这次一定带，去年冻怕了。'},
    {folder:'drafts', from:'我', to:'', subject:'新年快乐！', date:'2009-12-23 09:02', unread:false, star:false,
     body:'新的一年，祝你身体健康，万事如意……（还没写完）'},
    {folder:'spam', from:'幸运抽奖中心 <lucky@prize.example>', subject:'恭喜您中奖啦！！！', date:'2009-12-15 03:33', unread:false, star:false,
     body:'恭喜您成为本站幸运用户，请速汇手续费领取大奖……\n（此邮件已被识别为垃圾邮件）'},
    {folder:'subscribe', from:'QQ邮箱订阅 <dingyue@qq.com>', subject:'《天气预报》哈尔滨一周天气', date:'2009-12-23 06:00', unread:false, star:false,
     body:'哈尔滨未来一周：多云转阵雪，气温-18℃至-8℃。\n出门记得穿厚一点，戴好帽子手套。'},
    /* 加密种子（seedVer2 追加，旧用户只补缺失 id） */
    {folder:'inbox', from:'韩梅梅 <hanmeimei@qq.com>', subject:'借我一下英语笔记呗', date:'2009-12-23 20:14', unread:true, star:false,
     body:'在吗？今天英语课我请假了，笔记借我抄一下呗。\n明天早自习我请你喝豆浆！\n\n梅梅'},
    {folder:'inbox', from:'QQ秀 <qqshow@qq.com>', subject:'您的QQ秀红钻即将到期', date:'2009-12-23 11:02', unread:false, star:false,
     body:'尊敬的用户：\n\n您的QQ秀红钻贵族将于3天后到期，续费可享8折优惠，\n还有新年限定装扮免费领取。\n\nQQ秀团队'},
    {folder:'inbox', from:'妈妈 <mama@qq.com>', subject:'天冷了多穿点', date:'2009-12-22 08:36', unread:false, star:true,
     body:'孩子：\n\n哈尔滨又降温了，出门把羽绒服拉链拉好，帽子手套都戴上。\n元旦回家提前说一声，妈给你包饺子。\n\n妈妈'},
    {folder:'inbox', from:'腾讯游戏 <game@qq.com>', subject:'QQ飞车新年版本开启', date:'2009-12-21 16:48', unread:false, star:false,
     body:'《QQ飞车》新年版本开启：雪山赛道、圣诞套装限时上架，\n登录就送点券，组队比赛还有双倍经验。'},
    {folder:'inbox', from:'同桌 <tongzhuo@qq.com>', subject:'照片发你了看看', date:'2009-12-20 22:19', unread:false, star:false, attachments:[{name:'联欢会照片.zip',size:5242880}],
     body:'上次联欢会的照片都在压缩包里了，你那张大合影拍得最好。\n记得传到空间相册里啊。'},
    {folder:'inbox', from:'QQ音乐 <music@qq.com>', subject:'您收藏的歌曲有更新', date:'2009-12-19 13:05', unread:false, star:false,
     body:'您收藏的歌手许嵩发布了新歌，\n登录QQ音乐即可试听下载，绿钻用户可下载高品质音质。'},
    {folder:'inbox', from:'班长-李雷 <lilei@qq.com>', subject:'期末复习资料汇总', date:'2009-12-18 19:27', unread:true, star:false, attachments:[{name:'期末复习提纲.doc',size:184320}],
     body:'各科复习提纲都整理在附件里了，大家自己下载打印。\n有问题晚自习来问我。\n\n李雷'},
    {folder:'inbox', from:'腾讯新闻 <news@qq.com>', subject:'弹窗新闻：哈尔滨冰雪大世界开园', date:'2009-12-17 09:00', unread:false, star:false,
     body:'【腾讯新闻】哈尔滨冰雪大世界今日开园，\n冰雕城堡、雪地摩托、冰滑梯全部开放，元旦门票预订火爆。'},
    {folder:'inbox', from:'动漫社社长 <dongmanshe@qq.com>', subject:'新年贺图截稿提醒', date:'2009-12-16 21:44', unread:false, star:false,
     body:'贺图这周五截稿，画完的同学把原稿交到社团活动室。\n优秀作品会贴到学校宣传栏，署名哦。'},
    {folder:'group', from:'高三(2)班群 <group@qq.com>', subject:'[群邮件] 寒假作业安排', date:'2009-12-23 17:31', unread:true, star:false,
     body:'寒假作业各科已经布置，清单发在群共享里。\n开学第一天交齐，别拖到最后一天赶工。\n\n班主任'},
    {folder:'subscribe', from:'QQ邮箱订阅 <dingyue@qq.com>', subject:'《星座运势》本周摩羯座', date:'2009-12-22 06:00', unread:false, star:false,
     body:'摩羯座本周运势：学业★★★★，财运★★★，\n周末适合和朋友出门走走，会有小惊喜。'}
  ];

  /* 2009 临床医学/班级作业/动漫资源/广告种子（seedVer3 追加） */
  const SEED3 = [
    {folder:'inbox', from:'教务处 <jiaowuchu@meduniv.edu.cn>', subject:'关于2009年春季学期选课的通知', date:'2009-02-16 09:02', unread:false, star:true, attachments:[{name:'2009春临床医学选课表.xls',size:98304}],
     body:'临床医学专业各年级同学：\n\n2009年春季学期选课系统将于2月20日9:00开放，2月27日17:00关闭。\n本学期必修：内科学、外科学、妇产科学、儿科学、医学影像学。\n选修课每人限选2门，逾期未选者由教务处统一安排。\n\n附件为选课表，请仔细核对学分。\n\n教务处\n2009年2月16日'},
    {folder:'inbox', from:'临床医学院办公室 <linchuang@meduniv.edu.cn>', subject:'见习分组名单公布（附轮转表）', date:'2009-03-02 14:37', unread:false, star:false, attachments:[{name:'临床见习轮转表.doc',size:147456}],
     body:'07级临床医学各班：\n\n本学期临床见习分组名单已公布，见附件轮转表。\n第一轮：内科（3月9日-4月3日），第二轮：外科（4月6日-5月1日）。\n请同学们提前准备白大褂、听诊器，见习期间不得无故缺勤。\n\n临床医学院办公室'},
    {folder:'inbox', from:'王老师-内科学 <wanglaoshi@meduniv.edu.cn>', subject:'内科学平时作业要求', date:'2009-03-11 20:15', unread:false, star:false,
     body:'同学们好：\n\n本学期内科学平时作业共4次，题目见教材课后习题。\n手写或打印均可，每次作业请在周五上课前交到课代表处。\n作业计入平时成绩20%，请认真完成，严禁抄袭。\n\n王老师'},
    {folder:'inbox', from:'学工办 <xuegongban@meduniv.edu.cn>', subject:'关于甲型H1N1流感防控的通知', date:'2009-05-06 08:30', unread:false, star:true,
     body:'全体同学：\n\n近期甲型H1N1流感疫情蔓延，请大家注意个人卫生，勤洗手、多通风。\n如出现发热、咳嗽等症状，请立即到校医院就诊并报告辅导员。\n宿舍每日消毒，近期暂停大型集会活动。\n\n学生工作办公室\n2009年5月6日'},
    {folder:'inbox', from:'考试中心 <kaoshi@meduniv.edu.cn>', subject:'2009年春季学期期末考试安排', date:'2009-06-15 10:00', unread:false, star:false, attachments:[{name:'期末考试安排表.xls',size:65536}],
     body:'各班同学：\n\n期末考试将于7月6日至7月15日进行，具体安排见附件。\n请携带学生证提前15分钟入场，手机关机放入书包。\n作弊者按学校规定严肃处理，取消学位授予资格。\n\n考试中心'},
    {folder:'inbox', from:'附属医院科教科 <kejiaoke@fyhospital.cn>', subject:'暑期临床实习报到通知', date:'2009-06-28 16:44', unread:false, star:false,
     body:'实习同学：\n\n暑期实习报到时间为7月20日上午8:30，地点：附属医院门诊楼五楼会议室。\n请携带实习手册、白大褂、工作鞋。\n实习期间实行考勤制度，夜班需提前与带教老师沟通。\n\n科教科'},
    {folder:'inbox', from:'图书馆 <library@meduniv.edu.cn>', subject:'您借阅的《内科学》即将到期', date:'2009-04-08 07:55', unread:false, star:false,
     body:'读者您好：\n\n您借阅的《内科学》（第7版）将于4月12日到期。\n如需续借，请登录图书馆网站或到服务台办理。\n逾期将按每天0.1元收取滞纳金。\n\n图书馆'},
    {folder:'inbox', from:'辅导员-刘老师 <liulaoshi@meduniv.edu.cn>', subject:'国庆中秋放假及安全教育', date:'2009-09-25 17:20', unread:false, star:false,
     body:'同学们：\n\n今年国庆、中秋双节连休，10月1日至10月8日放假。\n离校同学请登记去向，宿舍关好门窗、切断电源。\n祝大家节日快乐，返校注意交通安全。\n\n刘老师'},
    {folder:'inbox', from:'教务处 <jiaowuchu@meduniv.edu.cn>', subject:'大学英语四六级考试报名通知', date:'2009-09-14 09:12', unread:false, star:false,
     body:'各年级同学：\n\n2009年12月大学英语四、六级考试报名开始。\n报名时间：9月16日-9月25日，报名费30元，以班为单位交到教务处。\n请核对姓名、身份证号，信息错误将影响成绩单发放。\n\n教务处'},
    {folder:'inbox', from:'临床技能中心 <jineng@meduniv.edu.cn>', subject:'心肺复苏技能培训报名', date:'2009-11-03 13:26', unread:true, star:false,
     body:'临床医学专业同学：\n\n临床技能中心将于11月14日举办心肺复苏（CPR）技能培训，\n使用模拟人练习，考核合格者颁发培训证书。\n名额60人，请到技能中心办公室报名，先到先得。\n\n临床技能中心'},
    {folder:'inbox', from:'班长-陈小明 <chenxiaoming@qq.com>', subject:'【催交】内科学作业周五截止！！', date:'2009-03-25 22:41', unread:false, star:false,
     body:'各位：\n\n内科学第二次作业周五上课前交，还没交的抓紧了！\n已经交了的同学不用回，没交的周四晚自习给我。\n老师说了，迟交扣平时分，别怪我没提醒啊。\n\n小明'},
    {folder:'inbox', from:'学习委员-赵雪 <zhaoxue@qq.com>', subject:'外科学实验报告模板发大家了', date:'2009-04-14 19:08', unread:false, star:false, attachments:[{name:'外科学实验报告模板.doc',size:45056}],
     body:'大家好：\n\n外科学实验报告模板在附件里，格式按这个来。\n实验目的、步骤、结果、讨论四部分都要写，字数别太少。\n周三之前交电子版到我邮箱，我汇总打印。\n\n赵雪'},
    {folder:'inbox', from:'同桌-孙鹏 <sunpeng@qq.com>', subject:'作业借我参考一下呗', date:'2009-04-21 23:17', unread:false, star:false,
     body:'哥们，妇产科那道病例分析你写完了没？\n借我参考一下思路，我保证不抄，就是看看格式。\n明天早饭我请，食堂二楼肉夹馍管够。\n\n鹏子'},
    {folder:'inbox', from:'王老师-内科学 <wanglaoshi@meduniv.edu.cn>', subject:'Re: 内科学作业批改反馈', date:'2009-05-12 21:33', unread:false, star:true,
     body:'同学你好：\n\n作业已批改，总体不错。\n第三题心力衰竭分级写得很好，但第四题用药剂量有误，\n请对照教材第218页订正，下次作业一并交上。\n\n王老师'},
    {folder:'inbox', from:'班级群发-陈小明 <chenxiaoming@qq.com>', subject:'【群发】生理学复习资料+历年真题', date:'2009-06-30 20:52', unread:false, star:false, attachments:[{name:'生理学历年真题.zip',size:3145728},{name:'生理学复习提纲.doc',size:204800}],
     body:'全班同学：\n\n生理学复习资料整理好了，历年真题和提纲都在附件。\n期末考试重点在心血管和呼吸两章，大家加油！\n资料是学长传下来的，别外传哈。\n\n小明'},
    {folder:'inbox', from:'室友-周杰 <zhoujie@qq.com>', subject:'我的实验报告发你邮箱了帮我打印', date:'2009-10-19 18:29', unread:false, star:false, attachments:[{name:'周杰-病理学实验报告.doc',size:88064}],
     body:'兄弟，我在医院见习回不去，实验报告在附件。\n帮我在学校打印店打一份，明天上课帮我交一下。\n打印的钱回头给你，再请你喝奶茶。\n\n杰子'},
    {folder:'inbox', from:'学习委员-赵雪 <zhaoxue@qq.com>', subject:'【通知】儿科学小组汇报分组', date:'2009-11-09 12:14', unread:true, star:false, attachments:[{name:'儿科学汇报分组名单.xls',size:36864}],
     body:'大家好：\n\n儿科学小组汇报分组名单见附件，每组5人。\n汇报题目自选儿科常见病，PPT不超过15页。\n下周一开始汇报，组长提前把PPT发我邮箱。\n\n赵雪'},
    {folder:'inbox', from:'班长-陈小明 <chenxiaoming@qq.com>', subject:'寒假社会实践报告格式要求', date:'2009-12-28 15:47', unread:true, star:false, attachments:[{name:'社会实践报告格式.doc',size:40960}],
     body:'各位：\n\n寒假社会实践报告格式要求见附件，字数不少于2000字。\n开学第一周交，盖实践单位章的证明单独交。\n祝大家寒假愉快，提前拜个早年！\n\n小明'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 【资源】钢之炼金术师FA 第01-13话打包', date:'2009-07-05 23:58', unread:false, star:false, attachments:[{name:'钢炼FA-01-13.torrent',size:184320}],
     body:'【动漫交流群资源发布】\n\n《钢之炼金术师 FULLMETAL ALCHEMIST》第01-13话\n字幕组：澄空学园，RMVB 1024x576，中日双语字幕\n种子在附件，迅雷直接下。做种到周末，下完别删种啊各位。\n\n——群主'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 海贼王 顶上战争篇更新啦', date:'2009-11-22 20:31', unread:true, star:false,
     body:'【每周更新】\n\n海贼王第430话更新，顶上战争要开打了！\n网盘链接：http://www.rayfile.com/files/8f3a2b1c （飞速网盘）\n提取码在群公告里。速度下，过两天链接就失效了。\n\n——资源组-阿宅'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 轻音少女 全集+OST合集', date:'2009-06-27 22:16', unread:false, star:false, attachments:[{name:'K-ON全集种子.torrent',size:122880}],
     body:'《轻音少女》TV全13话完结撒花！\n附带OST和角色歌合集，MP3 320K。\n种子附件自取。放学后茶会，永远的神！\n\n——唯酱后援会'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 凉宫春日的忧郁2009新作 漫无止境的八月', date:'2009-08-30 01:12', unread:false, star:false,
     body:'八月终于结束了……整整八集循环，京阿尼你赢了。\n新作全集资源已上传群共享，文件夹「凉宫2009」。\n没看的同学做好心理准备，看到第5遍就懂了。\n\n——长门有希'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 【求种】谁有灌篮高手全国大赛漫画', date:'2009-03-18 21:45', unread:false, star:false,
     body:'求灌篮高手漫画全国大赛篇，山王战那段。\n网上找的都是残缺的，谁有全集种子发一下，感激不尽！\n可以拿火影最新话资源交换。\n\n——樱木花道'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 东之伊甸+天元突破剧场版 资源', date:'2009-10-11 19:27', unread:false, star:false, attachments:[{name:'东之伊甸-全集.torrent',size:98304}],
     body:'本月新番资源整理：\n《东之伊甸》全11话完结，神山健治新作，强推！\n《天元突破》剧场版红莲篇，画质1080P，文件有点大。\n种子见附件，电驴链接在群共享。\n\n——资源组'},
    {folder:'group', from:'动漫交流群 <group@qq.com>', subject:'[群邮件] 元旦漫展组团报名+COS名单', date:'2009-12-13 16:08', unread:true, star:false,
     body:'元旦漫展组团报名开始啦！\n地点：国际会展中心，门票团购35元/人。\n出COS的同学把角色报给我，统一安排更衣室。\n截止12月25日，过时不候哦。\n\n——群主'},
    {folder:'inbox', from:'淘宝网 <taobao@taobao.com>', subject:'双十一？不，淘宝年货节全场5折起！', date:'2009-12-10 08:00', unread:false, star:false,
     body:'亲爱的淘宝会员：\n\n淘宝年货节火热进行中，羽绒服、保暖内衣全场5折起！\n使用支付宝付款还可抽奖，最高赢4999元红包。\n活动截止12月31日，快来抢购吧！\n\n淘宝网'},
    {folder:'inbox', from:'QQ会员 <vip@qq.com>', subject:'充Q币送QQ秀，移动手机充值更优惠', date:'2009-08-19 11:23', unread:false, star:false,
     body:'尊敬的用户：\n\n使用移动手机充值Q币，1元=1Q币，充10元送2元！\n开通QQ会员再送限定QQ秀一套。\n编辑短信QB发送到10661700即可开通。\n\n腾讯公司'},
    {folder:'inbox', from:'当当网 <dangdang@dangdang.com>', subject:'医学教材专场：内科学第7版特价', date:'2009-09-02 09:41', unread:false, star:false,
     body:'当当网图书频道：\n\n医学教材专场开启！《内科学》第7版、《外科学》第7版\n全场7折，满99元免运费，支持货到付款。\n新学期教材一站购齐。\n\n当当网'},
    {folder:'inbox', from:'瑞星杀毒 <rising@rising.com.cn>', subject:'瑞星杀毒软件2009版免费试用', date:'2009-01-20 10:15', unread:false, star:false,
     body:'尊敬的用户：\n\n瑞星杀毒软件2009版震撼发布，新增云安全查杀。\n现在下载可免费试用3个月，注册即送小狮子卡卡桌面宠物。\n保护您的电脑，远离病毒木马。\n\n瑞星公司'},
    {folder:'inbox', from:'智联招聘 <zhaopin@zhaopin.com.cn>', subject:'【职位推荐】三甲医院临床医师招聘', date:'2009-11-30 14:02', unread:true, star:false,
     body:'根据您的求职意向，为您推荐以下职位：\n\n1. 市第一人民医院 - 内科住院医师（本科及以上）\n2. 省中医院 - 临床医师（应届生可投）\n3. 康泰医药公司 - 医药代表（月薪3000-5000）\n\n登录智联招聘查看详情并投递简历。'}
  ];

  const CONTACTS = [
    ['〆雪美ゞ', 'xuemei@qq.com', '好友'], ['小雪', 'xiaoxue2009@qq.com', '同学'],
    ['阿哲', 'azhe_88@qq.com', '同学'], ['班长-李雷', 'lilei@qq.com', '同学'],
    ['韩梅梅', 'hanmeimei@qq.com', '同学'], ['妈妈', 'mama@qq.com', '家人'],
    ['动漫社社长', 'dongmanshe@qq.com', '社团'], ['同桌', 'tongzhuo@qq.com', '同学']
  ];
  const FOLDERS = [
    ['inbox', '收件箱'], ['star', '星标邮件 ★'], ['group', '群邮件'],
    ['drafts', '草稿箱'], ['sent', '已发送'], ['trash', '已删除']
  ];
  const EXTRA = [
    ['spam', '垃圾邮件'], ['subscribe', 'QQ邮箱订阅'], ['pop', 'POP收信夹']
  ];
  const SET_TABS = ['常规', '帐户', '换肤', '收信规则', '反垃圾', '文件夹和标签', '其他邮箱'];

  function S() {
    if (!state.mail) {
      state.mail = {
        account: '', remember: false, nick: '', skin: 'blue',
        mails: [...SEED, ...SEED3].map((m, i) => ({id: 'm' + i, star: false, unread: false, to: '', ...m})),
        contacts: CONTACTS.slice(), rules: [], otherAccounts: [], customFolders: [],
        note: '', files: [], recvCount: 0, seedVer2: true, seedVer3: true, settings: {pageSize: 20, saveSent: true, spamFilter: true, spamToTrash: false}
      };
      persist();
    }
    if (!state.mail.seedVer2) {           // 加密种子只补一次，不覆盖用户数据
      const have = new Set(state.mail.mails.map(m => m.id));
      SEED.forEach((m, i) => {
        if (i >= 13 && !have.has('m' + i)) state.mail.mails.push({id: 'm' + i, star: false, unread: false, to: '', ...m});
      });
      state.mail.seedVer2 = true;
      persist();
    }
    if (!state.mail.seedVer3) {           // 2009 临床/作业/动漫/广告种子只补一次
      const have = new Set(state.mail.mails.map(m => m.id));
      SEED3.forEach((m, i) => {
        const id = 'm' + (SEED.length + i);
        if (!have.has(id)) state.mail.mails.push({id, star: false, unread: false, to: '', ...m});
      });
      state.mail.seedVer3 = true;
      persist();
    }
    if (!Array.isArray(state.mail.importedIds)) state.mail.importedIds = [];
    return state.mail;
  }
  const NEW_MAIL_POOL = [
    {from:'小雪 <xiaoxue2009@qq.com>', subject:'滑冰票买好啦！', body:'票买好了，周六上午十点，体育馆门口见！\n记得穿厚袜子，冰鞋是租的。\n\n小雪'},
    {from:'QQ空间 <qzone@qq.com>', subject:'您的空间有3位新访客', body:'您好：\n\n今天有3位好友访问了您的QQ空间，\n其中 〆雪美ゞ 给您点了赞。\n\n登录QQ空间查看详情。'},
    {from:'腾讯新闻 <news@qq.com>', subject:'QQ弹窗新闻：元旦假期安排公布', body:'【腾讯新闻】元旦放假三天，高速不免费。\n哈尔滨冰雪大世界开园，门票预订火爆。'},
    {from:'阿哲 <azhe_88@qq.com>', subject:'周末打球改到周日了', body:'球场周六被包了，改周日下午三点，老地方。\n带水！'},
    {from:'QQ邮箱订阅 <dingyue@qq.com>', subject:'《每日一笑》第129期', body:'《每日一笑》第129期\n\n甲：你家的狗会数数吗？\n乙：会，它看见骨头就汪汪汪。'},
    {from:'班长-李雷 <lilei@qq.com>', subject:'联欢会节目单定稿', body:'节目单定稿了，咱们班的合唱排在第三个。\n周五下午彩排，别迟到。\n\n李雷'}
  ];
  let view = null, receiving = false, lastApi = null;        // login/home/list/read/compose/contacts/settings/note/files
  let folder = 'inbox', mailId = null, setTab = '帐户', notice = '', draft = null, attachPreview = null;
  const nowStr = () => {
    const d = XP.now(), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  /* 控制页（control.html）注入的邮件：同源 localStorage 队列 */
  const INJECT_KEY = 'xp-mail-inject-queue';
  const REPLY_KEY = 'xp-mail-reply-queue';   // 回复控制页寄来的信时写入，control.html 读取
  const htmlToText = html => {
    const d = document.createElement('div');
    d.innerHTML = String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div)>/gi, '\n');
    return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  };
  // 控制页正文可带内嵌图片：只放行安全标签，图片只许 data:image
  const sanitizeHtml = html => {
    const d = document.createElement('div');
    d.innerHTML = String(html || '');
    d.querySelectorAll('script,style,iframe,object,embed,link,meta,form').forEach(n => n.remove());
    d.querySelectorAll('*').forEach(n => {
      if (!['BR','P','DIV','B','I','U','STRONG','EM','IMG','SPAN'].includes(n.tagName)) {
        n.replaceWith(...n.childNodes); return;
      }
      const src = n.tagName === 'IMG' ? (n.getAttribute('src') || '') : '';
      [...n.attributes].forEach(a => n.removeAttribute(a.name));
      if (n.tagName === 'IMG') {
        if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(src) && src.length < 3000000)
          n.setAttribute('src', src);
        else n.remove();
        n.setAttribute('style', 'max-width:100%');
      }
    });
    return d.innerHTML;
  };
  const cleanAttachments = list => (Array.isArray(list) ? list : []).slice(0, 5)
    .filter(a => a && a.name)
    .map(a => ({name: String(a.name).slice(0, 120), size: Number(a.size) || 0,
      type: String(a.type || ''),
      data: (typeof a.data === 'string' && a.data.startsWith('data:') && a.data.length < 3000000) ? a.data : ''}));
  // 把一封已发送的回复投递回控制页收件箱队列
  function deliverToControl(mail) {
    const c = mail.ctrl;
    if (!c) return;
    let queue;
    try { queue = JSON.parse(localStorage.getItem(REPLY_KEY) || '[]'); } catch { queue = []; }
    if (!Array.isArray(queue)) queue = [];
    const s = S();
    queue.push({id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      dest: 'qq', threadId: c.threadId || '', inReplyTo: c.inReplyTo || '',
      from: s.nick || s.account, fromAddr: s.account + '@qq.com',
      to: c.from || '', toAddr: c.fromAddr || mail.to || '',
      subject: mail.subject || '', body: htmlToText(mail.body),
      bodyHtml: sanitizeHtml(mail.body), attachments: cleanAttachments(mail.attachments),
      time: Date.now()});
    try { localStorage.setItem(REPLY_KEY, JSON.stringify(queue.slice(-100))); } catch { /* 忽略 */ }
  }
  function importInjected() {
    let queue;
    try { queue = JSON.parse(localStorage.getItem(INJECT_KEY) || '[]'); } catch { return 0; }
    if (!Array.isArray(queue) || !queue.length) return 0;
    const s = S();
    const done = new Set(s.importedIds);
    let count = 0;
    const rest = [];
    for (const q of queue) {
      if (q && q.dest === 'outlook') { rest.push(q); continue; }  // 给 Outlook 的留给 Outlook Express 收
      if (!q || !q.id || done.has(q.id)) continue;      // 已导入的丢弃防重复
      const d = new Date(q.time || Date.now()), p2 = n => String(n).padStart(2, '0');
      const from = q.from && q.fromAddr ? `${q.from} <${q.fromAddr}>`
        : (q.from || q.fromAddr || '未知发件人');
      s.mails.push({id: 'inj-' + q.id, folder: 'inbox', from, to: String(q.to || ''),
        // 控制页来信标记：回复时据此投递回控制页，并用 threadId 串起整条对话
        ctrl: {threadId: String(q.threadId || q.id), inReplyTo: String(q.id),
          from: String(q.from || ''), fromAddr: String(q.fromAddr || '')},
        subject: String(q.subject || ''),
        body: q.bodyHtml ? sanitizeHtml(q.bodyHtml) : String(q.body || ''),
        html: !!q.bodyHtml, attachments: cleanAttachments(q.attachments),
        date: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
        unread: true, star: false});
      s.importedIds.push(q.id);
      count++;
    }
    try { localStorage.setItem(INJECT_KEY, JSON.stringify(rest)); } catch { /* 忽略 */ }
    if (count) persist();
    return count;
  }
  // QQ邮箱写信/转发给 Outlook 地址时，投递进 Outlook Express 收件箱（同一注入队列，dest 区分）
  function routeToOutlook(mail) {
    if (mail.ctrl || !/@(outlook|hotmail|live)\./i.test(mail.to || '')) return;
    let queue;
    try { queue = JSON.parse(localStorage.getItem(INJECT_KEY) || '[]'); } catch { queue = []; }
    if (!Array.isArray(queue)) queue = [];
    const s = S();
    const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    queue.push({id, dest: 'outlook', threadId: id, inReplyTo: '',
      from: s.nick || s.account, fromAddr: s.account + '@qq.com', to: mail.to,
      subject: mail.subject || '', body: htmlToText(mail.body),
      bodyHtml: sanitizeHtml(mail.body), attachments: cleanAttachments(mail.attachments),
      time: Date.now()});
    try { localStorage.setItem(INJECT_KEY, JSON.stringify(queue.slice(-50))); } catch { /* 忽略 */ }
  }
  const logo = () => `<span class="mail-logo"><b class="m">M</b><span class="o"></span><b class="i">i</b><b class="l">l</b></span><span class="mail-logo-txt"><b>QQ邮箱</b><small>mail.qq.com</small></span>`;
  const folderMails = f => {
    const s = S();
    if (f === 'star') return s.mails.filter(m => m.star && m.folder !== 'trash');
    return s.mails.filter(m => m.folder === f);
  };
  const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + 'M' : Math.max(1, Math.round(n / 1024)) + 'K';
  const mailSize = m => 2048 + (m.subject || '').length * 37 + (m.body || '').length * 3 +
    (m.attachments || []).reduce((a, x) => a + (x.size || 0), 0);
  const folderName = f => {
    const all = [...FOLDERS, ...EXTRA, ...S().customFolders.map(c => [c.id, c.name])];
    return (all.find(x => x[0] === f) || [f, f])[1].replace(' ★', '');
  };

  /* ---------- 登录页（截图3） ---------- */
  function loginHTML() {
    return `<div class="wrap">
    <div class="mail-login-top"><div>${logo()}</div>
      <div class="mail-login-links">
        <button class="lnk" data-m="dead">域名邮箱</button> |
        <button class="lnk" data-m="dead">反馈意见</button> |
        <button class="lnk" data-m="dead">帮助中心</button> |
        <button class="lnk" data-m="dead">腾讯客服</button>
      </div></div>
    <div class="mail-login-main">
      <div class="mail-login-left">
        <div class="mail-login-illus"><img src="assets/mail/login-illus.jpg" alt="地球仪、老电脑与飞翔的信封"></div>
        <h3><button class="lnk" data-m="dead">QQ邮箱，常联系！</button></h3>
        <div class="poem">从明天起，和每个亲人通信<br>告诉他们我的幸福<br>那幸福的闪电告诉我的<br>我将告诉每一个人<br><br>——摘自 海子《面朝大海 春暖花开》</div>
        <ul>
          <li>您可以用您的QQ号和密码直接登录QQ邮箱。</li>
          <li>您还可以 <button class="lnk" data-m="register" style="color:#1b4f9c;text-decoration:underline">注册</button> 一个邮箱帐号（例如：chen@qq.com），并以此登录。</li>
          <li>手机登录 m.mail.qq.com 随时随地收发邮件。</li>
          <li>2G超大容量，500M超大附件，文件中转站保存30天。</li>
          <li>反垃圾邮件系统升级，垃圾邮件拦截率再提高。</li>
        </ul>
        <div class="mail-login-news"><h4>邮箱动态</h4><ul>
          <li><button class="lnk" data-m="dead">QQ邮箱贺卡中心上线，元旦贺卡免费发</button> <span class="gray">12-23</span></li>
          <li><button class="lnk" data-m="dead">文件中转站支持500M超大附件</button> <span class="gray">12-20</span></li>
          <li><button class="lnk" data-m="dead">邮箱积分商城开张，积分换Q币</button> <span class="gray">12-18</span></li>
          <li><button class="lnk" data-m="dead">手机邮箱mail.3g.qq.com全新改版</button> <span class="gray">12-15</span></li>
          <li><button class="lnk" data-m="dead">定时发送、贺卡、明信片功能推出</button> <span class="gray">12-10</span></li>
        </ul></div>
      </div>
      <form class="mail-login-box" data-mform="login">
        <h3>登录您的QQ邮箱</h3>
        ${notice ? `<div class="mail-notice">${esc(notice)}</div>` : ''}
        <table>
          <tr><td>帐　号：</td><td><input type="text" name="account" class="acct" autocomplete="off">
            <select name="domain" class="domain"><option>@qq.com</option><option>@vip.qq.com</option><option>@foxmail.com</option></select></td></tr>
          <tr><td></td><td class="hint">推荐使用邮箱帐号，如：chen@qq.com</td></tr>
          <tr><td>密　码：</td><td><input type="password" name="password" class="pwd"></td></tr>
          <tr><td></td><td><label><input type="checkbox" name="remember"> 记住登录状态</label></td></tr>
          <tr><td></td><td><button class="btn login-btn" type="submit">登录</button></td></tr>
        </table>
        <div class="safe">已使用安全方式登录<br>
          <button type="button" class="lnk" data-m="dead" style="color:#1b4f9c;text-decoration:underline">测速并更换服务器</button>（目前：电信1）</div>
        <div class="foot-links">
          <button type="button" class="lnk" data-m="dead">忘记密码？</button> |
          <button type="button" class="lnk" data-m="register">立即注册</button> |
          <button type="button" class="lnk" data-m="dead">🔒 https登录</button>
        </div>
      </form>
    </div>
    <div class="mail-login-foot">
      <div class="bar">
        <button class="lnk" data-m="dead">关于腾讯</button>|
        <button class="lnk" data-m="dead">About Tencent</button>|
        <button class="lnk" data-m="dead">服务条款</button>|
        <button class="lnk" data-m="dead">隐私政策</button>|
        <button class="lnk" data-m="dead">广告服务</button>|
        <button class="lnk" data-m="dead">腾讯招聘</button>|
        <button class="lnk" data-m="dead">客服中心</button>|
        <button class="lnk" data-m="dead">网站导航</button>
      </div>
      <p>© 1998 - 2010 Tencent Inc. All Rights Reserved</p>
    </div></div>`;
  }

  /* ---------- 邮箱框架（截图1/2/4） ---------- */
  function frameHTML(main) {
    const s = S();
    const unread = folderMails('inbox').filter(m => m.unread).length;
    const cnt = f => folderMails(f).length;
    const sideBtn = ([id, name]) => `<button data-m="folder" data-f="${id}" class="${view === 'list' && folder === id ? 'on' : ''}">${esc(name)} <span class="cnt">(${cnt(id)})</span>${
      id === 'inbox' && unread ? ` <b class="red">${unread}未读</b>` : ''}${
      id === 'trash' ? '<span class="clear" data-m="clear-trash">[清空]</span>' : ''}</button>`;
    return `<div class="wrap">
    <div class="mail-top">
      <div>${logo()}
        <span class="who">欢迎您，<b>${esc(displayNick(s))}</b>&lt;${esc(s.account)}@qq.com&gt;<br>
        <button class="lnk" data-m="home">邮箱首页</button> |
        <button class="lnk" data-m="settings">设置</button> |
        <button class="lnk" data-m="skin">换肤</button></span>
      </div>
      <div class="tools">
        <button class="lnk" data-m="dead">清理垃圾</button> |
        <button class="lnk" data-m="dead">自助服务</button> |
        <button class="lnk" data-m="dead">邮箱论坛</button> |
        <button class="lnk" data-m="dead">帮助</button> |
        <button class="lnk" data-m="logout">退出</button>
      </div>
    </div>
    <div class="mail-body">
      <div class="mail-side">
        <div class="big">
          <button data-m="compose"><span class="ico">✏️</span>写信</button>
          <button data-m="receive"><span class="ico">📥</span>收信</button>
          <button data-m="contacts"><span class="ico">👥</span>通讯录</button>
        </div>
        <div class="folders">
          ${FOLDERS.map(sideBtn).join('')}
          <hr>
          ${EXTRA.map(sideBtn).join('')}
          <button data-m="myfolders">▸ 我的文件夹</button>
          ${s.customFolders.map(c => sideBtn([c.id, '　' + c.name])).join('')}
          <button data-m="note" class="${view === 'note' ? 'on' : ''}">我的记事本</button>
          <button data-m="files" class="${view === 'files' ? 'on' : ''}">文件中转站</button>
          <hr>
          <button data-m="dead" style="color:#c00;font-weight:bold">特色功能</button>
        </div>
        <div class="cap">邮箱容量 2048M<div class="capbar"><i style="width:2%"></i></div>
          已使用 0.17M（0%）<br>积分：4621　等级：★★★★</div>
        <div class="recent"><h4>最近联系人</h4>
          ${s.contacts.slice(0, 6).map((c, i) =>
            `<button data-m="write-to" data-i="${i}">✉ ${esc(c[0])}</button>`).join('')}
          <button data-m="contacts" style="color:#888">全部联系人 &gt;&gt;</button>
        </div>
      </div>
      <div class="mail-main">
        ${notice ? `<div class="mail-notice">${esc(notice)}</div>` : ''}
        ${main}
      </div>
    </div></div>`;
  }

  function homeHTML() {
    const s = S();
    const unread = folderMails('inbox').filter(m => m.unread).length;
    return frameHTML(`
    <div class="mail-home-head">
      <div class="mail-home-hello">
        <h3>您好，${esc(displayNick(s))}！</h3>
        <div>积分：4621　等级：★★★★　会员：QQ会员开通中</div>
        <div class="mail-festival">🎉 今天是中国产品质量法86条发布通过日10周年。</div>
        <div class="mail-festival">🧧 元旦贺卡中心上线，给亲友发一张电子贺卡吧！</div>
        <div>上次登录：2007年7月1日星期日上午06:29（黑龙江哈尔滨）</div>
        <p style="margin:4px 0">您有 <b class="red">${unread}</b> 封未读邮件，群邮件 ${folderMails('group').filter(m => m.unread).length} 封未读<br>
        <button class="lnk" data-m="folder" data-f="inbox" style="color:#1b4f9c;text-decoration:underline">进入收件箱</button>　
        <button class="lnk" data-m="receive" style="color:#1b4f9c;text-decoration:underline">收取新邮件</button>　
        <button class="lnk" data-m="compose" style="color:#1b4f9c;text-decoration:underline">写信</button></p>
      </div>
      <div class="mail-weather">
        <b>黑龙江 - 哈尔滨</b>
        <div class="row"><span class="sun">⛅</span><span>今天多云转阵雪<br>温度：-18℃~-8℃</span></div>
        <div class="day">明天　☀️ 晴　-16℃~-7℃</div>
        <div class="day">后天　🌨️ 小雪　-20℃~-10℃</div>
        <div class="day">大后天 ⛅ 多云　-15℃~-6℃</div>
      </div>
    </div>
    <p class="gray" style="margin:6px 0">“文件中转站”功能环测通过了！邀请您来体验，可以将在邮箱里发送高达500M的超大附件！（推荐）</p>
    <div class="mail-home-cols">
      <div class="col"><h4>精彩从这里开始…</h4><ul>
        <li>✏️ <button class="lnk" data-m="compose">写邮件</button> - 现在就给朋友发一封电子邮件。</li>
        <li>👥 <button class="lnk" data-m="contacts">QQ邮箱通讯录</button> - 将QQ好友的资料一键导入通讯录。</li>
        <li>📝 <button class="lnk" data-m="note">记事本</button> - 随时记录您一闪而过的想法（支持定时发送）。</li>
        <li>📰 <button class="lnk" data-m="folder" data-f="subscribe">订阅中心</button> - 选择您喜欢的刊物，QQ邮箱定时送达。</li>
        <li>📱 <button class="lnk" data-m="dead">手机QQ邮箱</button> - 手机输入mail.3g.qq.com，免费使用。</li>
        <li>🎁 <button class="lnk" data-m="dead">贺卡中心</button> - 元旦、生日贺卡免费发送。</li>
        <li>📁 <button class="lnk" data-m="files">文件中转站</button> - 500M超大文件，保存30天。</li>
        <li>⏰ <button class="lnk" data-m="dead">定时发送</button> - 选好时间，邮件准时出发。</li>
        <li>⭐ <button class="lnk" data-m="folder" data-f="star">星标邮件</button> - 重要邮件一键收藏。</li>
        <li>🛡️ <button class="lnk" data-m="settings">反垃圾设置</button> - 垃圾邮件自动拦截。</li>
      </ul></div>
      <div class="col"><h4>公告栏 <span class="red">（已更新）</span></h4><ul>
        <li><button class="lnk" data-m="dead">这里是公告栏发布开始。</button></li>
        <li><button class="lnk" data-m="dead">QQ邮箱6月28日更新。</button></li>
        <li><button class="lnk" data-m="dead">这里是6月28日更新。</button></li>
        <li><button class="lnk" data-m="dead">后台系统功能推出。</button></li>
        <li><button class="lnk" data-m="dead">定时邮件功能推出。</button></li>
        <li><button class="lnk" data-m="dead">贺卡、明信片功能上线。</button></li>
        <li><button class="lnk" data-m="dead">邮箱容量免费升级至2G。</button></li>
        <li><button class="lnk" data-m="dead">反垃圾系统升级公告。</button></li>
      </ul></div>
    </div>
    <div class="mail-home-grid">
      <div class="col"><div class="mini-box"><h4>邮箱动态</h4><ul>
        <li>〆雪美ゞ 访问了您的QQ空间</li>
        <li>小雪 给您发来一封新邮件</li>
        <li>高三(2)班群 有2封新群邮件</li>
        <li>《每日一笑》第128期已送达</li>
      </ul></div></div>
      <div class="col"><div class="mini-box"><h4>最近联系人</h4><ul>
        ${s.contacts.slice(0, 4).map((c, i) =>
          `<li><button class="lnk" data-m="write-to" data-i="${i}">${esc(c[0])}</button> <span class="gray">${esc(c[1])}</span></li>`).join('')}
      </ul></div></div>
      <div class="col"><div class="mini-box"><h4>生日提醒 / 积分商城</h4><ul>
        <li>🎂 韩梅梅的生日还有3天</li>
        <li>🎂 同桌的生日还有9天</li>
        <li>🎁 积分4621，可兑换2Q币</li>
        <li>🎁 积分抽奖：赢QQ秀红钻</li>
      </ul></div></div>
    </div>
    <p class="mail-capacity">您的邮箱容量是 <b>2048M</b>，目前已使用了 <b>0.17M(0%)</b>。</p>
    <div class="mail-friend">友情链接：
      ${['QQ空间', '腾讯同学录', 'QQ秀', 'QQ音乐', '腾讯新闻', 'QQ游戏', '拍拍网', '财付通', '腾讯微博'].map(n =>
        `<button class="lnk" data-m="dead">${n}</button>`).join('|')}
    </div>`);
  }

  function listHTML() {
    const mails = folderMails(folder).slice().sort((a,b)=>b.date.localeCompare(a.date));
    const rows = mails.map(m => `<tr class="${m.unread ? 'unread' : ''}">
      <td width="24"><input type="checkbox" class="mail-check" value="${m.id}"></td>
      <td width="26"><button class="star ${m.star ? 'on' : ''}" data-m="star" data-id="${m.id}" title="星标">★</button></td>
      <td width="190">${esc(folder === 'sent' || folder === 'drafts' ? (m.to || '（无收件人）') : m.from)}</td>
      <td><button class="lnk subj" data-m="read" data-id="${m.id}">${m.unread ? '✉ ' : ''}${esc(m.subject || '（无主题）')}${m.attachments && m.attachments.length ? ' 📎' : ''}</button></td>
      <td width="52" class="gray">${fmtSize(mailSize(m))}</td>
      <td width="112" class="gray">${esc(m.date)}</td></tr>`).join('');
    return frameHTML(`
    <div class="mail-list-head"><h3>${esc(folderName(folder))}（共 ${mails.length} 封，未读 ${mails.filter(m => m.unread).length} 封）</h3>
      <span class="gray">第1页/共1页</span></div>
    <div class="mail-list-tools">
      <button class="btn" data-m="del-checked">删除</button>
      <button class="btn" data-m="purge-checked">彻底删除</button>
      <button class="btn" data-m="forward-checked">转发</button>
      <button class="btn" data-m="spam-checked">举报垃圾邮件</button>
      <button class="btn" data-m="read-all">全部标为已读</button>
      <button class="btn" data-m="receive">刷新</button>
      <button class="btn" data-m="compose">写信</button>
    </div>
    ${mails.length ? `<table class="mail-table">
      <tr><th width="24"><input type="checkbox" class="mail-check-all" title="全选"></th><th></th><th>${folder === 'sent' || folder === 'drafts' ? '收件人' : '发件人'}</th><th>主题</th><th>大小</th><th>日期</th></tr>
      ${rows}</table>
    <div class="mail-pager"><span>共 ${mails.length} 封邮件</span>
      <span><button class="lnk" data-m="dead">上一页</button>　第1页/共1页　<button class="lnk" data-m="dead">下一页</button>　
      跳转到 <input type="text" size="2" value="1"> 页 <button class="btn" data-m="dead">确定</button></span></div>`
      : '<div class="mail-empty">此文件夹中没有邮件。</div>'}`);
  }

  function readHTML() {
    const m = S().mails.find(x => x.id === mailId);
    if (!m) { view = 'list'; return listHTML(); }
    return frameHTML(`
    <div class="mail-toolbar">
      <button class="btn" data-m="back-list">返回</button>
      <button class="btn" data-m="reply" data-id="${m.id}">回复</button>
      <button class="btn" data-m="forward" data-id="${m.id}">转发</button>
      <button class="btn" data-m="del-one" data-id="${m.id}">删除</button>
      <button class="btn" data-m="star" data-id="${m.id}">${m.star ? '取消星标' : '星标'}</button>
      ${m.folder === 'sent' || m.folder === 'drafts' ? `<button class="btn" data-m="reedit" data-id="${m.id}">再次编辑</button>` : ''}
    </div>
    <div class="mail-read-head">
      <h3>${esc(m.subject || '（无主题）')}</h3>
      发件人：${esc(m.from)}<br>
      收件人：${esc(m.to || (S().account + '@qq.com'))}<br>
      ${m.cc ? `抄　送：${esc(m.cc)}<br>` : ''}
      ${m.attachments && m.attachments.length ? `附　件：${m.attachments.map((a, i) =>
        `📎<button class="lnk" data-m="attach" data-id="${m.id}" data-i="${i}" style="color:#1b4f9c;text-decoration:underline">${esc(a.name)}</button>（${fmtSize(a.size)}）${a.data ? ` <a href="${a.data}" download="${esc(a.name)}">下载</a>` : ''}`).join('　')}<br>` : ''}
      时　间：${esc(m.date)}
    </div>
    <div class="mail-read-body">${m.html ? m.body : esc(m.body)}</div>
    ${attachPreview && attachPreview.id === m.id && m.attachments && m.attachments[attachPreview.i]
      ? `<div style="margin-top:10px;border:1px solid #b8c8da;padding:8px;background:#fbfdff">
          <b>附件预览：${esc(m.attachments[attachPreview.i].name)}</b><br>
          ${/^image\//.test(m.attachments[attachPreview.i].type || '') && m.attachments[attachPreview.i].data
            ? `<img src="${m.attachments[attachPreview.i].data}" style="max-width:100%">`
            : m.attachments[attachPreview.i].data
              ? `此文件不能直接预览，<a href="${m.attachments[attachPreview.i].data}" download="${esc(m.attachments[attachPreview.i].name)}">点此下载</a>后查看。`
              : '此附件只有文件名记录，没有文件内容。'}
        </div>` : ''}
    ${threadHTML(m)}`);
  }

  // 同一对话（控制页往来）的其它邮件，按时间串在读信页下方
  function threadHTML(m) {
    if (!m.ctrl || !m.ctrl.threadId) return '';
    const list = S().mails.filter(x => x.ctrl && x.ctrl.threadId === m.ctrl.threadId && x.id !== m.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) return '';
    return `<div class="mail-thread" style="margin-top:14px;border-top:1px dashed #b8c8da;padding-top:8px">
      <b>对话记录（共 ${list.length + 1} 封）</b>
      ${list.map(x => `<div style="margin:6px 0">
        <button class="lnk" data-m="read" data-id="${x.id}" style="color:#1b4f9c;text-decoration:underline">${esc(x.subject || '（无主题）')}</button>
        <span class="gray">${esc(x.folder === 'sent' ? '我' : x.from)}　${esc(x.date)}</span>
        <div class="gray" style="white-space:pre-wrap;word-break:break-word">${esc((x.html ? htmlToText(x.body) : x.body).slice(0, 200))}</div>
      </div>`).join('')}
    </div>`;
  }

  function composeHTML() {
    const d = draft || {to: '', cc: '', subject: '', body: '', attachments: []};
    const bodyHtml = d.html ? d.body : esc(d.body).replace(/\n/g, '<br>');
    return frameHTML(`
    <div class="mail-list-head"><h3>${d.id ? '编辑信件' : '写信'}</h3></div>
    <form class="mail-compose" data-mform="compose">
      <div class="mail-toolbar">
        <button class="btn" type="submit" name="act" value="send">发送</button>
        <button class="btn" type="submit" name="act" value="draft">存草稿</button>
        <button class="btn" type="button" data-m="back-list">取消</button>
      </div>
      <table>
        <tr><td class="lab">收件人</td><td><input type="text" name="to" value="${esc(d.to)}" placeholder="例如：xiaoxue2009@qq.com"></td></tr>
        <tr><td class="lab">抄　送</td><td><input type="text" name="cc" value="${esc(d.cc || '')}" placeholder="可选"></td></tr>
        <tr><td class="lab">主　题</td><td><input type="text" name="subject" value="${esc(d.subject)}"></td></tr>
        <tr><td class="lab">附　件</td><td>
          <span class="mail-attach-list">${(d.attachments || []).map((a, i) =>
            `📎${esc(a.name)}（${fmtSize(a.size)}）<button type="button" class="lnk" data-m="del-attach" data-i="${i}">删除</button>`).join('　')}</span>
          <label class="lnk" style="cursor:pointer;color:var(--mlink)">添加附件<input type="file" class="mail-file" multiple hidden></label>
        </td></tr>
        <tr><td class="lab">正　文</td><td>
          <div class="mail-editbar">
            <button type="button" data-m="fmt" data-cmd="bold" title="粗体"><b>B</b></button>
            <button type="button" data-m="fmt" data-cmd="italic" title="斜体"><i>I</i></button>
            <button type="button" data-m="fmt" data-cmd="underline" title="下划线"><u>U</u></button>
            <select class="mail-fmt-size"><option value="">字号</option><option value="2">小</option><option value="3">中</option><option value="5">大</option></select>
            <select class="mail-fmt-color"><option value="">颜色</option><option value="#c00">红色</option><option value="#1b4f9c">蓝色</option><option value="#080">绿色</option><option value="#000">黑色</option></select>
            <button type="button" data-m="fmt" data-cmd="insertUnorderedList" title="列表">• 列表</button>
            <button type="button" data-m="insert-img" title="插入图片">🖼 插入图片</button>
            <input type="file" class="mail-img-file" accept="image/*" hidden>
          </div>
          <div class="mail-editor" contenteditable="true">${bodyHtml}</div>
        </td></tr>
      </table>
    </form>`);
  }

  function contactsHTML() {
    const s = S();
    const rows = s.contacts.map((c, i) => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td>${esc(c[2])}</td>
      <td><button class="lnk" data-m="write-to" data-i="${i}">写信</button> |
      <button class="lnk" data-m="del-contact" data-i="${i}">删除</button></td></tr>`).join('');
    return frameHTML(`
    <div class="mail-list-head"><h3>通讯录（共 ${s.contacts.length} 人）</h3></div>
    <table class="mail-table"><tr><th>姓名</th><th>邮箱</th><th>分组</th><th>操作</th></tr>${rows}</table>
    <form data-mform="contact" style="margin-top:14px">
      添加联系人：<input type="text" name="name" placeholder="姓名" size="12">
      <input type="text" name="email" placeholder="邮箱" size="22">
      <input type="text" name="group" placeholder="分组" size="10">
      <button class="btn" type="submit">添加</button>
    </form>`);
  }

  function settingsHTML() {
    const s = S();
    let body = '';
    if (setTab === '常规') {
      body = `<h4>常规设置</h4>
      <form data-mform="general">
        每页显示邮件数：<select name="pageSize">${[10, 20, 50].map(n =>
          `<option ${s.settings.pageSize === n ? 'selected' : ''}>${n}</option>`).join('')}</select> 封<br>
        <label><input type="checkbox" name="saveSent" ${s.settings.saveSent ? 'checked' : ''}> 发信后保存副本到已发送</label><br>
        <button class="btn" type="submit">保存</button>
      </form>`;
    } else if (setTab === '帐户') {
      body = `<h4>帐户信息</h4>
      <form data-mform="account">
        默认帐户昵称：<input type="text" name="nick" value="${esc(s.nick || s.account)}">
        <span class="gray">（您发出的邮件将显示此昵称）</span><br>
        邮箱帐号：${esc(s.account)}@qq.com<br>
        <button class="btn" type="submit">保存</button>
      </form>`;
    } else if (setTab === '换肤') {
      const skins = [['blue', '天空蓝', '#cfe6f5'], ['green', '清新绿', '#d9efc9'], ['pink', '樱花粉', '#fbdce9']];
      body = `<h4>选择皮肤</h4><div class="mail-skins">${skins.map(([id, name, c]) =>
        `<button data-m="set-skin" data-skin="${id}" class="${s.skin === id ? 'on' : ''}">
          <div class="sw" style="background:linear-gradient(${c},#fff)"></div>${name}</button>`).join('')}</div>`;
    } else if (setTab === '收信规则') {
      body = `<h4>收信规则</h4>
      ${s.rules.length ? s.rules.map((r, i) =>
        `<div>发件人包含「${esc(r.from)}」→ 移到「${esc(folderName(r.to))}」
          <button class="lnk" data-m="del-rule" data-i="${i}">删除</button></div>`).join('')
        : '<p class="gray">暂无收信规则。</p>'}
      <form data-mform="rule" style="margin-top:10px">
        发件人包含 <input type="text" name="from" size="18"> 时，移到
        <select name="to">${[...FOLDERS, ...EXTRA].filter(f => f[0] !== 'star')
          .map(f => `<option value="${f[0]}">${esc(f[1])}</option>`).join('')}</select>
        <button class="btn" type="submit">添加规则</button>
      </form>`;
    } else if (setTab === '反垃圾') {
      body = `<h4>反垃圾设置</h4>
      <form data-mform="spam">
        <label><input type="checkbox" name="spamFilter" ${s.settings.spamFilter ? 'checked' : ''}> 启用垃圾邮件过滤</label><br>
        <label><input type="checkbox" name="spamToTrash" ${s.settings.spamToTrash ? 'checked' : ''}> 垃圾邮件直接移到已删除</label><br>
        <button class="btn" type="submit">保存</button>
      </form>`;
    } else if (setTab === '文件夹和标签') {
      body = `<h4>文件夹和标签</h4>
      ${[...FOLDERS, ...EXTRA].map(f => `<div>${esc(f[1])}（${folderMails(f[0]).length} 封）</div>`).join('')}
      ${s.customFolders.map(c => `<div>${esc(c.name)}（${folderMails(c.id).length} 封）
        <button class="lnk" data-m="del-folder" data-id="${c.id}">删除文件夹</button></div>`).join('')}
      <form data-mform="folder" style="margin-top:10px">
        新建文件夹：<input type="text" name="name" size="16">
        <button class="btn" type="submit">新建</button>
      </form>`;
    } else if (setTab === '其他邮箱') {
      body = `<h4>添加其他邮箱帐户</h4>
      <p class="gray">（通过设置其他邮箱帐户，可在QQ邮箱里收到其他邮箱的邮件。什么是其他邮箱？）</p>
      <form data-mform="other">
        邮箱地址：<input type="text" name="email" placeholder="例如：chen@163.com" size="26"><br>
        密　　码：<input type="password" name="password" size="26"><br>
        <button class="btn" type="submit">添加</button>
      </form>
      ${s.otherAccounts.length ? `<table class="mail-table" style="margin-top:12px">
        <tr><th>其他邮箱帐户</th><th>未读邮件</th><th>操作</th></tr>
        ${s.otherAccounts.map((a, i) => `<tr><td>${esc(a)}</td><td>0</td>
          <td><button class="lnk" data-m="del-other" data-i="${i}">删除</button></td></tr>`).join('')}</table>` : ''}`;
    }
    return frameHTML(`
    <h3 style="margin:0 0 8px;font-size:14px">邮箱设置</h3>
    <div class="mail-set-tabs">${SET_TABS.map(t =>
      `<button data-m="set-tab" data-tab="${t}" class="${setTab === t ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="mail-set-body">${body}</div>`);
  }

  function noteHTML() {
    return frameHTML(`
    <div class="mail-list-head"><h3>我的记事本</h3></div>
    <form data-mform="note">
      <textarea name="note" style="width:96%;height:260px;line-height:1.8">${esc(S().note)}</textarea>
      <div class="mail-toolbar"><button class="btn" type="submit">保存</button></div>
    </form>`);
  }
  function filesHTML() {
    const s = S();
    return frameHTML(`
    <div class="mail-list-head"><h3>文件中转站</h3></div>
    <p class="gray">超大附件中转站：文件保存30天，单文件最大500M。</p>
    ${s.files.length ? `<table class="mail-table"><tr><th>文件名</th><th>上传时间</th><th>操作</th></tr>
      ${s.files.map((f, i) => `<tr><td>📎 ${esc(f.name)}</td><td>${esc(f.at)}</td>
        <td><button class="lnk" data-m="del-file" data-i="${i}">删除</button></td></tr>`).join('')}</table>`
      : '<div class="mail-empty">中转站里还没有文件。</div>'}
    <form data-mform="file" style="margin-top:12px">
      上传文件：<input type="text" name="name" placeholder="文件名，例如：照片.zip" size="28">
      <button class="btn" type="submit">上传</button>
    </form>`);
  }

  function render() {
    const s = S();
    if (view === null) view = (s.remember && s.account) ? 'home' : 'login';
    if (!receiving && view !== 'login' && view !== 'compose') importInjected();
    const html = view === 'login' ? loginHTML()
      : view === 'home' ? homeHTML()
      : view === 'list' ? listHTML()
      : view === 'read' ? readHTML()
      : view === 'compose' ? composeHTML()
      : view === 'contacts' ? contactsHTML()
      : view === 'settings' ? settingsHTML()
      : view === 'note' ? noteHTML()
      : filesHTML();
    return `<div class="mail skin-${esc(s.skin)}">${html}</div>`;
  }

  function handle(event, api) {
    lastApi = api;
    const s = S();
    const go = v => { view = v; api.refresh(); };
    if (event.type === 'submit') {
      const form = event.target, kind = form.dataset.mform;
      if (!kind) return;
      const fd = new FormData(form);
      const val = k => String(fd.get(k) || '').trim();
      notice = '';
      if (kind === 'login') {
        const acct = val('account').replace(/@.*$/, '');
        if (!acct) { notice = '请输入帐号。'; api.refresh(); return; }
        s.account = acct;
        if (!s.nick) s.nick = acct;
        s.remember = !!fd.get('remember');
        persist(); notice = ''; go('home');
      } else if (kind === 'compose') {
        const act = event.submitter && event.submitter.value;
        const editor = form.querySelector('.mail-editor');
        const mail = {id: (draft && draft.id) || 'm' + Date.now(), from: '我', to: val('to'),
          ctrl: (draft && draft.ctrl) || null,
          cc: val('cc'), subject: val('subject'),
          body: editor ? editor.innerHTML : val('body'), html: true,
          attachments: (draft && draft.attachments) || [],
          date: nowStr(), unread: false, star: false};
        if (act === 'draft') {
          mail.folder = 'drafts';
          s.mails = s.mails.filter(x => x.id !== mail.id); s.mails.push(mail); persist();
          draft = null; notice = '草稿已保存到草稿箱。'; folder = 'drafts'; go('list');
        } else {
          if (!mail.to) { draft = mail; notice = '请填写收件人。'; api.refresh(); return; }
          mail.folder = 'sent';
          s.mails = s.mails.filter(x => x.id !== mail.id); s.mails.push(mail); persist();
          deliverToControl(mail);   // 回复控制页的信：投递回控制页收件箱
          routeToOutlook(mail);     // 写给 Outlook 地址的信：进 Outlook Express
          draft = null; notice = '邮件发送成功！'; folder = 'sent'; go('list');
        }
      } else if (kind === 'contact') {
        if (val('name') && val('email')) {
          s.contacts.push([val('name'), val('email'), val('group') || '好友']);
          persist(); notice = '联系人已添加。';
        }
        api.refresh();
      } else if (kind === 'general') {
        s.settings.pageSize = Number(fd.get('pageSize')) || 20;
        s.settings.saveSent = !!fd.get('saveSent');
        persist(); notice = '常规设置已保存。'; api.refresh();
      } else if (kind === 'account') {
        s.nick = val('nick') || s.account;
        persist(); notice = '帐户昵称已保存。'; api.refresh();
      } else if (kind === 'rule') {
        if (val('from')) { s.rules.push({from: val('from'), to: val('to')}); persist(); notice = '收信规则已添加。'; }
        api.refresh();
      } else if (kind === 'spam') {
        s.settings.spamFilter = !!fd.get('spamFilter');
        s.settings.spamToTrash = !!fd.get('spamToTrash');
        persist(); notice = '反垃圾设置已保存。'; api.refresh();
      } else if (kind === 'folder') {
        if (val('name')) {
          s.customFolders.push({id: 'custom' + Date.now(), name: val('name')});
          persist(); notice = '文件夹已新建。';
        }
        api.refresh();
      } else if (kind === 'other') {
        if (val('email')) { s.otherAccounts.push(val('email')); persist(); notice = '其他邮箱帐户已添加。'; }
        api.refresh();
      } else if (kind === 'note') {
        s.note = String(fd.get('note') || ''); persist(); notice = '记事本已保存。'; api.refresh();
      } else if (kind === 'file') {
        if (val('name')) { s.files.push({name: val('name'), at: nowStr()}); persist(); notice = '文件已上传到中转站。'; }
        api.refresh();
      }
      return;
    }
    if (event.type === 'change') {
      const t = event.target;
      if (t.classList && t.classList.contains('mail-check-all')) {
        for (const c of document.querySelectorAll('.mail-check')) c.checked = t.checked;
        return;
      }
      if (t.classList && t.classList.contains('mail-img-file')) {
        const file = t.files[0]; t.value = '';
        if (file && XP.oeReadFileData) XP.oeReadFileData(file, 1200, data => {
          if (!data) { notice = '图片读取失败或太大。'; api.refresh(); return; }
          const ed = api.view.querySelector('.mail-editor');
          if (ed) { ed.focus(); document.execCommand('insertHTML', false,
            `<img src="${data}" style="max-width:100%"><br>`); }
        });
        return;
      }
      if (t.classList && t.classList.contains('mail-file')) {
        if (!draft) draft = {to: '', cc: '', subject: '', body: '', attachments: []};
        // 先保存当前输入，刷新后不丢
        const form = t.closest('form');
        if (form) {
          draft.to = form.querySelector('[name=to]').value;
          draft.cc = form.querySelector('[name=cc]').value;
          draft.subject = form.querySelector('[name=subject]').value;
          const ed = form.querySelector('.mail-editor');
          if (ed) { draft.body = ed.innerHTML; draft.html = true; }
        }
        const files = [...t.files];
        let pending = files.length;
        if (!pending) return;
        for (const f of files) {
          if (f.size > 2 * 1024 * 1024 && !(f.type || '').startsWith('image/')) {
            notice = `附件「${f.name}」超过 2MB，不能添加。`; pending--; continue;
          }
          const done = data => {
            if (data && data.length <= 2800000)
              draft.attachments = [...(draft.attachments || []),
                {name: f.name, size: Math.round(data.length * 3 / 4), type: f.type || '', data}];
            else notice = `附件「${f.name}」太大（限 2MB），不能添加。`;
            if (--pending === 0) { if (!notice) notice = '附件已添加。'; api.refresh(); }
          };
          if (XP.oeReadFileData) XP.oeReadFileData(f, 1600, done);
          else done('');
        }
        if (pending === 0) api.refresh();
      } else if (t.classList && t.classList.contains('mail-fmt-size') && t.value) {
        document.execCommand('fontSize', false, t.value); t.value = '';
      } else if (t.classList && t.classList.contains('mail-fmt-color') && t.value) {
        document.execCommand('foreColor', false, t.value); t.value = '';
      }
      return;
    }
    if (event.type !== 'click') return;
    const b = event.target.closest('[data-m]');
    if (!b) return;
    const act = b.dataset.m;
    if (act !== 'dead') notice = '';
    if (act === 'dead') { notice = '该功能为演示占位，暂未开放。'; api.refresh(); }
    else if (act === 'register') { notice = '直接在左侧输入任意帐号即可登录，相当于注册成功啦。'; api.refresh(); }
    else if (act === 'logout') { s.remember = false; persist(); go('login'); }
    else if (act === 'home') go('home');
    else if (act === 'folder') { folder = b.dataset.f; go('list'); }
    else if (act === 'compose') { draft = null; go('compose'); }
    else if (act === 'contacts') go('contacts');
    else if (act === 'settings') go('settings');
    else if (act === 'skin') { setTab = '换肤'; go('settings'); }
    else if (act === 'note') go('note');
    else if (act === 'files') go('files');
    else if (act === 'myfolders') { setTab = '文件夹和标签'; go('settings'); }
    else if (act === 'back-list') go('list');
    else if (act === 'read') {
      const m = s.mails.find(x => x.id === b.dataset.id);
      if (m) {
        if (m.folder === 'drafts') {
          draft = {id: m.id, to: m.to, cc: m.cc || '', subject: m.subject, body: m.body,
            ctrl: m.ctrl || null, html: m.html, attachments: m.attachments || []};
          go('compose'); return;
        }
        m.unread = false; persist(); mailId = m.id; go('read');
      }
    }
    else if (act === 'attach') {
      const i = Number(b.dataset.i);
      attachPreview = attachPreview && attachPreview.id === b.dataset.id && attachPreview.i === i
        ? null : {id: b.dataset.id, i};
      api.refresh();
    }
    else if (act === 'star') {
      const m = s.mails.find(x => x.id === b.dataset.id);
      if (m) { m.star = !m.star; persist(); api.refresh(); }
    }
    else if (act === 'reply' || act === 'forward') {
      const m = s.mails.find(x => x.id === b.dataset.id);
      if (m) {
        draft = act === 'reply'
          ? {to: m.from.replace(/^.*<|>$/g, ''),
             subject: /^re:/i.test(m.subject) ? m.subject : 'Re: ' + m.subject,
             ctrl: m.ctrl || null,
             body: '\n\n----- 原邮件 -----\n发件人：' + m.from + '\n时间：' + m.date + '\n' +
               (m.html ? htmlToText(m.body) : m.body)}
          : {to: '', subject: 'Fw: ' + m.subject,
             body: '\n\n----- 转发邮件 -----\n发件人：' + m.from + '\n' + m.body};
        go('compose');
      }
    }
    else if (act === 'del-one') {
      const m = s.mails.find(x => x.id === b.dataset.id);
      if (m) {
        if (m.folder === 'trash') s.mails = s.mails.filter(x => x.id !== m.id);
        else m.folder = 'trash';
        persist(); notice = '邮件已移到已删除。'; go('list');
      }
    }
    else if (act === 'del-checked' || act === 'read-checked') {
      const ids = [...api.view.querySelectorAll('.mail-check:checked')].map(c => c.value);
      if (!ids.length) { notice = '请先勾选邮件。'; api.refresh(); return; }
      for (const m of s.mails) if (ids.includes(m.id)) {
        if (act === 'del-checked') m.folder = 'trash'; else m.unread = false;
      }
      if (act === 'del-checked' && folder === 'trash')
        s.mails = s.mails.filter(m => !ids.includes(m.id));
      persist(); notice = act === 'del-checked' ? '所选邮件已删除。' : '所选邮件已标为已读。';
      api.refresh();
    }
    else if (act === 'purge-checked' || act === 'spam-checked' || act === 'forward-checked') {
      const ids = [...api.view.querySelectorAll('.mail-check:checked')].map(c => c.value);
      if (!ids.length) { notice = '请先勾选邮件。'; api.refresh(); return; }
      if (act === 'forward-checked') {
        const m = s.mails.find(x => x.id === ids[0]);
        draft = {to: '', subject: 'Fw: ' + m.subject,
          body: '\n\n----- 转发邮件 -----\n发件人：' + m.from + '\n' + m.body};
        go('compose'); return;
      }
      if (act === 'purge-checked') s.mails = s.mails.filter(m => !ids.includes(m.id));
      else for (const m of s.mails) if (ids.includes(m.id)) { m.folder = 'spam'; m.unread = false; }
      persist();
      notice = act === 'purge-checked' ? '所选邮件已彻底删除。' : '已举报并移到垃圾邮件，感谢您的反馈。';
      api.refresh();
    }
    else if (act === 'read-all') {
      for (const m of folderMails(folder)) m.unread = false;
      persist(); notice = '本文件夹邮件已全部标为已读。'; api.refresh();
    }
    else if (act === 'clear-trash') {
      event.stopPropagation();
      s.mails = s.mails.filter(m => m.folder !== 'trash');
      persist(); notice = '已删除文件夹已清空。'; api.refresh();
    }
    else if (act === 'reedit') {
      const m = s.mails.find(x => x.id === b.dataset.id);
      if (m) {
        draft = {id: m.folder === 'drafts' ? m.id : null, to: m.to, cc: m.cc || '',
          subject: m.subject, body: m.body, ctrl: m.ctrl || null,
          html: m.html, attachments: m.attachments || []};
        go('compose');
      }
    }
    else if (act === 'receive') {
      if (receiving) return;
      receiving = true; lastApi = api;
      notice = '正在收取新邮件，请稍候…'; folder = 'inbox'; view = 'list'; api.refresh();
      setTimeout(() => {
        receiving = false;
        const got = importInjected();          // 控制页寄来的真邮件优先
        if (got) {
          notice = `收取完成，您收到 ${got} 封新邮件。`;
          if (lastApi) lastApi.refresh();
          return;
        }
        const pool = NEW_MAIL_POOL[s.recvCount % NEW_MAIL_POOL.length];
        s.recvCount = (s.recvCount || 0) + 1;
        s.mails.push({id: 'm' + Date.now(), folder: 'inbox', from: pool.from, to: '',
          subject: pool.subject, body: pool.body, date: nowStr(), unread: true, star: false});
        persist();
        notice = '收取完成，您收到 1 封新邮件。';
        if (lastApi) lastApi.refresh();
      }, 2200);
    }
    else if (act === 'insert-img') {
      const input = api.view.querySelector('.mail-img-file');
      if (input) input.click();
    }
    else if (act === 'fmt') {
      document.execCommand(b.dataset.cmd, false, null);
      const ed = api.view.querySelector('.mail-editor'); if (ed) ed.focus();
    }
    else if (act === 'del-attach') {
      if (draft && draft.attachments) { draft.attachments.splice(Number(b.dataset.i), 1); api.refresh(); }
    }
    else if (act === 'write-to') {
      const c = s.contacts[Number(b.dataset.i)];
      draft = {to: c ? c[1] : '', subject: '', body: ''}; go('compose');
    }
    else if (act === 'del-contact') { s.contacts.splice(Number(b.dataset.i), 1); persist(); api.refresh(); }
    else if (act === 'set-tab') { setTab = b.dataset.tab; api.refresh(); }
    else if (act === 'set-skin') { s.skin = b.dataset.skin; persist(); notice = '皮肤已更换。'; api.refresh(); }
    else if (act === 'del-rule') { s.rules.splice(Number(b.dataset.i), 1); persist(); api.refresh(); }
    else if (act === 'del-other') { s.otherAccounts.splice(Number(b.dataset.i), 1); persist(); api.refresh(); }
    else if (act === 'del-folder') {
      s.customFolders = s.customFolders.filter(c => c.id !== b.dataset.id);
      persist(); api.refresh();
    }
    else if (act === 'del-file') { s.files.splice(Number(b.dataset.i), 1); persist(); api.refresh(); }
  }

  // 控制页在另一个窗口发送时，邮箱开着就即时导入并刷新未读角标
  window.addEventListener('storage', e => {
    if (e.key !== INJECT_KEY || receiving) return;
    const got = importInjected();
    if (got && lastApi && view && view !== 'login' && view !== 'compose') {
      notice = `您收到 ${got} 封新邮件。`;
      lastApi.refresh();
    }
  });

  // QQ 主面板信封图标直达：以林江雪帐号自动登录进邮箱首页（已登录态）
  XP.qqMailAutoLogin = account => {
    const s = S();
    s.account = String(account || '836198725');
    s.nick = ownerNick(); // 与 QQ 主面板昵称同步
    s.remember = true;
    view = 'home';
    persist();
  };

  pages.push({
    raw: true, id: 'qqmail', title: 'QQ邮箱', url: 'mail.qq.com',
    keywords: 'QQ邮箱 邮箱 mail 收信 写信',
    description: 'QQ邮箱，2009年版，可以登录、收发邮件、换肤。',
    render, handle
  });
})();
