# 宠物领养救助改版 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将「邻里市集」彻底改版为宠物领养救助小程序，聚焦「领养送养」+「走失寻回」，复用现有全栈底盘。

**Architecture:** 后端 Express + Sequelize 新增 3 张干净表（Pet / LostFound / AdoptionApplication）并扩展 Favorite 支持宠物，控制器/路由仿照现有 Product 套路；前端微信小程序重构导航与首页/详情/发布，新增走失墙与领养申请流。地域用现有 District 作为「城市/地区」直接挂在内容上（`district_id`），过滤即 `where.district_id`。

**Tech Stack:** 微信小程序原生 + Node.js/Express 5 + Sequelize 6 + SQLite(开发)/MySQL(生产) + JWT。

**测试约定:** 本仓库无自动化测试框架，前端为微信小程序（无法在此环境单测）。每个任务以**具体验证命令**（后端 curl/node、前端开发者工具步骤）作为完成闸门，与代码库现有约定一致。后端验证用 `tokenService.sign` 直接签发 dev token 调用受保护接口。

**分期路线（本计划详写阶段一，其余为任务级路线图，阶段一验证后再展开）：**
- **阶段一｜后端基础**（本计划）：模型 + 控制器 + 路由 + 收藏扩展 + 示例数据 → 可 curl 验证的 API。
- **阶段二｜前端导航 + 领养浏览/发布**：地域切小区→城市、tab 重构、首页领养瀑布流、领养详情、发布领养。
- **阶段三｜走失寻回**：走失墙、走失详情、发布寻宠。
- **阶段四｜领养申请流**：申请表、我申请的 / 收到的（通过/拒绝/撤回）、我的页整合。
- **阶段五｜后台改造 + 清理旧模块**：admin/dashboard 适配、下线并删除旧业务路由/模型/页面、文案与 README。

**前置准备（执行阶段一前一次性）：**
- 确认本地后端可启动：`cd server && node server.js`，看到 `Server running on http://localhost:3000`（端口以 `.env` 的 `PORT` 为准，默认 3000）。
- dev token 助手（验证受保护接口时用）：
  ```bash
  # 为 seeded 用户 1（送养人）签发
  cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:1,openid:'seed_u001'}))"
  # 为 seeded 用户 2（领养申请人）签发
  cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:2,openid:'seed_u002'}))"
  ```

---

## 阶段一：后端基础

### Task 1: Pet 模型（领养）

**Files:**
- Create: `server/models/Pet.js`
- Modify: `server/models/index.js`

- [ ] **Step 1: 创建 Pet 模型**

`server/models/Pet.js`：
```js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pet = sequelize.define('Pet', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  title: { type: DataTypes.STRING(128), allowNull: false },
  species: { type: DataTypes.STRING(16), defaultValue: 'cat' },     // cat / dog / other
  breed: { type: DataTypes.STRING(32), defaultValue: '' },
  gender: { type: DataTypes.STRING(8), defaultValue: 'unknown' },   // male / female / unknown
  age_text: { type: DataTypes.STRING(32), defaultValue: '' },
  sterilized: { type: DataTypes.BOOLEAN, defaultValue: false },
  vaccinated: { type: DataTypes.BOOLEAN, defaultValue: false },
  dewormed: { type: DataTypes.BOOLEAN, defaultValue: false },
  health_note: { type: DataTypes.TEXT },
  description: { type: DataTypes.TEXT },
  images: { type: DataTypes.JSON, defaultValue: [] },
  adoption_fee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  district_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
  status: { type: DataTypes.STRING(16), defaultValue: 'available' },  // available / adopting / adopted / removed
  view_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
  application_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
  is_top: { type: DataTypes.BOOLEAN, defaultValue: false },
  contact_phone: { type: DataTypes.STRING(32), defaultValue: '' },
  contact_wechat: { type: DataTypes.STRING(64), defaultValue: '' }
}, { tableName: 'pets' });

module.exports = Pet;
```

- [ ] **Step 2: 在 index.js 引入并建立关联**

`server/models/index.js`：在 `const Community = require('./Community');` 之后新增 require：
```js
const Pet = require('./Pet');
```
在文件末尾 `module.exports = {` 之前，新增关联：
```js
// User / District <-> Pet（领养）
User.hasMany(Pet, { foreignKey: 'user_id' });
Pet.belongsTo(User, { foreignKey: 'user_id' });
District.hasMany(Pet, { foreignKey: 'district_id' });
Pet.belongsTo(District, { foreignKey: 'district_id' });
```
并在 `module.exports = { ... }` 列表中加入 `Pet,`。

- [ ] **Step 3: 验证表已创建**

Run:
```bash
cd server && node -e "const m=require('./models'); m.sequelize.sync({alter:true}).then(()=>m.sequelize.query('PRAGMA table_info(pets)')).then(([r])=>{console.log(r.map(c=>c.name).join(','))}).then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})"
```
Expected: 输出包含 `id,user_id,title,species,breed,gender,age_text,sterilized,vaccinated,dewormed,health_note,description,images,adoption_fee,district_id,status,view_count,application_count,is_top,contact_phone,contact_wechat,created_at,updated_at`

- [ ] **Step 4: Commit**
```bash
git add server/models/Pet.js server/models/index.js
git commit -m "feat(server): add Pet model for adoption"
```

---

### Task 2: LostFound 模型（走失）

**Files:**
- Create: `server/models/LostFound.js`
- Modify: `server/models/index.js`

- [ ] **Step 1: 创建 LostFound 模型**

