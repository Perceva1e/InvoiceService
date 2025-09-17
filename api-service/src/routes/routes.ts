import { Router } from 'express';
import { generateInvoice } from '../controllers/invoiceController';
import { validateInvoiceRequest } from '../middlewares/invoiceMiddleware';

const router = Router();

router.post('/generate-invoice', validateInvoiceRequest, generateInvoice);

export default router;