# Task Coordination

| Task | Owner | Status | Notes |
| --- | --- | --- | --- |
| Add project state and task tracking | Codex | Complete | `STATE.md` and this file |
| Add Gitleaks secret scanning | Codex | Complete | Pull request and push workflow |
| Add additional CI safety checks | Codex | Complete | CodeQL and dependency review |
| Fix Google search button | Codex | Complete | Added the missing `searchtext()` handler |
| Document agent startup requirements | Codex | Complete | Added `AGENTS.md` requiring `STATE.md` and `TASKS.md` first |
| Use device default search provider | Codex | Blocked by web platform | Browser JavaScript cannot access or invoke the configured provider generically |
| Verify changes | Codex | Complete locally | JavaScript syntax, diff check, required-file check, and browser smoke test passed |
| Commit and push requested changes | Codex | Complete | Pushed commit `d1f0c43` to `origin/main` |
| Fix share and translate buttons | Codex | Complete | Share uses Web Share with clipboard fallback; translate opens encoded Google Translate URL |
| Commit and push share/translate fixes | Codex | Complete | Pushed commit `4d61598` to `origin/main` |
| Fix Samsung Internet translation handoff | Codex | Complete | Samsung Internet now shares the text payload instead of launching a blank app URL |
| Add secure DeepL Translation API path | Codex | Complete | `DEEPL_API_KEY` attached; old `GOOGLE_TRANSLATE_API_KEY` removed; Arabic `مرحبا بالعالم` translated successfully |
| Harden Worker admin auth and rate limits | Codex | Complete | Configured `ADMIN_PASSWORD` as a Worker secret, deployed the rate-limit bindings, and verified invalid credentials receive 401 from `/admin/auth` and `/broadcast` |
| Try local LibreTranslate prototype | Codex | Complete | Temporary localhost-only container translated `Hello` to `Bonjour`; container was stopped after testing |
| Run HTTPS mobile test server | Codex | Complete | Static site on port 8000 exposed at `https://two-zoos-sin.loca.lt`; endpoint verified with HTTP 200 |
| Add translated text display section | Codex | Complete | Added hidden output section, Worker result display, and Google Translate handoff button; browser smoke test returned `Bonjour` |
| Restore historical Google Translate handoff | Codex | Complete | Restored Android `navigator.share()` behavior from commit `bc0c096`; simulated Android test confirmed `{ title: "Translate", text: "مرحبا" }` |