`server/models/LostFound.js`：
```js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LostFound = sequelize.define('LostFound', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  type: { type: DataTypes.STRING(8), allowNull: false },            // lost / found
  title: { type: DataTypes.STRING(128), allowNull: false },
  species: { type: DataTypes.STRING(16), defaultValue: 'cat' },
  breed: { type: DataTypes.STRING(32), defaultValue: '' },
  pet_name: { type: DataTypes.STRING(32), defaultValue: '' },
  gender: { type: DataTypes.STRING(8), defaultValue: 'unknown' },
  features: { type: DataTypes.TEXT },
  description: { type: DataTypes.TEXT },
  images: { type: DataTypes.JSON, defaultValue: [] },
  lost_location: { type: DataTypes.STRING(256), defaultValue: '' },
  lost_date: { type: DataTypes.STRING(32), defaultValue: '' },
  reward: { type: DataTypes.STRING(64), defaultValue: '' },
  district_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, defaultValue: null },
  status: { type: DataTypes.STRING(16), defaultValue: 'searching' },  // searching / resolved / closed
  view_count: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
  is_top: { type: DataTypes.BOOLEAN, defaultValue: false },
  contact_phone: { type: DataTypes.STRING(32), defaultValue: '' },
  contact_wechat: { type: DataTypes.STRING(64), defaultValue: '' }
}, { tableName: 'lost_found' });

module.exports = LostFound;
```

- [ ] **Step 2: 在 index.js 引入并建立关联**

`server/models/index.js`：在 `const Pet = require('./Pet');` 之后新增：
```js
const LostFound = require('./LostFound');
```
在 Pet 关联之后新增：
```js
// User / District <-> LostFound（走失）
User.hasMany(LostFound, { foreignKey: 'user_id' });
LostFound.belongsTo(User, { foreignKey: 'user_id' });
District.hasMany(LostFound, { foreignKey: 'district_id' });
LostFound.belongsTo(District, { foreignKey: 'district_id' });
```
并在 `module.exports` 列表中加入 `LostFound,`。

- [ ] **Step 3: 验证表已创建**

Run:
```bash
cd server && node -e "const m=require('./models'); m.sequelize.sync({alter:true}).then(()=>m.sequelize.query('PRAGMA table_info(lost_found)')).then(([r])=>{console.log(r.map(c=>c.name).join(','))}).then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})"
```
Expected: 输出包含 `id,user_id,type,title,species,breed,pet_name,gender,features,description,images,lost_location,lost_date,reward,district_id,status,view_count,is_top,contact_phone,contact_wechat,created_at,updated_at`

- [ ] **Step 4: Commit**
```bash
git add server/models/LostFound.js server/models/index.js
git commit -m "feat(server): add LostFound model"
```

---

### Task 3: AdoptionApplication 模型（领养申请）

**Files:**
- Create: `server/models/AdoptionApplication.js`
- Modify: `server/models/index.js`

- [ ] **Step 1: 创建 AdoptionApplication 模型**

`server/models/AdoptionApplication.js`：
```js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AdoptionApplication = sequelize.define('AdoptionApplication', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
  pet_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  applicant_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  owner_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
  self_intro: { type: DataTypes.TEXT },
  living_condition: { type: DataTypes.STRING(256), defaultValue: '' },
  experience: { type: DataTypes.STRING(256), defaultValue: '' },
  accept_visit: { type: DataTypes.BOOLEAN, defaultValue: false },
  message: { type: DataTypes.TEXT },
  status: { type: DataTypes.STRING(16), defaultValue: 'pending' },  // pending / approved / rejected / withdrawn
  reject_reason: { type: DataTypes.STRING(256), defaultValue: '' }
}, { tableName: 'adoption_applications' });

module.exports = AdoptionApplication;
```

- [ ] **Step 2: 在 index.js 引入并建立关联**

`server/models/index.js`：在 `const LostFound = require('./LostFound');` 之后新增：
```js
const AdoptionApplication = require('./AdoptionApplication');
```
在 LostFound 关联之后新增：
```js
// AdoptionApplication（领养申请）
Pet.hasMany(AdoptionApplication, { foreignKey: 'pet_id' });
AdoptionApplication.belongsTo(Pet, { foreignKey: 'pet_id' });
AdoptionApplication.belongsTo(User, { as: 'Applicant', foreignKey: 'applicant_id' });
AdoptionApplication.belongsTo(User, { as: 'Owner', foreignKey: 'owner_id' });
```
并在 `module.exports` 列表中加入 `AdoptionApplication,`。

- [ ] **Step 3: 验证表已创建**

Run:
```bash
cd server && node -e "const m=require('./models'); m.sequelize.sync({alter:true}).then(()=>m.sequelize.query('PRAGMA table_info(adoption_applications)')).then(([r])=>{console.log(r.map(c=>c.name).join(','))}).then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})"
```
Expected: 输出包含 `id,pet_id,applicant_id,owner_id,self_intro,living_condition,experience,accept_visit,message,status,reject_reason,created_at,updated_at`

- [ ] **Step 4: Commit**
```bash
git add server/models/AdoptionApplication.js server/models/index.js
git commit -m "feat(server): add AdoptionApplication model"
```

---

### Task 4: 扩展 Favorite 支持宠物收藏

**Files:**
- Modify: `server/models/Favorite.js`
- Modify: `server/models/index.js`

- [ ] **Step 1: 给 Favorite 加 pet_id 并放开 product_id**

`server/models/Favorite.js` 改为：
```js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Favorite = sequelize.define('Favorite', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true
  },
  user_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false
  },
  product_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true
  },
  pet_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true
  }
}, {
  tableName: 'favorites',
  updatedAt: false,
  indexes: [
    { unique: true, fields: ['user_id', 'product_id'] },
    { unique: true, fields: ['user_id', 'pet_id'] }
  ]
});

module.exports = Favorite;
```

