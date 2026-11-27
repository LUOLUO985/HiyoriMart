// pages/goods/goods.js —— 商品详情
const api = require("../../utils/api");
const cart = require("../../utils/cart");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");

/** 小程序页面栈最多 10 层：从「同类推荐」一路点下去，快满时改成替换当前页 */
const MAX_STACK = 8;

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    goods: null,          // 当前商品（已按语言整理）
    rows: [],             // 「商品信息」表格
    related: [],          // 同类推荐
    qty: 1,
    cartCount: 0,
    imgLoaded: false,
    imgError: false,
    notFound: false,
    offline: false,
    isAdmin: false,

    catShow: false,
  },

  onLoad(options) {
    i18n.apply(this, "goods");
    this._id = options.id || "";
    this.load();
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage", "shareTimeline"] });
    if (i18n.apply(this, "goods")) this.render();
    this.setData({ cartCount: cart.totalCount(), isAdmin: api.isAdmin() });
  },

  /** 店主：直接编辑这件商品；保存后刷新，删除后显示「已下架」 */
  onAdminEdit() {
    wx.navigateTo({
      url: "/pages/admin/edit/edit?id=" + encodeURIComponent(this._id),
      events: {
        saved: () => this.load(),
        deleted: () => this.setData({ notFound: true, offline: false }),
      },
    });
  },

  async load() {
    this.setData({ catShow: true, notFound: false });
    try {
      this._detail = await api.getProduct(this._id);
      this.render();
    } catch (err) {
      console.error("[goods] 商品加载失败：", err);
      // 404 = 商品下架 / 不存在；其他 = 连不上后端，给一个重试按钮
      this.setData({ notFound: true, offline: !(err && err.status === 404) });
    } finally {
      this.setData({ catShow: false });
    }
  },

  onRetry() {
    this.load();
  },

  /** 把后端原始数据按当前语言整理后放到页面上 */
  render() {
    const d = this._detail;
    if (!d) return;
    const L = this.data.L;
    const goods = product.view(d);
    goods.catText = i18n.pick(d, "catName");

    // 商品信息表：没有内容的行不显示
    const rows = [
      { label: L.rowName, value: goods.title },
      { label: "", value: goods.altTitle, sub: true },
      { label: L.rowSpec, value: goods.specText },
      { label: L.rowCategory, value: goods.catText, link: d.cat },
      { label: L.rowBarcode, value: d.barcode, copy: true },
      { label: L.rowId, value: d.id },
      { label: L.rowRemark, value: goods.remarkText },
    ].filter((r) => r.value);

    this.setData({
      goods,
      rows,
      related: product.viewList(d.related),
      cartCount: cart.totalCount(),
    });
  },

  // ---------- 图片 ----------
  onImgLoad() {
    this.setData({ imgLoaded: true });
  },

  onImgError() {
    this.setData({ imgError: true, imgLoaded: true });
  },

  /** 点大图：全屏看，可以放大看价签 */
  onPreview() {
    const g = this.data.goods;
    if (!g || !g.image || this.data.imgError) return;
    wx.previewImage({ urls: [g.image], current: g.image });
  },

  // ---------- 数量 / 购物车 ----------
  onMinus() {
    if (this.data.qty > 1) this.setData({ qty: this.data.qty - 1 });
  },

  onPlus() {
    if (this.data.qty < 99) this.setData({ qty: this.data.qty + 1 });
  },

  onAddToCart() {
    if (!this._detail) return;
    cart.add(this._detail, this.data.qty);
    wx.showToast({ title: i18n.t("goods.addedN", { n: this.data.qty }), icon: "success", duration: 1200 });
    this.setData({ cartCount: cart.totalCount(), qty: 1 });
  },

  /** 同类推荐卡片上的「＋」 */
  onAddRelated(e) {
    cart.addAndToast(e.detail.item);
    this.setData({ cartCount: cart.totalCount() });
  },

  // ---------- 跳转 ----------
  onRelated(e) {
    const url = "/pages/goods/goods?id=" + e.currentTarget.dataset.id;
    if (getCurrentPages().length >= MAX_STACK) wx.redirectTo({ url });
    else wx.navigateTo({ url });
  },

  /** 点「分类」那一行：去分类页看同类商品 */
  onRowTap(e) {
    const row = this.data.rows[e.currentTarget.dataset.index];
    if (!row) return;
    if (row.link) {
      try {
        wx.setStorageSync("xiangwei_active_cat", row.link);
      } catch (err) {
        // 忽略
      }
      wx.switchTab({ url: "/pages/category/category" });
    } else if (row.copy) {
      wx.setClipboardData({ data: String(row.value) });
    }
  },

  onHome() {
    wx.switchTab({ url: "/pages/home/home" });
  },

  onCart() {
    wx.switchTab({ url: "/pages/cart/cart" });
  },

  onWechat() {
    wx.setClipboardData({ data: this.data.shop.wechat });
  },

  onShareAppMessage() {
    const g = this.data.goods;
    return {
      title: g ? i18n.t("goods.shareTitle", { name: g.title, shop: this.data.shop.name }) : this.data.shop.name,
      path: "/pages/goods/goods?id=" + this._id,
      imageUrl: g && g.image ? g.image : undefined,
    };
  },

  onShareTimeline() {
    const g = this.data.goods;
    return {
      title: g ? i18n.t("goods.shareTitle", { name: g.title, shop: this.data.shop.name }) : this.data.shop.name,
      query: "id=" + encodeURIComponent(this._id),
      imageUrl: g && g.image ? g.image : undefined,
    };
  },
});
