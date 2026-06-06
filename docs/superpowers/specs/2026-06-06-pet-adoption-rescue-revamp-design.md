# 改版：宠物领养救助小程序

## 概述

将现有「邻里市集」（小区二手交易 + 社区互助小程序）**彻底改版**为**宠物领养救助平台**，聚焦两大核心模块：

- **领养送养**：发布待领养宠物 → 领养人填申请表 → 送养人站内审核（通过/拒绝）→ 聊天约交接 → 标记已领养。
- **走失寻回**：发布「丢失 / 寻获」信息，按城市 + 物种筛选的信息墙，帮助找回走失宠物。

复用现有全栈底盘（用户/登录、聊天、图片上传、轮播、举报/反馈/审核、后台、收藏、搜索、首页瀑布流），下线全部旧业务模块。

## 改版范围

### 保留复用
用户与微信登录、聊天（Conversation/Message）、图片上传（COS/OSS）、轮播（Banner）、举报/反馈/内容审核（Report/Feedback/Violation/MediaCheck）、积分（CoinLog，可选保留）、后台 Admin、收藏（Favorite，扩展支持宠物）、搜索、首页瀑布流骨架、详情/发布页骨架。

### 下线移除
二手商品（Product）、社区论坛（Post/Comment）、邻里帮忙（HelpRequest）、租房（Rental）、山姆代购（SamOrder）、拼车（Carpool）、本地服务（ServicePost）、活动（Activity）、本地群聊（WechatGroup）、小区（Community/CommunityApplication）、旧「宠物喂养」（PetPost）。

## 默认决策

| 点 | 决定 | 理由 |
|---|---|---|
| 地域模型 | 复用 `District` 作为**「城市/地区」**，下线 `小区(Community)` 选择 | 领养/寻宠按小区太细；首页本就按 districtId 过滤，零改动 |
| 领养流程 | **标准审核**：申请表 → 送养人通过/拒绝 → 聊天约交接 → 标记已领养 | 与用户选定的「领养送养」一致 |
| 旧喂养模块 | 下线（语义为流浪猫喂养，不在范围内） | 彻底改版，仅留领养 + 走失 |
| 领养费 | 字段保留、默认免费（0），可填「保证金/领养费」仅展示，线下交付 | 公益领养常见做法，防随意弃养 |
| 回访记录 | 不做（标准流程止于「通过 + 标记已领养」） | YAGNI，留作后续扩展 |
| 旧数据表 | 仅在 app/路由/模型层下线，不 DROP 旧表 | 避免误删生产数据 |

## 数据层方案

采用**混合方案**：新建 3 张干净表，复用现有 Product 的接口/页面「套路」作为模板，收藏扩展支持宠物。

### 新增模型

#### Pet（领养）— 表 `pets`
文件：`server/models/Pet.js`

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER UNSIGNED, PK, AUTO | 主键 |
| user_id | INTEGER UNSIGNED, NOT NULL | 送养人 |
| title | STRING(128), NOT NULL | 标题（如「3个月奶猫找家」） |
| species | STRING(16) | 物种：cat / dog / other |
| breed | STRING(32) | 品种（中华田园猫 / 金毛…） |
| gender | STRING(8) | 性别：male / female / unknown |
| age_text | STRING(32) | 年龄描述（如「约3个月」） |
| sterilized | BOOLEAN, DEFAULT false | 是否绝育 |
| vaccinated | BOOLEAN, DEFAULT false | 是否接种疫苗 |
| dewormed | BOOLEAN, DEFAULT false | 是否驱虫 |
| health_note | TEXT | 健康/性格备注 |
| description | TEXT | 详细描述 |
| images | JSON, DEFAULT [] | 图片数组 |
| adoption_fee | DECIMAL(10,2), DEFAULT 0 | 领养费/保证金，0=免费 |
| district_id | INTEGER UNSIGNED | 城市/地区 |
| status | STRING(16), DEFAULT 'available' | available 待领养 / adopting 申请中 / adopted 已领养 / removed 已下架 |
| view_count | INTEGER UNSIGNED, DEFAULT 0 | 浏览数 |
| application_count | INTEGER UNSIGNED, DEFAULT 0 | 申请数 |
| is_top | BOOLEAN, DEFAULT false | 置顶（后台） |
| contact_phone | STRING(32), DEFAULT '' | 联系电话（选填） |
| contact_wechat | STRING(64), DEFAULT '' | 微信（选填） |

