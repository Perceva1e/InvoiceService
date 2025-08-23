import { Request, Response } from 'express';
import { createInvoiceJob } from '../services/invoiceService';
import { validateInvoiceRequest } from '../middlewares/invoiceMiddleware';

export const generateInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, items } = req.body;
    validateInvoiceRequest(req, res, () => {}); 
    const job = await createInvoiceJob(email, items);
    res.status(202).json({ message: 'Invoice generation queued', jobId: job.id });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in generateInvoice:', errorMessage);
    res.status(500).json({ error: errorMessage });
  }
};