# 🐾 邻里宠物领养救助 - 微信小程序

## 项目简介

一个面向本地的**宠物领养与走失寻回**微信小程序，连接送养人、领养人和走失宠物的失主，帮助更多毛孩子找到家、回到家。

## 功能模块

| 模块 | 说明 |
|------|------|
| 🏠 首页 · 领养 | 城市/地区选择、待领养宠物瀑布流、按 猫/狗/其他 物种筛选 |
| 🐾 寻宠 · 走失 | 丢失 / 寻获信息墙，按类型 + 物种 + 城市筛选 |
| ➕ 发布 | 发布领养（物种/品种/性别/年龄/绝育疫苗驱虫/领养费）或发布寻宠（丢失/寻获/特征/地点/酬谢）|
| 📋 领养申请 | 领养人填写申请表 → 送养人站内审核（通过/拒绝）→ 聊天约交接 → 标记已领养 |
| 💬 消息 | 私信联系送养人 / 失主 / 线索提供者 |
| 👤 我的 | 我发布的领养、我的领养申请、收到的申请、我的收藏、个人资料 |

## 核心流程

**领养闭环**：浏览 → 详情 → 申请领养（填表）→ 送养人审核 → 通过后私信约交接 → 标记已领养（自动关闭其余待审申请）

**走失闭环**：发布丢失/寻获 → 走失墙浏览筛选 → 私信/电话联系 → 找回后标记已找到

## 技术栈

- **前端**：微信小程序原生开发，自定义 TabBar，自定义图标组件
- **后端**：Node.js + Express + Sequelize（开发 SQLite / 生产 MySQL），JWT 鉴权
- **存储**：图片走腾讯云 COS / 阿里云 OSS

## 项目结构

```
├── app.js / app.json / app.wxss     # 小程序入口与全局配置
├── custom-tab-bar/                   # 自定义底部导航（含中间发布选择器）
├── pages/
│   ├── index/         # 首页 · 领养瀑布流
│   ├── lost/          # 寻宠 · 走失墙
│   ├── petDetail/     # 领养详情
│   ├── lostDetail/    # 走失详情
│   ├── publish/       # 发布领养
│   ├── publishLost/   # 发布寻宠
│   ├── adoptionApply/ # 领养申请表
│   ├── myAdoptions/   # 我的/收到的领养申请管理
│   ├── myList/        # 我的发布 / 我的收藏
│   ├── mine/ settings/ userProfile/ chat/ chatDetail/ search/ ...
│   └── admin/ dashboard/   # 管理后台（管理员）
├── utils/api.js                      # 统一 API 封装
└── server/                           # Node.js 后端
    ├── models/        # Pet / LostFound / AdoptionApplication / User / ...
    ├── controllers/   # petController / lostFoundController / adoptionController / ...
    ├── routes/        # /api/pets, /api/lost-found, /api/adoptions, ...
    └── seeders/seedPets.js   # 领养/走失示例数据
```

## 快速开始

### 前端
1. 用微信开发者工具导入项目根目录
2. 本地联调时：把 `app.js` 的 `globalData.baseUrl` 改为本地后端地址（如 `http://localhost:3000`），并在开发者工具勾选「不校验合法域名」

### 后端
```bash
cd server
npm install
npm run seed        # 基础用户/地区等
npm run seed:pets   # 领养/走失示例数据
node server.js      # 启动（默认 3000 端口；务必在 server 目录下启动以加载 .env）
```

## 数据模型

- **Pet（领养）**：物种、品种、性别、年龄、绝育/疫苗/驱虫、健康备注、图片、领养费、地区、状态(待领养/申请中/已领养)
- **LostFound（走失）**：类型(丢失/寻获)、物种、宠物名、特征、走失地点、日期、酬谢、状态(寻找中/已找到)
- **AdoptionApplication（领养申请）**：关联宠物、申请人、送养人、自我介绍、居住情况、养宠经历、是否接受回访、状态(待审/通过/拒绝/撤回)

## 部署

生产环境 `git pull && pm2 restart NeighborHub`；后端首次启动会自动同步新表结构（MySQL）。
