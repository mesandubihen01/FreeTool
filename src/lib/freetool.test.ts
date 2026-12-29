import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSlug,
  isSafeHttpUrl,
  listingSubmissionSchema,
  sanitizeFileName,
  validateReleaseUploadFile,
} from './validation.ts';
import {
  getScanStatusLabel,
  isReleaseDownloadable,
  screenSubmissionContent,
} from './security.ts';
import { defaultSearchAdapter } from './search.ts';
import { registerConsecutiveClick } from './adminClickGate.ts';
import { INITIAL_LISTINGS } from '../data/seedCatalog.ts';
import {
  clearAdminLockouts,
  verifyAdminEntryAttempt,
  verifyAdminGateToken,
} from '../../server/adminGate.ts';
import {
  collectUniqueScreenshots,
  detectMediaKind,
  isValidMediaSource,
  moveScreenshotItem,
  stepGalleryIndex,
} from './media.ts';
import { buildSearchSuggestions } from './searchSuggest.ts';
import type { Category, Listing } from '../types/index.ts';

test('URL safety blocks javascript: and data: XSS schemes', () => {
  assert.equal(isSafeHttpUrl('https://freetool.example.com'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('Filename sanitization strips traversal segments', () => {
  assert.equal(sanitizeFileName('../../etc/passwd'), 'etcpasswd');
  assert.equal(sanitizeFileName('my app v1.0.zip'), 'my_app_v1.0.zip');
  assert.equal(generateSlug('AI Code Assistant 2027!'), 'ai-code-assistant-2027');
});

test('Release upload validation enforces extension allowlist and upload limit', () => {
  const validZip = validateReleaseUploadFile('app-v1.0.zip', 1024 * 1024, 100);
  assert.equal(validZip.valid, true);

  const invalidHtml = validateReleaseUploadFile('payload.html', 1024, 100);
  assert.equal(invalidHtml.valid, false);

  const oversized = validateReleaseUploadFile('installer.exe', 120 * 1024 * 1024, 100);
  assert.equal(oversized.valid, false);
});

test('Listing schema requires rightConfirmed === true and valid pricingModel', () => {
  const badResult = listingSubmissionSchema.safeParse({
    type: 'ai_tool',
    name: 'Test Tool',
    shortDesc: 'A helpful developer utility for testing.',
    longDesc: 'Detailed technical description exceeding twenty characters.',
    categoryId: 'ai-coding',
    tags: ['cli'],
    platforms: ['Web'],
    pricingModel: 'completely_free',
    rightConfirmed: false,
  });
  assert.equal(badResult.success, false);

  const goodResult = listingSubmissionSchema.safeParse({
    type: 'ai_tool',
    name: 'Test Tool',
    shortDesc: 'A helpful developer utility for testing.',
    longDesc: 'Detailed technical description exceeding twenty characters.',
    categoryId: 'ai-coding',
    tags: ['cli'],
    platforms: ['Web'],
    pricingModel: 'completely_free',
    rightConfirmed: true,
  });
  assert.equal(goodResult.success, true);
});

test('Quarantined hosted files cannot be downloaded', () => {
  assert.equal(isReleaseDownloadable('quarantined', 'hosted'), false);
  assert.equal(isReleaseDownloadable('manual_review', 'hosted'), false);
  assert.equal(isReleaseDownloadable('flagged', 'hosted'), false);
  assert.equal(isReleaseDownloadable('clean', 'hosted'), true);
  assert.equal(isReleaseDownloadable('manual_approved', 'hosted'), true);
  assert.equal(getScanStatusLabel('quarantined').disclaimerRequired, true);
});

test('Submission screening flags disallowed malware keywords and shorteners', () => {
  const clean = screenSubmissionContent({
    name: 'NetGuard Monitor',
    shortDesc: 'Open-source network traffic analyzer for administrators.',
    longDesc: 'Inspect local firewall logs and verify TLS certificate chains safely.',
    urls: ['https://github.com/example/netguard'],
  });
  assert.equal(clean.flagged, false);

  const suspicious = screenSubmissionContent({
    name: 'Auto Stealer',
    shortDesc: 'Easy credential stealer utility',
    longDesc: 'Download from http://bit.ly/badlink right now.',
    urls: ['http://bit.ly/badlink'],
  });
  assert.equal(suspicious.flagged, true);
  assert.ok(suspicious.reasons.length >= 2);
});

test('Search adapter filters by pricing, platform, query, and sorts properly', () => {
  const sample: Listing[] = [
    {
      id: '1',
      slug: 'alpha-ai',
      type: 'ai_tool',
      name: 'Alpha AI Writer',
      shortDesc: 'Draft technical documentation faster.',
      longDesc: 'Full documentation assistant for engineers.',
      categoryId: 'ai-chatbots',
      tags: ['writing', 'docs'],
      platforms: ['Web', 'macOS'],
      pricingModel: 'freemium',
      ownerId: 'u1',
      status: 'published',
      viewCount: 500,
      downloadCount: 120,
      ratingAvg: 4.5,
      ratingCount: 10,
      favoriteCount: 20,
      likeCount: 15,
      rightConfirmed: true,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      id: '2',
      slug: 'beta-term',
      type: 'open_source',
      name: 'Beta Terminal',
      shortDesc: 'GPU-accelerated open source terminal.',
      longDesc: 'Fast cross-platform terminal written in Rust.',
      categoryId: 'programming-dev',
      tags: ['rust', 'terminal'],
      platforms: ['Linux', 'Windows'],
      pricingModel: 'open_source',
      ownerId: 'u2',
      status: 'published',
      viewCount: 900,
      downloadCount: 640,
      ratingAvg: 4.9,
      ratingCount: 40,
      favoriteCount: 80,
      likeCount: 70,
      rightConfirmed: true,
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
    {
      id: '3',
      slug: 'hidden-draft',
      type: 'software',
      name: 'Hidden Tool',
      shortDesc: 'Should not appear in public search.',
      longDesc: 'Hidden moderation state.',
      categoryId: 'windows-software',
      tags: ['draft'],
      platforms: ['Windows'],
      pricingModel: 'completely_free',
      ownerId: 'u3',
      status: 'hidden',
      viewCount: 10,
      downloadCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      favoriteCount: 0,
      likeCount: 0,
      rightConfirmed: true,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];

  const publicOnly = defaultSearchAdapter.search(sample, {});
  assert.equal(publicOnly.total, 2);

  const linuxSearch = defaultSearchAdapter.search(sample, {
    platform: 'Linux',
    pricingModel: 'open_source',
    query: 'rust',
  });
  assert.equal(linuxSearch.total, 1);
  assert.equal(linuxSearch.items[0].slug, 'beta-term');
});

test('Seed catalog contains zero demo application listings and zero fake engagement metrics', () => {
  const apps = INITIAL_LISTINGS.filter((item) => item.type === 'application');
  assert.equal(apps.length, 0);

  for (const item of INITIAL_LISTINGS) {
    assert.equal(item.viewCount, 0);
    assert.equal(item.downloadCount, 0);
    assert.equal(item.ratingAvg, 0);
    assert.equal(item.ratingCount, 0);
    assert.equal(item.favoriteCount, 0);
    assert.equal(item.likeCount, 0);
  }
});

test('Consecutive click gate triggers strictly on 5 clicks inside the 3s window', () => {
  let state = { timestamps: [] as number[] };
  for (let i = 0; i < 4; i++) {
    const res = registerConsecutiveClick(state, 1000 + i * 250);
    assert.equal(res.triggered, false);
    state = res.nextState;
  }

  // 5th click inside window triggers and clears buffer
  const fifth = registerConsecutiveClick(state, 2100);
  assert.equal(fifth.triggered, true);
  assert.equal(fifth.nextState.timestamps.length, 0);

  // Stale clicks outside 3s window drop off cleanly
  const staleRes = registerConsecutiveClick({ timestamps: [1000, 1200, 1400, 1600] }, 6000);
  assert.equal(staleRes.triggered, false);
  assert.deepEqual(staleRes.nextState.timestamps, [6000]);
});

test('Admin entry gate validates 4-digit owner code, issues verifiable token, and locks out after 5 wrong attempts', () => {
  clearAdminLockouts();

  const nonNumeric = verifyAdminEntryAttempt('10.0.0.1', 'abcd', 10_000);
  assert.equal(nonNumeric.verified, false);
  assert.equal(nonNumeric.locked, false);

  const ok = verifyAdminEntryAttempt('10.0.0.1', '2011', 10_000);
  assert.equal(ok.verified, true);
  assert.ok(ok.gateToken);
  assert.equal(verifyAdminGateToken(ok.gateToken), true);

  for (let i = 1; i <= 4; i++) {
    const fail = verifyAdminEntryAttempt('10.0.0.2', '9999', 20_000 + i * 100);
    assert.equal(fail.verified, false);
    assert.equal(fail.locked, false);
    assert.equal(fail.remainingAttempts, 5 - i);
  }

  const fifthFail = verifyAdminEntryAttempt('10.0.0.2', '9999', 20_500);
  assert.equal(fifthFail.verified, false);
  assert.equal(fifthFail.locked, true);

  // Even the valid code is blocked while locked out
  const duringLockout = verifyAdminEntryAttempt('10.0.0.2', '2011', 21_000);
  assert.equal(duringLockout.verified, false);
  assert.equal(duringLockout.locked, true);

  clearAdminLockouts();
});

test('Media helpers validate safe URLs, detect types, reorder screenshots, and wrap gallery index', () => {
  assert.equal(isValidMediaSource('https://cdn.example.com/screen.webp'), true);
  assert.equal(isValidMediaSource('/assets/aistudio/image_dfcc9604.png'), true);
  assert.equal(isValidMediaSource('/assets/../secret.png'), false);
  assert.equal(isValidMediaSource('javascript:alert(1)'), false);

  assert.equal(detectMediaKind('https://cdn.example.com/demo.mp4?v=1'), 'video');
  assert.equal(detectMediaKind('https://cdn.example.com/preview.gif'), 'image');
  assert.equal(detectMediaKind('https://images.example.com/dynamic'), 'image');
  assert.equal(detectMediaKind(''), 'unknown');

  const initial = ['a.png', 'b.png', 'c.png'];
  assert.deepEqual(moveScreenshotItem(initial, 0, 'down'), ['b.png', 'a.png', 'c.png']);
  assert.deepEqual(moveScreenshotItem(initial, 2, 'up'), ['a.png', 'c.png', 'b.png']);
  assert.deepEqual(moveScreenshotItem(initial, 0, 'up'), initial);

  assert.equal(stepGalleryIndex(0, 4, -1), 3);
  assert.equal(stepGalleryIndex(3, 4, 1), 0);
  assert.equal(stepGalleryIndex(1, 0, 1), 0);

  const unique = collectUniqueScreenshots(
    ['https://cdn.example.com/1.png', 'https://cdn.example.com/1.png', 'javascript:evil()', 'https://cdn.example.com/2.png'],
    'https://cdn.example.com/cover.png'
  );
  assert.deepEqual(unique, ['https://cdn.example.com/1.png', 'https://cdn.example.com/2.png']);

  const withFallback = collectUniqueScreenshots([], '/assets/aistudio/image_dfcc9604.png');
  assert.deepEqual(withFallback, ['/assets/aistudio/image_dfcc9604.png']);
});

test('Smart search suggestions rank prefix tool matches first and exclude hidden/disabled records', () => {
  const listings: Listing[] = [
    {
      id: 'l1',
      slug: 'localpilot-studio',
      type: 'ai_tool',
      name: 'LocalPilot Studio',
      shortDesc: 'Offline AI code studio',
      longDesc: 'Offline AI workspace',
      categoryId: 'ai-coding',
      tags: ['local', 'ai'],
      platforms: ['macOS', 'Linux'],
      pricingModel: 'open_source',
      ownerId: 'u1',
      status: 'published',
      viewCount: 0,
      downloadCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      favoriteCount: 0,
      likeCount: 0,
      rightConfirmed: true,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 'l2',
      slug: 'hidden-pilot',
      type: 'ai_tool',
      name: 'LocalPilot Secret',
      shortDesc: 'Hidden draft',
      longDesc: 'Should never show up',
      categoryId: 'ai-coding',
      tags: ['local'],
      platforms: ['Web'],
      pricingModel: 'completely_free',
      ownerId: 'u2',
      status: 'hidden',
      viewCount: 0,
      downloadCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      favoriteCount: 0,
      likeCount: 0,
      rightConfirmed: true,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
  ];

  const categories: Category[] = [
    {
      id: 'ai-coding',
      slug: 'ai-coding',
      nameEn: 'AI Coding Assistants',
      nameSi: 'AI කේත සහායක',
      descriptionEn: 'Coding helpers',
      descriptionSi: 'කේත සහාය',
      iconName: 'Code',
      order: 1,
      enabled: true,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
    {
      id: 'disabled-cat',
      slug: 'local-disabled',
      nameEn: 'Local Disabled',
      nameSi: 'අක්‍රිය',
      descriptionEn: 'Disabled',
      descriptionSi: 'අක්‍රිය',
      iconName: 'Box',
      order: 2,
      enabled: false,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z',
    },
  ];

  const suggestions = buildSearchSuggestions('local', listings, categories, 'en');
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].kind, 'tool');
  assert.equal(suggestions[0].to, '/tool/localpilot-studio');

  const catSuggestions = buildSearchSuggestions('coding', listings, categories, 'en');
  assert.ok(catSuggestions.some((s) => s.kind === 'category' && s.to === '/categories/ai-coding'));
  assert.equal(catSuggestions.some((s) => s.id === 'disabled-cat'), false);
});

