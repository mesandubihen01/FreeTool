# Administrator & Customization Studio Guide

## Accessing the Admin Dashboard

1. Sign in via `/auth` with the bootstrapped super-admin email `mesandub@gmail.com` (or an assigned `admin`/`moderator` account).
2. Navigate to `/admin` (also linked from the user menu and footer).

## Available Admin Tabs

- **Overview**: View catalog counts, pending moderation reports, quarantined file counts, and audit log volume. If Firestore collections are empty, click **Seed Default Categories & Listings** to populate the starter dataset into Firestore.
- **Listings**: Approve/publish, hide, reject, toggle **Featured** or **Sponsored** flags, and delete listings. Every moderation change appends an immutable record to `/auditLogs`.
- **Quarantine & Files**: Review uploaded software binaries, inspect SHA-256 checksums and automated scan details, and approve (`manual_approved` / `clean`) or flag (`flagged`) releases.
- **Reports**: Triage user-submitted abuse, malware, and copyright takedown reports (`reviewing`, `resolved`, `dismissed`).
- **Categories**: Create, edit bilingual (`nameEn`, `nameSi`), reorder, toggle visibility, or remove catalog categories.
- **Users & Roles**: Suspend/ban abusive accounts or assign/revoke `moderator` and `admin` roles (role mutation restricted to bootstrapped owner).
- **Customization Studio**:
  - **Branding**: Edit site name, tagline (EN/SI), hero copy (EN/SI), support email, maintenance mode, submission/registration toggles, and max upload limit (MB).
  - **Theme**: Customize primary/accent hex colors, default theme mode (`light` / `dark` / `system`), card density (`comfortable` / `compact`), and rounded style.
  - **Homepage Sections**: Enable/disable and reorder homepage blocks (Hero, Categories, Featured, Trending, Latest, Open Source, Community, Donation, Footer CTA).
  - **Navigation & SEO**: Edit header/footer navigation links and global SEO title, meta description, keywords, and search-engine indexing toggle.
  - **Donations**: Configure donation message, Stripe/PayPal/Buy Me a Coffee links, and bank transfer note. Disabled until explicitly enabled and populated by the administrator.
- **Ads & Announcements**: Manage sponsored `AdSlot` banners (`hero_banner`, `directory_inline`, `sidebar`, `footer`) and sitewide announcement banners.
- **Audit Logs**: Read-only timeline of all administrative and moderation actions.
