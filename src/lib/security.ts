import type { ScanState } from '../types/index.ts';

export interface SubmissionScreeningResult {
  flagged: boolean;
  reasons: string[];
}

const SUSPICIOUS_URL_PATTERNS = [
  /bit\.ly\//i,
  /tinyurl\.com\//i,
  /ngrok/i,
  /\.onion\b/i,
  /javascript:/i,
  /data:/i,
];

const DISALLOWED_MALICIOUS_KEYWORDS = [
  'keylogger',
  'ransomware',
  'credential stealer',
  'password stealer',
  'trojan builder',
  'botnet panel',
  'rat builder',
  'ddos booter',
];

export function screenSubmissionContent(input: {
  name: string;
  shortDesc: string;
  longDesc: string;
  urls?: (string | undefined)[];
}): SubmissionScreeningResult {
  const reasons: string[] = [];
  const combined = `${input.name} ${input.shortDesc} ${input.longDesc}`.toLowerCase();

  for (const kw of DISALLOWED_MALICIOUS_KEYWORDS) {
    if (combined.includes(kw)) {
      reasons.push(`Restricted security policy term detected: "${kw}"`);
    }
  }

  const urls = (input.urls || []).filter((u): u is string => Boolean(u && u.trim()));
  for (const u of urls) {
    if (SUSPICIOUS_URL_PATTERNS.some((re) => re.test(u))) {
      reasons.push(`Suspicious or disallowed URL detected: ${u.slice(0, 60)}`);
    }
  }

  const urlMatches = input.longDesc.match(/https?:\/\//gi) || [];
  if (urlMatches.length > 15) {
    reasons.push('Excessive outbound link density in description (possible spam)');
  }

  return {
    flagged: reasons.length > 0,
    reasons,
  };
}

export function isReleaseDownloadable(scanState: ScanState, downloadMethod: 'hosted' | 'github' | 'external'): boolean {
  if (downloadMethod !== 'hosted') return true;
  return scanState === 'clean' || scanState === 'manual_approved';
}

export function getScanStatusLabel(scanState: ScanState): {
  label: string;
  tone: 'neutral' | 'warning' | 'success' | 'danger';
  disclaimerRequired: boolean;
} {
  switch (scanState) {
    case 'clean':
      return {
        label: 'Automated Scan Completed (No Threats Flagged)',
        tone: 'success',
        disclaimerRequired: true,
      };
    case 'manual_approved':
      return {
        label: 'Moderator Reviewed (Quarantine Cleared)',
        tone: 'success',
        disclaimerRequired: true,
      };
    case 'quarantined':
      return {
        label: 'Quarantined — Pending Security Scan / Admin Review',
        tone: 'warning',
        disclaimerRequired: true,
      };
    case 'scanning':
      return {
        label: 'Security Scan In Progress',
        tone: 'warning',
        disclaimerRequired: true,
      };
    case 'manual_review':
      return {
        label: 'Pending Manual Moderator Review (Scanner Unconfigured)',
        tone: 'warning',
        disclaimerRequired: true,
      };
    case 'flagged':
    case 'rejected':
      return {
        label: 'Blocked — Flagged by Security Review',
        tone: 'danger',
        disclaimerRequired: true,
      };
    default:
      return {
        label: 'External Link (Not Hosted on FREETOOL)',
        tone: 'neutral',
        disclaimerRequired: true,
      };
  }
}
