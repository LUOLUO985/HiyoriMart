/**
 * 自提清单数据层（本地缓存版，和购物车一样存在手机里）
 *
 * 购物车点「待自提」→ 把勾选的商品存成一张清单（status: "pickup"）；
 * 用户到店买完，在「我的 › 待自提」点「完成自提」→ status 变成 "done"。
 * 不想买了可以「取消清单」→ status 变成 "cancelled"，只在「全部订单」里留个记录。
 * 「全部订单」就是所有清单，按时间倒序。
 *
 * 每张清单：
 *   { id, no, createdAt, doneAt(完成或取消的时间), status, count, cents, items: [购物车里的商品原始数据 + count] }
 * 商品存的是原始数据（中英文名、价格、图片相对路径），显示时用 product.view() 按当前语言整理。
 * 金额 cents 是生成清单那一刻的价格快照（单位：分），之后改价不影响旧清单。
 */
const product = require("./product");

const KEY = "hiyori_orders_v1";

const STATUS = { PICKUP: "pickup", DONE: "done", CANCELLED: "cancelled" };

function read() {
  try {
    const list = wx.getStorageSync(KEY);
    return Array.isArray(list) ? list : [];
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
}

function pad(n) {
  return n < 10 ? "0" + n : "" + n;
}

/** 清单编号：月日-时分秒，例如 1119-183025，到店报给店员也好念 */
function makeNo(ms) {
  const d = new Date(ms);
  return (
    pad(d.getMonth() + 1) + pad(d.getDate()) + "-" +
    pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds())
  );
}

/** 全部清单，新的在前 */
function list(status) {
  const all = read().sort((a, b) => b.createdAt - a.createdAt);
  return status ? all.filter((o) => o.status === status) : all;
}

/**
 * 用购物车里勾选的商品生成一张待自提清单
 * @param {Array} items 购物车原始数据（cart.list() 里 checked 的那些）
 * @returns 新清单
 */
function create(items) {
  const now = Date.now();
  let count = 0;
  let cents = 0;
  const entries = items.map((it) => {
    const entry = Object.assign({}, it);
    delete entry.checked;
    count += it.count;
    cents += it.count * Math.round(product.payPrice(it) * 100);
    return entry;
  });
  const order = {
    id: "o" + now + Math.floor(Math.random() * 1000),
    no: makeNo(now),
    createdAt: now,
    doneAt: 0,
    status: STATUS.PICKUP,
    count,
    cents,
    items: entries,
  };
  const all = read();
  all.push(order);
  write(all);
  return order;
}

/** 待自提的清单改状态：完成自提 → done，取消清单 → cancelled */
function finish(id, status) {
  const all = read();
  all.forEach((o) => {
    if (o.id === id && o.status === STATUS.PICKUP) {
      o.status = status;
      o.doneAt = Date.now();
    }
  });
  write(all);
  return all;
}

/** 完成自提 */
function complete(id) {
  return finish(id, STATUS.DONE);
}

/** 取消清单（只有待自提的能取消） */
function cancel(id) {
  return finish(id, STATUS.CANCELLED);
}

/** 各状态的数量，给「我的」页角标用 */
function counts() {
  const all = read();
  return {
    pickup: all.filter((o) => o.status === STATUS.PICKUP).length,
    done: all.filter((o) => o.status === STATUS.DONE).length,
    all: all.length,
  };
}

module.exports = { STATUS, list, create, complete, cancel, counts };
