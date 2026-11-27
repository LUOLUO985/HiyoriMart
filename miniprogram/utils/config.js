/**
 * 小程序对外显示的名字（导航栏、首页顶部、分享标题）。
 * 现在定位是「个人好物记事本」：浏览参考信息、记清单，不展示门店和经营信息。
 */
const APP = {
  name: "Hiyori 好物记",
  nameEn: "Hiyori Notes",
  shortName: "H",
  slogan: "记下心仪的家乡味",
  sloganEn: "Keep track of the flavors you love",
};

/**
 * 显示开关（审核期间先关掉，以后想开再改成 true，不用动别的代码）
 *   storeInfo  门店名称、地址、营业时间、微信号、「联系门店」
 *   promo      特价、折扣百分比、划线原价、多件优惠（2件3€）等促销标签
 */
const FEATURES = {
  storeInfo: false,
  promo: false,
};

/**
 * 门店 / 品牌信息：全站只在这里改一处（FEATURES.storeInfo 为 false 时不显示）。
 * 带 En 的是英文版文案，小程序按当前语言自动取用（见 utils/i18n.js 的 shop()）。
 */
const SHOP = {
  name: "Hiyori亚超",
  nameEn: "Hiyori Asian Market",
  shortName: "H",              // 首页顶部圆角标识里的字（可换成 Hiyori / 日和 等，框会自动变宽）
  slogan: "一条街，一口家乡味",
  sloganEn: "A taste of home, right down the street",
  city: "Lahti",
  address: "Kauppakatu 7, 15140 Lahti",
  addressEn: "Kauppakatu 7, 15140 Lahti",
  hours: "周一到周五：11:00-20:00\n周六：11:00-20:00\n周日：12:00-19:00",
  hoursEn: "Mon-Fri: 11:00-20:00\nSat: 11:00-20:00\nSun: 12:00-19:00",
  wechat: "Kittyu85",
  currency: "€",
};

/**
 * 后端地址：改 ENV 一处就能切换
 *
 *   dev   本机开发：电脑上运行 hiyori-server（开发者工具勾选「不校验合法域名」）
 *   test  备案前测试：腾讯云服务器的公网 IP。开发者工具可直接用；
 *         手机上要在「预览」后打开右上角「开发调试」才能访问（IP 不能填进合法域名）
 *   prod  正式上线：备案通过的 https 域名，并已填进小程序后台「服务器域名」
 *
 * 提交审核前一定要改成 prod。
 */
const ENV = "prod";

const BASE_URLS = {
  dev: "http://localhost:8080",
  test: "https://43.143.71.98",
  prod: "https://api.gangbishui.cn",
};

const API = {
  env: ENV,
  baseUrl: BASE_URLS[ENV],
  timeout: 8000,
};

module.exports = { APP, FEATURES, SHOP, API };
