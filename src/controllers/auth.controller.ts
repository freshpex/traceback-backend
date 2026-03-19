import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { env } from '../config/env.js';
import { CaseModel } from '../models/Case.model.js';

const signToken = (sub: string, email: string, role: 'admin' | 'user'): string =>
  jwt.sign({ sub, email, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });

export const adminLogin = async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation error', errors: errors.array() });
    return;
  }

  const { email, password } = req.body as { email: string; password: string };
  const expectedHash = await bcrypt.hash(env.adminPassword, 10);
  const okEmail = email.toLowerCase() === env.adminEmail.toLowerCase();
  const okPass = await bcrypt.compare(password, expectedHash);

  if (!okEmail || !okPass) {
    res.status(401).json({ message: 'Invalid credentials' });
    return;
  }

  const token = signToken('admin', email.toLowerCase(), 'admin');
  res.json({ token, user: { email: env.adminEmail, role: 'admin' } });
};

export const caseAccessLogin = async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation error', errors: errors.array() });
    return;
  }

  const { email, caseId } = req.body as { email: string; caseId: string };
  const found = await CaseModel.findOne({ userEmail: email.toLowerCase(), caseId: caseId.toUpperCase() });
  if (!found) {
    res.status(404).json({ message: 'Case not found for provided email and case ID' });
    return;
  }

  const token = signToken(found._id.toString(), found.userEmail, 'user');
  res.json({ token, user: { email: found.userEmail, role: 'user' } });
};