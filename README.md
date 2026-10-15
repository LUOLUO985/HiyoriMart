# Hiyori亚超 · 小程序框架

面向 Lahti 当地亚洲超市的商品展示小程序。整体走「温馨 · 家乡感」的暖色调：
宣纸米色底 + 陶土橘主色 + 暖金点缀，圆角、柔和阴影、虚线图片位。

## 页面结构（底部五个 tab）

| 顺序 | 页面 | 路径 | 说明 |
| --- | --- | --- | --- |
| 1 | 首页 | `miniprogram/pages/home/home` | 品牌头、搜索入口、轮播图、分类金刚区、商品区块 |
| 2 | 分类 | `miniprogram/pages/category/category` | 左侧分类导航 + 右侧商品列表 |
| 3 | 搜索 | `miniprogram/pages/search/search` | 搜索框、最近搜索、热门词、搜索结果 |
| 4 | 购物车 | `miniprogram/pages/cart/cart` | 商品行、数量增减、全选、合计、结算栏 |
| 5 | 我的 | `miniprogram/pages/mine/mine` | 用户卡、我的订单、常用服务、门店信息 |

## 目录约定

```
仓库根目录
├── miniprogram/             # 小程序本体
│   ├── app.json             # 页面注册 + tabBar（颜色、图标）
│   ├── app.wxss             # 全局设计变量与通用样式（改主题色只改这里）
│   ├── components/
│   │   ├── goods-card/      # 商品卡片组件（网格 / 横向列表两种排版）
│   │   └── cat-loading/     # 🐱 橙黄小猫加载动画（全站统一的等待样式）
│   ├── utils/
│   │   ├── config.js        # 门店名、slogan、地址、电话、货币符号
│   │   ├── goods.js         # ★ 有实拍照片的商品：改商品名 / 规格 / 价格 / 分类
│   │   ├── mock.js          # 分类、轮播图、占位商品、热搜词（goods.js 由它合并进来）
│   │   ├── cloudMedia.js    # 云存储文件 ID → 可显示的 https 链接（安卓灰块问题）
│   │   ├── cart.js          # 购物车数据层（本地缓存）
│   │   └── cat-loading.js   # js 里随时开关「小猫加载」
│   ├── images/
│   │   ├── tabbar/          # 底部五个图标（普通态 + 选中态）
│   │   └── icons/           # 页面里用到的图标（目前只有搜索）
│   │                        # 注意：项目里只放这类几 KB 的小图标，
│   │                        # 商品照片一律走云存储，见下面「怎么加商品图片」
│   └── pages/               # 五个 tab 页面
├── cloudfunctions/          # 云函数根目录（目前为空，详见里面的 README）
└── project.config.json      # 开发者工具项目配置
```

> 云开发模板自带的教程页（`pages/index`、`pages/example`、`components/cloudTipModal`）、
> 示例云函数和相关示例图片已经全部删除，仓库里只剩这个小程序真正用到的东西。

## 🐱 加载动画：橙黄小猫

全站只要「等」，出现的都是这只橘黄小猫——它是纯 CSS 画出来的，**不需要任何图片文件**。
动画：小猫站着轻轻晃、尾巴一直摇、耳朵偶尔抖一下、眼睛定期眨一下，
身前还有一颗来回滚的蓝色毛线球。

四种用法（都在 `components/cat-loading/` 里，改文案/颜色只改这一个文件）：

| mode | 长什么样 | 用在哪 |
| --- | --- | --- |
| `page` | 整屏米色遮罩 + 中间一张奶油小卡片，小猫 + 文字 + 跳动的三个点 | 页面第一次打开、要等比较久的时候 |
| `inline` | 页面里内嵌一块，小猫 + 文字 | 切分类、搜索这类「局部等一下」 |
| `mini` | 只有小小一只当图标 | 商品图片还在下载时 |
| `refresher` | 趴在顶部一小条里 | 首页下拉刷新 |

### 写法一：页面里放着，用数据控制

```xml
<cat-loading
  id="cat-loading"
  mode="page"
  show="{{catShow}}"
  text="小猫正在把货摆上架…"
  sub="第一次打开会慢一点点"
/>
```

### 写法二：js 里随时开关（推荐用在以后的网络请求上）

```js
const catLoading = require("../../utils/cat-loading");

const token = catLoading.show("小猫正在找货…");   // 开
catLoading.hide(token);                            // 关

catLoading.flash("小猫正在核对身份…", 900);          // 显示一下就自己收
catLoading.wrap(请求, "小猫正在结账…");              // 请求结束自动收（成功失败都会收）
```

页面里没放这个组件时，它会自动退回微信自带的 `wx.showLoading`，不会报错。

### 现在已经接好的地方

- **首页**：第一次进去是整屏小猫；**下拉刷新换成了小猫**（自己画的，不是微信默认那三个点）
  —— 手指下拉时提示「下拉，让小猫去进货」，拉够了变成「松手，小猫立刻出发」。
- **分类页**：切左边分类时，右边显示「小猫去另一排货架看看…」。
- **搜索页**：点搜索后显示「小猫正在货架间找…」。
- **购物车 / 我的**：第一次进去让小猫清点、翻资料。
- **商品卡片**：商品图还在下载时，图位上是小小一只猫 + 「小猫搬图中…」。

> 现在数据都是本地假数据，所以页面上写了一个 `FAKE_NETWORK_MS`（几百毫秒）假装网络耗时，
> 好让动画露个脸。以后接真实接口时，把 `setTimeout` 换成请求即可，
> 开 / 关加载的写法完全不用改。

