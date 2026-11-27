// pages/home/home.js —— 主页
const api = require("../../utils/api");
const cart = require("../../utils/cart");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");
const productImage = require("../../utils/productImage");
const { API } = require("../../utils/config");

/** 下拉多少（px）算「拉够了」，要和 home.wxml 里的 refresher-threshold 保持一致 */
const REFRESH_THRESHOLD = 80;

/** 轮播图没有配图片时用的几套暖色底，按顺序轮着用 */
const BANNER_TONES = ["warm", "red", "gold"];

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    banners: [],              // 轮播图
    navs: [],                 // 分类金刚区
    sections: [],             // 商品区块

    // ---------- 小猫加载 ----------
    catShow: false,           // 整屏小猫加载
    loadError: false,         // 后端连不上：显示整页提示 + 重试
    errorDetail: "",          // 连不上的具体原因（小字显示，方便排查：域名没配 / 证书 / 超时）
    refreshing: false,        // 下拉刷新中
    refreshText: "",
  },

  onLoad() {
    i18n.apply(this, "home");
    this.setData({ refreshText: this.data.L.pullToRefresh });
    this.loadHome(true);
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage", "shareTimeline"] });
    cart.refreshBadge();
    // 在别的页面换过语言：文案已由 apply 刷新，这里把商品、分类也换成新语言
    if (i18n.apply(this, "home")) this.render();
  },

  /** 把后端原始数据按当前语言整理后放到页面上 */
  render() {
    const home = this._home;
    if (!home) return;
    this.setData({
      refreshText: this.data.L.pullToRefresh,
      banners: (home.banners || []).map((b, index) => ({
        id: b.id,
        link: b.link || "",
        image: productImage.resolveUrl(b.image),
        title: i18n.pick(b, "title"),
        sub: i18n.pick(b, "sub"),
        tone: BANNER_TONES[index % BANNER_TONES.length],
      })),
      navs: (home.categories || []).map((c) => ({
        id: c.id,
        emoji: c.emoji,
        image: productImage.resolveUrl(c.image),
        name: i18n.pick(c, "name"),
      })),
      sections: (home.sections || []).map((s) => ({
        id: s.id,
        link: s.link || s.id,
        title: i18n.pick(s, "title"),
        sub: i18n.pick(s, "sub"),
        list: product.viewList(s.list),
      })),
    });
  },

  /** 拉首页数据（catShow 关掉时，就是「货已到」） */
  async loadHome(withCat) {
    if (withCat) this.setData({ catShow: true });
    try {
      this._home = await api.getHome();
      this.setData({ loadError: false });
      this.render();
    } catch (err) {
      if (!this._home) {
        this.setData({
          loadError: true,
          errorDetail: API.baseUrl + "\n" + ((err && (err.message || err.errMsg)) || ""),
        });
      }
      wx.showToast({ title: this.data.L.backendError, icon: "none" });
      console.error("[home] 首页加载失败：", err);
    } finally {
      this.setData({ catShow: false });
    }
  },

  onRetry() {
    this.loadHome(true);
  },

  /** 右上角的 中 / EN 开关 */
  onToggleLang() {
    i18n.toggle();
    i18n.apply(this, "home");
    this.render();
  },

  /** 下拉：手指还没松 */
  onRefresherPulling(e) {
    if (this.data.refreshing) return;
    const dy = (e.detail && e.detail.dy) || 0;
    const text = dy >= REFRESH_THRESHOLD ? this.data.L.releaseToRefresh : this.data.L.pullToRefresh;
    if (text !== this.data.refreshText) this.setData({ refreshText: text });
  },

  /** 松手后的下拉刷新：小猫去进货 */
  async onRefresh() {
    this.setData({ refreshing: true, refreshText: this.data.L.refreshing });
    try {
      this._home = await api.getHome();
      this.render();
      wx.showToast({ title: this.data.L.refreshed, icon: "none" });
    } catch (err) {
      wx.showToast({ title: this.data.L.refreshFailed, icon: "none" });
      console.error("[home] 刷新失败：", err);
    } finally {
      this.setData({ refreshing: false, refreshText: this.data.L.pullToRefresh });
    }
  },

  /** 下拉区域回弹没走完时的兜底 */
  onRefresherRestore() {
    if (this.data.refreshing) this.setData({ refreshing: false });
  },

  /** 去搜索页 */
  onSearch() {
    wx.switchTab({ url: "/pages/search/search" });
  },

  /** 跳到分类页并定位到某个分类（tabBar 页面不能带参数，用缓存传） */
  goCategory(id) {
    if (!id) return;
    try {
      wx.setStorageSync("xiangwei_active_cat", id);
    } catch (err) {
      // 忽略
    }
    wx.switchTab({ url: "/pages/category/category" });
  },

  /** 点分类图标 / 点区块的「全部」 */
  onCategoryTap(e) {
    this.goCategory(e.currentTarget.dataset.id);
  },

  /** 点轮播图：配了跳转分类就过去 */
  onBannerTap(e) {
    this.goCategory(e.currentTarget.dataset.link);
  },

  /** 加入购物车 */
  onAdd(e) {
    cart.addAndToast(e.detail.item);
  },

  /** 商品详情 */
  onGoods(e) {
    wx.navigateTo({ url: "/pages/goods/goods?id=" + e.currentTarget.dataset.id });
  },

  onShareAppMessage() {
    return { title: this.data.shop.name + " · " + this.data.shop.slogan, path: "/pages/home/home" };
  },

  onShareTimeline() {
    return { title: this.data.shop.name + " · " + this.data.shop.slogan };
  },
});
