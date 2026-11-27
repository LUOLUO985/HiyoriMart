// pages/admin/edit/edit.js —— 店主：新增 / 编辑商品
//   /pages/admin/edit/edit?id=p140    编辑
//   /pages/admin/edit/edit?cat=snack  新增（默认分类可选）
// 保存或删除后通过 eventChannel 通知打开它的页面（列表 / 详情页），再返回。
const api = require("../../../utils/api");
const i18n = require("../../../utils/i18n");
const catLoading = require("../../../utils/cat-loading");
const { resolveUrl } = require("../../../utils/productImage");

const TEXT_FIELDS = ["name", "nameEn", "spec", "specEn", "promo", "promoEn", "remark", "remarkEn", "barcode"];

function emptyForm(cat) {
  return {
    cat: cat || "",
    name: "",
    nameEn: "",
    spec: "",
    specEn: "",
    price: "",
    salePrice: "",
    promo: "",
    promoEn: "",
    remark: "",
    remarkEn: "",
    barcode: "",
    image: "",
    thumb: "",
    badge: "",
    badgeEn: "",
    on: true,
    sort: null,
  };
}

/** 价格输入 → 数字；空 → null；格式不对 → NaN。允许芬兰习惯的逗号小数 */
function parseMoney(text) {
  const s = String(text == null ? "" : text).trim().replace(",", ".").replace("€", "");
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Number(s);
}

function money(n) {
  return Number(n) > 0 ? Number(n).toFixed(2) : "";
}

