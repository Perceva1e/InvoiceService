import { Request, Response, NextFunction } from 'express';

export const validateInvoiceRequest = (req: Request, res: Response, next: NextFunction): void => {
  const { email, items } = req.body;

  if (!email || typeof email !== 'string' || !/\S+@\S+\.\S+/.test(email)) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Items must be a non-empty array' });
    return;
  }

  for (const item of items) {
    if (!item.description || typeof item.description !== 'string' || !item.amount || typeof item.amount !== 'number' || item.amount <= 0) {
      res.status(400).json({ error: 'Each item must have a description (string) and amount (positive number)' });
      return;
    }
  }

  next();
};