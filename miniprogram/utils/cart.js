/**
 * 购物车数据层（本地缓存版）
 * 存的是商品的「原始数据」（中英文名、原价、特价、图片相对路径），
 * 显示时再用 utils/product.js 的 view() 按当前语言整理，所以切换语言后购物车也会跟着变。
 */
const i18n = require("./i18n");
const product = require("./product");

const KEY = "hiyori_cart_v2"; // v1 存的是旧识别结果（名字 / 价格有错），换 key 作废
const CART_TAB_INDEX = 3; // tabBar 中「清单」的位置

/** 购物车里每件商品保留的字段 */
const FIELDS = [
  "id", "cat", "name", "nameEn", "spec", "specEn",
  "price", "salePrice", "promo", "promoEn", "image", "thumb",
];

function read() {
  try {
    return wx.getStorageSync(KEY) || [];
  } catch (e) {
    return [];
  }
}

function write(list) {
  try {
    wx.setStorageSync(KEY, list);
  } catch (e) {
    // 忽略写入失败（例如存储空间不足）
  }
  refreshBadge(list);
}

function totalCount(list) {
  return (list || read()).reduce((n, it) => n + it.count, 0);
}

/** 同步 tabBar 购物车角标 */
function refreshBadge(list) {
  const count = totalCount(list);
  try {
    if (count > 0) {
      wx.setTabBarBadge({
        index: CART_TAB_INDEX,
        text: count > 99 ? "99+" : String(count),
        fail() {},
      });
    } else {
      wx.removeTabBarBadge({ index: CART_TAB_INDEX, fail() {} });
    }
  } catch (e) {
    // tabBar 尚未就绪、或当前不在 tabBar 页面时忽略
  }
}

function list() {
  return read();
}

function findIndex(items, id) {
  for (let i = 0; i < items.length; i++) {
    if (items[i].id === id) return i;
  }
  return -1;
}

/**
 * 页面上的商品是 view() 整理过的（图片已补成完整地址），存之前还原成相对路径，
 * 这样以后换了服务器域名，购物车里的图也不会失效。
 */
function rawPath(url) {
  if (typeof url !== "string") return "";
  const at = url.indexOf("/files/");
  if (at < 0) return url;
  return url.slice(at).split("?")[0];
}

/** 加入购物车；item 为商品对象（后端原始数据或 view() 之后的都可以） */
function add(item, count) {
  const num = count || 1;
  const items = read();
  const idx = findIndex(items, item.id);
  if (idx > -1) {
    items[idx].count += num;
  } else {
    const entry = { count: num, checked: true };
    FIELDS.forEach((key) => {
      entry[key] = item[key] === undefined || item[key] === null ? "" : item[key];
    });
    entry.image = rawPath(entry.image);
    entry.thumb = rawPath(entry.thumb);
    items.push(entry);
  }
  write(items);
  return items;
}

/** 加入并提示（页面里一行搞定） */
function addAndToast(item, count) {
  add(item, count || 1);
  wx.showToast({ title: i18n.t("cart.added"), icon: "success", duration: 1200 });
}

/** 修改数量，最少 1 件 */
function setCount(id, count) {
  const items = read();
  const idx = findIndex(items, id);
  if (idx > -1) {
    items[idx].count = Math.max(1, count);
    write(items);
  }
  return items;
}

function toggle(id) {
  const items = read();
  const idx = findIndex(items, id);
  if (idx > -1) {
    items[idx].checked = !items[idx].checked;
    write(items);
  }
  return items;
}

function toggleAll(checked) {
  const items = read().map((it) => Object.assign({}, it, { checked: !!checked }));
  write(items);
  return items;
}

function remove(id) {
  const items = read().filter((it) => it.id !== id);
  write(items);
  return items;
}

function clear() {
  write([]);
  return [];
}

/** 勾选的商品（生成自提清单用） */
function checkedItems() {
  return read().filter((it) => it.checked);
}

/** 移走勾选的商品（已经转成自提清单），没勾的留在购物车 */
function removeChecked() {
  const items = read().filter((it) => !it.checked);
  write(items);
  return items;
}

/** 汇总：总件数 / 已选件数 / 已选金额（有特价按特价算；多件优惠到店结算） */
function summary(listData) {
  const items = listData || read();
  let count = 0;
  let checkedCount = 0;
  let cents = 0;
  items.forEach((it) => {
    count += it.count;
    if (it.checked) {
      checkedCount += it.count;
      cents += it.count * Math.round(product.payPrice(it) * 100);
    }
  });
  return {
    count,
    checkedCount,
    amount: cents / 100,
    amountText: (cents / 100).toFixed(2),
    allChecked: items.length > 0 && items.every((it) => it.checked),
  };
}

module.exports = {
  list,
  add,
  addAndToast,
  setCount,
  toggle,
  toggleAll,
  remove,
  clear,
  checkedItems,
  removeChecked,
  summary,
  totalCount,
  refreshBadge,
};
