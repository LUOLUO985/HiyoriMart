// app.js
const { SHOP } = require("./utils/config");
const cart = require("./utils/cart");
const mock = require("./utils/mock");
const cloudMedia = require("./utils/cloudMedia");

App({
  globalData: {
    // env 参数说明：
    // env 决定小程序发起的云开发调用（wx.cloud.xxx）请求到哪个云环境的资源。
    // 环境 ID 可在微信开发者工具顶部工具栏点击「云开发」按钮打开获取。
    // 当前使用的就是 Hiyori 亚超的云环境（照片都传在这个环境里）。
    env: "cloud1-d8ghpqb0i5a01eb80",
    // 门店信息：统一在 utils/config.js 中修改
    shop: SHOP,
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
      // 预热：先把商品图的 cloud:// 文件 ID 批量换成官方 https 临时链接，
      // 后面的页面直接用缓存（换链接不影响画面，失败也只是退回兜底地址）。
      cloudMedia.resolveFileIDs(mock.products.map((item) => item.image));

      // —— 临时自检（排查图片显示问题用，确认没问题后我会删掉）——
      // 把第一张商品图的换链接结果写进本地缓存，方便在开发者工具外面查看。
      wx.cloud
        .getTempFileURL({ fileList: [mock.photoProducts[0].image] })
        .then((res) => {
          wx.setStorageSync("__cloud_media_probe", {
            ok: true,
            at: new Date().toString(),
            item: (res.fileList || [])[0],
          });
        })
        .catch((err) => {
          wx.setStorageSync("__cloud_media_probe", {
            ok: false,
            at: new Date().toString(),
            err: String((err && err.errMsg) || err),
          });
        });
    }
    // 同步购物车角标
    cart.refreshBadge();
  },
});
