require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { sequelize, User, Pet, LostFound, District } = require('../models');

async function run() {
  await sequelize.authenticate();
  // 普通 sync：确保新表存在（不 alter，避免 SQLite 重建既有表的外键问题）
  await sequelize.sync();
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
