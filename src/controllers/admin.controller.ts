import { Request, Response } from 'express';
import { CaseModel, ICase } from '../models/Case.model.js';

export const getDashboardSummary = async (_req: Request, res: Response): Promise<void> => {
  const [total, recovered, active] = await Promise.all([
    CaseModel.countDocuments(),
    CaseModel.countDocuments({ status: 'Recovered' }),
    CaseModel.countDocuments({ status: { $in: ['Under Review', 'Authorities Notified', 'Permission Obtained', 'Back-Tracing Active'] } }),
  ]);

  res.json({
    data: {
      totalCases: total,
      recoveredCases: recovered,
      activeCases: active,
      legalNotice:
        'All technical tracing actions are authorized by victim consent and government/law-enforcement clearance.',
    },
  });
};

export const exportCasesCsv = async (_req: Request, res: Response): Promise<void> => {
  const cases = await CaseModel.find().sort({ createdAt: -1 }).lean();
  const header = ['caseId', 'userEmail', 'fullName', 'fraudType', 'amount', 'currency', 'paymentMethod', 'status', 'createdAt'];
  const rows = cases.map((c: ICase) => [c.caseId, c.userEmail, c.fullName, c.fraudType, c.amount, c.currency, c.paymentMethod || '', c.status, c.createdAt.toISOString()]);
  const csv = [header.join(','), ...rows.map((r: Array<string | number>) => r.map((v: string | number) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="Payback-cases-${Date.now()}.csv"`);
  res.send(csv);
};