- [ ] **Step 2: 在 index.js 建立 Pet <-> Favorite 关联**

`server/models/index.js`：在 AdoptionApplication 关联之后新增：
```js
// 收藏支持宠物
Pet.hasMany(Favorite, { foreignKey: 'pet_id' });
Favorite.belongsTo(Pet, { foreignKey: 'pet_id' });
```

- [ ] **Step 3: 验证 pet_id 列已加入**

Run:
```bash
cd server && node -e "const m=require('./models'); m.sequelize.sync({alter:true}).then(()=>m.sequelize.query('PRAGMA table_info(favorites)')).then(([r])=>{console.log(r.map(c=>c.name).join(','))}).then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})"
```
Expected: 输出包含 `pet_id`（如 `id,user_id,product_id,pet_id,created_at`）。
注：SQLite 的 `alter` 对修改唯一索引能力有限，若出现告警但列已加入即可；生产 MySQL 会正常处理。

- [ ] **Step 4: Commit**
```bash
git add server/models/Favorite.js server/models/index.js
git commit -m "feat(server): extend Favorite to support pet favorites"
```

---

### Task 5: petController（领养控制器）

**Files:**
- Create: `server/controllers/petController.js`（覆盖旧「喂养」控制器内容）

- [ ] **Step 1: 写入控制器全部内容**

`server/controllers/petController.js`：
```js
const { Pet, User, Favorite, District, AdoptionApplication } = require('../models');
const { Op } = require('sequelize');
const contentCheckService = require('../services/contentCheckService');

function mapPet(p) {
  return {
    id: p.id,
    userId: p.user_id,
    userName: p.User ? p.User.nick_name : '',
    userAvatar: p.User ? p.User.avatar_url : '',
    title: p.title,
    species: p.species,
    breed: p.breed,
    gender: p.gender,
    ageText: p.age_text,
    sterilized: p.sterilized,
    vaccinated: p.vaccinated,
    dewormed: p.dewormed,
    healthNote: p.health_note,
    description: p.description,
    images: p.images || [],
    adoptionFee: Number(p.adoption_fee),
    districtId: p.district_id,
    districtName: p.District ? p.District.name : '',
    status: p.status,
    viewCount: p.view_count,
    applicationCount: p.application_count,
    isTop: p.is_top,
    createdAt: p.created_at
  };
}

exports.list = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, species, districtId, status, sort, keyword, userId } = req.query;
    const where = {};
    if (userId) where.user_id = Number(userId);
    if (status) where.status = status;
    else where.status = { [Op.in]: ['available', 'adopting'] };
    if (species && species !== 'all') where.species = species;
    if (districtId) where.district_id = Number(districtId);
    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { breed: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }
    const order = sort === 'hot'
      ? [['is_top', 'DESC'], ['application_count', 'DESC'], ['created_at', 'DESC']]
      : [['is_top', 'DESC'], ['created_at', 'DESC']];
    const { rows, count } = await Pet.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ],
      order,
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    res.json({ code: 0, data: { list: rows.map(mapPet), total: count, page: Number(page) } });
  } catch (err) { next(err); }
};

exports.detail = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url', 'phone', 'wechat_id'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ]
    });
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    await pet.increment('view_count');
    let isFavorited = false;
    let myApplicationStatus = null;
    if (req.user) {
      const fav = await Favorite.findOne({ where: { user_id: req.user.id, pet_id: pet.id } });
      isFavorited = !!fav;
      const application = await AdoptionApplication.findOne({
        where: { pet_id: pet.id, applicant_id: req.user.id },
        order: [['id', 'DESC']]
      });
      myApplicationStatus = application ? application.status : null;
    }
    const data = mapPet(pet);
    data.viewCount = pet.view_count + 1;
    data.isFavorited = isFavorited;
    data.myApplicationStatus = myApplicationStatus;
    data.isOwner = req.user ? req.user.id === pet.user_id : false;
    data.contactPhone = pet.contact_phone || (pet.User ? pet.User.phone : '');
    data.contactWechat = pet.contact_wechat || (pet.User ? pet.User.wechat_id : '');
    res.json({ code: 0, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const {
      title, species, breed, gender, ageText, sterilized, vaccinated, dewormed,
      healthNote, description, images, adoptionFee, districtId, contactPhone, contactWechat
    } = req.body;
    if (!title) return res.status(400).json({ code: 400, message: '标题不能为空', data: null });
    const pet = await Pet.create({
      user_id: req.user.id,
      title,
      species: species || 'cat',
      breed: breed || '',
      gender: gender || 'unknown',
      age_text: ageText || '',
      sterilized: !!sterilized,
      vaccinated: !!vaccinated,
      dewormed: !!dewormed,
      health_note: healthNote || '',
      description: description || '',
      images: images || [],
      adoption_fee: adoptionFee || 0,
      district_id: districtId || null,
      contact_phone: contactPhone || '',
      contact_wechat: contactWechat || ''
    });
    contentCheckService.checkImages(req.user.openid, images, 'pet', pet.id);
    res.json({ code: 0, data: { id: pet.id } });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    const fields = ['title', 'species', 'breed', 'gender', 'age_text', 'sterilized', 'vaccinated', 'dewormed', 'health_note', 'description', 'images', 'adoption_fee', 'district_id', 'status', 'contact_phone', 'contact_wechat'];
    const updates = {};
    for (const key of fields) {
      const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      if (req.body[camelKey] !== undefined) updates[key] = req.body[camelKey];
    }
    await pet.update(updates);
    res.json({ code: 0, data: { id: pet.id } });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id && req.user.id !== 20) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await pet.update({ status: 'removed' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.markAdopted = async (req, res, next) => {
  try {
    const pet = await Pet.findByPk(req.params.id);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await pet.update({ status: 'adopted' });
    await AdoptionApplication.update(
      { status: 'rejected', reject_reason: '该宠物已被领养' },
      { where: { pet_id: pet.id, status: 'pending' } }
    );
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.toggleFavorite = async (req, res, next) => {
  try {
    const petId = req.params.id;
    const userId = req.user.id;
    const existing = await Favorite.findOne({ where: { user_id: userId, pet_id: petId } });
    if (existing) {
      await existing.destroy();
      res.json({ code: 0, data: { isFavorited: false } });
    } else {
      await Favorite.create({ user_id: userId, pet_id: petId });
      res.json({ code: 0, data: { isFavorited: true } });
    }
  } catch (err) { next(err); }
};

exports.myFavorites = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 20 } = req.query;
    const { rows, count } = await Favorite.findAndCountAll({
      where: { user_id: userId, pet_id: { [Op.ne]: null } },
      include: [{
        model: Pet,
        include: [
          { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
          { model: District, attributes: ['id', 'name'], required: false }
        ]
      }],
      order: [['id', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    const list = rows.filter(f => f.Pet).map(f => mapPet(f.Pet));
    res.json({ code: 0, data: { list, total: count, page: Number(page) } });
  } catch (err) { next(err); }
};
```

