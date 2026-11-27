// pages/mine/mine.js —— 我的
const cart = require("../../utils/cart");
const orders = require("../../utils/orders");
const catLoading = require("../../utils/cat-loading");
const api = require("../../utils/api");
const i18n = require("../../utils/i18n");

/** 毫秒时间戳 → 「今天 18:30」式的时分；跨天加日期 */
function hhmm(ms) {
  const d = new Date(ms);
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const t = pad(d.getHours()) + ":" + pad(d.getMinutes());
  return d.toDateString() === new Date().toDateString() ? t : d.getMonth() + 1 + "/" + d.getDate() + " " + t;
}

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    user: { avatar: "", nickname: "", desc: "" },
    loggedIn: false,
    isAdmin: false,
    cartCount: 0,
    orders: [],
    services: [],

    catShow: false,
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage"] });
    cart.refreshBadge();
    i18n.apply(this, "mine");
    this.render();
    this.loadMine();
  },

  /** 按当前语言摆出用户卡、订单入口和服务列表 */
  render() {
    const L = this.data.L;
    const me = this._me;
    const n = orders.counts();
    this.setData({
      cartCount: cart.totalCount(),
      loggedIn: !!me,
      isAdmin: !!(me && me.role === "ADMIN"),
      user: me
        ? {
            avatar: me.avatar || "",
            nickname: me.nickname || L.memberName,
            desc: me.adminUntil
              ? i18n.t("mine.adminUntil", { time: hhmm(me.adminUntil) })
              : me.role === "ADMIN"
              ? L.admin
              : L.loggedIn,
          }
        : { avatar: "", nickname: L.guestName, desc: L.guestDesc },
      orders: [
        { id: "pickup", emoji: "📝", name: L.orderPickup, n: n.pickup },
        { id: "done", emoji: "✅", name: L.orderDone, n: 0 },
        { id: "all", emoji: "📋", name: L.orderAll, n: 0 },
      ],
      services: (me && me.role === "ADMIN"
        ? [
            { id: "admin", emoji: "🛠️", name: L.svcAdmin },
            { id: "banners", emoji: "🖼️", name: L.svcBanners },
          ]
        : []
      ).concat(
        // 门店信息关掉时（FEATURES.storeInfo）：没有「联系门店」，「关于」换成使用说明
        this.data.shop.wechat
          ? [
              { id: "support", emoji: "💬", name: L.svcContact },
              { id: "about", emoji: "🏪", name: L.svcAbout },
            ]
          : [{ id: "help", emoji: "📖", name: L.svcHelp }]
      ),
    });
  },

  /** 第一次进「我的」：本地有 token 就向后端要资料；之后每次回来静默刷新（比如刚输完店主密码） */
  async loadMine() {
    if (this._loaded) {
      const me = await api.getMe();
      if (me || this._me) {
        this._me = me;
        this.render();
      }
      return;
    }
    this._loaded = true;
    this.setData({ catShow: true });
    try {
      const me = await api.getMe();
      if (me) {
        this._me = me;
        this.render();
      }
    } finally {
      this.setData({ catShow: false });
    }
  },

  /** 微信登录：wx.login → 后端 /api/auth/login 换 token */
  async onLogin() {
    if (this.data.loggedIn) return;
    const L = this.data.L;
    try {
      this._me = await catLoading.wrap(api.login(), L.loginChecking);
      this.render();
      wx.showToast({ title: L.loginOk, icon: "success" });
    } catch (err) {
      console.warn("[mine] 登录失败：", err);
      wx.showToast({ title: L.loginFail, icon: "none" });
    }
  },

  /** 切换语言：中文 / English */
  onLang(e) {
    const lang = e.currentTarget.dataset.lang;
    if (lang === this.data.lang) return;
    i18n.setLang(lang);
    i18n.apply(this, "mine");
    this.render();
    wx.showToast({ title: this.data.L.langSwitched, icon: "none" });
  },

  onCart() {
    wx.switchTab({ url: "/pages/cart/cart" });
  },

  /** 我的订单：待自提 / 已完成 / 全部订单 */
  onOrder(e) {
    const tab = (e && e.currentTarget.dataset.id) || "all";
    wx.navigateTo({ url: "/pages/orders/orders?tab=" + tab });
  },

  /** 常用服务：管理员进商品管理；联系门店 / 关于弹出门店信息；使用说明 */
  onService(e) {
    const id = e && e.currentTarget.dataset.id;
    if (id === "admin" || id === "banners") {
      wx.navigateTo({ url: id === "admin" ? "/pages/admin/products/products" : "/pages/admin/banners/banners" });
      return;
    }
    if (id === "support") this.showContact();
    else if (id === "about") this.showAbout();
    else if (id === "help") this.showHelp();
  },

  /** 使用说明：这是个人记事工具，信息仅供参考 */
  showHelp() {
    const L = this.data.L;
    wx.showModal({
      title: L.helpTitle,
      content: L.helpContent,
      showCancel: false,
      confirmText: L.gotIt,
      confirmColor: "#c25a2e",
    });
  },

  /** 联系门店：店主微信号，可一键复制 */
  showContact() {
    const L = this.data.L;
    const shop = this.data.shop;
    wx.showModal({
      title: L.svcContact,
      content: `${L.wechatLabel}${shop.wechat}\n${L.contactTip}`,
      confirmText: L.copyWechat,
      cancelText: L.gotIt,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (res.confirm) this.onWechat();
      },
    });
  },

  /** 关于 Hiyori：门店全部信息（地址、营业时间、微信号），可复制地址 */
  showAbout() {
    const L = this.data.L;
    const shop = this.data.shop;
    wx.showModal({
      title: shop.name,
      content: [
        shop.slogan,
        "",
        L.addressLabel + shop.address,
        L.hoursLabel,
        shop.hours,
        L.wechatLabel + shop.wechat,
      ].join("\n"),
      confirmText: L.copyAddress,
      cancelText: L.gotIt,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (res.confirm) wx.setClipboardData({ data: shop.address });
      },
    });
  },

  onOwnerPin() {
    wx.navigateTo({ url: "/pages/admin/pin/pin" });
  },

  onWechat() {
    wx.setClipboardData({ data: this.data.shop.wechat });
  },

  onShareAppMessage() {
    return {
      title: this.data.shop.name + " · " + this.data.shop.slogan,
      path: "/pages/home/home",
    };
  },
});