#### LostFound（走失）— 表 `lost_found`
文件：`server/models/LostFound.js`

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER UNSIGNED, PK, AUTO | 主键 |
| user_id | INTEGER UNSIGNED, NOT NULL | 发布人 |
| type | STRING(8), NOT NULL | lost 丢失 / found 寻获 |
| title | STRING(128), NOT NULL | 标题 |
| species | STRING(16) | 物种：cat / dog / other |
| breed | STRING(32) | 品种 |
| pet_name | STRING(32), DEFAULT '' | 宠物名（丢失时） |
| gender | STRING(8) | 性别 |
| features | TEXT | 外观特征/颜色 |
| description | TEXT | 详细描述 |
| images | JSON, DEFAULT [] | 图片 |
| lost_location | STRING(256), DEFAULT '' | 走失/发现地点 |
| lost_date | STRING(32), DEFAULT '' | 走失/发现日期 |
| reward | STRING(64), DEFAULT '' | 酬谢（丢失时选填） |
| district_id | INTEGER UNSIGNED | 城市/地区 |
| status | STRING(16), DEFAULT 'searching' | searching 寻找中 / resolved 已找到 / closed 已关闭 |
| view_count | INTEGER UNSIGNED, DEFAULT 0 | 浏览数 |
| is_top | BOOLEAN, DEFAULT false | 置顶 |
| contact_phone | STRING(32), DEFAULT '' | 联系电话 |
| contact_wechat | STRING(64), DEFAULT '' | 微信 |

#### AdoptionApplication（领养申请）— 表 `adoption_applications`
文件：`server/models/AdoptionApplication.js`

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER UNSIGNED, PK, AUTO | 主键 |
| pet_id | INTEGER UNSIGNED, NOT NULL | 关联 Pet |
| applicant_id | INTEGER UNSIGNED, NOT NULL | 申请人 |
| owner_id | INTEGER UNSIGNED, NOT NULL | 送养人（冗余，便于「收到的申请」查询） |
| self_intro | TEXT | 自我介绍 |
| living_condition | STRING(256) | 居住情况（自有/租房、是否允许养宠） |
| experience | STRING(256) | 养宠经历 |
| accept_visit | BOOLEAN, DEFAULT false | 是否接受回访 |
| message | TEXT | 给送养人的留言 |
| status | STRING(16), DEFAULT 'pending' | pending 待审 / approved 通过 / rejected 拒绝 / withdrawn 撤回 |
| reject_reason | STRING(256), DEFAULT '' | 拒绝理由（选填） |

### 模型关联
文件：`server/models/index.js`

```
User.hasMany(Pet, { foreignKey: 'user_id' }); Pet.belongsTo(User, { foreignKey: 'user_id' });
District.hasMany(Pet, { foreignKey: 'district_id' }); Pet.belongsTo(District, { foreignKey: 'district_id' });
User.hasMany(LostFound, { foreignKey: 'user_id' }); LostFound.belongsTo(User, { foreignKey: 'user_id' });
District.hasMany(LostFound, { foreignKey: 'district_id' }); LostFound.belongsTo(District, { foreignKey: 'district_id' });
Pet.hasMany(AdoptionApplication, { foreignKey: 'pet_id' }); AdoptionApplication.belongsTo(Pet, { foreignKey: 'pet_id' });
AdoptionApplication.belongsTo(User, { as: 'Applicant', foreignKey: 'applicant_id' });
AdoptionApplication.belongsTo(User, { as: 'Owner', foreignKey: 'owner_id' });
// 收藏扩展支持宠物
User.belongsToMany(Pet, { through: Favorite, foreignKey: 'user_id', otherKey: 'pet_id', as: 'FavoritePets' });
Pet.hasMany(Favorite, { foreignKey: 'pet_id' }); Favorite.belongsTo(Pet, { foreignKey: 'pet_id' });
```

