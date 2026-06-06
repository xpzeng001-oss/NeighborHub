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
