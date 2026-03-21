import { Schema, model } from 'mongoose';

export type CaseStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Authorities Notified'
  | 'Permission Obtained'
  | 'Back-Tracing Active'
  | 'Funds Frozen'
  | 'Recovered';

export interface ICase {
  caseId: string;
  userEmail: string;
  fullName: string;
  phone?: string;
  countryCode?: string;
  city?: string;
  timezone?: string;
  locale?: string;
  userAgent?: string;
  ipAddress?: string;
  geoLocation?: {
    lat?: number;
    lng?: number;
  };
  fraudType: string;
  incidentDate?: Date;
  amount: number;
  currency: string;
  paymentMethod?: string;
  platform?: string;
  walletAddress?: string;
  txHash?: string;
  institutionName?: string;
  accountHolderName?: string;
  accountIdentifier?: string;
  transactionReference?: string;
  details: string;
  evidenceFiles: string[];
  status: CaseStatus;
  timeline: Array<{ status: CaseStatus; note: string; date: Date }>;
  permissionsGranted: boolean;
  authoritiesNotified: string[];
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const timelineSchema = new Schema(
  {
    status: { type: String, required: true },
    note: { type: String, required: true },
    date: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false }
);

const caseSchema = new Schema<ICase>(
  {
    caseId: { type: String, unique: true, required: true, index: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String },
    countryCode: { type: String },
    city: { type: String },
    timezone: { type: String },
    locale: { type: String },
    userAgent: { type: String },
    ipAddress: { type: String },
    geoLocation: {
      lat: { type: Number },
      lng: { type: Number },
    },
    fraudType: { type: String, required: true },
    incidentDate: { type: Date },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    paymentMethod: { type: String },
    platform: { type: String },
    walletAddress: { type: String },
    txHash: { type: String },
    institutionName: { type: String },
    accountHolderName: { type: String },
    accountIdentifier: { type: String },
    transactionReference: { type: String },
    details: { type: String, required: true },
    evidenceFiles: { type: [String], default: [] },
    status: {
      type: String,
      enum: [
        'Submitted',
        'Under Review',
        'Authorities Notified',
        'Permission Obtained',
        'Back-Tracing Active',
        'Funds Frozen',
        'Recovered',
      ],
      default: 'Submitted',
    },
    timeline: { type: [timelineSchema], default: [] },
    permissionsGranted: { type: Boolean, required: true },
    authoritiesNotified: { type: [String], default: [] },
    adminNotes: { type: String },
  },
  { timestamps: true }
);

export const CaseModel = model<ICase>('Case', caseSchema);