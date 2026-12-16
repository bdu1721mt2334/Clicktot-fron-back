import { env } from '../config/env.js';

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BLUE = '#0070f8';
const INK = '#0f1b33';
const MUTE = '#5f6b80';
const RULE = '#e3e8f0';

// The logo is attached inline by mailQueue.js (cid), so it shows even when the site is on localhost.
export const LOGO_CID = 'clicktots-logo';

const layout = (title, inner) => `<!doctype html><html><body style="margin:0;background:#f3f5f9;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:24px 12px"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;border:1px solid ${RULE};overflow:hidden">
<tr><td style="padding:22px 28px;background:#ffffff;border-bottom:3px solid ${BLUE}"><img src="cid:${LOGO_CID}" alt="ClickTots Technologies" width="170" style="display:block;width:170px;max-width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:28px;background:#ffffff;color:${INK};font-size:15px;line-height:1.6"><h2 style="margin:0 0 14px;color:${INK};font-size:20px">${esc(title)}</h2>${inner}</td></tr>
<tr><td style="padding:16px 28px;background:#f3f5f9;border-top:1px solid ${RULE};color:${MUTE};font-size:12px">ClickTots Technologies · Chennai, India · <a href="${esc(env.SITE_URL)}" style="color:${BLUE}">${esc(env.SITE_URL.replace(/^https?:\/\//, ''))}</a></td></tr>
</table></td></tr></table></body></html>`;
const rows = (pairs) => `<table cellpadding="6" cellspacing="0" style="width:100%;font-size:14px;color:${INK}">${pairs.filter(([, v]) => v).map(([k, v]) => `<tr><td style="color:${MUTE};width:36%;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;
const btn = (href, label) => `<p style="margin:22px 0 0"><a href="${esc(href)}" style="background:${BLUE};color:#fff;text-decoration:none;padding:11px 22px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;

export const TEMPLATES = {
  enquiryAck: (c) => ({
    subject: 'We received your enquiry - ClickTots Technologies',
    html: layout(`Thanks, ${c.name}!`, `<p>Your message${c.service ? ` about <b>${esc(c.service)}</b>` : ''} is with our growth team. We reply within one business day.</p><p>If it is urgent, just reply to this email.</p>`),
    text: `Thanks, ${c.name}! Your enquiry is with our growth team. We reply within one business day.`,
  }),
  enquirySales: (c) => ({
    subject: `New enquiry: ${c.name}${c.service ? ' - ' + c.service : ''}`,
    html: layout('New website enquiry', rows([['Name', c.name], ['Phone', c.phone], ['Email', c.email], ['Service', c.service], ['Source', c.source], ['Message', c.message]]) + btn(`${env.ADMIN_URL}/enquiries`, 'Open in dashboard')),
    text: `New enquiry from ${c.name} (${c.phone}). Open the dashboard: ${env.ADMIN_URL}/enquiries`,
  }),
  applicationAck: (c) => ({
    subject: `Application received - ${c.roleTitle}`,
    html: layout(`Thank you, ${c.fullName}`, `<p>We have received your application for <b>${esc(c.roleTitle)}</b>. Our hiring team reviews every submission and will contact you if your profile matches.</p>`),
    text: `Thank you, ${c.fullName}. We received your application for ${c.roleTitle}.`,
  }),
  applicationHr: (c) => ({
    subject: `New application: ${c.fullName} - ${c.roleTitle}`,
    html: layout('New career application', rows([['Role', c.roleTitle], ['Name', c.fullName], ['Email', c.email], ['Phone', c.phone], ['City', c.location], ['Experience', c.experience], ['Portfolio', c.portfolioUrl]]) + `<p style="color:#7d8aa5;font-size:13px">The resume is stored securely; download it from the dashboard.</p>` + btn(`${env.ADMIN_URL}/applications`, 'Open in dashboard')),
    text: `New application from ${c.fullName} for ${c.roleTitle}. Dashboard: ${env.ADMIN_URL}/applications`,
  }),
};
