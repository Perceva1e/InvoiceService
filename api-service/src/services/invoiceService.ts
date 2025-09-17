import { Queue } from 'bullmq';
import { Client, Invoice, InvoiceItem } from '../models/db';
import shortid from 'shortid';

const REDIS_HOST = process.env.REDIS_HOST;
const REDIS_PORT = process.env.REDIS_PORT;

if (!REDIS_HOST || !REDIS_PORT) {
  throw new Error('REDIS_HOST and REDIS_PORT must be defined in environment variables');
}

const pdfQueue = new Queue('pdfQueue', {
  connection: {
    host: REDIS_HOST,
    port: Number(REDIS_PORT),
  },
});

export const createInvoiceJob = async (email: string, items: { description: string; amount: number }[]): Promise<string> => {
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

  const job = await pdfQueue.add('generatePdf', { invoiceId: invoice.id });
  return job.id as string;
};