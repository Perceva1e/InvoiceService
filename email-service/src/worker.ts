import { config } from 'dotenv';
config();
import { Worker, Job } from 'bullmq';
import sendgrid from '@sendgrid/mail';
import pino from 'pino';
import { Invoice } from './models/db';
import { sequelize } from './models/db';

const logger = pino({ level: 'debug' });

if (!process.env.SENDGRID_API_KEY) {
  throw new Error('SENDGRID_API_KEY not defined');
}

sendgrid.setApiKey(process.env.SENDGRID_API_KEY);

(async () => {
  await sequelize.sync();
  logger.info('Email Service DB connected');
})();

const worker = new Worker('emailQueue', async (job: Job) => {
  const { invoiceId, email, invoiceNumber, pdfBase64 } = job.data;
  logger.info(`Sending email for invoice ID: ${invoiceId}`);

  const data = {
    from: { email: process.env.SENDER_CONTACT as string, name: process.env.SENDER_NAME as string },
    to: email,
    subject: `Invoice ${invoiceNumber}`,
    text: 'Please find your invoice attached.',
    attachments: [
      {
        content: pdfBase64,
        filename: `invoice_${invoiceNumber}.pdf`,
        type: 'application/pdf',
        disposition: 'attachment',
      },
    ],
  };

  await sendgrid.send(data);

  const invoice = await Invoice.findByPk(invoiceId);
  if (invoice) {
    invoice.status = 'sent';
    await invoice.save();
  }

  logger.info(`Email sent and status updated for invoice: ${invoiceNumber}`);
}, {
  connection: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

worker.on('failed', (job, error) => {
  logger.error(`Email Job ${job?.id} failed: ${error.message}`);
});

worker.on('completed', (job) => {
  logger.info(`Email Job ${job.id} completed`);
});