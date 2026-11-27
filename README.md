# Hiyori 亚超 · 小程序

微信开发者工具里**导入这个文件夹**（`miniprogram-1`），小程序源码在 `miniprogram/`。
商品数据和图片全部来自自建后端 `../hiyori-server`，小程序包里不放商品图。

## 页面

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `pages/home/home` | 轮播、15 个分类、6 个商品区块（横向滑动），右上角 **中 / EN** 切换语言 |
| 分类 | `pages/category/category` | 左侧分类、右侧商品，滑到底自动加载下一页；第一项是「特价优惠」 |
| 搜索 | `pages/search/search` | 中文名 / 英文名 / 条码都能搜 |
| 购物车 | `pages/cart/cart` | 本地购物清单，有特价按特价算 |
| 我的 | `pages/mine/mine` | 登录、语言切换、门店信息 |
| 商品详情 | `pages/goods/goods` | 大图（可全屏放大）、价格 / 特价 / 多件优惠、中英文名、商品信息、同类推荐、加入购物车、分享 |

## 中英文

- 文案都在 `utils/i18n.js`，中英文一一对应；加新文案时两边都要写。
- 第一次打开跟随手机系统语言，之后记住用户的选择。
- 商品、分类的中英文由后端一起返回，`utils/product.js` 的 `view()` 按当前语言整理成页面直接能显示的样子。

## 本地查看

1. 先启动后端（见 `../hiyori-server/README.md`）：

   ```bash
   cd ../hiyori-server
   export JAVA_HOME=/opt/homebrew/opt/openjdk@21
   mvn spring-boot:run
   ```

2. `miniprogram/utils/config.js` 里的 `API.baseUrl` 要和后端端口一致（默认 `http://localhost:8080`）。
3. 开发者工具 → 详情 → 本地设置 → 勾选「不校验合法域名」。

后端没启动时，小程序会提示连接失败，不会展示任何假商品。

## 改门店信息

`miniprogram/utils/config.js` 的 `SHOP`：店名、口号、地址、营业时间、微信号（中英文各一份）。

## 上线前

把 `API.baseUrl` 改成自己的 HTTPS 域名，并在微信公众平台的「服务器域名」里加入同一个域名
（request 合法域名 + downloadFile 合法域名）。
