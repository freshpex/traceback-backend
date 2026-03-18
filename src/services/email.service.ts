import nodemailer from 'nodemailer';
import Mailjet from 'node-mailjet';
import { env } from '../config/env.js';

const useMailjet = Boolean(env.mailjetApiKey && env.mailjetApiSecret);
const useSmtp = Boolean(env.smtpHost && env.smtpUser && env.smtpPass);

const smtpTransport = useSmtp
  ? nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    })
  : null;

const mailjet = useMailjet
  ? Mailjet.apiConnect(env.mailjetApiKey as string, env.mailjetApiSecret as string)
  : null;

export const sendEmail = async (to: string, subject: string, html: string): Promise<void> => {
  if (mailjet) {
    await mailjet.post('send', { version: 'v3.1' }).request({
      Messages: [
        {
          From: { Email: env.mailFrom, Name: 'TraceGuard' },
          To: [{ Email: to }],
          Subject: subject,
          HTMLPart: html,
        },
      ],
    });
    return;
  }

  if (smtpTransport) {
    await smtpTransport.sendMail({
      from: env.mailFrom,
      to,
      subject,
      html,
    });
    return;
  }

  // eslint-disable-next-line no-console
  console.log(`[email:dry-run] to=${to} subject=${subject}`);
};

export const buildTemplate = (title: string, body: string): string => `
<div style="font-family: Inter, Arial, sans-serif; background:#f5f8fc; padding:24px; color:#0A2540;">
  <div style="max-width:680px; margin:0 auto; background:white; border-radius:12px; border:1px solid #dbe7f4; overflow:hidden;">
    <div style="background:#0A2540; color:#00F5FF; padding:16px 20px; font-weight:700;">TraceGuard</div>
    <div style="padding:20px; color:#1a2b3d;">
      <h2 style="margin:0 0 12px; color:#0A2540;">${title}</h2>
      <p style="line-height:1.6; margin:0;">${body}</p>
      <p style="margin-top:16px; font-size:12px; color:#5a6f86;">TraceGuard is a UK-registered company serving victims worldwide. All recovery actions are permission-based and coordinated with law enforcement.</p>
    </div>
  </div>
</div>
`;