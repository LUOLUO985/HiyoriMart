// pages/admin/banners/banners.js —— 店主：首页轮播图（介绍图 / 特惠图）
// 每张按首页的真实样子预览；开关显示 / 隐藏，上移下移调顺序，点进去编辑。
const api = require("../../../utils/api");
const i18n = require("../../../utils/i18n");
const { resolveUrl } = require("../../../utils/productImage");

const TONES = ["warm", "red", "gold"];

Page({
  data: {
    L: {},
    lang: "zh",
    list: [],
    loading: true,
    denied: false,
    loadError: "",
    busy: false,
  },

  onLoad() {
    i18n.apply(this, "admin", { keepTitle: true });
    wx.setNavigationBarTitle({ title: this.data.L.bnNav });
    this.load();
  },

  onPullDownRefresh() {
    this.load().then(() => wx.stopPullDownRefresh());
  },

  async load() {
    this.setData({ loadError: "" });
    try {
      const [banners, cats] = await Promise.all([api.adminBanners(), this._cats ? null : api.getCategories()]);
      if (cats) this._cats = cats;
      this.setList(banners || []);
      this.setData({ denied: false });
    } catch (err) {
      if (err.status === 401 || err.status === 403) this.setData({ denied: true });
      else this.setData({ loadError: err.message || "error" });
    } finally {
      this.setData({ loading: false });
    }
  },

  linkName(link) {
    if (!link) return "";
    const c = (this._cats || []).find((x) => x.id === link);
    return c ? i18n.pick(c, "name") : link;
  },

  /** 后台数据 → 列表卡片（tone 跟首页一样按「显示中」的顺序轮换） */
  setList(raw) {
    const L = this.data.L;
    let shown = 0;
    const list = raw.map((b) => {
      const on = b.enabled === 1;
      const tone = TONES[(on ? shown++ : 0) % TONES.length];
      return {
        _raw: b,
        id: b.id,
        on,
        tone,
        image: resolveUrl(b.image),
        title: i18n.pick(b, "title"),
        sub: i18n.pick(b, "sub"),
        link: b.link,
        linkText: b.link ? i18n.t("admin.bnLinkTo", { name: this.linkName(b.link) }) : L.bnNoLink,
      };
    });
    this.setData({ list });
  },

  raws() {
    return this.data.list.map((x) => x._raw);
  },

  async onToggle(e) {
    const index = e.currentTarget.dataset.index;
    const row = this.data.list[index];
    const on = e.detail.value;
    try {
      await api.adminSetBannerEnabled(row.id, on ? 1 : 0);
      row._raw.enabled = on ? 1 : 0;
      this.setList(this.raws());
      wx.showToast({ title: on ? this.data.L.bnShown : this.data.L.bnHidden, icon: "none" });
    } catch (err) {
      this.setData({ [`list[${index}].on`]: !on });
      wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
    }
  },

  /** 上移 / 下移：交换后把完整顺序发给后端 */
  async onMove(e) {
    const index = Number(e.currentTarget.dataset.index);
    const to = index + Number(e.currentTarget.dataset.dir);
    const raws = this.raws();
    if (this.data.busy || to < 0 || to >= raws.length) return;
    [raws[index], raws[to]] = [raws[to], raws[index]];
    this.setList(raws);
    this.setData({ busy: true });
    try {
      const saved = await api.adminReorderBanners(raws.map((b) => b.id));
      this.setList(saved);
      wx.showToast({ title: this.data.L.bnOrderSaved, icon: "none" });
    } catch (err) {
      wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
      this.load();
    } finally {
      this.setData({ busy: false });
    }
  },

  onEdit(e) {
    this.openEditor(e.currentTarget.dataset.id);
  },

  onAdd() {
    this.openEditor("");
  },

  openEditor(id) {
    wx.navigateTo({
      url: "/pages/admin/banner-edit/banner-edit" + (id ? "?id=" + id : ""),
      events: { changed: () => this.load() },
    });
  },

  onRetry() {
    this.load();
  },

  onGoLogin() {
    wx.redirectTo({ url: "/pages/admin/pin/pin" });
  },

  noop() {},
});
