/**
 * utils/product.js —— 把后端返回的商品整理成页面直接能显示的样子
 *
 * 后端给的是「原始数据」：中英文名、原价、特价、相对路径的图片……
 * 页面要的是：当前语言的名字、现在卖多少钱、有没有划线价、角标写什么、能直接加载的图片地址。
 * 全站商品都过一遍 view()，卡片 / 购物车 / 详情页的显示规则就只有这一处。
 */
const i18n = require("./i18n");
const productImage = require("./productImage");
const { FEATURES } = require("./config");

function num(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

/** 现在实际卖的价格：有特价用特价，否则原价 */
function payPrice(p) {
  const price = num(p.price);
  const sale = num(p.salePrice);
  return sale > 0 && sale < price ? sale : price;
}

function view(p) {
  const price = num(p.price);
  const sale = num(p.salePrice);
  // 促销展示关掉时（FEATURES.promo）：只显示一个参考价，不显示划线原价、折扣、多件优惠
  const showPromo = FEATURES.promo;
  const onSale = showPromo && sale > 0 && sale < price;
  const now = payPrice(p); // 参考价：有特价时就是特价那个数，只是不再标成「特价」
  const off = onSale ? Math.round((1 - sale / price) * 100) : 0;

  const lang = i18n.getLang();
  const title = i18n.pick(p, "name");
  const other = lang === "en" ? p.name : p.nameEn;
  const promoText = showPromo ? i18n.pick(p, "promo") : "";
  const badge = showPromo ? i18n.pick(p, "badge") : "";

  // 角标优先级：后台手动填的角标 > 特价折扣 > 多件优惠
  let tagText = badge;
  if (!tagText && onSale) tagText = "-" + off + "%";
  if (!tagText) tagText = promoText;

  return Object.assign({}, p, {
    image: productImage.resolveUrl(p.image),
    thumb: productImage.resolveUrl(p.thumb || p.image),
    title,
    altTitle: other && other !== title ? other : "",
    specText: i18n.pick(p, "spec"),
    promoText,
    remarkText: i18n.pick(p, "remark"),
    hasPrice: now > 0,
    priceText: now.toFixed(2),
    origText: onSale ? price.toFixed(2) : "",
    onSale,
    offText: onSale ? "-" + off + "%" : "",
    tagText,
  });
}

function viewList(list) {
  return (Array.isArray(list) ? list : []).map(view);
}

module.exports = { view, viewList, payPrice };
