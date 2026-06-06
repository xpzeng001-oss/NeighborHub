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
