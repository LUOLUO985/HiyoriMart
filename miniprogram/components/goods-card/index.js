/**
 * 商品卡片
 * 用法：
 *   <goods-card item="{{item}}" currency="{{shop.currency}}" bind:add="onAdd" bindtap="onGoods" data-id="{{item.id}}"/>
 *   <goods-card layout="row" .../>   // 横向列表排版
 *
 * item 要先过一遍 utils/product.js 的 view()：卡片直接显示 title / priceText / origText / tagText / thumb。
 * 没有图（或图裂了）时显示占位框。
 */
const i18n = require("../../utils/i18n");

function labels() {
  return {
    askInStore: i18n.t("common.askInStore"),
    refPrice: i18n.t("common.refPrice"),
    photoComing: i18n.t("common.photoComing"),
    loadingImage: i18n.t("common.loadingImage"),
  };
}

Component({
  options: {
    // 允许页面 / app.wxss 的样式作用到组件内部，方便统一微调
    styleIsolation: "apply-shared",
  },

  properties: {
    item: {
      type: Object,
      value: {},
    },
    layout: {
      type: String,
      value: "grid", // grid | row
    },
    currency: {
      type: String,
      value: "€",
    },
  },

  data: {
    imgLoaded: false,
    imgError: false,
    L: {},
  },

  lifetimes: {
    attached() {
      this._lang = i18n.getLang();
      this.setData({ L: labels() });
    },
  },

  observers: {
    // 换了一件商品（或换了语言，页面会把列表重新整理一遍）
    item(item) {
      const patch = {};
      const src = (item && item.thumb) || "";
      if (src !== this._src) {
        this._src = src;
        if (this.data.imgLoaded || this.data.imgError) {
          patch.imgLoaded = false;
          patch.imgError = false;
        }
      }
      if (this._lang !== i18n.getLang()) {
        this._lang = i18n.getLang();
        patch.L = labels();
      }
      if (Object.keys(patch).length) this.setData(patch);
    },
  },

  methods: {
    onImgLoad() {
      if (!this.data.imgLoaded) this.setData({ imgLoaded: true });
    },

    // 图裂了就回到占位框，不要一直等
    onImgError(event) {
      console.warn(
        "[goods-card] 图片加载失败：",
        (event && event.detail && event.detail.errMsg) || "",
        this.data.item && this.data.item.thumb
      );
      if (!this.data.imgError) this.setData({ imgError: true, imgLoaded: true });
    },

    onAdd() {
      this.triggerEvent("add", { item: this.data.item });
    },
  },
});
