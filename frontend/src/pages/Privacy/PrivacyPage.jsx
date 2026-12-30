// Purpose: The Privacy Policy page (/privacy-policy). Plain text only: edit SECTIONS to change it, and UPDATED with it.
import { CONTACT } from "@/components/Footer/Footer";
import "./privacy.css";

const UPDATED = "30 December 2026";

const SECTIONS = [
  { title: "Who we are", body: ["Clicktots Technologies is a digital marketing and technology agency in Chennai, India. This policy explains what happens to your details when you use this website."] },
  {
    title: "What we collect",
    list: [
      "Enquiry forms: your name, phone number, email address, the service you choose and your message.",
      "Job applications: your name, phone number, email address, location, experience, portfolio link, cover note and resume.",
      "Security details: a scrambled (hashed) form of your IP address with each form, and the browser type with an enquiry. We use them to stop spam and repeated messages.",
    ],
  },
  {
    title: "How we use it",
    list: [
      "To reply to your enquiry and talk about the service you asked for.",
      "To review your job application and contact you about it.",
      "To send you a confirmation email after you submit a form.",
      "To protect the website from spam and misuse.",
    ],
    after: "We do not sell your personal details.",
  },
  {
    title: "Emails and Google",
    body: [
      "We send emails about your enquiry or application from our own company Gmail account, using the Gmail API. This connection has permission only to send email. It cannot read, change or delete any mailbox.",
      "We do not ask visitors to sign in with Google, and we do not get any data from your Google account.",
    ],
  },
  {
    title: "Who can see it",
    body: ["Only our team members who handle enquiries and hiring can see your details. We also use trusted service providers to run the website: website and server hosting, database storage, email delivery and spam protection. They handle data only to provide their service to us. We may also share details when the law requires it."],
  },
  {
    title: "How we protect it",
    body: ["Form details are sent over a secure connection. Resumes are stored in encrypted form, and our admin area needs an approved login. No online system is completely risk free, but we work to keep your details safe."],
  },
  {
    title: "How long we keep it",
    body: ["We keep your details for as long as we need them to answer you, consider your application or meet legal requirements. You can ask us to delete them sooner."],
  },
  {
    title: "Cookies and other services",
    body: ["This website saves small settings in your browser, such as the light or dark theme, so that pages open faster and look the way you left them. Our spam check (Cloudflare Turnstile), the Google map on the Contact page and the Google Partner badge are loaded from those companies, which may receive technical details such as your IP address under their own privacy policies. Links to other websites also follow their own policies."],
  },
  {
    title: "Your choices",
    body: ["You can ask us to show, correct or delete the personal details we hold about you, or to stop contacting you. Write to us and we will act on your request within a reasonable time. We may need to confirm that the request is really from you."],
  },
  { title: "Changes to this policy", body: ["If we change this policy, we will update this page and the date at the top."] },
];

export default function PrivacyPage() {
  return (
    <main className="pv ct-container">
      <header className="pv-head">
        <h1 className="ct-h1">Privacy Policy</h1>
        <p className="ct-lead">How Clicktots Technologies collects, uses and protects your details.</p>
        <p className="pv-date">Last updated: {UPDATED}</p>
      </header>
      {SECTIONS.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          {s.body?.map((p) => <p key={p}>{p}</p>)}
          {s.list && <ul>{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
          {s.after && <p>{s.after}</p>}
        </section>
      ))}
      <section>
        <h2>Contact us</h2>
        <p>
          Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><br />
          Phone: <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a><br />
          Address: {CONTACT.address.join(" ")}
        </p>
      </section>
    </main>
  );
}
