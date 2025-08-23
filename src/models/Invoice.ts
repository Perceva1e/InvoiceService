import { DataTypes } from 'sequelize';
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  Unique,
  ForeignKey,
  BelongsTo,
  HasMany,
} from 'sequelize-typescript';
import { Client } from './Client';
import { InvoiceItem } from './InvoiceItem';

export interface InvoiceAttributes {
  id: number;
  client_id: number;
  invoice_number: string;
  total_amount: number;
  status: string;
}

export type InvoiceCreationAttributes = Omit<InvoiceAttributes, 'id'>;

@Table({
  tableName: 'Invoices',
  timestamps: true,
})
class Invoice extends Model<InvoiceAttributes, InvoiceCreationAttributes> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataTypes.INTEGER)
    id!: number;

  @ForeignKey(() => Client)
  @Column(DataTypes.INTEGER)
    client_id!: number;

  @AllowNull(false)
  @Unique
  @Column(DataTypes.STRING)
    invoice_number!: string;

  @AllowNull(false)
  @Column({
    type: DataTypes.DECIMAL(10, 2),
    get() {
      const value = this.getDataValue('total_amount');
      return value === null ? null : parseFloat(value);
    },
  })
    total_amount!: number;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    status!: string;

  @BelongsTo(() => Client)
    client!: Client;

  @HasMany(() => InvoiceItem)
    items!: InvoiceItem[];
}

export { Invoice };