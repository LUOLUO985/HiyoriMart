/** 页面只通过这里访问自己的后端（WeChatProjects/hiyori-server），不用假商品兜底。 */
const http = require("./request");

/** 首页：轮播、分类、区块、热搜一次拿全 */
function getHome() {
  return http.get("/api/home");
}

/** 分类列表（带每个分类的商品数；第一个 deals 是「特价优惠」） */
function getCategories() {
  return http.get("/api/categories");
}

/** 某分类下的商品，分页。返回 { list, total, page, size } */
function getProductsByCat(catId, page, size) {
  return http.get("/api/products", { cat: catId, page: page || 1, size: size || 30 });
}

/** 搜索：中文名 / 英文名 / 条码 / 分类名。返回 { list, total, page, size }，先取前 50 条 */
function searchProducts(keyword) {
  return http.get("/api/products/search", { keyword, page: 1, size: 50 });
}

/** 商品详情（带同类推荐 related） */
function getProduct(id) {
  return http.get("/api/products/" + encodeURIComponent(id));
}

/** 热搜词：[{ keyword, keywordEn }] */
function getHotKeywords() {
  return http.get("/api/hot-keywords");
}

/**
 * 微信登录：wx.login 拿 code → 后端换 openid、签发 token。
 * 登录不做兜底，失败直接抛给页面提示。
 */
function login() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => (res.code ? resolve(res.code) : reject(new Error("wx.login 没拿到 code"))),
      fail: reject,
    });
  })
    .then((code) => http.post("/api/auth/login", { code }))
    .then((res) => {
      http.setToken(res.token);
      rememberRole(res.user);
      return res.user;
    });
}

/** 已登录时拿自己的资料；没登录或 token 过期返回 null */
function getMe() {
  if (!http.getToken()) {
    rememberRole(null);
    return Promise.resolve(null);
  }
  return http
    .get("/api/me")
    .then((me) => {
      rememberRole(me);
      return me;
    })
    .catch((err) => {
      if (err && err.status === 401) rememberRole(null);
      return null;
    });
}

/**
 * 店主密码：先确保微信登录，再用密码换一个临时店主 token（默认 12 小时）。
 * 本地 token 过期了就重新登录一次再试。
 */
function ownerPin(pin) {
  const send = () => http.post("/api/me/owner-pin", { pin });
  const ensureLogin = http.getToken() ? Promise.resolve() : login();
  return ensureLogin
    .then(send)
    .catch((err) => {
      if (err && err.status === 401) return login().then(send);
      throw err;
    })
    .then((res) => {
      http.setToken(res.token);
      rememberRole(res.user);
      return res.user;
    });
}

/* 记一下是不是店主，只用来决定显不显示「管理」入口；真正的权限由后端校验 */
const ADMIN_KEY = "hiyori_is_admin";
function rememberRole(user) {
  try {
    wx.setStorageSync(ADMIN_KEY, !!(user && user.role === "ADMIN"));
  } catch (e) {
    // 忽略
  }
}
function isAdmin() {
  try {
    return !!wx.getStorageSync(ADMIN_KEY);
  } catch (e) {
    return false;
  }
}

/* ---------- 店主管理（后端会校验管理员身份） ---------- */

/** 后台商品分页：{ cat, keyword, status(1/0), page, size } → { list, total, page, size }，含已下架 */
function adminProducts(params) {
  const q = {};
  Object.keys(params || {}).forEach((k) => {
    const v = params[k];
    if (v !== undefined && v !== null && v !== "") q[k] = v;
  });
  return http.get("/api/admin/products", q);
}

/** 单个商品（含已下架） */
function adminGetProduct(id) {
  return http.get("/api/admin/products/" + encodeURIComponent(id));
}

/** 新建（没有 id）或保存（有 id）商品 */
function adminSaveProduct(id, body) {
  return id
    ? http.put("/api/admin/products/" + encodeURIComponent(id), body)
    : http.post("/api/admin/products", body);
}

/** 上架 1 / 下架 0 */
function adminSetStatus(id, status) {
  return http.patch("/api/admin/products/" + encodeURIComponent(id) + "/status", { status });
}

/** 删除（后端是逻辑删除，数据还在库里） */
function adminDeleteProduct(id) {
  return http.del("/api/admin/products/" + encodeURIComponent(id));
}

/** 上传商品图：返回 { url, path, thumbPath }，商品里存 path / thumbPath（相对路径） */
function adminUploadImage(filePath) {
  return http.upload("/api/admin/upload", filePath);
}

/* ---------- 店主：首页轮播图 ---------- */
const BANNERS = "/api/admin/banners";
const adminBanners = () => http.get(BANNERS);
const adminGetBanner = (id) => http.get(BANNERS + "/" + id);
const adminSaveBanner = (id, body) => (id ? http.put(BANNERS + "/" + id, body) : http.post(BANNERS, body));
const adminSetBannerEnabled = (id, enabled) => http.patch(BANNERS + "/" + id + "/enabled", { enabled });
const adminDeleteBanner = (id) => http.del(BANNERS + "/" + id);
/** ids：全部轮播图 id，按想要的顺序 */
const adminReorderBanners = (ids) => http.put(BANNERS + "/order", { ids });

module.exports = {
  adminBanners,
  adminGetBanner,
  adminSaveBanner,
  adminSetBannerEnabled,
  adminDeleteBanner,
  adminReorderBanners,
  isAdmin,
  ownerPin,
  adminProducts,
  adminGetProduct,
  adminSaveProduct,
  adminSetStatus,
  adminDeleteProduct,
  adminUploadImage,
  getHome,
  getCategories,
  getProductsByCat,
  searchProducts,
  getProduct,
  getHotKeywords,
  login,
  getMe,
};