- [ ] **Step 2: 语法自检（无需启动服务）**

Run:
```bash
cd server && node -e "require('./controllers/petController'); console.log('petController OK')"
```
Expected: `petController OK`（无 require/语法错误）

- [ ] **Step 3: Commit**
```bash
git add server/controllers/petController.js
git commit -m "feat(server): add pet adoption controller"
```

---

### Task 6: pets 路由 + curl 验证

**Files:**
- Modify: `server/routes/pets.js`（覆盖旧喂养路由）

- [ ] **Step 1: 改写路由**

`server/routes/pets.js`：
```js
const router = require('express').Router();
const petController = require('../controllers/petController');
const { auth, optionalAuth } = require('../middleware/auth');
const contentCheck = require('../middleware/contentCheck');

router.get('/', optionalAuth, petController.list);
router.get('/favorites', auth, petController.myFavorites);
router.get('/:id', optionalAuth, petController.detail);
router.post('/', auth, contentCheck, petController.create);
router.put('/:id', auth, contentCheck, petController.update);
router.delete('/:id', auth, petController.remove);
router.post('/:id/favorite', auth, petController.toggleFavorite);
router.put('/:id/adopted', auth, petController.markAdopted);

module.exports = router;
```
（`/pets` 已在 `routes/index.js` 注册，无需改注册。）

- [ ] **Step 2: 启动服务**

在后台启动（保持运行，供后续 curl）：
```bash
cd server && node server.js
```
Expected 日志：`Database tables synced.` 与 `Server running on http://localhost:3000`

- [ ] **Step 3: 创建领养（受保护）**

```bash
TOKEN=$(cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:1,openid:'seed_u001'}))")
curl -s -X POST localhost:3000/api/pets -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"3个月奶猫找家","species":"cat","breed":"中华田园猫","gender":"female","ageText":"约3个月","vaccinated":true,"dewormed":true,"description":"亲人小奶猫","images":["https://picsum.photos/seed/k1/400/500"]}'
```
Expected: `{"code":0,"data":{"id":1}}`（id 视库内已有数据而定）

- [ ] **Step 4: 列表 / 详情 / 收藏 / 标记已领养**

```bash
curl -s "localhost:3000/api/pets?species=cat" | head -c 400; echo
curl -s "localhost:3000/api/pets/1" -H "Authorization: Bearer $TOKEN" | head -c 400; echo
curl -s -X POST localhost:3000/api/pets/1/favorite -H "Authorization: Bearer $TOKEN"; echo
curl -s "localhost:3000/api/pets/favorites" -H "Authorization: Bearer $TOKEN" | head -c 300; echo
curl -s -X PUT localhost:3000/api/pets/1/adopted -H "Authorization: Bearer $TOKEN"; echo
```
Expected:
- 列表：`{"code":0,"data":{"list":[...],"total":...}}`，含刚创建的宠物，字段为 camelCase（`ageText`/`adoptionFee`）。
- 详情：含 `"isFavorited":false`、`"myApplicationStatus":null`、`"isOwner":true`。
- 收藏：`{"code":0,"data":{"isFavorited":true}}`
- 我的收藏：list 含该宠物。
- 标记已领养：`{"code":0,"data":null}`

- [ ] **Step 5: 停止服务并 Commit**

停止后台服务（Ctrl-C 或结束后台任务）。
```bash
git add server/routes/pets.js
git commit -m "feat(server): wire pet adoption routes"
```

---

### Task 7: 走失（lostFound）控制器 + 路由 + 验证

**Files:**
- Create: `server/controllers/lostFoundController.js`
- Create: `server/routes/lostFound.js`
- Modify: `server/routes/index.js`

- [ ] **Step 1: 写控制器**

