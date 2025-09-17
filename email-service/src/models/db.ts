import { Sequelize } from 'sequelize-typescript';
import dbConfig from '../config/db';
import { Invoice } from './Invoice';

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    dialect: dbConfig.dialect,
    pool: dbConfig.pool,
    dialectOptions: dbConfig.dialectOptions,
    models: [Invoice],
  }
);

export { sequelize, Invoice };