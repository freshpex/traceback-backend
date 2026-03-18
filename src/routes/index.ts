import { Request, Response, Router } from 'express';
import { body, param } from 'express-validator';
import { adminLogin, caseAccessLogin } from '../controllers/auth.controller.js';
import { traceAddress } from '../controllers/trace.controller.js';
import { caseRouter } from './case.routes.js';
import { adminRouter } from './admin.routes.js';
import { authRateLimit } from '../middleware/rateLimit.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'TraceGuard API', legal: 'Permission-based legal tracing only.' });
});

apiRouter.post('/auth/admin/login', authRateLimit, body('email').isEmail(), body('password').isLength({ min: 8 }), adminLogin);
apiRouter.post('/auth/case-access', authRateLimit, body('email').isEmail(), body('caseId').isLength({ min: 6 }), caseAccessLogin);

apiRouter.get('/trace/:address', param('address').isEthereumAddress(), traceAddress);

apiRouter.use('/cases', caseRouter);
apiRouter.use('/admin', adminRouter);