`server/controllers/lostFoundController.js`：
```js
const { LostFound, User, District } = require('../models');
const { Op } = require('sequelize');
const contentCheckService = require('../services/contentCheckService');

function mapLost(p) {
  return {
    id: p.id,
    userId: p.user_id,
    userName: p.User ? p.User.nick_name : '',
    userAvatar: p.User ? p.User.avatar_url : '',
    type: p.type,
    title: p.title,
    species: p.species,
    breed: p.breed,
    petName: p.pet_name,
    gender: p.gender,
    features: p.features,
    description: p.description,
    images: p.images || [],
    lostLocation: p.lost_location,
    lostDate: p.lost_date,
    reward: p.reward,
    districtId: p.district_id,
    districtName: p.District ? p.District.name : '',
    status: p.status,
    viewCount: p.view_count,
    isTop: p.is_top,
    createdAt: p.created_at
  };
}

exports.list = async (req, res, next) => {
  try {
    const { page = 1, pageSize = 10, type, species, districtId, keyword, userId, status } = req.query;
    const where = {};
    if (userId) where.user_id = Number(userId);
    if (status) where.status = status;
    else if (!userId) where.status = 'searching';
    if (type && type !== 'all') where.type = type;
    if (species && species !== 'all') where.species = species;
    if (districtId) where.district_id = Number(districtId);
    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { features: { [Op.like]: `%${keyword}%` } },
        { lost_location: { [Op.like]: `%${keyword}%` } }
      ];
    }
    const { rows, count } = await LostFound.findAndCountAll({
      where,
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ],
      order: [['is_top', 'DESC'], ['created_at', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });
    res.json({ code: 0, data: { list: rows.map(mapLost), total: count, page: Number(page) } });
  } catch (err) { next(err); }
};

exports.detail = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id, {
      include: [
        { model: User, attributes: ['id', 'nick_name', 'avatar_url', 'phone', 'wechat_id'] },
        { model: District, attributes: ['id', 'name'], required: false }
      ]
    });
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    await post.increment('view_count');
    const data = mapLost(post);
    data.viewCount = post.view_count + 1;
    data.isOwner = req.user ? req.user.id === post.user_id : false;
    data.contactPhone = post.contact_phone || (post.User ? post.User.phone : '');
    data.contactWechat = post.contact_wechat || (post.User ? post.User.wechat_id : '');
    res.json({ code: 0, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const {
      type, title, species, breed, petName, gender, features, description,
      images, lostLocation, lostDate, reward, districtId, contactPhone, contactWechat
    } = req.body;
    if (!title) return res.status(400).json({ code: 400, message: '标题不能为空', data: null });
    if (type !== 'lost' && type !== 'found') return res.status(400).json({ code: 400, message: '类型不合法', data: null });
    const post = await LostFound.create({
      user_id: req.user.id,
      type,
      title,
      species: species || 'cat',
      breed: breed || '',
      pet_name: petName || '',
      gender: gender || 'unknown',
      features: features || '',
      description: description || '',
      images: images || [],
      lost_location: lostLocation || '',
      lost_date: lostDate || '',
      reward: reward || '',
      district_id: districtId || null,
      contact_phone: contactPhone || '',
      contact_wechat: contactWechat || ''
    });
    contentCheckService.checkImages(req.user.openid, images, 'lost_found', post.id);
    res.json({ code: 0, data: { id: post.id } });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    const fields = ['type', 'title', 'species', 'breed', 'pet_name', 'gender', 'features', 'description', 'images', 'lost_location', 'lost_date', 'reward', 'district_id', 'status', 'contact_phone', 'contact_wechat'];
    const updates = {};
    for (const key of fields) {
      const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      if (req.body[camelKey] !== undefined) updates[key] = req.body[camelKey];
    }
    await post.update(updates);
    res.json({ code: 0, data: { id: post.id } });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id && req.user.id !== 20) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await post.update({ status: 'closed' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.resolve = async (req, res, next) => {
  try {
    const post = await LostFound.findByPk(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '信息不存在', data: null });
    if (post.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    await post.update({ status: 'resolved' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};
```

- [ ] **Step 2: 写路由**

`server/routes/lostFound.js`：
```js
const router = require('express').Router();
const lostFoundController = require('../controllers/lostFoundController');
const { auth, optionalAuth } = require('../middleware/auth');
const contentCheck = require('../middleware/contentCheck');

router.get('/', optionalAuth, lostFoundController.list);
router.get('/:id', optionalAuth, lostFoundController.detail);
router.post('/', auth, contentCheck, lostFoundController.create);
router.put('/:id', auth, contentCheck, lostFoundController.update);
router.delete('/:id', auth, lostFoundController.remove);
router.put('/:id/resolve', auth, lostFoundController.resolve);

module.exports = router;
```

- [ ] **Step 3: 注册路由**

`server/routes/index.js`：在 `router.use('/pets', require('./pets'));` 之后新增：
```js
router.use('/lost-found', require('./lostFound'));
```

- [ ] **Step 4: 启动服务并 curl 验证**

```bash
cd server && node server.js
```
另开终端：
```bash
TOKEN=$(cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:1,openid:'seed_u001'}))")
curl -s -X POST localhost:3000/api/lost-found -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"type":"lost","title":"寻找走失布偶猫奶糖","species":"cat","breed":"布偶","petName":"奶糖","features":"蓝眼睛粉色项圈","lostLocation":"5栋附近","lostDate":"2026-06-03","reward":"酬谢500元"}'; echo
curl -s "localhost:3000/api/lost-found?type=lost" | head -c 400; echo
curl -s "localhost:3000/api/lost-found/1" | head -c 400; echo
```
Expected:
- 创建：`{"code":0,"data":{"id":1}}`
- 列表：含该走失信息，`"type":"lost"`，camelCase 字段（`lostLocation`/`petName`）。
- 详情：含 `"isOwner":false`、`"viewCount"`。

停止服务。

- [ ] **Step 5: Commit**
```bash
git add server/controllers/lostFoundController.js server/routes/lostFound.js server/routes/index.js
git commit -m "feat(server): add lost & found module"
```