同时从 `index.js` 移除所有下线模型的 require / 关联 / 导出。

### Favorite 扩展
`favorites` 表新增 `pet_id` 列（关联 Pet）。旧 `product_id` 收藏数据随商品下线一并废弃。

## 后端改动

### 新增路由

#### `/api/pets`（领养）— `server/routes/pets.js`（替换旧喂养实现）
| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | / | optionalAuth | 列表：filter species / districtId / status，sort=new\|hot，分页 |
| GET | /favorites | auth | 我的收藏 |
| GET | /:id | optionalAuth | 详情（view_count++） |
| POST | / | auth | 发布领养 |
| PUT | /:id | auth（本人） | 编辑 |
| DELETE | /:id | auth（本人） | 删除（软删/下架） |
| POST | /:id/favorite | auth | 收藏/取消收藏 |
| PUT | /:id/adopted | auth（本人） | 标记已领养 |

#### `/api/lost-found`（走失）— `server/routes/lostFound.js`
| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | / | optionalAuth | 列表：filter type / species / districtId，分页 |
| GET | /:id | optionalAuth | 详情 |
| POST | / | auth | 发布丢失/寻获 |
| PUT | /:id | auth（本人） | 编辑 |
| DELETE | /:id | auth（本人） | 删除 |
| PUT | /:id/resolve | auth（本人） | 标记已找到 |

#### `/api/adoptions`（领养申请）— `server/routes/adoptions.js`
| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | / | auth | 提交领养申请（body: pet_id + 表单） |
| GET | /mine | auth | 我提交的申请 |
| GET | /received | auth | 我（送养人）收到的申请 |
| PUT | /:id/approve | auth（送养人） | 通过 |
| PUT | /:id/reject | auth（送养人） | 拒绝（选填理由） |
| PUT | /:id/withdraw | auth（申请人） | 撤回 |

控制器：`petController.js`（替换旧喂养逻辑）、`lostFoundController.js`、`adoptionController.js`。

### 路由注册 — `server/routes/index.js`
- 保留并新增：`/pets`、`/lost-found`、`/adoptions`
- 保留：`auth`、`users`、`chat`、`upload`、`cos`、`banners`、`reports`、`feedbacks`、`admin`、`communities`（仅 districts 部分，用作城市/地区）
- 移除注册：`products`、`posts`、`helps`、`rentals`、`sams`、`carpools`、`services`、`activities`、`wechatGroups`、`feed`、`stats`（或改造）

### 后台 Admin 改造
内容管理（takedown/restore/top）的内容类型由商品/帖子等改为 `pet` / `lost_found`。Dashboard 统计项改为：待领养数、已领养数、走失中数、申请数。

### 数据库迁移
- 新增表：`pets`、`lost_found`、`adoption_applications`
- `favorites` 加 `pet_id` 列
- 旧表不 DROP（保留数据，逻辑下线）
- 新增 seeder：宠物领养 + 走失示例数据；districts 复用为城市/地区

## 前端改动

### TabBar — `app.json` + `custom-tab-bar/`
| 位置 | 现在 | 改成 | 页面 |
|------|------|------|------|
| Tab 1 | 首页（商品瀑布流） | **首页 · 领养** | `pages/index/index` |
| Tab 2 | 分类（混合 feed） | **寻宠 · 走失** | `pages/lost/lost`（新建） |
| 中间 + | 发布 | 发布 → 选「发布领养 / 发布寻宠」 | `pages/publish/publish` |
| Tab 3 | 消息 | 消息 | `pages/chat/chat`（保留） |
| Tab 4 | 我的 | 我的 | `pages/mine/mine`（改造） |

custom-tab-bar 更新文案/图标/路径与 selected 索引；完善信息引导逻辑保留。

