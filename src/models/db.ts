import { Sequelize } from 'sequelize-typescript';
import dbConfig from '../config/db';
import { Client } from './Client';
import { Invoice } from './Invoice';
import { InvoiceItem } from './InvoiceItem';

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    dialect: dbConfig.dialect,
    pool: dbConfig.pool,
    dialectOptions: dbConfig.dialectOptions,
    models: [Client, Invoice, InvoiceItem],
  }
);

export { sequelize, Client, Invoice, InvoiceItem };