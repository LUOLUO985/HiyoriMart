// pages/admin/products/products.js —— 店主：商品管理列表
// 搜索 / 扫码找商品，按分类、在售状态筛选；右边开关直接上下架；点一行进编辑页。
const api = require("../../../utils/api");
const i18n = require("../../../utils/i18n");
const { resolveUrl } = require("../../../utils/productImage");

const PAGE_SIZE = 30;

Page({
  data: {
    L: {},
    lang: "zh",
    keyword: "",
    cats: [],
    cat: "",
    status: "", // "" 全部 / 1 在售 / 0 已下架
    statusTabs: [],
    list: [],
    total: 0,
    totalText: "",
    loading: false,
    noMore: false,
    denied: false,
    loadError: "",
  },

  onLoad() {
    i18n.apply(this, "admin");
    this.setStatusTabs();
    this.loadCats();
    this.reload();
  },

  onShow() {
    if (i18n.apply(this, "admin")) {
      this.setStatusTabs();
      this.setTotal(this.data.total);
      this.setData({ cats: this.catTabs(this._cats || []), list: this.data.list.map((p) => this.view(p)) });
    }
  },

  onPullDownRefresh() {
    this.reload().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (!this.data.noMore && !this.data.loading) this.loadPage(this._page + 1);
  },

  setStatusTabs() {
    const L = this.data.L;
    this.setData({
      statusTabs: [
        { id: "", name: L.statusAll },
        { id: "1", name: L.statusOn },
        { id: "0", name: L.statusOff },
      ],
    });
  },

  async loadCats() {
    try {
      const list = await api.getCategories();
      this._cats = (list || []).filter((c) => c.id !== "deals");
      this.setData({ cats: this.catTabs(this._cats) });
    } catch (e) {
      // 分类拿不到不影响列表
    }
  },

  catTabs(cats) {
    const L = this.data.L;
    return [{ id: "", name: L.all }].concat(
      cats.map((c) => ({ id: c.id, name: i18n.pick(c, "name") }))
    );
  },

  catName(id) {
    const c = (this._cats || []).find((x) => x.id === id);
    return c ? i18n.pick(c, "name") : id;
  },

  /** 后台商品 → 列表行 */
  view(p) {
    const raw = p._raw || p;
    const sale = Number(raw.salePrice) > 0;
    return {
      _raw: raw,
      id: raw.id,
      title: i18n.pick(raw, "name"),
      sub: [raw.spec, this.catName(raw.cat)].filter(Boolean).join(" · "),
      thumb: resolveUrl(raw.thumb || raw.image),
      price: Number(raw.price) > 0 ? "€" + Number(raw.price).toFixed(2) : this.data.L.askInStore,
      salePrice: sale ? "€" + Number(raw.salePrice).toFixed(2) : "",
      promo: i18n.pick(raw, "promo"),
      on: raw.status === 1,
    };
  },

  reload() {
    this._page = 0;
    this.setData({ list: [], noMore: false, loadError: "" });
    return this.loadPage(1);
  },

  async loadPage(page) {
    const seq = (this._seq = (this._seq || 0) + 1);
    this.setData({ loading: true });
    try {
      const res = await api.adminProducts({
        keyword: this.data.keyword.trim(),
        cat: this.data.cat,
        status: this.data.status,
        page,
        size: PAGE_SIZE,
      });
      if (seq !== this._seq) return; // 期间又换了筛选条件
      this._page = page;
      const rows = (res.list || []).map((p) => this.view(p));
      const list = page === 1 ? rows : this.data.list.concat(rows);
      this.setData({ list, noMore: list.length >= (res.total || 0), denied: false });
      this.setTotal(res.total || 0);
    } catch (err) {
      if (seq !== this._seq) return;
      if (err.status === 401 || err.status === 403) this.setData({ denied: true });
      else this.setData({ loadError: err.message || "error" });
    } finally {
      if (seq === this._seq) this.setData({ loading: false });
    }
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value });
    clearTimeout(this._kwTimer);
    this._kwTimer = setTimeout(() => this.reload(), 400);
  },

  onSearch() {
    clearTimeout(this._kwTimer);
    this.reload();
  },

  onScan() {
    wx.scanCode({
      scanType: ["barCode", "qrCode"],
      success: (res) => {
        this.setData({ keyword: res.result || "" });
        this.reload();
      },
    });
  },

  onCat(e) {
    const id = e.currentTarget.dataset.id;
    if (id === this.data.cat) return;
    this.setData({ cat: id });
    this.reload();
  },

  onStatus(e) {
    const id = e.currentTarget.dataset.id;
    if (id === this.data.status) return;
    this.setData({ status: id });
    this.reload();
  },

  /** 右边开关：直接上架 / 下架 */
  async onToggle(e) {
    const index = e.currentTarget.dataset.index;
    const row = this.data.list[index];
    const on = e.detail.value;
    const L = this.data.L;
    this.setData({ [`list[${index}].on`]: on });
    try {
      await api.adminSetStatus(row.id, on ? 1 : 0);
      row._raw.status = on ? 1 : 0;
      wx.showToast({ title: on ? L.shelfOn : L.shelfOff, icon: "none" });
    } catch (err) {
      this.setData({ [`list[${index}].on`]: !on });
      wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
    }
  },

  onEdit(e) {
    this.openEditor(e.currentTarget.dataset.id);
  },

  onAdd() {
    this.openEditor("", this.data.cat);
  },

  /** 打开编辑页；保存 / 删除后通过 eventChannel 把结果带回来，就地更新这一行 */
  openEditor(id, cat) {
    const q = id ? "?id=" + encodeURIComponent(id) : cat ? "?cat=" + encodeURIComponent(cat) : "";
    wx.navigateTo({
      url: "/pages/admin/edit/edit" + q,
      events: {
        saved: (p) => this.onSaved(p),
        deleted: (pid) => this.onDeleted(pid),
      },
    });
  },

  onSaved(p) {
    const index = this.data.list.findIndex((x) => x.id === p.id);
    if (index >= 0) this.setData({ [`list[${index}]`]: this.view(p) });
    else {
      this.setData({ list: [this.view(p)].concat(this.data.list) });
      this.setTotal(this.data.total + 1);
    }
  },

  onDeleted(id) {
    this.setData({ list: this.data.list.filter((x) => x.id !== id) });
    this.setTotal(Math.max(0, this.data.total - 1));
  },

  setTotal(n) {
    this.setData({ total: n, totalText: i18n.t("admin.total", { n }) });
  },

  noop() {},

  onBanners() {
    wx.navigateTo({ url: "/pages/admin/banners/banners" });
  },

  onRetry() {
    this.reload();
  },

  /** 没有店主权限：去输店主密码（成功后会直接进商品管理） */
  onGoLogin() {
    wx.redirectTo({ url: "/pages/admin/pin/pin" });
  },
});