### 页面改造/新增
| 页面 | 处理 |
|------|------|
| `pages/index/index` | 改造：待领养宠物瀑布流，顶部城市选择 + 物种筛选（全部/猫/狗/其他），复用 Banner 轮播与瀑布流逻辑 |
| `pages/lost/lost` | 新建：走失信息墙，筛选 丢失/寻获 + 物种 + 城市 |
| `pages/petDetail/petDetail` | 改造：领养详情（图集、物种/品种/性别/年龄、绝育/疫苗/驱虫标签、健康备注、送养人、收藏、「申请领养」按钮） |
| `pages/lostDetail/lostDetail` | 新建：走失详情（特征、地点、日期、酬谢、联系/私信） |
| `pages/publish/publish` | 改造：两种发布表单（领养 / 寻宠） |
| `pages/adoptionApply/adoptionApply` | 新建：领养申请表 |
| `pages/myAdoptions/myAdoptions` | 新建：我的领养（「我申请的」+「收到的申请」双视角，含通过/拒绝/撤回） |
| `pages/mine/mine` | 改造：我的发布 / 我的领养申请 / 收到的申请 / 收藏 入口 |
| `pages/search/search` | 改造：搜索宠物/走失 |
| `pages/admin/admin`、`pages/dashboard/dashboard` | 改造：内容类型与统计项 |
| 保留 | settings、about、userProfile、report、feedback、feedbackList |
| 删除页面 | detail、category、forum、forumDetail、forumPublish、help、rental、sam、samDetail、carpool、carpoolDetail、serviceDetail、activity、activityDetail、pet（旧喂养）、communityApply、credit（可选保留积分则留） |

### API 工具层 — `utils/api.js`
- 新增：`getPets/getPet/createPet/updatePet/deletePet/togglePetFavorite/markAdopted/getMyPetFavorites`
- 新增：`getLostFound/getLostFoundDetail/createLostFound/updateLostFound/deleteLostFound/resolveLostFound`
- 新增：`createAdoption/getMyAdoptions/getReceivedAdoptions/approveAdoption/rejectAdoption/withdrawAdoption`
- 移除：商品/论坛/帮忙/租房/拼单/拼车/服务/活动/群聊 相关函数
- `getDistricts` 保留（返回城市/地区）

### 全局数据 — `app.js`
`currentCommunity` 相关逻辑改为 `currentDistrict`（城市/地区）；移除小区选择与派生逻辑。导航栏标题、分享文案改为领养救助主题。

## 核心流程

### 领养闭环
1. 首页/详情 →「申请领养」（需登录）→ `adoptionApply` 填表 → `POST /api/adoptions` → 生成 `pending`，`pet.application_count++`（pet 保持 available，允许多人申请）。
2. 送养人「我的 → 收到的申请」→ 查看申请人（点头像看资料 / 私信）→ 通过 `approve` / 拒绝 `reject`（选填理由）。
3. 通过后双方私信约交接；送养人「标记已领养」→ `pet.status = adopted`，其余 `pending` 申请自动置为 `rejected`（系统理由「已被领养」）。
4. 申请人可在通过前「撤回」→ `withdrawn`。

### 走失闭环
1. 发布「丢失 / 寻获」→ `POST /api/lost-found`。
2. 走失墙按 类型 + 物种 + 城市 筛选浏览。
3. 线索通过私信 / 电话联系。
4. 找回后发布人「标记已找到」→ `status = resolved`。

## 复用映射

| 旧能力 | 新用途 |
|--------|--------|
| Product 列表/详情/发布/瀑布流 | Pet 列表/详情/发布/瀑布流（模板） |
| Favorite | 收藏宠物 |
| Conversation/Message | 联系送养人 / 失主 / 线索提供者 |
| District | 城市/地区筛选 |
| Banner | 首页领养轮播 |
| Upload/COS | 宠物/走失图片上传 |
| Report/Feedback/审核 | 举报违规领养/走失信息 |
| Admin/Dashboard | 领养/走失内容管理与统计 |
| 微信登录/User/积分 | 原样复用 |

## 不做的事（Out of Scope）

- 不做救助站 / 公益组织主页、捐助、物资募集（用户未选）。
- 不做志愿者招募 / 寄养（foster）。
- 不做领养回访记录（标准流程止于「通过 + 标记已领养」）。
- 不做支付（领养费仅展示，线下交付）；不做实名强校验。
- 不做 LBS 地图 / 距离排序（仅按城市/地区筛选）。
- 不 DROP 旧业务数据表（仅逻辑下线，数据保留）。
- 不迁移旧商品数据为宠物（语义不同）。