| Test desktop version locally | Codex | Complete | Local server test passed: `Hello` translated to `Bonjour`; translated output section displayed correctly |
| Replace Google translation handoff with DeepL | Codex | Complete | Removed Google handoff paths; output button now opens DeepL with translated text and language |
| Disable empty-input actions | Codex | Complete | Share, search, cut, copy, listen, and translate are disabled without valid input; translation requires Arabic text |
| Add translation section visibility toggle | Codex | Complete | Compact eye button appears after translation and hides/restores the complete translated output section |
| Expand standalone translation panel actions | Codex | Complete | Moved translation outside the Yamli editor and added Material eye, share, search, copy, and narration controls |
| Integrate v3 favicon set | Codex | Complete | Replaced old favicon references/assets with the updated files from `images/favicon/v3`; verified local asset responses |
| Add Latin font fallback and repair translation actions | Codex | Complete | Added JetBrains Mono with Arabic fallback, restored missing formatting handlers, and made translated actions real buttons |
| Refine display font and Arabic-only font control | Codex | Complete | Applied the Latin font stack to site/output/input defaults and disabled the font selector unless Arabic text is present |
| Expand Arabic font selector | Codex | Complete | Added four Arabic font choices, imported all nine selector fonts, and verified the browser loads each one |
| Center editor text horizontally and vertically | Codex | Complete | Updated the alignment button to center short and multiline text and restore the original alignment when toggled off |
| Fix and persist page theme toggle | Codex | Complete | Implemented light/dark switching, synchronized the icon and browser theme color, and verified the saved preference survives reload |
| Add Donate and Support page | Codex | Complete | Added a responsive bilingual support layout, main-page Donate CTA, Stripe Buy Button, refund-policy link, and email fallback |
| Add return-policy route | Codex | Complete | Added a contribution refund policy at `/return-policy/`, linked from Support, sitemap, and PWA cache |
| Style copyright Latin text and PWA install control | Codex | Complete | Split copyright language spans and replaced the text install control with `icon/pwa.svg` |
| Update copyright year and preserve PWA button height | Codex | Complete | Updated the Latin copyright year to 2026 and kept the icon-only install button at 40px height |
| Display full PWA badge and style version badge | Codex | Complete | Preserved 40px badge height, restored the SVG's natural width, and applied JetBrains Mono to `v1.0` |
| Add ad-blocker guidance button | Codex | Complete | Added an accessible help toggle; browsers do not allow websites to disable blockers automatically |
| Verify GitHub security workflows | Codex | Complete | Secret scan and Security checks succeeded on `main` at `a49b440` on 2026-10-30 |
| Configure production Claude Code models | Copilot | Blocked | Updated and JSON-validated the user-level model defaults and picker; production API verification requires revoking the exposed key and replacing it with an active GLM Coding Plan key |
| Integrate history management into index.html | Codex | Complete | Added saveToHistory(), extractTags(), auto-save every 10s, and quickSave() functions to persist Arabic text entries |
| Upgrade Yamli Mobile Pro v2.0 UI and shared engine | AI Studio | Complete | Upgraded index.html, dictionary.html, cheat-sheet.html, settings.html, support.html, sw.js, theme.js, v2-core.js, and server.js to Sahara v2.0 light/dark UI while preserving Yamli API, DeepL Worker translation, local history/bookmarks, and PWA support |
| Perform pre-push cybersecurity audit and remediation | AI Studio | Complete | Hardened server.js headers/file-exposure blocks, Cloudflare Worker SSRF/timing-safe auth/CORS/error handling, frontend DOM XSS escaping/delegation, and external link rel=noopener |
| Add centralized Stripe donation configuration | AI Studio | Complete | Created `/stripe-config.js` (`window.YamliStripe`) controlling all Donate CTAs (`data-donate-cta`), per-tier/frequency Payment Links, optional embedded Stripe Buy Button on `support.html`, and fallback notice |
| Fix GitHub Pages deployment workflow | AI Studio | Complete | Fixed `.github/workflows/pages.yml` (`fatal: not a git repository` & broken `deploy` re-upload), scoped `_site/` artifact to static web files + `/assets/aistudio/screen_7392185d.png`, and removed duplicate `static.yml` |
| Fix vertical scrolling across all pages | AI Studio | Complete | Replaced `overflow-x: hidden` and `overscroll-behavior-y: none` on `html`/`body` with `overflow-x: clip; overflow-y: visible;` across all pages and bumped `sw.js` to `v7` |
| Standardize app brand name to YamliMobile | AI Studio | Complete | Updated brand name from `Yamli` / `Yamli Mobile` to `YamliMobile` across all HTML pages, headers, sidebars, footers, `site.webmanifest`, `sw.js` (`v8`), `stripe-config.js`, and Worker titles while preserving Yamli API integration |
| Test Latin monospace font stack | AI Studio | Complete | Applied `'JetBrains Mono', 'Geist Mono', 'IBM Plex Mono', ui-monospace, 'Cascadia Mono', 'Consolas', monospace` for Latin text across all v2 pages, inputs, font switcher, `return-policy/index.html`, and `sw.js` (`v9`) while preserving Arabic fallback fonts |
| Analyze and apply kilo.ai font system | AI Studio | Complete | Implemented kilo.ai's 3-role font architecture via self-hosted `IoskeleyMono` (300–900 WOFF2 in `/font/ioskeley/`), `Hanken Grotesk` (`--font-display`), and `Inter` (`--font-sans`) with metric-adjusted fallbacks in `/fonts.css`, Arabic font fallbacks, preloads, and `sw.js` (`v10`) |
| Build Amiri-centered Arabic font family | AI Studio | Complete | Centered all Arabic typography on `Amiri` (`400`/`700`) paired with `Scheherazade New` (`400`–`700` Naskh mid-weight companion) and `Noto Naskh Arabic` (`--font-arabic`), OpenType Arabic ligatures, and `1.72` prose line-height across `/fonts.css?v=2`, all pages, and `sw.js` (`v11`) |
| Roll out Amiri across all Arabic texts | AI Studio | Complete | Restricted `IoskeleyMono Fallback`, `Hanken Grotesk Fallback`, and `Inter Fallback` (`local("Arial")`) to Latin-only `unicode-range` in `/fonts.css?v=3` so Arial never intercepts Arabic glyphs, updated `contact.html` to Amiri, and bumped `sw.js` (`v12`) |
| Add 3-button page text size switcher | AI Studio | Complete | Added persistent `A` / `A+` / `A++` (`16px` / `18px` / `20px`) page text size switcher in the desktop sidebar across all 5 v2 pages and in `settings.html` Appearance settings via `/theme.js?v=7`, `/fonts.css?v=4`, and `sw.js` (`v13`) |
| Apply Latin font to support banner container | AI Studio | Complete | Applied `font-mono` (`IoskeleyMono`) to `section:nth-of-type(9) > div:nth-of-type(1)` and its English heading and description on `index.html` |
| Add GCC institutional grants section and printable brief | AI Studio | Complete | Added GCC institutional sponsorship tiers, 5-country alignment (UAE, KSA, Qatar, Kuwait, Bahrain), and upgraded official partnership/invoice inquiry flow to `support.html`, created printable bilingual `/grants-brief.html`, updated `sitemap.xml`, and bumped `sw.js` (`v14`) |
| Hide Yamli API icon and replace legacy API copy | AI Studio | Complete | Set `settingsPlacement: 'hide'` (`showTutorialLink`/`showDirectionLink`/`showReportWord` false) and hid `.yamliapi_settingsDiv` in CSS on `index.html` and `contact.html`, replaced the Ad Blocker / purple Yamli icon card and legacy About copy on `index.html`, updated `settings.html` text, and bumped `sw.js` (`v15`) |
| Remove mobile header language toggle button | AI Studio | Complete | Removed `#mobileLangToggleBtn` and its wrapper from the mobile top header in `index.html` and bumped `sw.js` (`v16`) |
| Fix mobile editor focus behavior | AI Studio | Complete | Reverted toolbar wrapping/main edits and enhanced `#editorCardSection` focus behavior (`env(safe-area-inset-top)` clearance, `scroll-margin-top`, compact mobile focused textarea height, and `focus`/`visualViewport` header-clearance guard in `enterEditorFocusMode()`) and bumped `sw.js` (`v18`) |
| Set mobile top bar layout to LTR | AI Studio | Complete | Added `dir="ltr"` to `header:nth-of-type(2) > div:nth-of-type(1)` in `index.html` and bumped `sw.js` (`v19`) |
| Remove mobile header theme & share buttons and add share to settings | AI Studio | Complete | Removed `#themeToggle` and the Share button from the mobile top header (`header:nth-of-type(2)`) in `index.html`, added `مشاركة التطبيق` (`shareApp()`) to `settings.html`, and bumped `sw.js` (`v20`) |
| Add GCC institutional outreach playbook & verified directory | AI Studio | Complete | Added persisted 5-step outreach checklist, verified 19-institution GCC email/form directory (UAE, KSA, Qatar, Kuwait, Bahrain), and bilingual Grant/Diaspora & Gov Portal Integration pitch drafter to `support.html`, updated `grants-brief.html`, and bumped `sw.js` (`v21`) |
| Add Email Signature builder with logo for Zoho Mail | AI Studio | Complete | Added customizable table-based email signature builder using live logo `https://yamlimobile.com/assets/aistudio/screen_7392185d.png` with rich paste + HTML copy inside `support.html` and bumped `sw.js` (`v22`) |
| Build per-tab ON/OFF Chrome Extension & download page | AI Studio | Complete | Built MV3 extension in `/extension/` (`manifest.json`, `background.js`, `content.js`, `engine-fallback.js`, ON/OFF PNG icons) with per-tab `chrome.storage.session` isolation, packaged `/yamlimobile-extension.zip`, created `/extension.html` with live 2-tab simulator, linked from `settings.html`, and bumped `sw.js` (`v23`) |

## Handoff rules

1. Update the status and notes in this file when starting or completing a task.
2. Record blockers in `STATE.md` under coordination notes.
3. Keep unrelated worktree changes untouched.
