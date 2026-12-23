import { Link } from 'react-router-dom';
import PageLayout from '../components/PageLayout';
import { breadcrumbList } from '../lib/seo';
import { business } from '../lib/siteConfig';

/* Bump this whenever the policy text changes. */
const LAST_UPDATED = '23 December 2026';

const A = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-400 underline underline-offset-2">
    {children}
  </a>
);

const sections = [
  {
    id: 'who-we-are',
    title: '1. Who we are',
    body: (
      <>
        <p>
          This Privacy Policy explains how {business.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;), based in{' '}
          {business.addressLine}, collects, uses and protects personal information when you visit{' '}
          <span className="whitespace-nowrap">nexlifie.com</span> (the &ldquo;Website&rdquo;) or get in touch with us.
        </p>
        <p>
          If you have any questions about this policy, contact us at{' '}
          <a href={`mailto:${business.email}`} className="text-green-500 hover:text-green-400 underline underline-offset-2">{business.email}</a>.
        </p>
      </>
    ),
  },
  {
    id: 'what-we-collect',
    title: '2. Information we collect',
    body: (
      <>
        <p>We only collect information you choose to give us, plus limited technical data needed to run and improve the Website.</p>
        <ul>
          <li>
            <strong>Enquiry and contact forms.</strong> When you submit the contact form or the enquiry pop-up, we collect your name,
            phone number, email address and any message or project details you include.
          </li>
          <li>
            <strong>Job applications.</strong> When you apply for a role on our Careers page, we collect your name, email, phone number,
            location, experience, skills, notice period, optional salary expectations, LinkedIn or portfolio links, and the resume you upload.
          </li>
          <li>
            <strong>Game leaderboard.</strong> If you submit a score in the demo game, we store the display name you enter along with your
            score. Please don&rsquo;t use your real full name if you&rsquo;d rather not have it shown publicly.
          </li>
          <li>
            <strong>Direct communication.</strong> If you email, call or message us on WhatsApp, we receive the details you share in that conversation.
          </li>
          <li>
            <strong>Usage data.</strong> Through the Meta Pixel (see Section 5), we and Meta receive information such as pages viewed,
            browser and device type, IP address and actions taken on the Website (for example, submitting an enquiry).
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: '3. How we use your information',
    body: (
      <ul>
        <li>To respond to your enquiry, prepare proposals and deliver the services you request.</li>
        <li>To review job applications and contact candidates about hiring.</li>
        <li>To display the game leaderboard.</li>
        <li>To understand how visitors use the Website and measure and improve our advertising.</li>
        <li>To meet legal, accounting or regulatory obligations.</li>
      </ul>
    ),
  },
  {
    id: 'sharing',
    title: '4. How we share information',
    body: (
      <>
        <p>We do not sell your personal information. We share it only with service providers that help us run the Website:</p>
        <ul>
          <li>
            <strong>Formspree</strong> — processes and delivers contact and enquiry form submissions to us (<A href="https://formspree.io/legal/privacy-policy/">privacy policy</A>).
          </li>
          <li>
            <strong>Google (Google Workspace / Apps Script)</strong> — stores job applications, resumes and leaderboard entries (<A href="https://policies.google.com/privacy">privacy policy</A>).
          </li>
          <li>
            <strong>Meta Platforms</strong> — provides the Meta Pixel for analytics and advertising (<A href="https://www.facebook.com/privacy/policy/">privacy policy</A>).
          </li>
          <li>
            <strong>WhatsApp</strong> — if you choose to contact us through WhatsApp (<A href="https://www.whatsapp.com/legal/privacy-policy">privacy policy</A>).
          </li>
          <li>
            <strong>Hosting provider</strong> — serves the Website and may log standard technical data such as IP addresses for security.
          </li>
        </ul>
        <p>We may also disclose information if required by law or to protect our rights, users or the public.</p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '5. Cookies, the Meta Pixel and local storage',
    body: (
      <>
        <p>
          We use the <strong>Meta Pixel</strong>, which sets cookies and similar technologies so Meta can record page views and actions
          such as submitting an enquiry. This helps us measure our ads and show relevant ads to people who have visited the Website. You can
          control this through your browser&rsquo;s cookie settings, an ad blocker, or your{' '}
          <A href="https://www.facebook.com/adpreferences">Facebook ad preferences</A>.
        </p>
        <p>
          The Website also uses your browser&rsquo;s <strong>local storage</strong> to remember your light/dark theme choice, your game
          high score and leaderboard name, and whether you&rsquo;ve already seen the enquiry pop-up. This data stays on your device and is
          not sent to us.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    title: '6. How long we keep it',
    body: (
      <p>
        We keep enquiry information for as long as needed to respond and, if you become a client, for the length of our working relationship
        and any legally required period afterwards. Job applications are kept for up to 12 months so we can consider you for future roles,
        unless you ask us to delete them sooner. Leaderboard entries are kept while the game is live.
      </p>
    ),
  },
  {
    id: 'security',
    title: '7. Security',
    body: (
      <p>
        We use reputable service providers and reasonable technical and organisational measures to protect your information. No method
        of transmission or storage is completely secure, so we can&rsquo;t guarantee absolute security.
      </p>
    ),
  },
  {
    id: 'your-rights',
    title: '8. Your rights',
    body: (
      <>
        <p>
          Depending on where you live — including under India&rsquo;s Digital Personal Data Protection Act, 2023 and, where it applies,
          the EU/UK GDPR — you may have the right to:
        </p>
        <ul>
          <li>access the personal information we hold about you;</li>
          <li>ask us to correct or update it;</li>
          <li>ask us to delete it;</li>
          <li>withdraw consent you have given us; and</li>
          <li>raise a complaint with the relevant data protection authority.</li>
        </ul>
        <p>
          To make a request, email{' '}
          <a href={`mailto:${business.email}`} className="text-green-500 hover:text-green-400 underline underline-offset-2">{business.email}</a>.
          We&rsquo;ll respond within a reasonable time.
        </p>
      </>
    ),
  },
  {
    id: 'children',
    title: '9. Children',
    body: (
      <p>
        The Website is intended for businesses and job seekers and is not directed at children under 18. We do not knowingly collect
        personal information from children. If you believe a child has given us their information, please contact us and we will delete it.
      </p>
    ),
  },
  {
    id: 'links',
    title: '10. Third-party links',
    body: (
      <p>
        The Website may link to other sites, such as social media profiles or client projects. We are not responsible for the privacy
        practices of those sites, so please review their policies.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '11. Changes to this policy',
    body: (
      <p>
        We may update this Privacy Policy from time to time. The &ldquo;Last updated&rdquo; date at the top shows when it was last changed.
        Significant changes will be highlighted on this page.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '12. Contact us',
    body: (
      <p>
        {business.name}
        <br />
        {business.addressLine}
        <br />
        Email: <a href={`mailto:${business.email}`} className="text-green-500 hover:text-green-400 underline underline-offset-2">{business.email}</a>
        <br />
        Phone: <a href={`tel:${business.phoneE164}`} className="text-green-500 hover:text-green-400 underline underline-offset-2">{business.phone}</a>
        <br />
        Or use our <Link to="/contact" className="text-green-500 hover:text-green-400 underline underline-offset-2">contact page</Link>.
      </p>
    ),
  },
];

const PrivacyPolicyPage = () => (
  <PageLayout
    title="Privacy Policy — Nexlifie"
    description="How Nexlifie collects, uses and protects your personal information when you use nexlifie.com, contact us or apply for a job."
    canonical="/privacy-policy"
    structuredData={[breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Privacy Policy' }])]}
  >
    <section className="relative pt-16 pb-12 md:pt-24 md:pb-16 border-b border-[rgb(var(--ink-rgb)/10%)]">
      <div className="mx-auto max-w-3xl px-6 md:px-10">
        <div className="inline-flex items-center gap-3 mb-6">
          <span className="w-6 h-[1px] bg-green-600" />
          <span className="text-[11px] font-mono tracking-[0.3em] text-[rgb(var(--muted-rgb))]">LEGAL</span>
        </div>
        <h1 className="font-heading text-4xl sm:text-5xl md:text-6xl leading-[1.05] font-bold tracking-tight text-[var(--secondary)]">
          Privacy Policy
        </h1>
        <p className="mt-5 text-sm text-[rgb(var(--muted-rgb))]">Last updated: {LAST_UPDATED}</p>
      </div>
    </section>

    <section className="py-14 md:py-20">
      <div className="mx-auto max-w-3xl px-6 md:px-10 space-y-12">
        {sections.map((s) => (
          <article key={s.id} id={s.id} className="scroll-mt-28">
            <h2 className="font-heading text-xl md:text-2xl font-bold text-[var(--secondary)] mb-4">{s.title}</h2>
            <div className="space-y-4 text-[15px] leading-relaxed text-[rgb(var(--ink-rgb)/72%)] [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_strong]:text-[var(--secondary)] [&_strong]:font-semibold">
              {s.body}
            </div>
          </article>
        ))}
      </div>
    </section>
  </PageLayout>
);

export default PrivacyPolicyPage;
