import fs from 'node:fs';
import path from 'node:path';
import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import PDFDocument from 'pdfkit';
import { v4 as uuidv4 } from 'uuid';
import { CaseModel, CaseStatus } from '../models/Case.model.js';
import { env } from '../config/env.js';
import { buildTemplate, sendEmail } from '../services/email.service.js';
import { fetchEtherscanTrace } from '../services/etherscan.service.js';
import { AuthRequest } from '../middleware/auth.js';

const makeCaseId = (): string => `TG-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;

const sendStatusUpdateEmail = async (payload: {
  userEmail: string;
  caseId: string;
  status: CaseStatus;
  note?: string;
}): Promise<void> => {
  await sendEmail(
    payload.userEmail,
    `Payback Case Update: ${payload.caseId}`,
    buildTemplate(
      'Case status updated',
      `Your case <b>${payload.caseId}</b> is now <b>${payload.status}</b>. ${payload.note ? `Note: ${payload.note}.` : ''} All tracing actions remain permission-based and coordinated with authorities.`
    )
  );
};

const writeCasePdf = async (report: {
  caseId: string;
  fullName: string;
  userEmail: string;
  fraudType: string;
  amount: number;
  currency: string;
  paymentMethod?: string;
  details: string;
  walletAddress?: string;
  txHash?: string;
  institutionName?: string;
  accountHolderName?: string;
  accountIdentifier?: string;
  transactionReference?: string;
}): Promise<string> => {
  const reportsDir = path.resolve(env.reportsDir);
  if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

  const filePath = path.resolve(reportsDir, `${report.caseId}.pdf`);
  const doc = new PDFDocument({ margin: 40 });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);
  doc.fontSize(20).text('Payback Fraud Report', { underline: true });
  doc.moveDown();
  doc.fontSize(12).text(`Case ID: ${report.caseId}`);
  doc.text(`Full Name: ${report.fullName}`);
  doc.text(`Email: ${report.userEmail}`);
  doc.text(`Fraud Type: ${report.fraudType}`);
  doc.text(`Amount: ${report.amount} ${report.currency}`);
  if (report.paymentMethod) doc.text(`Payment Method: ${report.paymentMethod}`);
  if (report.walletAddress) doc.text(`Wallet: ${report.walletAddress}`);
  if (report.txHash) doc.text(`Tx Hash: ${report.txHash}`);
  if (report.institutionName) doc.text(`Institution: ${report.institutionName}`);
  if (report.accountHolderName) doc.text(`Account Holder: ${report.accountHolderName}`);
  if (report.accountIdentifier) doc.text(`Account Identifier: ${report.accountIdentifier}`);
  if (report.transactionReference) doc.text(`Transaction Ref: ${report.transactionReference}`);
  doc.moveDown();
  doc.text('Incident Details:', { underline: true });
  doc.text(report.details);
  doc.moveDown();
  doc.font('Helvetica-Oblique');
  doc.text(
    'Declaration: All technical tracing actions are permission-based and only initiated after explicit victim consent and legal clearance from relevant authorities.',
    {}
  );
  doc.font('Helvetica');
  doc.end();

  await new Promise<void>((resolve, reject) => {
    stream.on('finish', () => resolve());
    stream.on('error', reject);
  });

  return filePath;
};

export const submitCase = async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ message: 'Validation error', errors: errors.array() });
    return;
  }

  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const {
    userEmail,
    fullName,
    phone,
    countryCode,
    city,
    timezone,
    locale,
    userAgent,
    geoLat,
    geoLng,
    fraudType,
    incidentDate,
    amount,
    currency,
    paymentMethod,
    platform,
    walletAddress,
    txHash,
    institutionName,
    accountHolderName,
    accountIdentifier,
    transactionReference,
    details,
    permissionsGranted,
    authoritiesNotified,
  } = req.body as Record<string, string>;

  const parsedPermissionsGranted = permissionsGranted === 'true';
  if (!parsedPermissionsGranted) {
    res.status(400).json({ message: 'Explicit permission is required to proceed.' });
    return;
  }

  const caseId = makeCaseId();
  const xForwardedFor = req.headers['x-forwarded-for'];
  const ipFromHeader = Array.isArray(xForwardedFor) ? xForwardedFor[0] : xForwardedFor;
  const ipAddress = ipFromHeader?.split(',')[0]?.trim() || req.ip;

  const caseDoc = await CaseModel.create({
    caseId,
    userEmail: userEmail.toLowerCase(),
    fullName,
    phone,
    countryCode,
    city,
    timezone,
    locale,
    userAgent: userAgent || req.get('user-agent'),
    ipAddress,
    geoLocation:
      geoLat || geoLng
        ? {
            lat: geoLat ? Number(geoLat) : undefined,
            lng: geoLng ? Number(geoLng) : undefined,
          }
        : undefined,
    fraudType,
    incidentDate: incidentDate ? new Date(incidentDate) : undefined,
    amount: Number(amount),
    currency: (currency || 'USD').toUpperCase(),
    paymentMethod,
    platform,
    walletAddress,
    txHash,
    institutionName,
    accountHolderName,
    accountIdentifier,
    transactionReference,
    details,
    evidenceFiles: files.map((f) => {
      const relativePath = `/uploads/${path.basename(f.path)}`;
      return env.backendPublicUrl ? `${env.backendPublicUrl}${relativePath}` : relativePath;
    }),
    status: 'Submitted',
    timeline: [
      {
        status: 'Submitted',
        note: 'Case submitted. Awaiting secure review by Payback triage team.',
        date: new Date(),
      },
    ],
    permissionsGranted: parsedPermissionsGranted,
    authoritiesNotified: authoritiesNotified
      ? authoritiesNotified
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
      : [],
  });

  let generatedReportName: string | undefined;

  try {
    const pdfPath = await writeCasePdf({
      caseId,
      fullName,
      userEmail,
      fraudType,
      amount: Number(amount),
      currency: (currency || 'USD').toUpperCase(),
      paymentMethod,
      details,
      walletAddress,
      txHash,
      institutionName,
      accountHolderName,
      accountIdentifier,
      transactionReference,
    });
    generatedReportName = path.basename(pdfPath);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[cases] report PDF generation failed', error);
  }

  try {
    await sendEmail(
      userEmail,
      `Payback Case Submitted: ${caseId}`,
      buildTemplate(
        'Your case has been submitted',
        `Your case <b>${caseId}</b> has been securely recorded. We will coordinate only permission-based, legal tracing steps with relevant authorities.${generatedReportName ? ` Report PDF generated: ${generatedReportName}.` : ''}`
      )
    );
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[cases] confirmation email failed', error);
  }

  res.status(201).json({ message: 'Case submitted successfully', data: caseDoc });
};

export const getCasePublic = async (req: Request, res: Response): Promise<void> => {
  const caseId = String(req.params.caseId ?? '');
  const email = String(req.query.email ?? '').toLowerCase();
  const found = await CaseModel.findOne({ caseId: caseId.toUpperCase(), userEmail: email });
  if (!found) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }
  res.json({ data: found });
};

export const getCaseSecure = async (req: AuthRequest, res: Response): Promise<void> => {
  const { caseId } = req.params;
  const found = await CaseModel.findOne({ caseId: caseId.toUpperCase() });
  if (!found) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }

  if (req.user?.role !== 'admin' && found.userEmail !== req.user?.email) {
    res.status(403).json({ message: 'Not authorized for this case' });
    return;
  }

  let trace = null;
  if (found.walletAddress) {
    trace = await fetchEtherscanTrace(found.walletAddress);
  }

  res.json({ data: found, trace });
};

export const listCases = async (_req: Request, res: Response): Promise<void> => {
  const cases = await CaseModel.find().sort({ createdAt: -1 }).limit(500);
  res.json({ data: cases });
};

export const updateCase = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const update = req.body as Partial<Record<string, unknown>>;

  const existing = await CaseModel.findById(id);
  if (!existing) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }

  const found = await CaseModel.findByIdAndUpdate(id, update, { new: true });
  if (!found) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }

  const incomingStatus = update.status as CaseStatus | undefined;
  const statusChanged = Boolean(incomingStatus && incomingStatus !== existing.status);
  if (statusChanged) {
    await sendStatusUpdateEmail({
      userEmail: found.userEmail,
      caseId: found.caseId,
      status: incomingStatus as CaseStatus,
      note: typeof update.adminNotes === 'string' ? update.adminNotes : undefined,
    });
  }

  res.json({ message: 'Case updated', data: found });
};

export const updateCaseStatus = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { status, note } = req.body as { status: CaseStatus; note?: string };

  const found = await CaseModel.findById(id);
  if (!found) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }

  found.status = status;
  found.timeline.push({
    status,
    note: note ?? `Status moved to ${status}`,
    date: new Date(),
  });
  if (note) found.adminNotes = note;

  await found.save();

  await sendStatusUpdateEmail({
    userEmail: found.userEmail,
    caseId: found.caseId,
    status,
    note,
  });

  res.json({ message: 'Status updated', data: found });
};

export const deleteCase = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const deleted = await CaseModel.findByIdAndDelete(id);
  if (!deleted) {
    res.status(404).json({ message: 'Case not found' });
    return;
  }
  res.json({ message: 'Case deleted' });
};