## ★ 怎么改商品名称和价格

打开 [miniprogram/utils/goods.js](miniprogram/utils/goods.js)，每个商品就是一段，
改完保存就生效，不用动别的文件：

```js
{
  id: "p41",                      // 编号，别和别的重复
  name: "海底捞 火锅蘸料（原味）",   // ★ 商品名称
  spec: "120g / 袋",              // ★ 规格
  price: 0,                       // ★ 价格，填数字，例如 4.5
  badge: "",                      // 左上角角标，例如 "招牌" / "热卖"；不要就留空
  cat: "sauce",                   // 分类 id（文件顶部有全部可选值）
  photo: "01-haidilao-hotpot-….jpg", // 云存储里的文件名，别改
}
```

> ⚠️ **商品照片不要放进项目里。** 小程序主包只有 2MB，照片塞进去会直接超包、上传失败。
> 照片统一放 `WeChatProjects/亚超/云存储上传/`，上传到**微信云开发 → 存储**，项目里只存文件 ID。

## 怎么加商品图片

### 已经接好的 18 个商品

你拍的 18 张照片已经写进项目了：文件 ID 在 [miniprogram/utils/goods.js](miniprogram/utils/goods.js)，
首页最上面多了一个「火锅专区」区块，分类页的「酱料调味 / 方便速食 / 肉类海鲜」里也能看到。

图片显示链路：数据里存 `cloud://` 文件 ID → [cloudMedia.js](miniprogram/utils/cloudMedia.js)
在渲染前换成 https 链接 → `<image>` 显示。

### 图片是怎么加载的

[cloudMedia.js](miniprogram/utils/cloudMedia.js) 的规则：

1. 页面渲染前先 `await cloudMedia.decorateAsync(...)`，内部调 `wx.cloud.getTempFileURL`
   把 `cloud://` 文件 ID 换成官方 https 临时链接，再交给 `<image>`；
2. 链接会缓存在模块里，同一会话内不会重复请求；换不到时退回 `cloud://`，但绝不返回坏地址。

这两件事都**不要**做：

- ❌ **别把 `cloud://` 直接写进 `<image src>`**。本机实测（开发者工具 3.17.4）渲染层会把它
  当成相对路径，跑去组件目录下找本地文件，报
  `ENOENT .../components/goods-card/cloud:/...` + 渲染层 500，图片全挂：

  ```
  onProxyError /__pageframe__/components/goods-card/cloud://cloud1-…/%E4%BA%91…/01-….jpg
  ```

- ❌ **别自己拼 `https://<存储桶>.tcb.qcloud.la/<路径>`**。该域名要签名 / 数据万象，
  实测匿名直连返回 403。

> 数据里始终保存 `cloud://` 文件 ID，https 临时链接只在渲染时用、**不要**写回数据（会过期）。
> 云存储权限要设成「所有用户可读」（云开发控制台 → 存储 → 权限设置），
> 否则别人（不是创建者）打开小程序会看不到图。
> [cloudMedia.js](miniprogram/utils/cloudMedia.js) 里的 `USE_CDN_RESIZE` 保持 `false`：
> 当前环境**没有开通数据万象（图片处理服务）**，开了 `imageMogr2` 参数会 403。

### 以后加新照片

1. 图片传到云存储（建议 1:1、800 × 800 以内、单张 150KB 左右），
   文件名别用空格，例如 `19-lao-gan-ma-chili-280g.jpg`；
2. 打开 [miniprogram/utils/goods.js](miniprogram/utils/goods.js)，复制一段商品，
   把 `id`、`name`、`spec`、`price`、`cat`、`photo` 改成新的即可（`photo` 就是文件名）；
3. 保存后页面自动显示，不用改其他文件。

轮播图同理：给 [mock.js](miniprogram/utils/mock.js) 里 `banners` 的 `image` 填云端文件 ID
（尺寸建议 750 × 340 px），页面会自动解析。分类图标：给 `categories` 的 `image` 填文件 ID，
会替换掉现在的 emoji。

> 唯二必须留在项目里的图片是 `miniprogram/images/` 下的 11 个小图标：
> `tabbar/` 的 10 个底部导航图标 + `icons/search.png`。
> 微信规定 tabBar 的 `iconPath` 只能是项目内的本地文件，不支持网络地址或云存储。
> 它们都是几 KB 的图标，合计不到 50KB。

## 怎么加商品区块（首页往下拉更多内容）

在 `miniprogram/pages/home/home.js` 的 `sections` 数组里复制一段：

```js
{
  id: "sauce",                       // 对应 categories 里的分类 id
  title: "家乡的味道",                 // 区块标题
  sub: "酱香一开，就是回家的味道",      // 一句话说明
  list: mock.byIds(["p01", "p02", "p03", "p04"]),  // 要展示的商品
}
```

## 怎么换主题色

`miniprogram/app.wxss` 顶部 `page { --brand: ...; --paper: ...; }` 就是全部配色。
改这几个变量，五个页面和商品卡片会一起变。

## 后续可接的能力（现在都留了入口，点下去只有提示）

- 商品详情页：现在点商品卡片提示「开发中」，加一个 `pages/goods-detail` 即可。
- 下单与支付：购物车「结算」按钮处接入微信支付。
- 真实数据：把 `utils/mock.js` 换成云开发数据库查询，`utils/cart.js` 的 `read / write`
  换成数据库读写，页面代码不用动。
