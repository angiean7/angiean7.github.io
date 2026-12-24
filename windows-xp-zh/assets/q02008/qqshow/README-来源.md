# QQ秀动画20套（男10 / 女10）来源说明

聊天窗口右侧QQ秀人物图，共20套动画GIF：`male-01.gif`…`male-10.gif`、`female-01.gif`…`female-10.gif`，均为140×226原生画布、循环播放，右栏 `image-rendering:pixelated` 显示。20套总大小 2,597,257 字节（约2.48MB），聊天窗每次只加载好友分到的1套。

## 来源与动画生成方式

- 素材来源：QQ秀2000（https://qqshow2000.com ，kayzeng777/qq-show），用本地2026-12-19备份 `~/workspace/archives-backup/2026-12-19/qq-show-main.tar.gz` 的GIF图层素材离线逐帧合成，未访问线上站点逐张导出。
- 组合沿用静态版20套（好友分配套号不变），但每套按原GIF部件逐帧合成真动画：背景/背景装饰/特效/陪伴/妆容/发型/服装等本身是多帧GIF的部件，按各自原帧时长在统一时间轴上取帧叠加，循环时长取各部件周期的近似公倍数（1.6–6秒），相同连续帧合并。不是静态图加抖动/闪烁滤镜。
- `male-08` 原组合只有头发2帧动画，额外加了特效「魔法闪耀星星」保证可见动画。
- 全局256色调色板量化控体积。旧静态PNG已移出项目备份在 `~/workspace/qq2009-vector-sample/qqshow-static-png-backup/`。
- 男女分池同静态版：男池短发/刺猬头/飞机头、中性妆容、西装/街头/嘻哈与长裤，不串裙装粉特效；女池长发/双马尾/编发、裙装礼服。20套背景互异、组合互不重复。
- 分配：聊天窗按好友帐号+昵称 djb2 哈希稳定分配一套，同好友每次同一套；界面不标注性别。
- 版权：QQ秀形象与素材版权归腾讯及原素材权利方，qqshow2000为爱好者复刻站；此处仅作本地怀旧模拟素材，公开发布前请自行评估。

## 每套帧数 / 循环 / 大小 / 在动的部件 / 部件清单

