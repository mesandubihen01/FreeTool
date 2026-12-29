import { z } from 'zod';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const SLUG_REGEX = /^[a-z0-9-]+$/;
export const SHA256_REGEX = /^[a-fA-F0-9]{64}$/;

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeFileName(raw: string): string {
  const base = raw
    .replace(/[/\\]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .slice(0, 160);
  return base || 'release_bundle.zip';
}

export function generateSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  return cleaned.length >= 2 ? cleaned : `tool-${Date.now().toString(36)}`;
}

const optionalUrlSchema = z
  .string()
  .max(512)
  .refine((val) => isSafeHttpUrl(val), {
    message: 'URL must start with https:// or http://',
  })
  .optional()
  .or(z.literal(''));

export const listingSubmissionSchema = z.object({
  type: z.enum(['ai_tool', 'software', 'application', 'web_app', 'open_source']),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  shortDesc: z
    .string()
    .trim()
    .min(10, 'Short description must be at least 10 characters')
    .max(260),
  shortDescSi: z.string().trim().max(360).optional(),
  longDesc: z
    .string()
    .trim()
    .min(20, 'Detailed description must be at least 20 characters')
    .max(8000),
  longDescSi: z.string().trim().max(8000).optional(),
  categoryId: z.string().min(1, 'Category is required').max(64).regex(ID_REGEX),
  subcategoryId: z.string().max(64).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(10),
  platforms: z.array(z.string().trim().min(1).max(24)).min(1, 'Select at least one platform').max(8),
  pricingModel: z.enum([
    'completely_free',
    'open_source',
    'freeware',
    'freemium',
    'paid',
  ]),
  license: z.string().trim().max(60).optional(),
  officialUrl: optionalUrlSchema,
  githubUrl: optionalUrlSchema,
  docsUrl: optionalUrlSchema,
  demoUrl: optionalUrlSchema,
  downloadUrl: optionalUrlSchema,
  latestVersion: z.string().trim().max(32).optional(),
  fileSizeLabel: z.string().trim().max(32).optional(),
  checksumSha256: z
    .string()
    .trim()
    .refine((v) => !v || SHA256_REGEX.test(v), {
      message: 'SHA-256 checksum must be 64 hexadecimal characters',
    })
    .optional()
    .or(z.literal('')),
  systemRequirements: z.string().trim().max(1000).optional(),
  installInstructions: z.string().trim().max(2000).optional(),
  changelog: z.string().trim().max(3000).optional(),
  features: z.array(z.string().trim().min(1).max(160)).max(12).optional(),
  logoUrl: optionalUrlSchema,
  coverUrl: optionalUrlSchema,
  previewVideoUrl: optionalUrlSchema,
  previewGifUrl: optionalUrlSchema,
  screenshots: z.array(z.string().trim().max(512)).max(12).optional(),
  rightConfirmed: z.literal(true, {
    message: 'You must confirm you have the right to publish this listing',
  }),
});

export const releaseSchema = z.object({
  version: z.string().trim().min(1, 'Version is required').max(32),
  platform: z.string().trim().min(1, 'Platform is required').max(32),
  downloadMethod: z.enum(['hosted', 'github', 'external']),
  downloadUrl: optionalUrlSchema,
  notes: z.string().trim().max(3000).optional(),
  checksumSha256: z
    .string()
    .trim()
    .refine((v) => !v || SHA256_REGEX.test(v), {
      message: 'SHA-256 checksum must be 64 hex characters',
    })
    .optional()
    .or(z.literal('')),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(5, 'Review must be at least 5 characters').max(2000),
});

export const commentSchema = z.object({
  body: z.string().trim().min(2, 'Comment is too short').max(1500),
});

export const reportSchema = z.object({
  reason: z.string().trim().min(2, 'Select a reason').max(80),
  details: z.string().trim().max(1500).optional(),
});

export const ALLOWED_RELEASE_EXTENSIONS = [
  '.exe',
  '.msi',
  '.zip',
  '.apk',
  '.deb',
  '.rpm',
  '.appimage',
  '.tar.gz',
  '.dmg',
  '.pdf',
  '.md',
  '.txt',
] as const;

export function validateReleaseUploadFile(
  fileName: string,
  sizeBytes: number,
  maxUploadMb: number
): { valid: boolean; error?: string; safeName: string } {
  const safeName = sanitizeFileName(fileName);
  const lower = safeName.toLowerCase();
  const hasAllowedExt = ALLOWED_RELEASE_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      error: `Unsupported file type. Allowed: ${ALLOWED_RELEASE_EXTENSIONS.join(', ')}`,
      safeName,
    };
  }
  const maxBytes = maxUploadMb * 1024 * 1024;
  if (sizeBytes <= 0 || sizeBytes > maxBytes) {
    return {
      valid: false,
      error: `File size must be between 1 byte and ${maxUploadMb} MB.`,
      safeName,
    };
  }
  return { valid: true, safeName };
}
