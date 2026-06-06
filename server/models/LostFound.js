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
