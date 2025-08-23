import { DataTypes } from 'sequelize';
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Unique,
  HasMany,
} from 'sequelize-typescript';
import { Invoice } from './Invoice';

interface ClientAttributes {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  company_name: string;
  company_address: string;
}

@Table({
  tableName: 'Clients',
  timestamps: true,
})
class Client extends Model<ClientAttributes> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataTypes.INTEGER)
    id!: number;

  @AllowNull(false)
  @Unique
  @Column(DataTypes.STRING)
    email!: string;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    first_name!: string;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    last_name!: string;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    company_name!: string;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    company_address!: string;

  @HasMany(() => Invoice)
    invoices!: Invoice[];
}

export { Client };