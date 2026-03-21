import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  deleteCase,
  getCasePublic,
  getCaseSecure,
  listCases,
  submitCase,
  updateCase,
  updateCaseStatus,
} from '../controllers/case.controller.js';
import { auth } from '../middleware/auth.js';
import { adminOnly } from '../middleware/adminOnly.js';
import { upload } from '../middleware/upload.js';

export const caseRouter = Router();

caseRouter.post(
  '/report',
  upload.array('evidenceFiles', 3),
  body('userEmail').isEmail(),
  body('fullName').isLength({ min: 2, max: 120 }),
  body('fraudType').isLength({ min: 2, max: 120 }),
  body('amount').isFloat({ gt: 0 }),
  body('currency').optional().isLength({ min: 3, max: 3 }),
  body('paymentMethod').optional().isLength({ min: 2, max: 80 }),
  body('institutionName').optional().isLength({ min: 2, max: 120 }),
  body('accountHolderName').optional().isLength({ min: 2, max: 120 }),
  body('accountIdentifier').optional().isLength({ min: 2, max: 120 }),
  body('transactionReference').optional().isLength({ min: 2, max: 180 }),
  body('details').isLength({ min: 20, max: 8000 }),
  body('permissionsGranted').equals('true'),
  submitCase
);

caseRouter.get('/:caseId/public', param('caseId').isLength({ min: 6 }), query('email').isEmail(), getCasePublic);
caseRouter.get('/track/:caseId', auth, param('caseId').isLength({ min: 6 }), getCaseSecure);

caseRouter.get('/', auth, adminOnly, listCases);
caseRouter.patch('/:id', auth, adminOnly, updateCase);
caseRouter.patch('/:id/status', auth, adminOnly, body('status').isString(), updateCaseStatus);
caseRouter.delete('/:id', auth, adminOnly, deleteCase);