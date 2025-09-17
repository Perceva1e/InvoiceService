import { config } from 'dotenv';
config();
import { Worker, Job } from 'bullmq';
import PDFDocument from 'pdfkit';
import { Invoice, InvoiceItem, Client } from './models/db';
import { Queue } from 'bullmq';
import pino from 'pino';
import { sequelize } from './models/db';

const logger = pino({ level: 'debug' });

const emailQueue = new Queue('emailQueue', {
  connection: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

(async () => {
  await sequelize.sync();
  logger.info('PDF Service DB connected');
})();

const worker = new Worker('pdfQueue', async (job: Job) => {
  const { invoiceId } = job.data;
  logger.info(`Generating PDF for invoice ID: ${invoiceId}`);

  const invoice = await Invoice.findByPk(invoiceId, {
    include: [
      { model: Client, as: 'client' },
      { model: InvoiceItem, as: 'items' },
    ],
  });

  if (!invoice) {
    throw new Error('Invoice not found');
  }

  const doc = new PDFDocument();
  const buffers: Buffer[] = [];
  doc.on('data', buffers.push.bind(buffers));
  const pdfPromise = new Promise<Buffer>((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(buffers)));
  });

  doc.fontSize(20).text('Invoice', { align: 'center' });
  doc.fontSize(12).text(`Invoice Number: ${invoice.invoice_number}`);
  doc.text(`Date: ${new Date().toISOString().slice(0, 10)}`);
  doc.moveDown();

  doc.fontSize(14).text('Sender Information');
  doc.fontSize(12).text(`Company Name: ${process.env.SENDER_NAME}`);
  doc.text(`Address: ${process.env.SENDER_ADDRESS}`);
  doc.text(`Contact: ${process.env.SENDER_CONTACT}`);
  doc.moveDown();

  doc.fontSize(14).text('Client Information');
  doc.fontSize(12).text(`Name: ${invoice.client.first_name} ${invoice.client.last_name}`);
  doc.text(`Address: ${invoice.client.company_address}`);
  doc.text(`Contact: ${invoice.client.email}`);
  doc.moveDown();

  doc.fontSize(14).text('Items');
  doc.fontSize(12);
  doc.text('Description\tQuantity\tRate\tTotal', { underline: true });
  invoice.items.forEach(item => {
    doc.text(`${item.description}\t1\t${item.amount.toFixed(2)}\t${item.amount.toFixed(2)}`);
  });
  doc.moveDown();

  doc.fontSize(14).text(`Total Amount: $${invoice.total_amount.toFixed(2)}`, { align: 'right' });

  doc.end();

  const pdfBuffer = await pdfPromise;
  const pdfBase64 = pdfBuffer.toString('base64');

  await emailQueue.add('sendEmail', {
    invoiceId: invoice.id,
    email: invoice.client.email,
    invoiceNumber: invoice.invoice_number,
    pdfBase64,
  });

  logger.info(`PDF generated and email queued for invoice: ${invoice.invoice_number}`);
}, {
  connection: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

worker.on('failed', (job, error) => {
  logger.error(`PDF Job ${job?.id} failed: ${error.message}`);
});

worker.on('completed', (job) => {
  logger.info(`PDF Job ${job.id} completed`);
});