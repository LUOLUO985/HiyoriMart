// pages/search/search.js —— 搜索
const api = require("../../utils/api");
const cart = require("../../utils/cart");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");

const HISTORY_KEY = "xiangwei_search_history";

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    keyword: "",
    history: [],           // 最近搜索
    hot: [],               // 热门关键词（后端 hot_keyword 表，按当前语言显示）
    results: [],
    total: 0,
    countText: "",
    emptyTitle: "",
    searched: false,
    searching: false,      // 搜索中：小猫在货架间找
  },

  async onLoad() {
    i18n.apply(this, "search");
    this.loadHistory();
    try {
      this._hot = await api.getHotKeywords();
      this.renderHot();
    } catch (err) {
      console.error("[search] 热搜加载失败：", err);
    }
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage", "shareTimeline"] });
    cart.refreshBadge();
    if (i18n.apply(this, "search")) {
      this.renderHot();
      this.renderResults();
    }
  },

  renderHot() {
    this.setData({ hot: (this._hot || []).map((k) => i18n.pick(k, "keyword")) });
  },

  renderResults() {
    if (!this.data.searched) return;
    const list = this._results || [];
    const total = this._total || 0;
    this.setData({
      results: product.viewList(list),
      total,
      countText:
        total > list.length
          ? i18n.t("search.resultMore", { n: list.length })
          : i18n.t("search.resultCount", { n: total }),
      emptyTitle: i18n.t("search.emptyTitle", { kw: this.data.keyword }),
    });
  },

  loadHistory() {
    let history = [];
    try {
      history = wx.getStorageSync(HISTORY_KEY) || [];
    } catch (e) {
      history = [];
    }
    this.setData({ history });
  },

  saveHistory(keyword) {
    const list = [keyword]
      .concat(this.data.history.filter((k) => k !== keyword))
      .slice(0, 10);
    try {
      wx.setStorageSync(HISTORY_KEY, list);
    } catch (e) {
      // 忽略
    }
    this.setData({ history: list });
  },

  onInput(e) {
    this.setData({ keyword: e.detail.value });
  },

  onConfirm(e) {
    this.doSearch(e.detail.value);
  },

  onTagTap(e) {
    const kw = e.currentTarget.dataset.kw;
    this.setData({ keyword: kw });
    this.doSearch(kw);
  },

  onClearKeyword() {
    this._results = [];
    this._total = 0;
    this.setData({ keyword: "", results: [], total: 0, searched: false, searching: false });
  },

  onClearHistory() {
    wx.showModal({
      title: this.data.L.clearTitle,
      content: this.data.L.clearContent,
      confirmText: i18n.t("cart.confirm"),
      cancelText: i18n.t("cart.cancel"),
      confirmColor: "#c25a2e",
      success: (res) => {
        if (!res.confirm) return;
        try {
          wx.removeStorageSync(HISTORY_KEY);
        } catch (e) {
          // 忽略
        }
        this.setData({ history: [] });
      },
    });
  },

  /** 搜之前先让小猫在货架间跑一趟 */
  async doSearch(rawKeyword) {
    const keyword = String(rawKeyword || "").trim();
    if (!keyword) {
      wx.showToast({ title: this.data.L.needKeyword, icon: "none" });
      return;
    }
    this.saveHistory(keyword);
    this._results = [];
    this._total = 0;
    this.setData({ keyword, searched: true, searching: true, results: [], total: 0 });

    try {
      const res = await api.searchProducts(keyword);
      // 关键词可能在等待期间又被改了，只认最后一次
      if (this.data.keyword !== keyword) return;
      this._results = res.list || [];
      this._total = res.total || 0;
      this.renderResults();
    } catch (err) {
      wx.showToast({ title: this.data.L.failed, icon: "none" });
      console.error("[search] 搜索失败：", err);
    } finally {
      if (this.data.keyword === keyword) this.setData({ searching: false });
    }
  },

  onAdd(e) {
    cart.addAndToast(e.detail.item);
  },

  onGoods(e) {
    wx.navigateTo({ url: "/pages/goods/goods?id=" + e.currentTarget.dataset.id });
  },

  onGoCategory() {
    wx.switchTab({ url: "/pages/category/category" });
  },

  onShareAppMessage() {
    return {
      title: this.data.shop.name + " · " + this.data.shop.slogan,
      path: "/pages/search/search",
    };
  },

  onShareTimeline() {
    return { title: this.data.shop.name + " · " + this.data.shop.slogan };
  },
});
