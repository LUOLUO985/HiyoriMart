// pages/admin/pin/pin.js —— 店主密码入口
// 先确保微信登录，再用密码换 12 小时的店主权限；成功后直接进商品管理。
// 密码对不对、锁没锁都由后端判断，这里只负责输入和提示。
const api = require("../../../utils/api");
const i18n = require("../../../utils/i18n");
const catLoading = require("../../../utils/cat-loading");

Page({
  data: {
    L: {},
    lang: "zh",
    pin: "",
    error: "",
    busy: false,
    catShow: false,
  },

  onLoad() {
    i18n.apply(this, "admin", { keepTitle: true });
    wx.setNavigationBarTitle({ title: this.data.L.pinNav });
  },

  onInput(e) {
    this.setData({ pin: e.detail.value, error: "" });
  },

  async onSubmit() {
    const L = this.data.L;
    const pin = this.data.pin.trim();
    if (this.data.busy) return;
    if (!pin) {
      this.setData({ error: L.pinEmpty });
      return;
    }
    this.setData({ busy: true, error: "" });
    try {
      await catLoading.wrap(api.ownerPin(pin), L.pinChecking);
      wx.showToast({ title: L.pinOk, icon: "success" });
      setTimeout(() => wx.redirectTo({ url: "/pages/admin/products/products" }), 500);
    } catch (err) {
      // 后端的提示已经写好了：「密码不对，还可以再试 N 次」「请 15 分钟后再试」
      this.setData({ error: (err && err.message) || L.uploadFail, pin: "" });
    } finally {
      this.setData({ busy: false });
    }
  },
});
