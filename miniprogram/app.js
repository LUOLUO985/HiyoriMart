// app.js
const { SHOP } = require("./utils/config");
const cart = require("./utils/cart");
const i18n = require("./utils/i18n");

App({
  globalData: {
    // 门店信息：统一在 utils/config.js 中修改
    shop: SHOP,
  },

  onLaunch() {
    // 底部 tabBar 的文字跟随语言（中文 / English）
    i18n.applyTabBar();
    // 同步购物车角标
    cart.refreshBadge();
  },
});