Page({
  data: {
    L: {},
    lang: "zh",
    id: "",
    ready: false,
    denied: false,
    loadError: "",
    form: emptyForm(),
    cats: [],
    catIndex: -1,
    photo: "", // 预览：本地临时图或线上地址
    uploading: false,
    saving: false,
    catShow: false,
  },

  onLoad(query) {
    i18n.apply(this, "admin", { keepTitle: true });
    const id = query.id ? decodeURIComponent(query.id) : "";
    this.setData({ id, form: emptyForm(query.cat ? decodeURIComponent(query.cat) : "") });
    wx.setNavigationBarTitle({ title: id ? this.data.L.navEdit : this.data.L.navNew });
    this.load();
  },

  onUnload() {
    this.clearLeaveAlert();
  },

  async load() {
    this.setData({ loadError: "", catShow: true });
    try {
      const [cats, p] = await Promise.all([
        api.getCategories(),
        this.data.id ? api.adminGetProduct(this.data.id) : Promise.resolve(null),
      ]);
      const list = (cats || []).filter((c) => c.id !== "deals").map((c) => ({ id: c.id, name: i18n.pick(c, "name") }));
      const form = p ? this.toForm(p) : this.data.form;
      this.setData({
        cats: list,
        form,
        catIndex: list.findIndex((c) => c.id === form.cat),
        photo: resolveUrl(form.image),
        ready: true,
      });
    } catch (err) {
      if (err.status === 401 || err.status === 403) this.setData({ denied: true });
      else this.setData({ loadError: err.message || "error" });
    } finally {
      this.setData({ catShow: false });
    }
  },

  toForm(p) {
    const f = emptyForm(p.cat);
    TEXT_FIELDS.forEach((k) => (f[k] = p[k] || ""));
    f.price = Number(p.price) > 0 ? Number(p.price).toFixed(2) : "0";
    f.salePrice = money(p.salePrice);
    f.image = p.image || "";
    f.thumb = p.thumb || "";
    f.badge = p.badge || "";
    f.badgeEn = p.badgeEn || "";
    f.on = p.status === 1;
    f.sort = p.sort;
    return f;
  },

  /* ---------- 输入 ---------- */
  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
    this.markDirty();
  },

  onCat(e) {
    const index = Number(e.detail.value);
    const c = this.data.cats[index];
    if (!c) return;
    this.setData({ catIndex: index, "form.cat": c.id });
    this.markDirty();
  },

  onShelf(e) {
    this.setData({ "form.on": e.detail.value });
    this.markDirty();
  },

  onScanBarcode() {
    wx.scanCode({
      scanType: ["barCode"],
      success: (res) => {
        this.setData({ "form.barcode": res.result || "" });
        this.markDirty();
      },
    });
  },

  /** 快速打折：按原价算特价；factor = 0 表示取消特价 */
  onQuick(e) {
    const factor = Number(e.currentTarget.dataset.factor);
    if (!factor) {
      this.setData({ "form.salePrice": "" });
      this.markDirty();
      return;
    }
    const price = parseMoney(this.data.form.price);
    if (!(price > 0)) {
      wx.showToast({ title: this.data.L.errPrice, icon: "none" });
      return;
    }
    this.setData({ "form.salePrice": (Math.round(price * factor * 100) / 100).toFixed(2) });
    this.markDirty();
  },

  /* ---------- 照片：拍照 / 相册 → 压到长边约 1000 → 上传 ---------- */
  onPhoto() {
    if (this.data.uploading) return;
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["camera", "album"],
      sizeType: ["compressed"],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (file) this.uploadPhoto(file.tempFilePath);
      },
    });
  },

  compress(src) {
    return new Promise((resolve) => {
      wx.compressImage({
        src,
        quality: 80,
        compressedWidth: 1000,
        success: (r) => resolve(r.tempFilePath),
        fail: () => resolve(src), // 压缩失败就传原图（后端限制 5MB）
      });
    });
  },

  async uploadPhoto(src) {
    const L = this.data.L;
    const before = this.data.photo;
    this.setData({ photo: src, uploading: true });
    try {
      const file = await this.compress(src);
      const res = await api.adminUploadImage(file);
      this.setData({ "form.image": res.path, "form.thumb": res.thumbPath || res.path });
      this.markDirty();
    } catch (err) {
      this.setData({ photo: before });
      wx.showToast({ title: L.uploadFail, icon: "none" });
    } finally {
      this.setData({ uploading: false });
    }
  },

  onPreview() {
    if (this.data.photo) wx.previewImage({ urls: [this.data.photo] });
  },

  /* ---------- 保存 ---------- */
  validate() {
    const L = this.data.L;
    const f = this.data.form;
    if (!f.cat) return { error: L.errCat };
    if (!f.name.trim()) return { error: L.errName };
    const price = parseMoney(f.price);
    if (price === null || Number.isNaN(price)) return { error: L.errPrice };
    const sale = parseMoney(f.salePrice);
    if (Number.isNaN(sale)) return { error: L.errSaleFmt };
    if (sale > 0 && price > 0 && sale >= price) return { error: L.errSale };

    const body = {
      cat: f.cat,
      price,
      salePrice: sale || 0,
      image: f.image,
      thumb: f.thumb,
      badge: f.badge,
      badgeEn: f.badgeEn,
      status: f.on ? 1 : 0,
    };
    TEXT_FIELDS.forEach((k) => (body[k] = (f[k] || "").trim()));
    if (f.sort !== null && f.sort !== undefined) body.sort = f.sort;
    return { body };
  },

  async onSave() {
    const L = this.data.L;
    if (this.data.saving) return;
    if (this.data.uploading) {
      wx.showToast({ title: L.errUploading, icon: "none" });
      return;
    }
    const { error, body } = this.validate();
    if (error) {
      wx.showToast({ title: error, icon: "none" });
      return;
    }
    this.setData({ saving: true });
    try {
      const saved = await catLoading.wrap(api.adminSaveProduct(this.data.id, body), L.saving);
      this.clearLeaveAlert();
      this.notify("saved", saved);
      wx.showToast({ title: L.saved, icon: "success" });
      setTimeout(() => wx.navigateBack({ fail: () => wx.redirectTo({ url: "/pages/admin/products/products" }) }), 600);
    } catch (err) {
      wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
    } finally {
      this.setData({ saving: false });
    }
  },

  onDelete() {
    const L = this.data.L;
    wx.showModal({
      title: L.delTitle,
      content: i18n.t("admin.delContent", { name: this.data.form.name }),
      confirmText: L.confirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.adminDeleteProduct(this.data.id);
          this.clearLeaveAlert();
          this.notify("deleted", this.data.id);
          wx.showToast({ title: L.deleted, icon: "success" });
          setTimeout(() => wx.navigateBack({ fail: () => wx.redirectTo({ url: "/pages/admin/products/products" }) }), 600);
        } catch (err) {
          wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
        }
      },
    });
  },

  onRetry() {
    this.load();
  },

  /** 没有店主权限：去输店主密码（成功后会直接进商品管理） */
  onGoLogin() {
    wx.redirectTo({ url: "/pages/admin/pin/pin" });
  },

  /* ---------- 工具 ---------- */
  notify(event, payload) {
    try {
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit(event, payload);
    } catch (e) {
      // 不是从列表 / 详情页打开的，没有通道
    }
  },

  /** 有改动时，返回会先弹「还没保存」 */
  markDirty() {
    if (this._dirty) return;
    this._dirty = true;
    if (wx.enableAlertBeforeUnload) {
      wx.enableAlertBeforeUnload({ message: this.data.L.leaveContent });
    }
  },

  clearLeaveAlert() {
    this._dirty = false;
    if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
  },
});
