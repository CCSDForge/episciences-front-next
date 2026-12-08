# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Types of changes

- **Added** for new features.
- **Changed** for changes in existing functionality.
- **Deprecated** for soon-to-be removed features.
- **Removed** for now removed features.
- **Fixed** for bug fixes.
- **Security** for vulnerabilities.

Usually the right type is clear. Three of them cause the most questions:

- **Fixed**: the behavior was wrong, and is now correct.
- **Changed**: the behavior worked as intended, and now works differently.
- **Security**: the change addresses a vulnerability. It could fit under Fixed or Changed, but its urgency and audience are different.

## [Unreleased]

## [v1.3.0] - 2026-12-08

### Added

- **Journal Management CLI**: Added an interactive and flag-driven CLI command (`npm run add-journal`, `scripts/add-journal.mjs`) to create new journals and convert preproduction journals to production, including Episciences API validation, WCAG 2.2 AA color selection from the Episciences palette, default logo fallback, and safety checks against file system race conditions and accidental overwrites (PR #151).
- **New Preprod Journals Configuration**: Added generated configurations and language definitions for `asatd-preprod`, `jethro-preprod`, `jgts-preprod`, `milieu-preprod`, `receptions-preprod`, `scientae-preprod`, `short-notes-preprod`, and `template-preprod`.
- **Footer Platform Links**: Added localized *Episciences Insights* and *Status* links (en/fr/es) to both server and client footers.
- **API License Name Fallback**: Displayed the license name returned by the API on article pages when no translated label exists, restricting the fallback to license entries matching the selected URL (PR #156).

### Changed

- **Logging Noise & Context**: Added `referer` and `userAgent` metadata to cross-journal access warning logs on article `download` and `preview` routes (keeping SSR/ISR routes header-free), and demoted expected unsupported Nakala file skip logs from `warn` to `debug` (PR #162).
- **CI Test Execution & Coverage Thresholds**: Removed the redundant test run step in CI so the suite runs once with coverage, re-enabled Vitest coverage thresholds, and restricted workflow push triggers to `main` and `preprod` to avoid duplicate runs on feature branches with open PRs (PR #153).

### Removed

- **Boards Total Members Count**: Removed the total members count from the `/boards` page header along with its associated prop, styles, and unused translation keys (en/fr/es).

### Fixed

- **Article Document Type Labels**: Added translated labels (en/fr/es) for the `conferenceproceeding` document type and fell back to the `"other"` label for unknown article types across server, client, and card views instead of rendering raw i18n keys or empty badges (PR #161).
- **MSC Classification Spacing**: Removed extra spacing between MSC 2020 classification items on article detail pages (PR #156).
- **Accessibility Contact Email**: Updated the accessibility contact email address to `a11y@episciences.org` in English, French, and Spanish accessibility pages (PR #163, Refs `CCSDForge/episciences#1562`).
- **Footer Publishing Policy Link Placement**: Moved the *Publishing policy* link from the Episciences section to the journal section (between *Contact* and *Credits*) in both server and client footers (PR #164).

### Security

- **Dev Dependencies Vulnerability Remediation**: Upgraded `happy-dom` (`20.9.0` -> `21.0.4`), `vitest`/`@vitest/*` (`4.1.11` -> `4.1.12`), `vite` (`8.2.2` -> `8.3.8`), and `undici` (`7.30.0` -> `7.30.2` via `jsdom`) to resolve Dependabot security alerts (PR #152).
- **Dependency Audit Remediation**: Upgraded `i18next` (`23.16.8` -> `26.7.2`) and updated transitive dependencies (`brace-expansion`, `cross-spawn`, `minimatch`, `ws`, `zod`, `typescript-eslint`, `semver`) to resolve `npm audit` vulnerabilities.

## [v1.2.7] - 2026-11-05

### Added

- **New Journals Configuration**: Added configurations and language definitions for new journals and preprod instances (`dimas-preprod`, `eid`, `eid-preprod`, `int-math-preprod`, `raspa`, `raspa-preprod`).

### Changed

- **Journal MSS Accepted Languages**: Updated accepted languages for `mss` to English and French.

### Fixed

- **Boards Sidebar Navigation & Accessibility**: Clicking a board sidebar entry now automatically expands the corresponding section, scrolls smoothly to its anchor with proper header offset, keeps the section open on subsequent clicks, and respects the user's `prefers-reduced-motion` setting (Fixes #30, PR #144).
- **Former Board Members Labels**: Updated translation of former committee members across English ("Former board members"), French ("Anciens/anciennes membres du comité"), and Spanish ("Antiguos miembros del comité") (Fixes #30, PR #144).
- **Next.js Dependency Update**: Upgraded `next` from `16.3.8` to `16.4.5` (PR #149).

## [v1.2.6] - 2026-10-07

### Fixed

- **Journal 404 Page Layout**: Render `<main>` wrapper so the journal 404 page properly clears the fixed header offset (PR #143).

## [v1.2.5] - 2026-10-06

### Added

- **Journal MSCS**: Added `mscs` to generated journal and language configurations.
- **GitHub Issue Forms**: Added structured issue templates for bug reports, feature requests, and documentation improvements with improved UX and validation.
- **Public URLs Documentation**: Added specification and route documentation in `docs/PUBLIC_URLS.md`.

### Fixed

- **Statistics Journal-Specific Configuration & Empty Sections**: Applied per-journal configuration (`external-assets/.env.local.<journal>`) to the statistics page by passing public journal settings to `StatisticsClient` and `PieChart` (honoring custom `RENDER`/`ORDER` flags and chart colors), and hid sections when all contained blocks are disabled (PR #141).
- **Next.js Dependency Update**: Upgraded `next` from `16.3.4` to `16.3.8` (PR #139).

### Security

- **Dependency Vulnerability Remediation**: Resolved security vulnerabilities across `sharp`, `source-map-js`, `brace-expansion`, and `postcss-selector-parser` via `npm audit fix` (PR #142).

### Removed

- **Unused Tracking Pixel**: Removed unused `public/tracking-pixel.gif`.

## [v1.2.4] - 2026-09-29

### Fixed

- **Header Journal Titles Wrapping**: Wrapped long journal titles and subtitles using a fluid font size with balanced wrapping (clamped to 3 lines on desktop, 2 on mobile) and allowed up to two lines in the reduced header instead of truncating them with ellipsis, while keeping the header height fixed.

## [v1.2.3] - 2026-09-29

### Fixed

- **Journal Images in Markdown Pages**: Images referenced by root-relative paths (e.g. `/arima/resources/logo.jpg`) failed with "The requested resource isn't a valid image" in production, because nginx serves them while the `next/image` optimizer fetched them from the Next server itself. They are now resolved to the absolute journal URL and optimized as any other image. The journal code is read from the `/<journal>/resources/` path, then from `NEXT_PUBLIC_JOURNAL_RVCODE`, then from the store.
- **For Authors Card Images**: Images inside the numbered cards of the For Authors page were rendered as plain `<img>` tags and bypassed optimization. Extracted a shared `MarkdownImage` component used by `MarkdownPageWithSidebar` and `ForAuthorsClient`.

## [v1.2.2] - 2026-09-29

### Fixed

- **Editorial Board Member Roles Ordering & Deduplication**: Sorted board member roles in canonical order (member roles by priority, followed by board types, then unknown roles) regardless of the order returned by the upstream API. Roles are also deduplicated and protected against inherited `Object.prototype` keys using `Object.hasOwn` in role lookups and ranking (Fixes #104, PR #105).

### Security

- **Undici Denial of Service Patch**: Upgraded `undici` to `7.30.0` to resolve moderate vulnerability [GHSA-3wwx-pv8p-q78v](https://github.com/advisories/GHSA-3wwx-pv8p-q78v) (DoS via unhandled error in WebSocket permessage-deflate decompression).

## [v1.2.1] - 2026-09-23

### Added

- **Process-Wide Concurrency Limiter**: Added `createConcurrencyLimiter` utility (`src/utils/concurrency.ts`) to cap concurrent asynchronous tasks (set to 24 parallel requests), shared across section and search article enrichment calls to prevent socket exhaustion during large concurrent renders.
- **MathJax Readiness Provider**: Added `MathJaxProvider` / `MathJaxReadyProvider` with `MathJaxReadyContext` to subscribe once to the MathJax CDN initialization promise and expose readiness state to components via React 19's `use()`.

### Changed

- **Prettier Exclusion for Generated Journal Configs**: Excluded `journals-generated.ts` and `journals-languages-generated.ts` from Prettier formatting via `.prettierignore` to eliminate recurrent formatting-only diffs produced on build/dev runs.
- **Accepted Articles Card Subcomponent**: Extracted `ArticlesAcceptedCards` from `ArticlesAcceptedClient` to eliminate nested ternary operators and streamline card list rendering.

### Fixed

- **Section Article Fetching Concurrency & Resilience**: Capped parallel requests in `fetchSectionArticles` to 24 concurrent requests with per-article failure isolation via `safeFetchData`, logging warnings and dropping failed items instead of rejecting `Promise.all` and crashing pages for large sections (e.g. 1000+ papers).
- **MathJax Unmount Race Condition & Typesetting Errors**: Prevented unhandled `"Typesetting failed: Cannot read properties of null"` errors caused by elements unmounting while the MathJax CDN script was still loading. BetterMathJax mounting is now deferred until MathJax has fully started up, and re-typesetting occurs only when non-dynamic children change.
- **Flash of Empty State on Accepted Articles**: Moved article enrichment directly inside the RTK Query `queryFn` (`fetchArticles`), ensuring the cache only exposes fully-enriched articles (with titles) and keeping `isFetching` true until completion. Prevented false "no accepted articles" message and loader flickering on `/articles-accepted` by skipping redundant client fetches when server data is already hydrated.
- **Section Articles Return Type**: Fixed return type of `fetchSectionArticles` to `Promise<IArticle[]>`, removing unsafe type assertions and redundant null filters.

### Removed

- **Obsolete MathJax Hook and Container**: Removed unused `useMathjaxRefresh` hook and legacy `ProviderContainer` component.

## [v1.2.0] - 2026-09-23

### Added

- **Pagination and Filtering for Sections and Volumes**: Paginated article lists client-side on section and volume detail pages (20 articles per page, `?page=` in URL) with Suspense fallback prerendering. Added document type and publication year filter facets (desktop sidebar and mobile modal, active filter tags, "clear all") for sections via the new `useArticleFilters` hook.
- **Accessible Committee Members with ORCID Links**: Added shared `CommitteeMembers` component rendering accessible ORCID links per member (visible focus indicators, 24px touch targets, explicit accessible name with external window indication) across section details, volume details, and volume list cards.
- **Crawler-Friendly Pagination Links**: Updated `Pagination` component to accept an optional `hrefBuilder` callback, rendering pagination controls as genuine `<a href>` links that crawlers can follow and users can open in new tabs, while retaining SPA client navigation via `onPageChange`.
- **CI TypeScript Validation**: Added a `typecheck` npm script (`tsc --noEmit`) and configured a dedicated GitHub Actions CI workflow step to validate TypeScript types automatically.

### Changed

- **Composable Filter Facets Architecture**: Extracted `FilterChoiceList` component shared between sidebar and mobile modals. Converted `ArticlesSidebar` into a composable container (`ArticlesSidebarTypes`, `ArticlesSidebarYears`), unified filter callback propagation with `applySelection`, and added explicit `aria-label` attributes to filter checkboxes.
- **Shared Helpers and Server-Side Section Sorting**: Centralized `ARTICLES_PER_PAGE` in `src/utils/pagination.ts` and set operations (`toggleInSet`, `removeFromSet`) in `src/utils/set.ts`. Pre-sorted section articles newest-first server-side once instead of on every client mount. Consolidated `ISectionCommitteeMember` and `IVolumeCommitteeMember` into a single `ICommitteeMember` interface.
- **Proxy Rate-Limit Recalibration & Circuit Breaker**: Raised internal CORS proxy rate limit from 60 to 600 req/min to safely support client-side article enrichment fanning out (~20 requests per page load), and added `Retry-After` HTTP headers on 429 status responses.
- **Harmonized Section and Volume Presentation**: Standardized typography and layout for descriptions and committees across sections and volumes. Added localized strings for `common.pagination.pageLoaded` and new UI elements across English, French, and Spanish.

### Fixed

- **Article List Page, Year, and Count Handling**: Tightened `?page=` URL parameter parsing to reject non-decimal values (e.g. `2abc` or `-2` falling back to page 1), enforced 4-digit requirement for publication year extraction, ensured section filter updates preserve non-page query parameters, and excluded failed article fetches from volume article counts.
- **Section Filter History and Tag Removal**: Replaced browser history state instead of pushing duplicate history entries when filters change, updated sidebar and mobile counts to reflect active filter results, and corrected filter tag removal to delete the tag rather than toggling it.
- **Volume JSON-LD Content Negotiation**: Requested `application/ld+json` in `fetchVolume` and `fetchVolumes` so the upstream API returns `committee` data, hydra totals, and published article counts.
- **Double-Encoded HTML Entities**: Applied iterative HTML entity decoding via `decodeHtmlEntities()` to volume metadata titles and article abstracts, resolving double-encoded entities (e.g. `&amp;quot;` in ARIA labels) and preventing MathJax "Misplaced &" LaTeX parsing errors.
- **Resilient Client-Side Article Enrichment**: Checked `response.ok` and utilized `Promise.allSettled` in article and search query enrichment, excluding failed items instead of injecting malformed minimal articles.
- **Sections Pagination Data Fetching**: Fixed client-side sections pagination to fetch the requested page from the API when navigating instead of slicing a truncated initial 10-item array.
- **Duplicate React Keys**: Resolved duplicate React keys across bibliography references (`value-index`), board member affiliations (`aff-index`), institution lists (`rorId-index`), and fallback article lists (`id-index`).
- **Semantic CSS Text Variables**: Defined missing `--text-color` and `--text-color-secondary` semantic variables in `theme.scss` for section and volume headings.
- **Test Suite TypeScript Imports**: Added missing `vi` import from `vitest` in `smallSections.test.tsx` to fix TypeScript compilation.

### Security

- **ORCID URL Validation (CWE-601)**: Restricted ORCID links in `CommitteeMembers` and `CitedBySection` strictly to valid ORCID iDs or `orcid.org` URLs via `parseOrcidId()`, preventing arbitrary open redirect vulnerabilities.
- **Dependency Vulnerability Remediation**: Upgraded Next.js to 16.3.4 (resolving critical RCE and Sharp image processing advisories), bumped Vitest suite (`vitest`, `@vitest/ui`, `@vitest/coverage-v8`) to 4.1.11, and pinned `js-yaml` and `svgo` transitive dependencies.

## [v1.1.0] - 2026-09-03

### Added

- **Official MLA Citation Style**: Integrated the official Modern Language Association (MLA 9th edition) CSL style template into `src/config/csl-styles.ts` and registered it in `getCitations()`, generating genuine MLA-formatted citations with full author names, quoted titles, and journal volume/issue details.
- **Citation Generation Test Suite**: Added comprehensive unit tests for `getCitations()` in `src/utils/__tests__/article.test.ts` validating real citation output across all supported templates (AMS, APA, BibTeX, IEEE, MLA, Vancouver) without mocks, asserting style distinctness and graceful handling of malformed input.
- **Nakala IIIF Repository Preview**: Added a provider-agnostic repository preview architecture and an interactive Nakala IIIF embedded viewer for linked dataset publications on article detail pages. Related-item metadata is resolved server-side (keeping client `connect-src` CSP strict) and loaded into a sandboxed `ExternalEmbedViewer` on-demand upon user interaction.
- **HTTPS Development Script**: Added `npm run dev:https` script leveraging Next.js experimental HTTPS to enable local testing of embedded iframes governed by HTTPS `frame-ancestors` policies (such as Nakala).
- **Semantic Decorative Accent Token**: Added `--accent-border` CSS variable (aliasing raw `--primary`) across card banners, sidebars, modals, and footers to maintain vibrant journal branding without dark WCAG contrast overrides intended for text/functional borders.
- **Generic Iframe Loading Hook**: Extracted `useIframeLoadState` hook managing iframe loading, error, timeout, and retry states for embedded viewers.
- **Journal Subtitle Markdown Formatting**: Added inline Markdown support (`*italic*` / `_italic_`, `**bold**` / `__bold__`, and `***bold italic***` / `___bold italic___`) for journal subtitles in both client and server Header components via a dedicated XSS-safe inline rendering utility.
- **Mathematics Subject Classification (MSC 2020)**: Added MSC 2020 classification section on article detail pages below keywords, with classification codes linking to zbmath.org (sourced from API classifications).
- **Responsive Mobile Navigation**: Added a mobile burger menu for header navigation on smaller screen viewports.
- **News Link Styling**: Added underline styling for links in news card content to improve readability and visual cues.
- **Code Quality & SonarQube Scan**: Added local SonarQube analysis target (`make sonar`) with automated coverage reporting.
- **Extended Test Coverage**: Added unit test coverage for error boundaries and reset handlers (`ErrorFallback`, `RootErrorBoundary`), faceted search, tag removal and modal updates in `SearchClient`, API proxy branch and error case handling, signposting, editorial proposing special issues, and article detail page `generateMetadata`.
- **Satcom Preprod Configuration**: Added pre-production journal profile for `satcom-preprod`.

### Changed

- **Citation.js Dependencies Alignment**: Aligned `@citation-js/core` (`^0.7.21`), `@citation-js/plugin-csl` (`^0.7.22`), and `@citation-js/plugin-doi` (`^0.7.21`) to the latest stable 0.7.x releases, resolving peer dependency conflicts while preserving Next.js Turbopack browser-bundle compatibility.
- **CSP Frame-Ancestors & Frame-Src**: Updated Nginx Content Security Policy templates to authorize `frame-src https://api.nakala.fr` for Nakala embeds, backed by automated CSP provider test assertions.
- **Search Submit Icon Color**: Switched search submit button external link icon to `currentColor` (`ExternalLinkIcon`) to adapt dynamically to the theme's `--button-text-on-primary-bg`.
- **Prettier Code Formatting**: Formatted codebase and test suites via Prettier.
- **Journal Subtitle Styling & Typography**: Removed default italic style and opacity reduction on journal subtitles in the Header, allowing plain text by default and increased font size to 30px.
- **Configurable Article Cache TTL**: Updated article detail and list pages to delegate ISR cache duration to `CACHE_TTL_ARTICLES` (default: 3600s, configurable via environment variables) instead of a hardcoded 7-day TTL, with `next: { revalidate, tags }` wired across `fetchArticle`, `fetchArticleMetadata`, and `fetchExportLink` while preserving on-demand revalidation.
- **Search Result Article Enrichment Cache**: Disabled Next.js Data Cache (`cache: 'no-store'`) on article detail lookups within search results to prevent caching stale or cross-journal search-enriched article data.
- **Server Component Error Propagation**: Moved JSX rendering out of `try/catch` blocks in server components to allow React and Next.js error boundaries to handle rendering failures natively.
- **Hydration State Management**: Added `useIsHydrated` hook to manage client hydration state cleanly, replacing mount-guard `useEffect` patterns.
- **Single SVG Journal Logos**: Simplified journal logo management by using a single SVG per journal instead of separate big/small versions.
- **Responsive Header & Footer**: Improved header and footer layout to prevent layout shifts across devices, with flexible search bar width and adjusted mobile preheader layout.
- **Framework & Dependencies Upgrade**: Upgraded Next.js to 16.3.0 and React to 19.2.8.
- **Next.js 16 Proxy Routing**: Renamed `middleware.ts` to `proxy.ts` conforming to Next.js 16 conventions and Node.js runtime.
- **ESLint Flat Config**: Migrated ESLint configuration to flat config (`eslint.config.js`).
- **Client State Derivation**: Refactored list and client components to derive state during render instead of relying on `useEffect` synchronization, reducing re-renders and hydration glitches.
- **Dropdown Component Architecture**: Split `InteractiveDropdown` into explicit variants.

### Fixed

- **MLA Citation Fallback to APA**: Fixed MLA citation generation which previously produced duplicate APA-formatted text due to missing MLA CSL template registration in Citation.js.
- **Mobile Modal & Filter Panel Heights**: Fixed bottom-sheet modals (`ArticlesMobileModal`, `ArticlesAcceptedMobileModal`, `NewsMobileModal`, `StatisticsMobileModal`, `VolumeDetailsMobileModal`) collapsing or leaving gaps above the page footer by setting `position: fixed` with viewport-relative boundaries (`top`/`bottom: 0`).
- **Volumes Mobile Modal Layout & Selectors**: Fixed broken class name prefixes in `VolumesMobileModal`, restored styling selectors, corrected document type translation keys (`type.labelPath`), and normalized button styles.
- **Markdown Inline AST Parser**: Fixed inline markdown formatting parsing via AST traversal to correctly handle nested and repeated delimiter tags without regex failure or ReDoS vulnerabilities.
- **Nakala Preview Error Handling & Embargo**: Hardened repository preview against malformed related-item URLs (avoiding page crashes) and unparseable embargo dates (defaulting to fail-closed/hidden).
- **Paper ID Percent-Encoding**: Ensured `paperid` is consistently percent-encoded in API metadata and export fetches (`fetchArticleMetadata`, `fetchExportLink`).
- **Search Bar Test Mock**: Fixed stale mock icon export in `SearchBar.test.tsx`.
- **Code Quality & Cognitive Complexity**: Resolved SonarQube code smells, cognitive complexity, and S-rules across 50+ components and tests.
- **Board Dependencies**: Aligned `boardsPerTitle` `useMemo` dependencies in `BoardsClient`.
- **Test Suite Coverage**: Added comprehensive unit test coverage for layouts, feed routes, and server components, raising test coverage to >82%.
- **Cross-Journal Access Guard**: Centralized cross-journal access protection across article details, downloads, preview, and linksets.
- **Footer Publishing Policy Link**: Fixed malformed URL (e.g. `/en/enabout`) caused by manually prefixing the language locale in `Footer`/`FooterServer`, duplicating the prefix already applied by the shared `Link` component's localization, and corrected the English anchor to `#publishing-policy` (singular).

### Security

- **Transitive Dependency Vulnerabilities Remediation**: Added dependency overrides for `browserslist` (`>=4.28.8`, GHSA-c83g-rgw3-j3cx, GHSA-73wf-gq98-2v4g), `@xmldom/xmldom` (`>=0.9.12`, GHSA-6gmq-8vp8-gcm6), and `postcss-selector-parser` (`>=7.1.5`, GHSA-w9m9-85wc-3x92).
- **Nanoid Vulnerability Remediation**: Updated dependency override for `nanoid` to `>=3.3.18` to resolve vulnerability GHSA-2v37-7h3g-55p8.

## [v1] - 2026-08-25

### Added

- **FAIR Signposting (Levels 1 & 2)**: Added metadata signposting on article pages to comply with open science repository interoperability standards (FAIRiCat) and enable automated notifications via COAR Notify.
- **Metadata Export**: Added route handlers for exporting article metadata in multiple XML/JSON formats to allow external search engines and catalog indexing.
- **Valkey Distributed Cache**: Implemented a Valkey-based distributed cache handler to improve performance and speed up page load times under Incremental Static Regeneration (ISR).
- **Ansistrano Deployment Orchestration**: Introduced Ansible/Ansistrano deployment scripts and Makefile targets to automate and secure multi-server deployments.
- **For Editors Page**: Added a dedicated "For Editors" page under the Publish menu to provide specific guidelines for journal editors.
- **Proposing Special Issues Page**: Added a page to explain the process of pitching and managing special issues for journals.
- **Nginx Production Configuration**: Integrated a production Nginx configuration with a strict Content Security Policy (CSP) to enhance front-end security and mitigate XSS risks.
- **Internal RSS/Atom Proxies**: Implemented internal caching proxy routes for RSS/Atom feeds to protect backend endpoints from heavy load while providing fast feed responses.
- **CLOCKSS Archival Permission**: Added CLOCKSS metadata permission statement to every page to support digital preservation harvesting.
- **Schema.org JSON-LD Structured Data**: Injected Schema.org JSON-LD metadata across pages (`WebSite`, `Periodical`, `Organization` on homepage, `ScholarlyArticle` on article details, `BreadcrumbList` on breadcrumbs, and `WebPage`/`CollectionPage` on secondary and accessibility pages) to improve search engine indexing and SEO.
- **Search Engine Indexing Control**: Added support for `NEXT_PUBLIC_JOURNAL_ALLOW_INDEXING=false` in journal configuration to block web crawler indexing where required.
- **Last Updated Date on Editorial Pages**: Added display of the last modification date on API-driven editorial pages (`/about`, `/for-authors`).
- **Journal Subtitle in Header**: Displayed the journal subtitle in the expanded banner header.
- **Editorial Board Copyeditor Role**: Added support for the `copyeditor` role with localized labels (`fr`, `en`, `es`).
- **Build Metadata Generator Tag**: Added a meta `generator` tag including current branch and commit information.

### Changed

- **Framework Upgrades**: Upgraded the project to Next.js 16.2 and React 19 to benefit from latest performance optimizations and future-proof the codebase. **[BREAKING CHANGE]** Dropped support for Node.js versions older than 22.
- **Local Font Hosting**: Migrated from Google Fonts to local `next/font/local` using subsetted Woff2 files (adding Arabic support) to improve load performance and eliminate font-swap layout shifts (CLS).
- **Centralized Logger Integration**: Replaced standard `console` calls with a structured logger (`src/lib/logger.ts`) to improve server log traceability in production.
- **UI Components Refactoring**: Split card components (`BoardCard`, `NewsCard`, `VolumeCard`) into separate list/tile layouts to allow clean responsive views on different devices.
- **Server-side Theme Configuration**: Injected CSS custom properties and theme metadata during server-side rendering to eliminate client-side hydration visual jumps (CLS).
- **Enhanced Citation Exports**: Added AMS, IEEE, and Vancouver formats to the article citation dropdown to accommodate different academic disciplines.
- **Streamlined PDF Downloads**: Replaced proxy redirects with a direct streaming `/download` route that opens PDFs in a new tab, preventing blank page redirects and improving accessibility.
- **Dynamic Homepage Layouts**: Updated configuration parser to allow journals to dynamically toggle homepage sections (news, volumes) based on their specific configuration without code changes.
- **Article Section Ordering**: Inverted the display order of sections on the article page: the PDF preview block now appears before the bibliographic references section.
- **Dynamic Page Titles**: Sourced journal titles dynamically from API metadata instead of hardcoded 'Episciences' in page title templates.
- **Scientific Advisory Board Ordering**: Displayed scientific advisory board before editorial board on the boards page.
- **Development Server Port**: Changed default development server port from `8080` to `5000` in `package.json` to prevent port conflicts with local Docker services.

### Fixed

- **React 19 Hydration Conflicts**: Fixed React 19 warnings by moving i18next instantiation and translation additions out of the component render cycle, preventing discrepancies between server and client rendering.
- **Language Dropdown Placement**: Corrected the positioning of the language selector menu to prevent it from overflowing past the right edge of the screen on smaller resolutions.
- **Middleware Redirection Loop**: Resolved an infinite rewrite loop in the multi-tenant routing middleware that caused HTTP 431 errors on certain hostname configurations.
- **PDF Preview Hydration Race Condition**: Fixed a race condition in `PDFProxyIframe` that prevented article PDFs from displaying in the preview frame on slow connections.
- **Editorial Board Photos Distortion**: Applied `object-fit: cover` to board member images to prevent photo distortion when aspect ratios differ.
- **Board Members Without CMS Page & Card Expansion**: Ensured board members with no configured CMS page are rendered in a fallback group, and resolved card expansion/blur state sharing across multiple board groups.
- **For-Authors Page Rendering & Collapsible Sections**: Extracted Markdown heading text recursively to avoid truncating formatted headings, prevented the page title from creating an empty section, kept collapsed section headers visible, replaced `useEffect` loading flicker with `useMemo`, and memoized Markdown renderer components to prevent unwanted subtree remounts.
- **Indexing Page Shared Mixin Styling**: Restored shared markdown-page styling on the Indexing page by extracting common rules into a reusable SCSS mixin (`_markdown-page-mixin.scss`).
- **API Proxy Path Encoding**: Replaced character-stripping sanitization with RFC-compliant percent-encoding on proxy path segments, preserving spaces and accented characters in author search queries.
- **Markdown Table Cells Color**: Removed forced `--primary-text` color from table cells, allowing `tbody` cells to inherit standard text colors.
- **Articles & Volumes Deduplication**: Deduplicated article counts when articles belong to multiple volumes, and deduplicated author articles keeping highest version.
- **Chrome PDF Viewer Display**: Fixed intermittent "This content is blocked" error in Chrome PDF viewer preview.
- **Homepage News Date**: Restored the publication date in the news block on the homepage.
- **Sign-in Redirection**: Appended `/user/login` to the base manager URL for the header sign-in link.
- **Localized Pagination**: Localized pagination control `aria-labels` and moved them from SVG icons to the link elements themselves to improve accessibility (WCAG).
- **Search Inputs Focus**: Restored visible keyboard focus outlines on search inputs in the header and authors pages to comply with WCAG 2.4.7.
- **Document Language Sync**: Updated `html` tag `lang` attribute dynamically to sync with the active language on page mount and navigation, preventing incorrect screen reader announcements (WCAG 3.1.1).
- **Markdown List Rendering**: Removed automatic Markdown list-nesting heuristic that broke flat definition lists (such as the "Editorial definition" section on the About page).
- **Special Issue Filter**: Fixed the `special_issue` filter parameter in the homepage volumes fetch.
- **Request Cancellation**: Properly aborted timed-out upstream HTTP requests in the global fetch interceptor via `AbortController` (combining signals with `AbortSignal.any`) and fixed request recreation bugs.
- **API Proxy Timeout**: Implemented a 15-second upstream timeout on the dynamic API proxy route to prevent hung connections.
- **PDF Download Route Reliability**: Added `force-dynamic`, header encoding, sanitized logging, and error detail preservation to the article PDF download route.
- **Ansistrano Rollback**: Ensured systemd service restart after Ansistrano rollback.
- **Section Details Title**: Displayed the actual localized section title on section details pages (`/sections/[id]`) instead of a static "Section {id}" heading.
- **Deterministic Build ID**: Sourced the Git commit SHA from Ansistrano's repository cache (`NEXT_BUILD_GIT_SHA`) as a deterministic build ID to prevent Valkey cache thrashing across multi-server deployments.
- **For-Authors Page Caching**: Wired `CACHE_TTL.pages` and tag-based revalidation into `for-authors` service fetches to align with other static editorial pages.
- **Next.js 16 Cache Handler Compatibility**: Updated the custom Valkey `CacheHandler` to extract page revalidation TTL from `ctx.cacheControl.revalidate`, matching Next.js 16 API changes.

### Security

- **Dependency Vulnerability Remediation**: Resolved 9 high-severity advisories across project dependencies via `npm audit fix` (upgraded Next.js to 16.3.0, along with patches for PostCSS, Sharp, Undici, JS-YAML, Nanoid, Immutable, Brace-Expansion, and SVGO).
- **IP Header Sanitization**: Strengthened `sanitizeIp` with structural IPv4/IPv6 validation to prevent IP spoofing through fake proxy headers.
- **Hostname Substring Bypass**: Fixed a vulnerability in the middleware routing that could allow unauthorized domains to bypass tenant lookup if their hostname contained a valid tenant name as a substring.
- **Path Containment Enforcement**: Added strict path resolution checks when loading journal configs to prevent directory traversal and local file read vulnerabilities.
- **SSRF Mitigation**: Implemented strict domain validation on the PDF preview proxy to prevent Server-Side Request Forgery (SSRF).
- **CodeQL Remediation**: Resolved 30 security alerts flagged by CodeQL (including log injection protection and timing attacks) to harden the application against standard exploits.
- **Article ID Validation**: Enforced strict validation (`/^\d+$/`) on article IDs and added percent-encoding on paper IDs in all upstream API fetching, downloading, and previewing routes to prevent path and query injection.
- **Client IP Resolution**: Switched client IP resolution to prefer `X-Real-IP` set by the trusted reverse proxy over the spoofable `X-Forwarded-For` header.
- **Config Hardening**: Hardened Next.js configuration by making the `/api-proxy/:path*` rewrite opt-in (disabled by default unless `API_PROXY_TARGET` is set) and disabling the `x-powered-by` header.
- **Path Isolation**: Blocked direct access to internal `/sites/` paths in Nginx templates to prevent bypassing hostname-based journal validation.
- **Memory Optimization**: Prevented potential unbound cache growth by no longer caching invalid journal codes when loading configurations.

### Removed

- **Duplicate CSP Headers**: Removed Content Security Policy (CSP) and HSTS definitions from Next.js config to avoid duplicate header conflicts, since these are now managed by Nginx upstream.
- **Unused Preconnect Hints**: Removed obsolete preconnect and dns-prefetch tags to clean up page headers and prevent unnecessary DNS lookups.
