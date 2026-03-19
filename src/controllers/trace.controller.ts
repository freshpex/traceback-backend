import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { fetchEtherscanTrace } from '../services/etherscan.service.js';

export const traceAddress = async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation error', errors: errors.array() });
    return;
  }

  try {
    const address = String(req.params.address ?? '');
    const data = await fetchEtherscanTrace(address);
    res.json({ message: 'Trace fetched', data });
  } catch (error) {
    res.status(500).json({ message: 'Failed to trace address', error: (error as Error).message });
  }
};