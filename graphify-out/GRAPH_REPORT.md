# Graph Report - kanade-website  (2026-11-25)

## Corpus Check
- Corpus is ~36,502 words - fits in a single context window. You may not need a graph.

## Summary
- 682 nodes · 1792 edges · 32 communities (27 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 25 edges (avg confidence: 0.86)
- Token cost: 58,977 input · 0 output

## Community Hubs (Navigation)
- Worker API Core
- Event Data Files
- SEO & Event Index
- Contact Notifiers
- Turnstile Contact Form
- Image Asset Pipeline
- URL Safety & Test Fakes
- Event UI Components
- Site Layout Shell
- Gallery & Site Config
- App Routing Entry
- Root TS Config
- Members Roster
- Pages & Shared Hooks
- Worker Dependencies
- Build Dev Dependencies
- Worker TS Config
- ESLint Setup
- Package Manifest
- Music Player
- Pages API Proxy
- npm Scripts
- Error Boundary
- SEO Hook & 404
- Hashtag Parsing
- Runtime Dependencies
- Dependency Overrides
- PostCSS Dep
- React DOM Types

## God Nodes (most connected - your core abstractions)
1. `vitest` - 39 edges
2. `useLang()` - 39 edges
3. `Event` - 27 edges
4. `react` - 22 edges
5. `useInView()` - 22 edges
6. `jsonResponse()` - 22 edges
7. `useSEO()` - 20 edges
8. `EventDetail()` - 20 edges
9. `Env` - 20 edges
10. `route()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Favicon /logos/logo.png` --conceptually_related_to--> `logos/ Archive-only Folder`  [AMBIGUOUS]
  index.html → assets-src/README.md
- `onRequest()` --calls--> `proxyToWorker()`  [EXTRACTED]
  functions/api/[[path]].ts → src/edge/apiProxy.ts
- `Env` --references--> `ServiceBinding`  [EXTRACTED]
  functions/api/[[path]].ts → src/edge/apiProxy.ts
- `seoPlugin()` --calls--> `homeSeo()`  [EXTRACTED]
  vite.config.ts → src/seo/pages.ts
- `seoPlugin()` --calls--> `injectSeo()`  [EXTRACTED]
  vite.config.ts → src/seo/renderHead.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Image Optimization Pipeline (originals -> optimizer -> public WebP)** — assets_src_readme_assets_src_originals, assets_src_readme_optimize_images_command, scripts_optimize_images, assets_src_readme_public_folder, assets_src_readme_per_folder_size_quality [EXTRACTED 1.00]

## Communities (32 total, 5 thin omitted)

### Community 0 - "Worker API Core"
Cohesion: 0.06
Nodes (71): encoder, requireApiKey(), secretsMatch(), corsHeaders(), handleOptions(), jsonResponse(), notFound(), SECURITY_HEADERS (+63 more)

### Community 1 - "Event Data Files"
Cohesion: 0.06
Nodes (42): StatusBadge(), kanadeLive2026, housingTour77, kanadeRabbitPop2026, umiNoSokoNeIro, rapiMatsuri2026, housingTour79, kukuriYoseAmayoNoTsuki (+34 more)

### Community 2 - "SEO & Event Index"
Cohesion: 0.09
Nodes (49): events, DEFAULT_IMAGE_ALT, DEFAULT_OG_IMAGE_PATH, LOGO_PATH, SITE_DESCRIPTION_JA, SITE_NAME, TWITTER_HANDLE, TWITTER_URL (+41 more)

### Community 3 - "Contact Notifiers"
Cohesion: 0.08
Nodes (37): discordPayload(), sendContactDiscord(), contactHtml(), contactSubject(), contactText(), escapeHtml(), HTML_ESCAPES, RESEND_URL (+29 more)

### Community 4 - "Turnstile Contact Form"
Cohesion: 0.08
Nodes (36): loadTurnstile(), Turnstile, TurnstileApi, TurnstileHandle, TurnstileOptions, TurnstileProps, Window, API_URL (+28 more)

### Community 5 - "Image Asset Pipeline"
Cohesion: 0.07
Nodes (31): assets-src README, assets-src Original Images (never deployed), Event banner.webp, logos/ Archive-only Folder, npm run optimize-images, Per-folder Size/Quality Settings, public/ Deployed Folder, Favicon /logos/logo.png (+23 more)

### Community 6 - "URL Safety & Test Fakes"
Cohesion: 0.13
Nodes (22): vitest, safeExternalUrl(), OWN_KEY, OWN_POSTER, API_ORIGIN, authedRequest(), fakeDb(), FakeDbCall (+14 more)

### Community 7 - "Event UI Components"
Cohesion: 0.15
Nodes (21): lucide-react, EventDateBlock(), EventDateBlockProps, EventMeta(), EventTags(), RemoteEventBadge(), Lightbox(), LightboxProps (+13 more)

### Community 8 - "Site Layout Shell"
Cohesion: 0.15
Nodes (18): react-router-dom, AnimatedBackground(), KB_OFFSETS, SLIDES, Footer(), Layout(), MusicPlayer(), LanguageToggle() (+10 more)

### Community 9 - "Gallery & Site Config"
Cohesion: 0.15
Nodes (15): FilterButton(), FilterButtonProps, BASE_URL, CONTACT_EMAIL, SITE_URL, TURNSTILE_SITE_KEY, TILE_GRADIENTS, GalleryImage (+7 more)

### Community 10 - "App Routing Entry"
Cohesion: 0.18
Nodes (17): #root Mount Element, react, Admin, App(), Contact, EventDetail, Events, Gallery (+9 more)

### Community 11 - "Root TS Config"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 12 - "Members Roster"
Cohesion: 0.21
Nodes (14): RoleBadge(), Member, MemberRole, members, roleColors, ALL_ROLES, CARD_FACE_STYLE, faceContentStyle() (+6 more)

### Community 13 - "Pages & Shared Hooks"
Cohesion: 0.30
Nodes (13): EventsPageHeader(), useLang(), useInView(), UseInViewOptions, Events(), FeaturedMembers(), GalleryTeaser(), HeroSection() (+5 more)

### Community 14 - "Worker Dependencies"
Cohesion: 0.16
Nodes (14): @cloudflare/workers-types, wrangler, devDependencies, @cloudflare/workers-types@^5.20261112.1, typescript@^5.6.3, wrangler@^4.166.0, typescript, name (+6 more)

### Community 15 - "Build Dev Dependencies"
Cohesion: 0.17
Nodes (12): devDependencies, autoprefixer@^10.4.20, glob@^14.0.6, tailwindcss@^3.4.15, @types/react@^18.3.12, vite@^8.3.8, vitest@^4.1.6, autoprefixer (+4 more)

### Community 16 - "Worker TS Config"
Cohesion: 0.17
Nodes (11): compilerOptions, lib, module, moduleResolution, noUnusedLocals, noUnusedParameters, strict, target (+3 more)

### Community 17 - "ESLint Setup"
Cohesion: 0.18
Nodes (10): @eslint/js@^9.0.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react-hooks@^7.1.1, globals@^17.5.0, typescript-eslint@^8.72.2, @eslint/js, eslint-plugin-jsx-a11y, eslint-plugin-react-hooks (+2 more)

### Community 18 - "Package Manifest"
Cohesion: 0.18
Nodes (10): eslint@^9.0.0, typescript@^5.6.3, @vitejs/plugin-react@^6.3.0, typescript, name, private, type, version (+2 more)

### Community 19 - "Music Player"
Cohesion: 0.24
Nodes (8): Track, tracks, Action, AudioPlayer, INITIAL, reducer(), State, useAudioPlayer()

### Community 20 - "Pages API Proxy"
Cohesion: 0.40
Nodes (6): Env, onRequest(), proxyToWorker(), ServiceBinding, toUpstreamRequest(), WORKER_ORIGIN

### Community 21 - "npm Scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, lint, og-image, optimize-images, prebuild, preview (+1 more)

### Community 22 - "Error Boundary"
Cohesion: 0.29
Nodes (3): ErrorBoundary, Props, State

### Community 23 - "SEO Hook & 404"
Cohesion: 0.48
Nodes (5): setCanonical(), upsertMeta(), useSEO(), NOT_FOUND_SEO, NotFound()

### Community 24 - "Hashtag Parsing"
Cohesion: 0.43
Nodes (5): HashtagSegment, hashtagUrl(), parseHashtags(), Segment, TextSegment

### Community 25 - "Runtime Dependencies"
Cohesion: 0.33
Nodes (6): dependencies, lucide-react@^0.460.0, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^7.18.5, react-dom

### Community 26 - "Dependency Overrides"
Cohesion: 0.67
Nodes (3): overrides, @typescript-eslint/typescript-estree, minimatch

## Ambiguous Edges - Review These
- `logos/ Archive-only Folder` → `Favicon /logos/logo.png`  [AMBIGUOUS]
  index.html · relation: conceptually_related_to

## Knowledge Gaps
- **5 isolated node(s):** `Per-folder Size/Quality Settings`, `Event banner.webp`, `kanade-seo Vite Plugin`, `#root Mount Element`, `Google Fonts (Cormorant Garamond, Nunito)`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 178 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `URL Safety & Test Fakes` to `Worker API Core`, `Event Data Files`, `SEO & Event Index`, `Contact Notifiers`, `Turnstile Contact Form`, `Event UI Components`, `Gallery & Site Config`, `Build Dev Dependencies`, `Package Manifest`, `Pages API Proxy`, `Hashtag Parsing`?**
  _High betweenness centrality (0.343) - this node is a cross-community bridge._
- **What connects `Per-folder Size/Quality Settings`, `Event banner.webp`, `kanade-seo Vite Plugin` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Worker API Core` be split into smaller, more focused modules?**
  _Cohesion score 0.06416999789606564 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App Routing Entry` to `Event Data Files`, `Turnstile Contact Form`, `Event UI Components`, `Site Layout Shell`, `Gallery & Site Config`, `Members Roster`, `Pages & Shared Hooks`, `Package Manifest`, `Music Player`, `Error Boundary`, `SEO Hook & 404`, `Runtime Dependencies`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Should `Event Data Files` be split into smaller, more focused modules?**
  _Cohesion score 0.06418219461697723 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Event UI Components` to `Event Data Files`, `Turnstile Contact Form`, `Site Layout Shell`, `Gallery & Site Config`, `Pages & Shared Hooks`, `Package Manifest`, `Music Player`, `SEO Hook & 404`, `Runtime Dependencies`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `logos/ Archive-only Folder` and `Favicon /logos/logo.png`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._