import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { usePlatform } from '../context/PlatformContext.tsx';
import { SeoHead } from '../components/PlatformUI.tsx';

export function DonationPage() {
  const { donations, language } = usePlatform();

  if (!donations.enabled) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title="Support FREETOOL" />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Donations are currently unconfigured
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          FREETOOL remains 100% free for users. The platform owner has not enabled public bank transfer details at this time.
        </p>
        <Link to="/explore" className="inline-block px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold">
          Explore Tools
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <SeoHead title={language === 'si' ? donations.titleSi : donations.titleEn} />
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {language === 'si' ? donations.titleSi : donations.titleEn}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {language === 'si' ? donations.messageSi : donations.messageEn}
        </p>

        {donations.bankName && donations.accountNumber ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Bank Name</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{donations.bankName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Account Holder</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{donations.accountHolder}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Account Number</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">{donations.accountNumber}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Branch</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">{donations.branch}</dd>
            </div>
          </dl>
        ) : null}

        {donations.transferInstructions && (
          <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line">
            {donations.transferInstructions}
          </p>
        )}
      </div>
    </div>
  );
}

export function ContactPage() {
  const { navigation, notifyToast } = usePlatform();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, category, subject, message }),
      });
      const json = (await res.json()) as { received?: boolean; ticketId?: string; error?: string };
      if (!res.ok) {
        notifyToast(json.error || 'Failed to send inquiry.', 'error');
      } else {
        setTicketId(json.ticketId || 'RECEIVED');
        notifyToast('Inquiry submitted successfully.', 'success');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <SeoHead title="Contact & Inquiries" />
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Contact FREETOOL
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Reach us for partnership inquiries, copyright takedown requests, or security disclosures ({navigation.contactEmail}).
          </p>
        </div>

        {ticketId ? (
          <div className="p-4 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm">
            Thank you. Your inquiry reference ID is <strong className="font-mono">{ticketId}</strong>.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your Email"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="general">General Inquiry</option>
                <option value="copyright">Copyright / DMCA Takedown</option>
                <option value="security">Security Vulnerability Report</option>
                <option value="sponsorship">Sponsored Placement</option>
              </select>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <textarea
              rows={4}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your request clearly..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
            >
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function InfoPage({
  title,
  summary,
  sections,
}: {
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <SeoHead title={title} description={summary} />
      <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-400">{summary}</p>
      </div>
      <div className="space-y-6">
        {sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {s.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {s.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function MaintenancePage() {
  const { branding, language } = usePlatform();
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <SeoHead title="Maintenance" noIndex />
      <div className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {branding.siteName} — Scheduled Maintenance
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {language === 'si' ? branding.maintenanceMessageSi : branding.maintenanceMessageEn}
        </p>
        <Link to="/auth" className="inline-block text-xs font-semibold text-sky-600 hover:underline">
          Administrator Sign In
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <SeoHead title="Page Not Found" noIndex />
      <p className="font-mono text-sm font-semibold text-sky-600">404</p>
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The directory listing or page you requested could not be found.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-600"
      >
        Return Home
      </Link>
    </div>
  );
}

export function AccessDeniedPage({ signedInEmail }: { signedInEmail?: string | null }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-20">
      <SeoHead title="Access Denied" noIndex />
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1526] p-8 sm:p-10 text-center space-y-5 shadow-lg">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-rose-600 dark:text-rose-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-7 h-7"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
            <path d="m14.5 9-5 5" />
            <path d="m9.5 9 5 5" />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">
            403 · Access Denied
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Restricted Administrator Area
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {signedInEmail
              ? `Account ${signedInEmail} does not hold verified administrator permissions for this workspace.`
              : 'Administrator authentication and verified owner or admin permissions are required to access this workspace.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors"
          >
            Return to Homepage
          </Link>
          <Link
            to="/auth"
            className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
          >
            Account Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

