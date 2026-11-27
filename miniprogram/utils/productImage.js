/**
 * 商品图片 URL 辅助。
 *
 * 图片不进入小程序代码包：后端返回 https URL、对象存储 URL，或 /files/... 相对路径。
 * 相对路径在这里补全为 API 域名，再交给 <image>。
 */
const { API } = require("./config");
const IMAGE_VERSION = "20261117-1";

function resolveUrl(value) {
  if (typeof value !== "string" || !value) return "";
  if (value.charAt(0) === "/" && value.indexOf("//") !== 0) {
    const separator = value.indexOf("?") >= 0 ? "&" : "?";
    return API.baseUrl + value + separator + "v=" + IMAGE_VERSION;
  }
  return value;
}

function decorate(list, fields) {
  const keys = Array.isArray(fields) && fields.length ? fields : ["image"];
  const items = Array.isArray(list) ? list : [];
  return items.map(function (item) {
    const copy = Object.assign({}, item);
    keys.forEach(function (key) {
      const value = item[key];
      if (typeof value === "string") copy[key] = resolveUrl(value);
      else if (Array.isArray(value)) copy[key] = value.map(resolveUrl);
    });
    return copy;
  });
}

async function decorateAsync(list, fields) {
  return decorate(list, fields);
}

module.exports = {
  resolveUrl,
  decorate,
  decorateAsync,
};