---

### Task 8: 领养申请（adoption）控制器 + 路由 + 状态机验证

**Files:**
- Create: `server/controllers/adoptionController.js`
- Create: `server/routes/adoptions.js`
- Modify: `server/routes/index.js`

- [ ] **Step 1: 写控制器**

`server/controllers/adoptionController.js`：
```js
const { AdoptionApplication, Pet, User } = require('../models');

function mapApp(a) {
  return {
    id: a.id,
    petId: a.pet_id,
    applicantId: a.applicant_id,
    ownerId: a.owner_id,
    selfIntro: a.self_intro,
    livingCondition: a.living_condition,
    experience: a.experience,
    acceptVisit: a.accept_visit,
    message: a.message,
    status: a.status,
    rejectReason: a.reject_reason,
    createdAt: a.created_at,
    pet: a.Pet ? { id: a.Pet.id, title: a.Pet.title, images: a.Pet.images || [], status: a.Pet.status } : null,
    applicant: a.Applicant ? { id: a.Applicant.id, nickName: a.Applicant.nick_name, avatarUrl: a.Applicant.avatar_url } : null,
    owner: a.Owner ? { id: a.Owner.id, nickName: a.Owner.nick_name, avatarUrl: a.Owner.avatar_url } : null
  };
}

exports.create = async (req, res, next) => {
  try {
    const { petId, selfIntro, livingCondition, experience, acceptVisit, message } = req.body;
    if (!petId) return res.status(400).json({ code: 400, message: '缺少宠物ID', data: null });
    const pet = await Pet.findByPk(petId);
    if (!pet) return res.status(404).json({ code: 404, message: '宠物不存在', data: null });
    if (pet.user_id === req.user.id) return res.status(400).json({ code: 400, message: '不能申请自己发布的宠物', data: null });
    if (pet.status === 'adopted' || pet.status === 'removed') return res.status(400).json({ code: 400, message: '该宠物已不可申请', data: null });
    const existing = await AdoptionApplication.findOne({ where: { pet_id: petId, applicant_id: req.user.id, status: 'pending' } });
    if (existing) return res.status(400).json({ code: 400, message: '你已提交申请，请耐心等待', data: null });
    const application = await AdoptionApplication.create({
      pet_id: petId,
      applicant_id: req.user.id,
      owner_id: pet.user_id,
      self_intro: selfIntro || '',
      living_condition: livingCondition || '',
      experience: experience || '',
      accept_visit: !!acceptVisit,
      message: message || ''
    });
    await pet.increment('application_count');
    if (pet.status === 'available') await pet.update({ status: 'adopting' });
    res.json({ code: 0, data: { id: application.id } });
  } catch (err) { next(err); }
};

exports.mine = async (req, res, next) => {
  try {
    const rows = await AdoptionApplication.findAll({
      where: { applicant_id: req.user.id },
      include: [
        { model: Pet },
        { model: User, as: 'Owner', attributes: ['id', 'nick_name', 'avatar_url'] }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ code: 0, data: { list: rows.map(mapApp) } });
  } catch (err) { next(err); }
};

exports.received = async (req, res, next) => {
  try {
    const rows = await AdoptionApplication.findAll({
      where: { owner_id: req.user.id },
      include: [
        { model: Pet },
        { model: User, as: 'Applicant', attributes: ['id', 'nick_name', 'avatar_url'] }
      ],
      order: [['id', 'DESC']]
    });
    res.json({ code: 0, data: { list: rows.map(mapApp) } });
  } catch (err) { next(err); }
};

exports.approve = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.owner_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '该申请已处理', data: null });
    await a.update({ status: 'approved' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.reject = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.owner_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '该申请已处理', data: null });
    await a.update({ status: 'rejected', reject_reason: req.body.reason || '' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};

exports.withdraw = async (req, res, next) => {
  try {
    const a = await AdoptionApplication.findByPk(req.params.id);
    if (!a) return res.status(404).json({ code: 404, message: '申请不存在', data: null });
    if (a.applicant_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作', data: null });
    if (a.status !== 'pending') return res.status(400).json({ code: 400, message: '只能撤回待处理的申请', data: null });
    await a.update({ status: 'withdrawn' });
    res.json({ code: 0, data: null });
  } catch (err) { next(err); }
};
```

- [ ] **Step 2: 写路由**

`server/routes/adoptions.js`：
```js
const router = require('express').Router();
const adoptionController = require('../controllers/adoptionController');
const { auth } = require('../middleware/auth');

router.post('/', auth, adoptionController.create);
router.get('/mine', auth, adoptionController.mine);
router.get('/received', auth, adoptionController.received);
router.put('/:id/approve', auth, adoptionController.approve);
router.put('/:id/reject', auth, adoptionController.reject);
router.put('/:id/withdraw', auth, adoptionController.withdraw);

module.exports = router;
```

- [ ] **Step 3: 注册路由**

`server/routes/index.js`：在 `router.use('/lost-found', require('./lostFound'));` 之后新增：
```js
router.use('/adoptions', require('./adoptions'));
```

- [ ] **Step 4: 启动服务并验证完整领养闭环**

