/**
 * 云存储图片渲染辅助（和 NailShop 项目里那一套是同一个做法）
 *
 * 为什么需要它：
 *   把云存储的 `cloud://…` 文件 ID 直接塞给 <image>，安卓端经常显示灰块/空白，
 *   而 iOS 正常。统一做法是渲染前先换成 https 链接，再交给 <image>。
 *
 * 规则（两条都是踩过坑才定下来的）：
 *   1. **先用 wx.cloud.getTempFileURL 把文件 ID 换成官方 https 临时链接，再交给 <image>。**
 *      把 `cloud://…` 直接写进 <image src> 在开发者工具里会被当成「相对路径」，
 *      去组件目录下找本地文件，报 ENOENT + 渲染层 500，图片必然加载失败：
 *        onProxyError /__pageframe__/components/goods-card/cloud://…
 *        Error: ENOENT: no such file or directory, open '…/components/goods-card/cloud:/…'
 *   2. **不要自己拼 https://<存储桶>.tcb.qcloud.la/<路径> 这种直连地址。**
 *      该域名要求签名 / 数据万象，实测匿名直连返回 403。
 *
 * 所以渲染前必须先 await resolveFileIDs()（页面里用 decorateAsync），
 * 拿不到链接时会退回 cloud://（真机上仍有机会显示），但绝不返回坏地址。
 *
 * 数据里始终保存 `cloud://` 文件 ID，https 链接只在渲染时用，不要写回数据。
 */

const urlCache = Object.create(null);

/**
 * 要不要在链接后面拼云存储 CDN 的在线转码参数
 * （format/jpg + thumbnail/1080x> + quality/85，能把 HEIC 转 JPEG、顺手压体积）。
 *
 * 默认关闭：项目里的照片上传前已经压成 800×800 的 JPEG，不需要再转一次；
 * 而且临时链接带签名，少拼参数少一个出错点。
 * 以后要是直接传了 iPhone 原图（HEIC），把它改成 true 即可。
 */
const USE_CDN_RESIZE = false;

const IMAGE_EXT = /\.(jpe?g|jpe|jfif|png|webp|gif|bmp|heic|heif|tiff?|avif)$/i;
const IMAGE_TRANSFORM = "imageMogr2/format/jpg/thumbnail/1080x%3E/quality/85";

function isCloudFileID(value) {
  return typeof value === "string" && value.indexOf("cloud://") === 0;
}

/** 只有图片才拼转码参数，视频（.mov/.mp4）保持原样 */
function isImagePath(pathOrUrl) {
  const withoutQuery = String(pathOrUrl || "").split("?")[0];
  return IMAGE_EXT.test(withoutQuery);
}

function withImageTransform(url) {
  if (!USE_CDN_RESIZE) return url || "";
  if (typeof url !== "string" || url.indexOf("http") !== 0) return url || "";
  if (!isImagePath(url)) return url;
  // 已经拼过参数的地址不要重复拼
  if (url.indexOf("imageMogr2") > -1) return url;
  const separator = url.indexOf("?") >= 0 ? "&" : "?";
  return url + separator + IMAGE_TRANSFORM;
}

function isEntryValid(entry) {
  return Boolean(entry) && (!entry.expiresAt || entry.expiresAt > Date.now());
}

/**
 * 同步把文件 ID 换成可展示的地址：
 *   缓存里有官方临时链接就用链接，否则原样返回 cloud:// 文件 ID。
 * 已经是 http/https 的地址原样返回。任何情况都不会返回一个用不了的空地址。
 */
function resolveUrl(fileIDOrUrl) {
  if (!isCloudFileID(fileIDOrUrl)) return withImageTransform(fileIDOrUrl || "");

  const entry = urlCache[fileIDOrUrl];
  if (isEntryValid(entry)) return withImageTransform(entry.url);

  // 还没换到链接（或换失败）：照原样交给 <image>，微信自己能认 cloud:// 文件 ID
  return fileIDOrUrl;
}

/**
 * 批量换取官方临时链接（一次最多 50 个，超出自动分批）。
 * 失败只告警、不影响渲染，resolveUrl 会退回同步兜底的地址。
 */
async function resolveFileIDs(fileIDs) {
  const list = Array.isArray(fileIDs) ? fileIDs : [fileIDs];
  const missing = [];
  const seen = {};

  list.forEach(function (fileID) {
    if (isCloudFileID(fileID) && !isEntryValid(urlCache[fileID]) && !seen[fileID]) {
      seen[fileID] = true;
      missing.push(fileID);
    }
  });

  for (let start = 0; start < missing.length; start += 50) {
    const chunk = missing.slice(start, start + 50);
    try {
      const res = await wx.cloud.getTempFileURL({ fileList: chunk });
      (res.fileList || []).forEach(function (file) {
        if (file && file.status === 0 && file.tempFileURL) {
          urlCache[file.fileID] = {
            url: file.tempFileURL,
            // 公有读文件一般不返回 maxAge，视为长期有效；
            // 私有读文件按返回的有效期缓存，过期后下次进页面会重新换。
            expiresAt: file.maxAge ? Date.now() + file.maxAge * 1000 : 0,
          };
        }
      });
    } catch (error) {
      console.warn("[cloudMedia] getTempFileURL 失败：", error);
    }
  }
}

/**
 * 把一组商品（或轮播图 / 分类）里的图片字段换成可展示链接，
 * 返回浅拷贝副本，不改动传入的原始数据。
 *
 *   cloudMedia.decorate(mock.byCat("sauce"))              // 默认处理 image 字段
 *   cloudMedia.decorate(mock.categories, ["image"])
 */
function decorate(list, fields) {
  const keys = Array.isArray(fields) && fields.length ? fields : ["image"];
  const items = Array.isArray(list) ? list : [];
  return items.map(function (item) {
    const copy = Object.assign({}, item);
    keys.forEach(function (key) {
      const value = item[key];
      if (typeof value === "string") {
        copy[key] = resolveUrl(value);
      } else if (Array.isArray(value)) {
        copy[key] = value.map(resolveUrl);
      }
    });
    return copy;
  });
}

/** 收集一批数据里所有需要解析的 cloud:// 文件 ID */
function collectFileIDs(list, fields) {
  const keys = Array.isArray(fields) && fields.length ? fields : ["image"];
  const fileIDs = [];
  (Array.isArray(list) ? list : []).forEach(function (item) {
    keys.forEach(function (key) {
      const value = item[key];
      if (typeof value === "string") fileIDs.push(value);
      else if (Array.isArray(value)) {
        value.forEach(function (entry) {
          if (typeof entry === "string") fileIDs.push(entry);
        });
      }
    });
  });
  return fileIDs;
}

/**
 * 页面里用这个：等链接换好了再渲染。
 *   const goods = await cloudMedia.decorateAsync(mock.byCat("sauce"));
 */
async function decorateAsync(list, fields) {
  await resolveFileIDs(collectFileIDs(list, fields));
  return decorate(list, fields);
}

module.exports = {
  resolveUrl,
  resolveFileIDs,
  decorate,
  decorateAsync,
};
