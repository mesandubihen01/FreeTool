import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PlatformProvider, usePlatform } from './context/PlatformContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { OfflineBanner, PwaUpdateBanner, ToastContainer } from './components/PlatformUI.tsx';
import { SecretAdminModal } from './components/SecretAdminModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { DirectoryPage } from './pages/DirectoryPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { ListingDetailPage } from './pages/ListingDetailPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { SubmitListingPage } from './pages/SubmitListingPage.tsx';
import { UserDashboardPage } from './pages/UserDashboardPage.tsx';
import { DeveloperProfilePage } from './pages/DeveloperProfilePage.tsx';
import { CommunityPage } from './pages/CommunityPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import {
  ContactPage,
  DonationPage,
  InfoPage,
  MaintenancePage,
  NotFoundPage,
} from './pages/StaticPages.tsx';

function AppShell() {
  const { branding, isAdmin } = usePlatform();

  const showMaintenance = branding.maintenanceMode && !isAdmin;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#060B17] text-slate-900 dark:text-slate-100">
      <Navbar />
      <main className="flex-1">
        {showMaintenance ? (
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<MaintenancePage />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/explore"
              element={
                <DirectoryPage
                  headingEn="Explore All Tools & Software"
                  headingSi="සියලුම මෙවලම් සහ මෘදුකාංග ගවේෂණය කරන්න"
                  subheadingEn="Filter AI tools, desktop software, web apps, and open-source projects by license, OS, and rating."
                  subheadingSi="බලපත්‍ර, මෙහෙයුම් පද්ධති සහ ශ්‍රේණිගත කිරීම් අනුව පෙරහන් කරන්න."
                />
              }
            />
            <Route
              path="/ai-tools"
              element={
                <DirectoryPage
                  presetType="ai_tool"
                  headingEn="AI Tools Directory"
                  headingSi="AI මෙවලම් නාමාවලිය"
                  subheadingEn="Local LLM clients, image upscalers, coding copilots, and automation workflows."
                  subheadingSi="දේශීය LLM, රූප සැකසුම් සහ කේත සහායක AI මෙවලම්."
                />
              }
            />
            <Route
              path="/software"
              element={
                <DirectoryPage
                  presetType="software"
                  headingEn="Software Directory"
                  headingSi="මෘදුකාංග නාමාවලිය"
                  subheadingEn="Desktop utilities and native packages for Windows, macOS, and Linux."
                  subheadingSi="Windows, macOS සහ Linux සඳහා පරිගණක මෘදුකාංග."
                />
              }
            />
            <Route
              path="/apps"
              element={
                <DirectoryPage
                  presetType="application"
                  headingEn="Applications Directory"
                  headingSi="යෙදුම් නාමාවලිය"
                  subheadingEn="Cross-platform mobile and desktop applications with verified release notes."
                  subheadingSi="ජංගම සහ පරිගණක යෙදුම්."
                />
              }
            />
            <Route
              path="/web-apps"
              element={
                <DirectoryPage
                  presetType="web_app"
                  headingEn="Web Apps Directory"
                  headingSi="වෙබ් යෙදුම් නාමාවලිය"
                  subheadingEn="Browser-based developer utilities and isolated external web applications."
                  subheadingSi="බ්‍රව්සරය මත ක්‍රියාත්මක වන වෙබ් යෙදුම්."
                />
              }
            />
            <Route
              path="/open-source"
              element={
                <DirectoryPage
                  presetType="open_source"
                  headingEn="Open-Source Projects"
                  headingSi="විවෘත මූලාශ්‍ර ව්‍යාපෘති"
                  subheadingEn="Transparent community repositories licensed under MIT, Apache-2.0, and GPL."
                  subheadingSi="විවෘත මූලාශ්‍ර බලපත්‍ර යටතේ පවතින ප්‍රජා ව්‍යාපෘති."
                />
              }
            />
            <Route
              path="/trending"
              element={
                <DirectoryPage
                  presetSort="trending"
                  headingEn="Trending Tools"
                  headingSi="ප්‍රවණතා මෙවලම්"
                  subheadingEn="Top rising software and AI tools this week."
                  subheadingSi="මෙම සතියේ ජනප්‍රියම මෙවලම්."
                />
              }
            />
            <Route
              path="/latest"
              element={
                <DirectoryPage
                  presetSort="latest"
                  headingEn="Latest Releases"
                  headingSi="නවතම නිකුතු"
                  subheadingEn="Recently published tools, projects, and software builds."
                  subheadingSi="මෑතකදී එක් කළ නවතම මෘදුකාංග සහ මෙවලම්."
                />
              }
            />
            <Route
              path="/featured"
              element={
                <DirectoryPage
                  presetFeatured
                  headingEn="Featured Tools"
                  headingSi="විශේෂිත මෙවලම්"
                  subheadingEn="Editorial selections highlighting reliable engineering and documentation."
                  subheadingSi="තෝරාගත් විශේෂිත මෙවලම්."
                />
              }
            />
            <Route
              path="/sponsored"
              element={
                <DirectoryPage
                  presetSponsored
                  headingEn="Sponsored Placements"
                  headingSi="අනුග්‍රාහක ලැයිස්තු"
                  subheadingEn="Clearly labelled sponsored partner tools and services."
                  subheadingSi="පැහැදිලිව ලේබල් කළ අනුග්‍රාහක මෙවලම්."
                />
              }
            />
            <Route
              path="/popular"
              element={
                <DirectoryPage
                  presetSort="most_downloaded"
                  headingEn="Popular Downloads"
                  headingSi="ජනප්‍රිය බාගැනීම්"
                  subheadingEn="Most downloaded utilities and open-source binaries on FREETOOL."
                  subheadingSi="වැඩිම වාර ගණනක් බාගත කළ මෘදුකාංග."
                />
              }
            />
            <Route
              path="/search"
              element={
                <DirectoryPage
                  headingEn="Global Search Results"
                  headingSi="ගෝලීය සෙවුම් ප්‍රතිඵල"
                  subheadingEn="Search across AI tools, software, web apps, categories, and developers."
                  subheadingSi="AI මෙවලම්, මෘදුකාංග සහ සංවර්ධකයින් සොයන්න."
                />
              }
            />

            <Route path="/categories" element={<CategoriesPage />} />
            <Route
              path="/categories/:slug"
              element={
                <DirectoryPage
                  headingEn="Category Directory"
                  headingSi="ප්‍රවර්ග නාමාවලිය"
                  subheadingEn="Filtered tools and projects in this category."
                  subheadingSi="මෙම ප්‍රවර්ගයට අදාළ මෙවලම්."
                />
              }
            />

            <Route path="/tool/:slug" element={<ListingDetailPage />} />
            <Route path="/software/:slug" element={<ListingDetailPage />} />
            <Route path="/project/:slug" element={<ListingDetailPage />} />
            <Route path="/u/:username" element={<DeveloperProfilePage />} />
            <Route path="/community" element={<CommunityPage />} />

            <Route path="/submit" element={<SubmitListingPage defaultType="ai_tool" />} />
            <Route path="/publish-project" element={<SubmitListingPage defaultType="open_source" />} />
            <Route path="/upload-software" element={<SubmitListingPage defaultType="software" />} />
            <Route path="/launch-webapp" element={<SubmitListingPage defaultType="web_app" />} />

            <Route path="/auth" element={<AuthPage />} />
            <Route path="/dashboard" element={<UserDashboardPage />} />
            <Route path="/developer" element={<UserDashboardPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />

            <Route path="/donate" element={<DonationPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route
              path="/about"
              element={
                <InfoPage
                  title="About FREETOOL"
                  summary="An independent, bilingual discovery directory for AI tools, desktop software, web apps, and open-source projects."
                  sections={[
                    {
                      heading: 'Our Mission',
                      body: 'FREETOOL brings together transparent software discovery, reproducible SHA-256 release verification, and bilingual English/Sinhala access without forcing users into paywalls.',
                    },
                    {
                      heading: 'Honest Pricing & Attribution',
                      body: 'Every listing explicitly labels whether it is Completely Free, Open Source, Freeware, Freemium, or Paid, and sponsored placements are clearly marked.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/help"
              element={
                <InfoPage
                  title="Help Centre & FAQ"
                  summary="Guidance on submitting tools, verifying release hashes, and using your developer dashboard."
                  sections={[
                    {
                      heading: 'How are uploaded files handled?',
                      body: 'Direct package uploads are routed to an isolated quarantine bucket and cannot be downloaded until automated scanning or moderator review completes.',
                    },
                    {
                      heading: 'Why are third-party web apps opened externally?',
                      body: 'To protect FREETOOL accounts and tokens, third-party web applications are never executed inside the main FREETOOL origin.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/faq"
              element={
                <InfoPage
                  title="Frequently Asked Questions"
                  summary="Common questions from users, software maintainers, and contributors."
                  sections={[
                    {
                      heading: 'Is FREETOOL free to use?',
                      body: 'Yes. Browsing, searching, downloading public listings, and publishing eligible tools are free.',
                    },
                    {
                      heading: 'How do I verify a download?',
                      body: 'Compare the SHA-256 checksum published on the listing release table against your local file hash before running any installer.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/guidelines"
              element={
                <InfoPage
                  title="Community Guidelines"
                  summary="Standards for respectful reviews, accurate metadata, and responsible cybersecurity listings."
                  sections={[
                    {
                      heading: 'Authentic Listings Only',
                      body: 'Submit only software or projects you built or have explicit license rights to distribute. Do not mislabel paid products as free.',
                    },
                    {
                      heading: 'Defensive Cybersecurity Policy',
                      body: 'Cybersecurity listings are restricted strictly to defensive auditing, educational labs, and legitimate administrative utilities.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/privacy"
              element={
                <InfoPage
                  title="Privacy Policy"
                  summary="How FREETOOL protects user account data and isolates private records."
                  sections={[
                    {
                      heading: 'PII Isolation',
                      body: 'Account email addresses and private preferences are stored in access-controlled user records and are never exposed on public developer profiles.',
                    },
                    {
                      heading: 'Minimal Analytics',
                      body: 'FREETOOL tracks aggregated listing views and download counts without selling personal downloader data.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/terms"
              element={
                <InfoPage
                  title="Terms of Service"
                  summary="Terms governing use of the FREETOOL platform and contributor submissions."
                  sections={[
                    {
                      heading: 'Contributor Responsibility',
                      body: 'Submitters confirm they hold distribution rights and accurate licensing information for all published materials.',
                    },
                    {
                      heading: 'Third-Party Software Disclaimer',
                      body: 'External links and third-party software are maintained by their respective authors. FREETOOL does not guarantee external software.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/copyright"
              element={
                <InfoPage
                  title="Copyright & Takedown Policy"
                  summary="Process for reporting unauthorized distribution or DMCA copyright concerns."
                  sections={[
                    {
                      heading: 'Submitting a Takedown Notice',
                      body: 'Use the Report button on any listing or submit a Copyright inquiry through our Contact page with proof of ownership and the affected listing URL.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/security"
              element={
                <InfoPage
                  title="Security & File Upload Policy"
                  summary="Responsible vulnerability reporting and quarantine-first release handling."
                  sections={[
                    {
                      heading: 'Quarantine & Scanning Limitations',
                      body: 'Security scans reduce risk but cannot guarantee that any binary is completely safe. Quarantined files remain blocked until reviewed.',
                    },
                    {
                      heading: 'Reporting Vulnerabilities',
                      body: 'Report suspected malware immediately using the listing Report modal or the Security contact category.',
                    },
                  ]}
                />
              }
            />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </main>
      <Footer />
      <SecretAdminModal />
      <ToastContainer />
      <OfflineBanner />
      <PwaUpdateBanner />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <PlatformProvider>
            <AppShell />
          </PlatformProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  );
}
