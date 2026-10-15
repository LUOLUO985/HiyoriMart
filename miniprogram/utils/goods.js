/**
 * 你拍过照片的 18 个商品 —— ★ 日常改商品就改这个文件 ★
 *
 * 照片已经上传到微信云存储，不用再放回项目里（主包只有 2MB，放照片会超包）。
 * 下面每个商品就是一段，直接改文字就行：
 *
 *   id      商品编号，不要和别的重复（这一段接着 mock.js 的 p01–p40 往后排）
 *   name    商品名称，显示在卡片上，太长会折两行
 *   spec    规格，例如 "120g / 袋"
 *   price   价格，填数字，例如 4.5；暂时不想显示价格就填 0
 *   badge   卡片左上角的小角标，例如 "招牌" / "热卖" / "新品"；不要就留空 ""
 *   cat     分类 id，只能填下面这几个之一：
 *             veg 新鲜蔬菜 / fruit 时令水果 / meat 肉类海鲜 / frozen 速冻面点
 *             rice 米面粮油 / sauce 酱料调味 / snack 零食饼干 / drink 饮料冲调
 *             instant 方便速食 / daily 日用百货
 *   photo   云存储里的文件名，要和上传的那张一模一样，别改（改了要重新上传）
 *
 * 想加新照片：先把图传到云存储的「云存储上传」文件夹，再在这里复制一段、
 * 改成新的 id 和 photo 文件名即可。
 */

// 云存储地址前缀：环境 cloud1-d8ghpqb0i5a01eb80，目录「云存储上传/」
const CLOUD_DIR =
  "cloud://cloud1-d8ghpqb0i5a01eb80.636c-cloud1-d8ghpqb0i5a01eb80-1507348158/云存储上传/";

const LIST = [
  {
    id: "p41",
    name: "海底捞 火锅蘸料（原味）",
    spec: "120g / 袋",
    price: 8,
    badge: "",
    cat: "sauce",
    photo: "01-haidilao-hotpot-dipping-sauce-original-120g.jpg",
  },
  {
    id: "p42",
    name: "海底捞 火锅蘸料（香辣味）",
    spec: "120g / 袋",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "02-haidilao-hotpot-dipping-sauce-spicy-120g.jpg",
  },
  {
    id: "p43",
    name: "颐海国际 跟着数字选蘸料",
    spec: "100g / 包",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "03-yihai-dipping-sauce-numbered-series-100g.jpg",
  },
  {
    id: "p44",
    name: "云南单山蘸水（辣椒蘸料）",
    spec: "袋装",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "04-danshan-yunnan-dipping-chili-powder.jpg",
  },
  {
    id: "p45",
    name: "海底捞 麻辣烫调味料",
    spec: "220g / 袋",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "05-haidilao-malatang-seasoning-220g.jpg",
  },
  {
    id: "p46",
    name: "海底捞 鲜番茄火锅汤料",
    spec: "200g / 袋",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "06-haidilao-tomato-hotpot-soup-base-200g.jpg",
  },
  {
    id: "p47",
    name: "好人家 鲜番茄汤料",
    spec: "200g（50g × 4）",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "07-haorenjia-fresh-tomato-soup-base-200g.jpg",
  },
  {
    id: "p48",
    name: "好人家 涮牛羊肉火锅底料（清汤）",
    spec: "230g / 袋",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "08-haorenjia-hotpot-base-beef-lamb-plain-230g.jpg",
  },
  {
    id: "p49",
    name: "大红袍 火锅底料",
    spec: "袋装",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "09-dahongpao-hotpot-soup-base.jpg",
  },
  {
    id: "p50",
    name: "小龙坎 颗粒装火锅底料",
    spec: "320g（80g × 4）",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "10-xiaolongkan-hotpot-base-granules-320g.jpg",
  },
  {
    id: "p51",
    name: "廚之選 黄芥末酱",
    spec: "250g / 瓶",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "11-chuzhixuan-mustard-250g.jpg",
  },
  {
    id: "p52",
    name: "湿粉条（火锅粉条，无需泡发）",
    spec: "200g / 袋",
    price: 0,
    badge: "",
    cat: "instant",
    photo: "12-wet-vermicelli-hotpot-noodles-200g.jpg",
  },
  {
    id: "p53",
    name: "筷手小厨 火锅苕皮（红薯宽粉）",
    spec: "200g / 袋",
    price: 0,
    badge: "",
    cat: "instant",
    photo: "13-kuaishou-magiccook-hotpot-sweet-potato-noodles-200g.jpg",
  },
  {
    id: "p54",
    name: "鱼泉 榨菜（红油 / 轻盐）",
    spec: "60g / 袋",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "14-yuquan-pickled-mustard-stem-60g.jpg",
  },
  {
    id: "p55",
    name: "牛头牌 调味酱",
    spec: "规格待确认",
    price: 0,
    badge: "",
    cat: "sauce",
    photo: "15-niutoupai-bullhead-brand-product.jpg",
  },
  {
    id: "p56",
    name: "荷兰万德福 冷冻肉制品",
    spec: "规格待确认",
    price: 0,
    badge: "",
    cat: "meat",
    photo: "16-wonderfort-frozen-meat-netherlands.jpg",
  },
  {
    id: "p57",
    name: "干豆腐结 / 腐竹结",
    spec: "袋装",
    price: 0,
    badge: "",
    cat: "instant",
    photo: "17-dried-tofu-knot-nom-quality.jpg",
  },
  {
    id: "p58",
    name: "筷手小厨 火锅响铃卷",
    spec: "120g（12g × 10）",
    price: 0,
    badge: "",
    cat: "instant",
    photo: "18-kuaishou-magiccook-bean-curd-roll-120g.jpg",
  },
];

// 把上面那份「给人看的」清单，补成页面真正要用的商品对象
module.exports = LIST.map(function (item) {
  return {
    id: item.id,
    cat: item.cat,
    name: item.name,
    spec: item.spec,
    price: item.price,
    badge: item.badge || "",
    // 完整云存储文件 ID 由这里拼出来，上面只写文件名，改起来不容易出错
    image: CLOUD_DIR + item.photo,
  };
});