```bash
cd server && node server.js
```
另开终端（用户 1=送养人，用户 2=申请人）：
```bash
OWNER=$(cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:1,openid:'seed_u001'}))")
APPLICANT=$(cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:2,openid:'seed_u002'}))")
# 用户1 发布一只可领养宠物
PET=$(curl -s -X POST localhost:3000/api/pets -H "Authorization: Bearer $OWNER" -H "Content-Type: application/json" -d '{"title":"待领养测试猫","species":"cat"}')
echo "$PET"
PETID=$(echo "$PET" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).data.id))")
# 用户2 提交领养申请
APP=$(curl -s -X POST localhost:3000/api/adoptions -H "Authorization: Bearer $APPLICANT" -H "Content-Type: application/json" -d "{\"petId\":$PETID,\"selfIntro\":\"有养猫经验\",\"livingCondition\":\"自有住房\",\"acceptVisit\":true}")
echo "$APP"
APPID=$(echo "$APP" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).data.id))")
# 用户1 查看收到的申请
curl -s "localhost:3000/api/adoptions/received" -H "Authorization: Bearer $OWNER" | head -c 500; echo
# 用户1 通过该申请
curl -s -X PUT "localhost:3000/api/adoptions/$APPID/approve" -H "Authorization: Bearer $OWNER"; echo
# 用户2 查看我的申请（应为 approved）
curl -s "localhost:3000/api/adoptions/mine" -H "Authorization: Bearer $APPLICANT" | head -c 500; echo
# 边界：重复通过应失败
curl -s -X PUT "localhost:3000/api/adoptions/$APPID/approve" -H "Authorization: Bearer $OWNER"; echo
```
Expected:
- 发布：`{"code":0,"data":{"id":N}}`
- 申请：`{"code":0,"data":{"id":M}}`
- received：list 含该申请，`"status":"pending"`，含 `applicant.nickName`。
- approve：`{"code":0,"data":null}`
- mine：list 中该申请 `"status":"approved"`。
- 重复 approve：`{"code":400,"message":"该申请已处理","data":null}`

- [ ] **Step 5: 验证「标记已领养」联动拒绝其余 pending**

```bash
# 再来一个用户3 申请同一只宠物
THIRD=$(cd server && node -e "require('dotenv').config(); console.log(require('./services/tokenService').sign({id:3,openid:'seed_u003'}))")
curl -s -X POST localhost:3000/api/adoptions -H "Authorization: Bearer $THIRD" -H "Content-Type: application/json" -d "{\"petId\":$PETID,\"selfIntro\":\"也想领养\"}"; echo
# 用户1 标记已领养
curl -s -X PUT "localhost:3000/api/pets/$PETID/adopted" -H "Authorization: Bearer $OWNER"; echo
# 用户3 查看我的申请（应被系统拒绝）
curl -s "localhost:3000/api/adoptions/mine" -H "Authorization: Bearer $THIRD" | head -c 400; echo
```
Expected: 用户3 申请创建成功；标记已领养返回 code 0；用户3 的申请 `"status":"rejected"`，`"rejectReason":"该宠物已被领养"`。

停止服务。

- [ ] **Step 6: Commit**
```bash
git add server/controllers/adoptionController.js server/routes/adoptions.js server/routes/index.js
git commit -m "feat(server): add adoption application flow"
```

---

### Task 9: 示例数据 seeder（供前端阶段使用）

**Files:**
- Create: `server/seeders/seedPets.js`
- Modify: `server/package.json`

- [ ] **Step 1: 写非破坏性 seeder**

`server/seeders/seedPets.js`（仅插入，不 force-drop）：
```js
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { sequelize, User, Pet, LostFound, District } = require('../models');

async function run() {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });
  const users = await User.findAll({ limit: 5, order: [['id', 'ASC']] });
  if (users.length === 0) {
    console.log('No users found. Run `npm run seed` first.');
    process.exit(0);
  }
  const district = await District.findOne();
  const districtId = district ? district.id : null;

  await Pet.bulkCreate([
    { user_id: users[0].id, title: '3个月奶猫找温暖的家', species: 'cat', breed: '中华田园猫', gender: 'female', age_text: '约3个月', sterilized: false, vaccinated: true, dewormed: true, health_note: '健康活泼，已驱虫', description: '在小区车库发现的小奶猫，已会自主吃饭，性格亲人。希望找有爱心的家庭。', images: ['https://picsum.photos/seed/kitten1/400/500'], adoption_fee: 0, district_id: districtId, status: 'available' },
    { user_id: users[1].id, title: '金毛弟弟求领养，2岁已绝育', species: 'dog', breed: '金毛', gender: 'male', age_text: '2岁', sterilized: true, vaccinated: true, dewormed: true, health_note: '疫苗齐全，温顺亲人', description: '因主人工作变动无法继续饲养，金毛弟弟性格超好，会握手坐下。', images: ['https://picsum.photos/seed/golden1/400/400'], adoption_fee: 0, district_id: districtId, status: 'available' },
    { user_id: users[2].id, title: '橘猫弟弟找领养', species: 'cat', breed: '橘猫', gender: 'male', age_text: '约1岁', sterilized: true, vaccinated: true, dewormed: true, health_note: '已绝育已驱虫', description: '亲人小橘猫，干净不乱拉，会用猫砂。', images: ['https://picsum.photos/seed/orangecat/400/450'], adoption_fee: 0, district_id: districtId, status: 'available' }
  ]);

  await LostFound.bulkCreate([
    { user_id: users[0].id, type: 'lost', title: '寻找走失的布偶猫「奶糖」', species: 'cat', breed: '布偶', pet_name: '奶糖', gender: 'female', features: '海双色，蓝眼睛，脖子有粉色项圈', description: '6月3日傍晚在5栋附近走失，胆小怕生，看到请勿追赶。', images: ['https://picsum.photos/seed/ragdoll/400/400'], lost_location: '阳光花园5栋附近', lost_date: '2026-06-03', reward: '酬谢500元', district_id: districtId, status: 'searching' },
    { user_id: users[3].id, type: 'found', title: '捡到一只柯基，疑似走失', species: 'dog', breed: '柯基', gender: 'unknown', features: '三色柯基，戴蓝色牵引绳', description: '今早在小区南门发现，很亲人，疑似附近住户走失，请失主联系认领。', images: ['https://picsum.photos/seed/corgi/400/400'], lost_location: '小区南门', lost_date: '2026-06-05', reward: '', district_id: districtId, status: 'searching' }
  ]);

  console.log('Pet & LostFound sample data seeded.');
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
```

