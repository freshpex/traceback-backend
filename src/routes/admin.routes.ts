import { Router } from 'express';
import { getDashboardSummary, exportCasesCsv } from '../controllers/admin.controller.js';
import { adminOnly } from '../middleware/adminOnly.js';
import { auth } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.get('/summary', auth, adminOnly, getDashboardSummary);
adminRouter.get('/export', auth, adminOnly, exportCasesCsv);