/**
 * utils/request.js —— wx.request 的 Promise 封装
 *
 *   const request = require("../../utils/request");
 *   const home = await request.get("/api/home");
 *
 * - 后端统一返回 { code, msg, data }，这里成功时直接返回 data
 * - 登录后自动在请求头带上 Authorization: Bearer <token>
 * - 401（token 过期）会清掉本地 token，下次需要时重新登录
 */
const { API } = require("./config");

const TOKEN_KEY = "hiyori_token";

function getToken() {
  try {
    return wx.getStorageSync(TOKEN_KEY) || "";
  } catch (e) {
    return "";
  }
}

function setToken(token) {
  try {
    if (token) wx.setStorageSync(TOKEN_KEY, token);
    else wx.removeStorageSync(TOKEN_KEY);
  } catch (e) {
    // 忽略
  }
}

/** 请求失败统一抛这个，页面里可以看 code / status 决定怎么提示 */
function ApiError(message, code, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  return err;
}

function request(url, options) {
  const opts = options || {};
  const header = Object.assign({ "Content-Type": "application/json" }, opts.header);
  const token = getToken();
  if (token) header.Authorization = "Bearer " + token;

  return new Promise((resolve, reject) => {
    wx.request({
      url: API.baseUrl + url,
      method: opts.method || "GET",
      data: opts.data,
      header,
      timeout: API.timeout,
      success(res) {
        const body = res.data || {};
        if (res.statusCode === 401) setToken("");
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          resolve(body.data);
          return;
        }
        reject(ApiError(body.msg || "请求失败（" + res.statusCode + "）", body.code, res.statusCode));
      },
      fail(err) {
        reject(ApiError((err && err.errMsg) || "网络不通", -1, 0));
      },
    });
  });
}

/** 上传一个本地文件（multipart，字段名 file），返回后端 data */
function upload(url, filePath) {
  const header = {};
  const token = getToken();
  if (token) header.Authorization = "Bearer " + token;
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: API.baseUrl + url,
      filePath,
      name: "file",
      header,
      timeout: 60000, // 跨境上传慢，给足时间
      success(res) {
        let body = {};
        try {
          body = JSON.parse(res.data || "{}");
        } catch (e) {
          // 非 JSON（比如 Nginx 413 页面）
        }
        if (res.statusCode === 401) setToken("");
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          resolve(body.data);
          return;
        }
        reject(ApiError(body.msg || "上传失败（" + res.statusCode + "）", body.code, res.statusCode));
      },
      fail(err) {
        reject(ApiError((err && err.errMsg) || "网络不通", -1, 0));
      },
    });
  });
}

module.exports = {
  request,
  upload,
  get: (url, data) => request(url, { method: "GET", data }),
  post: (url, data) => request(url, { method: "POST", data }),
  put: (url, data) => request(url, { method: "PUT", data }),
  patch: (url, data) => request(url, { method: "PATCH", data }),
  del: (url) => request(url, { method: "DELETE" }),
  getToken,
  setToken,
};