- [ ] **Step 2: 加 npm 脚本**

`server/package.json` 的 `scripts` 中，`"seed": "node seeders/seed.js"` 之后新增：
```json
"seed:pets": "node seeders/seedPets.js"
```

- [ ] **Step 3: 运行并验证**

```bash
cd server && npm run seed:pets
```
Expected: `Pet & LostFound sample data seeded.`
再启动服务并查询：
```bash
cd server && node server.js
# 另开终端
curl -s "localhost:3000/api/pets" | head -c 300; echo
curl -s "localhost:3000/api/lost-found" | head -c 300; echo
```
Expected: 两个列表均返回多条 `code:0` 数据。停止服务。

- [ ] **Step 4: Commit**
```bash
git add server/seeders/seedPets.js server/package.json
git commit -m "chore(server): add pet & lost-found sample seeder"
```

---

## 阶段一自检（Self-Review）

- [ ] **Spec 覆盖**：Pet/LostFound/AdoptionApplication 三模型 ✓（Task 1–3）；Favorite 扩展 ✓（Task 4）；`/api/pets`、`/api/lost-found`、`/api/adoptions` 三组接口 ✓（Task 5–8）；领养状态机 + 标记已领养联动 ✓（Task 8）；示例数据 ✓（Task 9）。地域用 `district_id` 直挂 ✓。
- [ ] **类型一致**：控制器统一 `mapXxx` 输出 camelCase；`adoption_applications` 关联别名 `Applicant`/`Owner` 与控制器 include 一致；Favorite `pet_id` 在模型/关联/控制器三处一致。
- [ ] **未触碰旧业务**：阶段一仅新增/替换 `pets`，未删除旧路由与模型（保持 app 可运行），旧业务下线留到阶段五。

---

## 阶段二~五 路线图（阶段一验证通过后展开为完整 bite-sized 计划）

### 阶段二：前端导航 + 领养浏览/发布
- T1 `app.js` / `pages/settings`：定位从「小区(currentCommunity)」切到「城市/地区(currentDistrict)」，`getDistricts` 复用。
- T2 `app.json` + `custom-tab-bar/index.{js,wxml}`：tab → 首页(领养)/寻宠(走失)/消息/我的；中间「+」发布弹出「发布领养 / 发布寻宠」选择。
- T3 `utils/api.js`：新增 pets / lost-found / adoptions 全部函数（旧函数暂留，阶段五清理）。
- T4 `pages/index`：领养首页瀑布流（顶部城市选择 + 物种胶囊 全部/猫/狗/其他），复用 `.product-grid` 等现有样式类、Banner、上拉加载、`onImgLoad`。
- T5 `pages/petDetail`：领养详情（图集、物种/品种/性别/年龄、绝育/疫苗/驱虫标签、健康备注、送养人、收藏、`isOwner` 时显示「标记已领养」、否则显示「申请领养」入口）。
- T6 `pages/publish`：重写为领养发布表单（物种/品种/性别/年龄/三项健康开关/领养费/图片/描述/联系方式）。

### 阶段三：走失寻回
- T1 `pages/lost`（新建 tab 页）：走失墙，筛选 丢失/寻获 + 物种 + 城市。
- T2 `pages/lostDetail`（新建）：走失详情（特征/地点/日期/酬谢/联系/私信、`isOwner` 时「标记已找到」）。
- T3 `pages/publish`：增加寻宠发布分支（类型 丢失/寻获、宠物名、特征、地点、日期、酬谢）。

### 阶段四：领养申请流
- T1 `pages/adoptionApply`（新建）：领养申请表（自我介绍/居住情况/养宠经历/是否接受回访/留言）→ `createAdoption`。
- T2 `pages/myAdoptions`（新建）：双 tab「我申请的 / 收到的申请」；收到的支持通过/拒绝（带理由），我申请的支持撤回；点头像/私信联系对方。
- T3 `pages/mine`：入口整合（我发布的领养/走失、我的领养申请、收到的申请、我的收藏）。

### 阶段五：后台改造 + 清理旧模块
- T1 `pages/admin` + `pages/dashboard` + `adminController`：内容类型改 `pet`/`lost_found`，统计项改 待领养/已领养/走失中/申请数。
- T2 下线旧业务：`server/routes/index.js` 移除 products/posts/helps/rentals/sams/carpools/services/activities/feed/stats/wechatGroups 注册；`server/models/index.js` 移除旧模型 require/关联/导出；删除对应 model/route/controller 文件。
- T3 删除旧前端页面：detail、category、forum*、help、rental、sam*、carpool*、serviceDetail、activity*、pet(旧喂养)、communityApply 等；`app.json` 同步移除 subPackages。
- T4 文案与品牌：`app.json` navigationBarTitleText、分享文案、README 改为「宠物领养救助」主题。

---

## 执行说明

- 阶段一每个 Task 独立可验证、可提交；建议按 subagent-driven-development 逐 Task 执行并在 Task 间审查。
- 后端验证统一在本地 SQLite（`database.sqlite`）上跑；`sync({alter:true})` 自动建表/加列，无需手写迁移。
- 前端阶段（二~五）的验证以微信开发者工具实机预览为准（可配合 `/run`、`webapp-testing` 等）。
