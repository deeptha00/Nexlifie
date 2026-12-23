/**
 * PrivacyConsent — the "by submitting you agree" line shown under every form
 * that collects personal data. Opens the policy in a new tab so a half-filled
 * form (often inside a modal) isn't lost.
 */
const PrivacyConsent = ({ action = 'submitting this form', className = '' }) => (
  <p className={`text-[11px] leading-relaxed text-[#111111]/50 text-center ${className}`}>
    By {action}, you agree to our{' '}
    <a
      href="/privacy-policy"
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 hover:text-green-700 transition-colors"
    >
      Privacy Policy
    </a>
    .
  </p>
);

export default PrivacyConsent;
