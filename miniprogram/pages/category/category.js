// pages/category/category.js —— 分类
const api = require("../../utils/api");
const cart = require("../../utils/cart");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");

/** 每次向后端要多少件；滑到底再要下一页 */
const PAGE_SIZE = 30;

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    cats: [],
    activeId: "",
    activeCat: { name: "", desc: "", emoji: "", count: 0 },
    goods: [],
    total: 0,
    hasMore: false,
    loadingMore: false,
    switching: false,     // 切分类：页面内嵌小猫
    scrollTop: 0,         // 切分类后右侧回到顶部

    catShow: false,       // 整屏小猫加载
    loadError: false,     // 后端连不上
  },

  onLoad() {
    i18n.apply(this, "category");
    return this.loadCats();
  },

  onRetry() {
    this.loadCats();
  },

  async loadCats() {
    this.setData({ catShow: true, loadError: false });
    try {
      this._cats = await api.getCategories();
      if (!this._cats.length) throw new Error("后端没有返回分类");
      this.renderCats();
      await this.switchCat(this.takeWantedCat() || this._cats[0].id, true);
    } catch (err) {
      this.setData({ loadError: true });
      wx.showToast({ title: this.data.L.backendError, icon: "none" });
      console.error("[category] 加载失败：", err);
    } finally {
      this.setData({ catShow: false });
    }
  },

  onShow() {
    wx.showShareMenu({ menus: ["shareAppMessage", "shareTimeline"] });
    cart.refreshBadge();
    const langChanged = i18n.apply(this, "category", { keepTitle: true });
    if (langChanged) {
      this.renderCats();
      this.renderGoods();
    }
    // 分类还没拉回来时先不处理定位：loadCats 拉完会自己读，免得这里把它提前用掉
    if (!this._cats || !this._cats.length) return;
    // 首页点分类进来的定位
    const wanted = this.takeWantedCat();
    if (wanted && wanted !== this.data.activeId) {
      this.switchCat(wanted);
    } else {
      this.updateTitle();
    }
  },

  /** 首页通过缓存告诉我们要看哪个分类；取一次就清掉，免得以后每次都跳回去 */
  takeWantedCat() {
    let id = "";
    try {
      id = wx.getStorageSync("xiangwei_active_cat") || "";
      if (id) wx.removeStorageSync("xiangwei_active_cat");
    } catch (e) {
      id = "";
    }
    return id;
  },

  /** 左侧分类按当前语言显示 */
  renderCats() {
    const cats = (this._cats || []).map((c) => ({
      id: c.id,
      emoji: c.emoji,
      count: c.count,
      name: i18n.pick(c, "name"),
      desc: i18n.pick(c, "desc"),
    }));
    const patch = { cats };
    const active = cats.filter((c) => c.id === this.data.activeId)[0];
    if (active) patch.activeCat = active;
    this.setData(patch);
  },

  /** 右侧商品按当前语言显示 */
  renderGoods() {
    this.setData({ goods: product.viewList(this._goods || []) });
  },

  updateTitle() {
    wx.setNavigationBarTitle({ title: this.data.activeCat.name || this.data.L.navTitle });
  },

  /** 切换左侧分类：先让小猫跑去另一排货架，再把第一页商品摆出来 */
  async switchCat(id, force) {
    const cats = this.data.cats;
    if (!cats.length) return;
    const cat = cats.filter((c) => c.id === id)[0] || cats[0];
    if (!force && cat.id === this.data.activeId && this._goods && this._goods.length) return;

    this._goods = [];
    this._page = 0;
    this.setData({
      activeId: cat.id,
      activeCat: cat,
      switching: true,
      goods: [],
      total: cat.count,
      hasMore: false,
      scrollTop: 0,
    });
    this.updateTitle();

    try {
      await this.loadPage(cat.id, 1);
    } catch (err) {
      wx.showToast({ title: this.data.L.loadFailed, icon: "none" });
      console.error("[category] 商品加载失败：", err);
    } finally {
      if (this.data.activeId === cat.id) this.setData({ switching: false });
    }
  },

  /** 拉一页商品接到列表后面 */
  async loadPage(catId, page) {
    const res = await api.getProductsByCat(catId, page, PAGE_SIZE);
    // 等待期间用户可能又点了别的分类，只认最后一次
    if (this.data.activeId !== catId) return;
    this._page = page;
    this._goods = (this._goods || []).concat(res.list || []);
    this.setData({
      goods: this.data.goods.concat(product.viewList(res.list)),
      total: res.total,
      hasMore: this._goods.length < res.total,
    });
  },

  /** 右侧滑到底：加载下一页 */
  async onReachEnd() {
    if (!this.data.hasMore || this.data.loadingMore || this.data.switching) return;
    const catId = this.data.activeId;
    this.setData({ loadingMore: true });
    try {
      await this.loadPage(catId, this._page + 1);
    } catch (err) {
      wx.showToast({ title: this.data.L.loadFailed, icon: "none" });
      console.error("[category] 加载更多失败：", err);
    } finally {
      this.setData({ loadingMore: false });
    }
  },

  onCatTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id === this.data.activeId) return;
    this.switchCat(id);
  },

  onSearch() {
    wx.switchTab({ url: "/pages/search/search" });
  },

  onAdd(e) {
    cart.addAndToast(e.detail.item);
  },

  onGoods(e) {
    wx.navigateTo({ url: "/pages/goods/goods?id=" + e.currentTarget.dataset.id });
  },

  onShareAppMessage() {
    const active = this.data.activeCat;
    return {
      title:
        active && active.name
          ? active.name + " · " + this.data.shop.name
          : this.data.shop.name + " · " + this.data.shop.slogan,
      path: "/pages/category/category",
    };
  },

  onShareTimeline() {
    const active = this.data.activeCat;
    return {
      title:
        active && active.name
          ? active.name + " · " + this.data.shop.name
          : this.data.shop.name,
    };
  },
});
