// pages/admin/banner-edit/banner-edit.js —— 店主：新增 / 编辑一张首页轮播图
//   ?id=3 编辑；不带 id 新增（排在最后）
// 顶部实时预览首页效果；保存 / 删除后通知列表页刷新。
const api = require("../../../utils/api");
const i18n = require("../../../utils/i18n");
const catLoading = require("../../../utils/cat-loading");
const { resolveUrl } = require("../../../utils/productImage");

const FIELDS = ["title", "titleEn", "sub", "subEn"];

Page({
  data: {
    L: {},
    lang: "zh",
    id: "",
    ready: false,
    denied: false,
    loadError: "",
    form: { title: "", titleEn: "", sub: "", subEn: "", image: "", link: "", on: true },
    photo: "",
    links: [],
    linkIndex: 0,
    preview: { title: "", sub: "" },
    uploading: false,
    saving: false,
    catShow: false,
  },

  onLoad(query) {
    i18n.apply(this, "admin", { keepTitle: true });
    const id = query.id || "";
    this.setData({ id });
    wx.setNavigationBarTitle({ title: id ? this.data.L.bnEdit : this.data.L.bnNew });
    this.load();
  },

  onUnload() {
    this.clearLeaveAlert();
  },

  async load() {
    const L = this.data.L;
    this.setData({ loadError: "", catShow: true });
    try {
      const [cats, b] = await Promise.all([
        api.getCategories(),
        this.data.id ? api.adminGetBanner(this.data.id) : Promise.resolve(null),
      ]);
      const links = [{ id: "", name: L.bnLinkNone }].concat(
        (cats || []).map((c) => ({ id: c.id, name: i18n.pick(c, "name") }))
      );
      const form = b
        ? {
            title: b.title || "",
            titleEn: b.titleEn || "",
            sub: b.sub || "",
            subEn: b.subEn || "",
            image: b.image || "",
            link: b.link || "",
            on: b.enabled === 1,
          }
        : this.data.form;
      this.setData({
        links,
        form,
        linkIndex: Math.max(0, links.findIndex((x) => x.id === form.link)),
        photo: resolveUrl(form.image),
        ready: true,
      });
      this.updatePreview();
    } catch (err) {
      if (err.status === 401 || err.status === 403) this.setData({ denied: true });
      else this.setData({ loadError: err.message || "error" });
    } finally {
      this.setData({ catShow: false });
    }
  },

  /** 预览跟首页一样：按当前语言取标题，英文空着就用中文 */
  updatePreview() {
    const f = this.data.form;
    this.setData({ preview: { title: i18n.pick(f, "title"), sub: i18n.pick(f, "sub") } });
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
    this.updatePreview();
    this.markDirty();
  },

  onLink(e) {
    const index = Number(e.detail.value);
    this.setData({ linkIndex: index, "form.link": this.data.links[index].id });
    this.markDirty();
  },

  onShelf(e) {
    this.setData({ "form.on": e.detail.value });
    this.markDirty();
  },

  /* ---------- 图片 ---------- */
  onPhoto() {
    if (this.data.uploading) return;
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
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
        quality: 82,
        compressedWidth: 1200, // 轮播图是横图，宽一点更清楚
        success: (r) => resolve(r.tempFilePath),
        fail: () => resolve(src),
      });
    });
  },

  async uploadPhoto(src) {
    const before = this.data.photo;
    this.setData({ photo: src, uploading: true });
    try {
      const res = await api.adminUploadImage(await this.compress(src));
      this.setData({ "form.image": res.path });
      this.markDirty();
    } catch (err) {
      this.setData({ photo: before });
      wx.showToast({ title: this.data.L.uploadFail, icon: "none" });
    } finally {
      this.setData({ uploading: false });
    }
  },

  onRemovePhoto() {
    this.setData({ photo: "", "form.image": "" });
    this.markDirty();
  },

  /* ---------- 保存 / 删除 ---------- */
  async onSave() {
    const L = this.data.L;
    const f = this.data.form;
    if (this.data.saving) return;
    if (this.data.uploading) {
      wx.showToast({ title: L.errUploading, icon: "none" });
      return;
    }
    if (!f.image && !f.title.trim()) {
      wx.showToast({ title: L.bnErrEmpty, icon: "none" });
      return;
    }
    const body = { image: f.image, link: f.link, enabled: f.on ? 1 : 0 };
    FIELDS.forEach((k) => (body[k] = (f[k] || "").trim()));
    this.setData({ saving: true });
    try {
      await catLoading.wrap(api.adminSaveBanner(this.data.id, body), L.saving);
      this.clearLeaveAlert();
      this.notify();
      wx.showToast({ title: L.saved, icon: "success" });
      setTimeout(() => wx.navigateBack({ fail: () => wx.redirectTo({ url: "/pages/admin/banners/banners" }) }), 600);
    } catch (err) {
      wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
    } finally {
      this.setData({ saving: false });
    }
  },

  onDelete() {
    const L = this.data.L;
    wx.showModal({
      title: L.bnDel,
      content: L.bnDelContent,
      confirmText: L.confirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await api.adminDeleteBanner(this.data.id);
          this.clearLeaveAlert();
          this.notify();
          wx.showToast({ title: L.deleted, icon: "success" });
          setTimeout(() => wx.navigateBack({ fail: () => wx.redirectTo({ url: "/pages/admin/banners/banners" }) }), 600);
        } catch (err) {
          wx.showToast({ title: i18n.t("admin.failed", { msg: err.message }), icon: "none" });
        }
      },
    });
  },

  onRetry() {
    this.load();
  },

  onGoLogin() {
    wx.redirectTo({ url: "/pages/admin/pin/pin" });
  },

  notify() {
    try {
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit("changed");
    } catch (e) {
      // 没有打开它的页面
    }
  },

  markDirty() {
    if (this._dirty) return;
    this._dirty = true;
    if (wx.enableAlertBeforeUnload) wx.enableAlertBeforeUnload({ message: this.data.L.leaveContent });
  },

  clearLeaveAlert() {
    this._dirty = false;
    if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
  },
});
