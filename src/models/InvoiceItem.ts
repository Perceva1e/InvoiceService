import { DataTypes } from 'sequelize';
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  AutoIncrement,
  AllowNull,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { Invoice } from './Invoice';

export interface InvoiceItemAttributes {
  id: number;
  invoice_id: number;
  description: string;
  amount: number;
}

export type InvoiceItemCreationAttributes = Omit<InvoiceItemAttributes, 'id'>;

@Table({
  tableName: 'InvoiceItems',
  timestamps: true,
})
class InvoiceItem extends Model<InvoiceItemAttributes, InvoiceItemCreationAttributes> {
  @PrimaryKey
  @AutoIncrement
  @Column(DataTypes.INTEGER)
    id!: number;

  @ForeignKey(() => Invoice)
  @Column(DataTypes.INTEGER)
    invoice_id!: number;

  @AllowNull(false)
  @Column(DataTypes.STRING)
    description!: string;

  @AllowNull(false)
  @Column({
    type: DataTypes.DECIMAL(10, 2),
    get() {
      const value = this.getDataValue('amount');
      return value === null ? null : parseFloat(value);
    },
  })
    amount!: number;

  @BelongsTo(() => Invoice)
    invoice!: Invoice;
}

export { InvoiceItem };