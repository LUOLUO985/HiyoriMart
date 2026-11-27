// pages/orders/orders.js —— 我的订单：待自提 / 已完成 / 全部订单
const orders = require("../../utils/orders");
const cart = require("../../utils/cart");
const i18n = require("../../utils/i18n");
const product = require("../../utils/product");

const TABS = ["pickup", "done", "all"];

function pad(n) {
  return n < 10 ? "0" + n : "" + n;
}

/** 毫秒 → 11/19 18:30（不是今年再加年份） */
function when(ms) {
  const d = new Date(ms);
  const date = d.getMonth() + 1 + "/" + d.getDate();
  const year = d.getFullYear() === new Date().getFullYear() ? "" : d.getFullYear() + "/";
  return year + date + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

Page({
  data: {
    L: {},
    lang: "zh",
    shop: {},
    tab: "pickup",
    tabs: [],
    list: [],
    emptyTitle: "",
  },

  onLoad(options) {
    const tab = options && TABS.indexOf(options.tab) > -1 ? options.tab : "pickup";
    this.setData({ tab });
  },

  onShow() {
    i18n.apply(this, "orders");
    this.render();
  },

  render() {
    const L = this.data.L;
    const tab = this.data.tab;
    const n = orders.counts();
    const raw = orders.list(tab === "all" ? "" : tab);
    const list = raw.map((o) => {
      const pickup = o.status === orders.STATUS.PICKUP;
      const cancelled = o.status === orders.STATUS.CANCELLED;
      const doneTime = when(o.doneAt || o.createdAt);
      return {
        id: o.id,
        pickup,
        statusClass: pickup ? "" : cancelled ? "cancelled" : "done",
        noText: i18n.t("orders.no", { no: o.no }),
        statusText: pickup ? L.statusPickup : cancelled ? L.statusCancelled : L.statusDone,
        timeText: pickup
          ? i18n.t("orders.created", { time: when(o.createdAt) })
          : cancelled
          ? i18n.t("orders.cancelledAt", { time: doneTime })
          : i18n.t("orders.doneAt", { time: doneTime }),
        countText: i18n.t("orders.count", { n: o.count }),
        amountText: (o.cents / 100).toFixed(2),
        items: o.items.map((it) => Object.assign(product.view(it), { count: it.count })),
      };
    });
    this.setData({
      tabs: [
        { id: "pickup", name: L.tabPickup, n: n.pickup },
        { id: "done", name: L.tabDone, n: 0 },
        { id: "all", name: L.tabAll, n: 0 },
      ],
      list,
      emptyTitle: tab === "pickup" ? L.emptyPickup : tab === "done" ? L.emptyDone : L.emptyAll,
    });
  },

  onTab(e) {
    const tab = e.currentTarget.dataset.id;
    if (tab === this.data.tab) return;
    this.setData({ tab });
    this.render();
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  /** 完成自提：清单从「待自提」移到「已完成」 */
  onComplete(e) {
    const id = e.currentTarget.dataset.id;
    const L = this.data.L;
    wx.showModal({
      title: L.completeTitle,
      content: L.completeContent,
      confirmText: L.confirm,
      cancelText: L.cancel,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (!res.confirm) return;
        orders.complete(id);
        this.render();
        wx.showToast({ title: L.completeOk, icon: "success" });
      },
    });
  },

  /** 取消清单：不想买了，清单只在「全部订单」里留个「已取消」的记录 */
  onCancel(e) {
    const id = e.currentTarget.dataset.id;
    const L = this.data.L;
    wx.showModal({
      title: L.cancelTitle,
      content: L.cancelContent,
      confirmText: L.cancelConfirm,
      cancelText: L.cancelKeep,
      confirmColor: "#c25a2e",
      success: (res) => {
        if (!res.confirm) return;
        orders.cancel(id);
        this.render();
        wx.showToast({ title: L.cancelOk, icon: "none" });
      },
    });
  },

  onGoods(e) {
    wx.navigateTo({ url: "/pages/goods/goods?id=" + e.currentTarget.dataset.id });
  },

  onGoCart() {
    cart.refreshBadge();
    wx.switchTab({ url: "/pages/cart/cart" });
  },
});