- `male-01.gif`：38帧，循环3.2秒，262,100字节；在动：backgrounds:秋日落叶(9f/1350ms)、background-decor:彩色游龙(12f/3300ms)、sparkle:花花蝴蝶(4f/800ms)；部件：background-decor=彩色游龙；backgrounds=秋日落叶；bottom=修身阔腿浅蓝牛仔裤；companion=恶魔蝙蝠；hair=深棕短发；headwear=墨镜黑色头巾；makeup=迷棕；sparkle=花花蝴蝶；top=咖啡夹克
- `male-02.gif`：35帧，循环4.0秒，144,143字节；在动：backgrounds:双子爱心(4f/800ms)、makeup:琥珀(6f/2050ms)、other-accessories:金属腰链(4f/1000ms)、sparkle:新年快乐(8f/1900ms)；部件：backgrounds=双子爱心；bottom=卡其工装裤；hair=棕色栗子头；makeup=琥珀；neckwear=羊毛围巾；other-accessories=金属腰链；sparkle=新年快乐；top=黄色红条纹运动外套
- `male-03.gif`：18帧，循环1.8秒，249,223字节；在动：backgrounds:霹雳眩光(6f/600ms)；部件：backgrounds=霹雳眩光；bottom=卡其工装裤；hair=活力金棕短发；headwear=白色礼帽；makeup=湖蓝；neckwear=白色针织围巾；top=黑色背心叠粉迷彩T恤
- `male-04.gif`：16帧，循环1.8秒，39,713字节；在动：backgrounds:樱花阶梯(5f/1800ms)、background-decor:蓝色聚光灯(6f/900ms)、headwear:白色运动帽(4f/800ms)；部件：background-decor=蓝色聚光灯；backgrounds=樱花阶梯；bottom=黑色摇滚金属长裤；hair=深蓝帽棕短发；headwear=白色运动帽；makeup=森林；neckwear=青蓝针织围巾；top=工装夹克叠穿
- `male-05.gif`：16帧，循环2.8秒，68,715字节；在动：backgrounds:林间阳光(4f/2800ms)、companion:萝卜兔(2f/400ms)；部件：backgrounds=林间阳光；bottom=深紫色长裤；companion=萝卜兔；hair=栗色斜分中短发；makeup=黑曜；top=学生白衫
- `male-06.gif`：44帧，循环4.8秒，87,711字节；在动：backgrounds:冰雪冷月(2f/1000ms)、makeup:牛仔蓝(6f/1200ms)、glasses:落日墨镜(3f/600ms)、companion:双色小猫(8f/1600ms)、sparkle:魔法闪耀星星(18f/2200ms)；部件：backgrounds=冰雪冷月；companion=双色小猫；glasses=落日墨镜；hair=棕黄栗子头；headwear=红紫运动帽；makeup=牛仔蓝；neckwear=黑色十字架项链；outfit=乐队键盘套装；sparkle=魔法闪耀星星
- `male-07.gif`：29帧，循环4.8秒，188,179字节；在动：backgrounds:石板小镇(4f/800ms)、makeup:牛仔蓝(6f/1200ms)、front-hair:酒红蓬松短发(3f/1500ms)、face-decor:吹泡泡(4f/800ms)、headwear:国旗运动帽(2f/1000ms)、sparkle:闪耀龙卷风(8f/1600ms)；部件：backgrounds=石板小镇；bottom=深红色嘻哈长裤；face-decor=吹泡泡；hair=酒红蓬松短发；headwear=国旗运动帽；makeup=牛仔蓝；neckwear=暖黄围巾；sparkle=闪耀龙卷风；top=摇滚皮衣
- `male-08.gif`：16帧，循环2.0秒，32,803字节；在动：front-hair:白色非主流发(2f/1000ms)、sparkle:魔法闪耀星星(18f/2200ms)；部件：backgrounds=寒冬雪地；hair=白色非主流发；makeup=剧院魅影灰；outfit=乐队键盘套装；sparkle=魔法闪耀星星
- `male-09.gif`：30帧，循环4.8秒，152,253字节；在动：backgrounds:浪漫紫林(4f/800ms)、makeup:晴夜(4f/1600ms)、glasses:落日墨镜(3f/600ms)、sparkle:闪耀龙卷风(8f/1600ms)；部件：backgrounds=浪漫紫林；bottom=经典牛仔短裤；companion=西施狗；glasses=落日墨镜；hair=亚麻粉刺猬头；makeup=晴夜；sparkle=闪耀龙卷风；top=天蓝短袖T恤
- `male-10.gif`：14帧，循环1.6秒，54,225字节；在动：backgrounds:郊野公园(2f/400ms)、makeup:黑瞳笑眼(4f/2000ms)、sparkle:太阳当空照(13f/1600ms)；部件：backgrounds=郊野公园；bottom=深紫色长裤；glasses=经典墨镜；hair=亚麻紫刺猬头；makeup=黑瞳笑眼；other-accessories=红白电吉他；sparkle=太阳当空照；top=工装夹克叠穿
- `female-01.gif`：22帧，循环3.0秒，42,199字节；在动：outfit:粉蓝翅膀套装(2f/600ms)、makeup:海洋蓝(6f/1000ms)、earrings:小草莓耳坠(8f/1600ms)；部件：backgrounds=冷月石崖；earrings=小草莓耳坠；hair=深棕卷扎发；headwear=白蓝爱心图案画家帽；makeup=海洋蓝；other-accessories=黄色水晶；outfit=粉蓝翅膀套装
- `female-02.gif`：60帧，循环6.0秒，93,490字节；在动：backgrounds:温馨房间(4f/2000ms)、top:白色毛绒环扣外套(3f/300ms)、head-set:亚麻紫编发(4f/1500ms)、earrings:黑色蝴蝶结耳坠(4f/800ms)；部件：backgrounds=温馨房间；bottom=西部短裙牛仔靴；companion=比格犬；earrings=黑色蝴蝶结耳坠；head-set=亚麻紫编发；top=白色毛绒环扣外套
- `female-03.gif`：60帧，循环6.0秒，238,937字节；在动：background-decor:彩虹流星(6f/600ms)、bottom:银链宽松牛仔裤(4f/800ms)、head-set:蓝发带卷棕发(4f/2000ms)、earrings:粉色爱心耳坠(2f/2000ms)、other-accessories:巧克力爱心棒(7f/1200ms)、companion:萝卜兔(2f/400ms)；部件：background-decor=彩虹流星；backgrounds=犹他公园；bottom=银链宽松牛仔裤；companion=萝卜兔；earrings=粉色爱心耳坠；head-set=蓝发带卷棕发；headwear=白色蝴蝶结；neckwear=蓝色条纹围巾；other-accessories=巧克力爱心棒；top=白色碎花背心
- `female-04.gif`：50帧，循环6.0秒，206,866字节；在动：backgrounds:圣莫尼卡(5f/1500ms)、background-decor:兔子闪星(5f/750ms)、makeup:牛仔蓝(6f/1200ms)；部件：background-decor=兔子闪星；backgrounds=圣莫尼卡；bottom=破洞松垮牛仔裤；hair=粉紫双马尾；makeup=牛仔蓝；neckwear=银色星星项链；top=玩偶粉色开衫
- `female-05.gif`：40帧，循环4.0秒，102,931字节；在动：backgrounds:软糯雪糕(8f/800ms)、bottom:白色低腰裤(8f/2050ms)；部件：backgrounds=软糯雪糕；bottom=白色低腰裤；companion=天使；earrings=紫钻爱心耳坠；face-decor=粉色面纱；head-set=动漫紫编发；headwear=红橙毛绒护耳；top=霹雳运动开襟
- `female-06.gif`：22帧，循环1.6秒，54,889字节；在动：backgrounds:水晶之恋(4f/900ms)、background-decor:架子鼓(2f/400ms)、top:粉色动感背心(8f/800ms)、makeup:锐舞派对(3f/1450ms)、neckwear:红宝石心(8f/1200ms)；部件：background-decor=架子鼓；backgrounds=水晶之恋；bottom=休闲牛仔长裤；hair=棕黄齐刘海；headwear=棕色贝雷帽；makeup=锐舞派对；neckwear=红宝石心；top=粉色动感背心
- `female-07.gif`：27帧，循环5.7秒，96,566字节；在动：outfit:活力粉色运动套装(2f/1500ms)、sparkle:彩色舞台聚光灯(8f/1900ms)；部件：backgrounds=新春佳节；hair=粉紫长直发；makeup=魔法紫；outfit=活力粉色运动套装；sparkle=彩色舞台聚光灯
- `female-08.gif`：14帧，循环2.8秒，46,584字节；在动：backgrounds:云中城堡(7f/1400ms)；部件：backgrounds=云中城堡；bottom=经典牛仔短裤；earrings=紫钻爱心耳坠；head-set=白金编发；top=斜肩玫瑰长袖
- `female-09.gif`：35帧，循环3.7秒，150,991字节；在动：backgrounds:紫晶阶梯(4f/2000ms)、background-decor:兔子闪星(5f/750ms)、top:斜肩红色毛衣(5f/1800ms)；部件：background-decor=兔子闪星；backgrounds=紫晶阶梯；bottom=深色牛仔棕长靴；companion=西施狗；glasses=窄框眼镜；head-set=动漫紫编发；other-accessories=游乐园气球；top=斜肩红色毛衣
- `female-10.gif`：48帧，循环5.6秒，284,739字节；在动：backgrounds:闪耀心星(2f/690ms)、front-hair:浅棕斜扎丸子头(4f/800ms)、headwear:紫花发箍(4f/950ms)、companion:粉色精灵女孩(2f/1200ms)、sparkle:翅膀爱心挂帘(4f/1400ms)；部件：backgrounds=闪耀心星；companion=粉色精灵女孩；hair=浅棕斜扎丸子头；headwear=紫花发箍；makeup=蓝眼灰眼影腮红；outfit=蓝绿蛋糕裙套装；sparkle=翅膀爱心挂帘
