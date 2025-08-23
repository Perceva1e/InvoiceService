import { Queue, Job } from 'bullmq';
import { Client, Invoice, InvoiceItem } from '../models/db';
import shortid from 'shortid';

const invoiceQueue = new Queue('invoiceQueue', {
  connection: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

export const createInvoiceJob = async (email: string, items: { description: string, amount: number }[]): Promise<Job> => {
  const client = await Client.findOne({ where: { email } });
  if (!client) {
    throw new Error('Client not found');
  }

  const total_amount = items.reduce((sum, item) => sum + item.amount, 0);
  const invoice_number = `INV-${shortid.generate()}`;

  const invoice = await Invoice.create({ client_id: client.id, invoice_number, total_amount, status: 'pending' });

  for (const item of items) {
    await InvoiceItem.create({ invoice_id: invoice.id, description: item.description, amount: item.amount });
  }

  const job = await invoiceQueue.add('processInvoice', { invoiceId: invoice.id });
  return job;
};