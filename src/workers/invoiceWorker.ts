import PDFDocument from 'pdfkit';
import { Worker, Job } from 'bullmq';
import { Invoice, InvoiceItem, Client } from '../models/db';
import sendgrid from '@sendgrid/mail';
import pino from 'pino';

const logger = pino({ level: 'debug' });

if (!process.env.SENDGRID_API_KEY) {
  logger.error('SENDGRID_API_KEY is not defined in .env');
  throw new Error('SENDGRID_API_KEY is not defined in .env');
}

if (!process.env.SENDER_CONTACT) {
  logger.error('SENDER_CONTACT is not defined in .env');
  throw new Error('SENDER_CONTACT is not defined in .env');
}

sendgrid.setApiKey(process.env.SENDGRID_API_KEY);

const sender = {
  name: process.env.SENDER_NAME,
  address: process.env.SENDER_ADDRESS,
  contact: process.env.SENDER_CONTACT,
};

const createWorker = (): void => {
  const redisPort = process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : 6379;
  if (isNaN(redisPort)) {
    logger.error('REDIS_PORT is invalid or not defined, using default 6379');
  }

  logger.debug('Starting BullMQ worker for invoiceQueue');
  const worker = new Worker('invoiceQueue', async (job: Job) => {
    const { invoiceId } = job.data;
    logger.info(`Processing invoice ID: ${invoiceId}`);

    try {
      const invoice = await Invoice.findByPk(invoiceId, {
        include: [
          { model: Client, as: 'client' },
          { model: InvoiceItem, as: 'items' },
        ],
      });

      if (!invoice) {
        logger.error(`Invoice not found: ${invoiceId}`);
        throw new Error('Invoice not found');
      }

      logger.info(`Generating PDF for invoice: ${invoice.invoice_number}`);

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
      doc.fontSize(12).text(`Company Name: ${sender.name}`);
      doc.text(`Address: ${sender.address}`);
      doc.text(`Contact: ${sender.contact}`);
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
      logger.info(`PDF generated for invoice: ${invoice.invoice_number}`);

      const data = {
        from: { email: sender.contact, name: sender.name },
        to: invoice.client.email,
        subject: `Invoice ${invoice.invoice_number}`,
        text: 'Please find your invoice attached.',
        attachments: [
          {
            content: pdfBuffer.toString('base64'),
            filename: `invoice_${invoice.invoice_number}.pdf`,
            type: 'application/pdf',
            disposition: 'attachment',
          },
        ],
      };

      logger.info(`Sending email to: ${invoice.client.email}`);
      await sendgrid.send(data);
      logger.info(`Email sent for invoice: ${invoice.invoice_number}`);

      invoice.status = 'sent';
      await invoice.save();
      logger.info(`Invoice ${invoice.invoice_number} status updated to sent`);
    } catch (error: unknown) {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error(`Error processing invoice ${invoiceId}: ${err.message}`);
      throw err;
    }
  }, {
    connection: {
      host: process.env.REDIS_HOST,
      port: redisPort,
    },
  });

  worker.on('failed', (job: Job | undefined, error: Error) => {
    if (job) {
      logger.error(`Job ${job.id} failed: ${error.message}`);
    } else {
      logger.error(`Job failed (undefined job): ${error.message}`);
    }
  });

  worker.on('completed', (job: Job) => {
    logger.info(`Job ${job.id} completed successfully`);
  });
};

createWorker();