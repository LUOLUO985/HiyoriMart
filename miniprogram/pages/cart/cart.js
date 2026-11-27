// pages/cart/cart.js —— 购物车
const cart = require("../../utils/cart");
const orders = require("../../utils/orders");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    items: [],
    sum: { count: 0, checkedCount: 0, amount: 0, amountText: "0.00", allChecked: false },
    countText: "",
    checkoutText: "",
    hasPromo: false,       // 清单里有「2件3€」这类到店才算的优惠

    catShow: false,
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage"] });
    // 文案先到位，再按当前语言把商品摆出来（每次进来都重摆，语言换没换都对）
    i18n.apply(this, "cart");
    this.refresh();
    this.loadCart();
  },

  /**
   * 第一次进购物车时让小猫清点一下（购物车数据是同步的，
   * 以后换成云端购物车，把这里替换成请求即可）。
   */
  loadCart() {
    if (this._loaded) return;
    this._loaded = true;
    this.setData({ catShow: true });
    setTimeout(() => this.setData({ catShow: false }), 520);
  },

  /** 用最新数据刷新页面 + 角标 */
  apply(list) {
    const raw = list || cart.list();
    cart.refreshBadge(raw);
    const sum = cart.summary(raw);
    const items = raw.map((it) =>
      Object.assign(product.view(it), { count: it.count, checked: it.checked })
    );
    this.setData({
      items,
      sum,
      countText: i18n.t("cart.count", { n: sum.count }),
      checkoutText: i18n.t("cart.checkout", { n: sum.checkedCount }),
      hasPromo: items.some((it) => it.promoText && !it.onSale),
    });
  },

  refresh() {
    this.apply(cart.list());
  },

  onToggle(e) {
    this.apply(cart.toggle(e.currentTarget.dataset.id));
  },

  onToggleAll() {
    this.apply(cart.toggleAll(!this.data.sum.allChecked));
  },

  find(id) {
    return this.data.items.filter((it) => it.id === id)[0];
  },

  onMinus(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.find(id);
    if (!item) return;
    if (item.count <= 1) {
      this.confirmRemove(id, item.title);
      return;
    }
    this.apply(cart.setCount(id, item.count - 1));
  },

  onPlus(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.find(id);
    if (!item) return;
    this.apply(cart.setCount(id, item.count + 1));
  },

  onRemove(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.find(id);
    this.confirmRemove(id, item ? item.title : "");
  },

  confirmRemove(id, name) {
    const L = this.data.L;
    wx.showModal({
      title: L.removeTitle,
      content: i18n.t("cart.removeContent", { name }),
      confirmText: L.confirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (res.confirm) this.apply(cart.remove(id));
      },
    });
  },

  onClear() {
    const L = this.data.L;
    wx.showModal({
      title: L.clearTitle,
      content: L.clearContent,
      confirmText: L.confirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (res.confirm) this.apply(cart.clear());
      },
    });
  },

  /** 待自提：把勾选的商品存成一张自提清单，转到「我的 › 待自提」 */
  onCheckout() {
    const L = this.data.L;
    const sum = this.data.sum;
    if (!sum.checkedCount) {
      wx.showToast({ title: L.pickFirst, icon: "none" });
      return;
    }
    wx.showModal({
      title: L.checkoutTitle,
      content: i18n.t("cart.checkoutContent", {
        n: sum.checkedCount,
        amount: this.data.shop.currency + sum.amountText,
      }),
      confirmText: L.checkoutConfirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (!res.confirm) return;
        const picked = cart.checkedItems();
        if (!picked.length) return;
        orders.create(picked);
        this.apply(cart.removeChecked());
        this.askContinue();
      },
    });
  },

  /** 清单生成后问一句：继续选购 → 分类页；不选购了 → 首页 */
  askContinue() {
    const L = this.data.L;
    wx.showModal({
      title: L.checkoutOk,
      content: L.continueContent,
      confirmText: L.continueYes,
      cancelText: L.continueNo,
      confirmColor: "#c25a2e",
      success: (res) => {
        wx.switchTab({ url: res.confirm ? "/pages/category/category" : "/pages/home/home" });
      },
    });
  },

  onGoods(e) {
    wx.navigateTo({ url: "/pages/goods/goods?id=" + e.currentTarget.dataset.id });
  },

  /** 空方法：点加减号那一块时，不要顺带跳进详情页 */
  noop() {},

  onGoHome() {
    wx.switchTab({ url: "/pages/home/home" });
  },

  onShareAppMessage() {
    return {
      title: this.data.shop.name + " · " + this.data.shop.slogan,
      path: "/pages/home/home",
    };
  },
});
