# Test Audit Progress

**Scope** `ui.frontend/src`  ·  **Tests** `ui.frontend/src/tests`  ·  **Runner** jest + RTL 9.5 + @testing-library/user-event v7.2.1 (synchronous)
**Progress** 251 / 251 spec files ✓ **AUDIT COMPLETE**  ·  **Mapping** import-based (name-matched SUT); full map in `ui.frontend/.test-audit/spec-area-mapping.md`
**Last updated** 2026-10-30 (gap-closing pass complete for all closable rows; see "Gap-closing status" below)

> Read discipline: only files opened this session are judged. Flakiness assessed statically (no
> suspects found in the audited subset → no suite run performed).

## ▶ How to resume this audit (after a context reset or in a new session)

This ledger is the source of truth and lives in the repo, so it survives session resets. To
continue:

1. In a new session, invoke the **`react-test-effectiveness`** skill (or say _"resume the test
   audit"_).
2. The skill reads this file, treats every `[x]` in the **Resume checklist** below as done (does not
   re-audit), and continues at the **first `[ ]`**.
3. Audit that area **production-code-first**, then its specs (see the skill's read-discipline).
   Record verdicts + per-file findings the same way (group summary table → one detail table per
   spec).

**Durable tooling** (git-ignored, survives resets) lives in `ui.frontend/.test-audit/`:

- `gen-ledger.js` — regenerates THIS file from the `auditedGroups` data + the resume checklist. Run:
  `node ui.frontend/.test-audit/gen-ledger.js`. Add each newly-audited area as an entry in its
  `auditedGroups`/`DONE` set, then re-run.
- `mapping2.json` — the import-based spec→area map (data behind the checklist).
- `spec-area-mapping.md` — human-readable version of that map.
- `build-mapping.js` — rebuilds `mapping2.json` from source imports if lost:
  `node ui.frontend/.test-audit/build-mapping.js`.

_If the tooling is ever missing, you can also just edit this markdown directly: tick the `[ ]` boxes
and append a findings block. The generator is a convenience, not a dependency._

## ▶ Gap-closing status (updated 2026-10-30)

Closed this pass — every row proven by mutate → fail → revert → pass (`Validate_audit/claims-*.json`):
`ALMFeedbackV2` (all components + `FormRenderer` + new `question-renderer-props.spec.ts`), `CustomPages`
(`ALMPageNotFound`, `ALMWidgetInspectMode`, `ALMCategoryWidget`, `ALMIframeWidget`, `ALMWidgetEmptyState`,
stale `widgetRegistry` row), and the PRL group (`PrlChips`, `PrlLevelSelector`, `PrlPreferenceSection`, stale
`focusOnWizardStep` row).

**Still open and closable with tests:** none known — every closable row in this ledger is now FIXED or
documented as stale/equivalent. Re-run the audit on new code to find more.

**Blocked on a production bug (fix first, then unskip/write):** PrimeCommunityBoardFilters `skills` guard (`,,,` renders an empty dropdown) · ALMLikertQuestion `useMemo` deps ·
FormRenderer `themeData.name` · ALMUserProfile no-image-file `file.name` crash · null user-context fallback
(~line 326) · `followData`/`leaderBoard` never passed `data` (~line 3352) · `FORCE_RELAYOUT` listener cleanup
(~line 3544) · PrimeTrainingCard(V2) `actionText` memo deps + outside-click ref.

**Dead code — delete rather than test:** ALMNavMenu `handleItemClick` submenu branch · PrimeAnnouncementContainer
`handleKeyPress` + `videoHtml` else-branch · PrimeNotificationList `handleKeyPress`/`handleAnyKeyPress` · board-list
`keyPressHandle`.

**Out of scope here:** ~15 CANNOT-DETERMINE rows (mostly wholesale-mocked hook internals → separate hooks audit).

> Note: `.test-audit/gen-ledger.js` regenerates this file from its own data — re-running it will overwrite these
> manual edits. Port them into its `auditedGroups` first, or keep editing this markdown directly.

---

## Effectiveness by area

| Area | Spec files | Est. protected-branch | Verdict |
|------|-----------:|----------------------:|---------|
| components/TrainingOverview | **21 / 21 ✓** | ~72% | Small/mid components strong→exemplary; the 3 large orchestrators under-tested (CourseOverview WEAK) |
| almLib/common | **7 / 7 ✓** (+3 new specs) | ~85% | **GAPS CLOSED** (was ~38%) — all three adapters (ALM 78→192, ES 39→110, Commerce 35→96), `APIService` (0→87), `useAlert`, `useConfirmationAlert` now have real coverage; 742 mutation claims agree (452 ALM+APIService, 290 ES+Commerce+alerts). Suspected, untested: `canShowPriceFilter(account)` in `utils/price.ts` reads `account.enableECommerce` without optional chaining, so `getFilters` could throw for a user with no `account` | **Existing-spec fix:** 12 assertions in `ALMCustomHooks.spec.tsx` of the form `.not.toHaveProperty('filter.x')` were VACUOUS — production builds the body with literal dotted keys (`body['filter.skillName']`) while Jest reads the string as the nested path `filter` → `x`, so they could never fail. Rewritten to `expect(Object.keys(body)).not.toContain('filter.x')`; proven killable by `claims-common-alm-negative-assertions.json` (removing the empty-skill-list guard is now killed) |
| almLib/components/ALMDialog | **1 / 1 ✓** | ~55% | Core dialog behavior (overlay/height/sticky/scroll-lock) solidly tested; `ALMDialogHelper.ts` (no spec of its own) has most of its class-lookup branches only partially sampled, and the closing-vs-opening animation swap — the component's defining feature — is never actually asserted |
| almLib/components/ALMFeedback | **3 / 3 ✓** | ~40% | `PrimeFeedbackDialog`/`PrimeFeedbackForm` STRONG (33 + 14 tests); `FeedbackUtil`'s 3 `emit*` side-effect functions untested in isolation; `PrimeFeedbackWrapper.tsx` (427L notification-polling orchestrator, no spec at all) has zero coverage |
| almLib/components/ALMFeedbackV2 | **6 / 6 ✓** (+1 new spec) | ~85% | **GAPS CLOSED** (was ~67%) — every `getErrorMessagehandler` row (new `question-renderer-props.spec.ts`, 8 tests), text-counter at `maxLength`, unknown question type, Course-Effectiveness always-mandatory/`isRequired`, and `FormRenderer` focus-on-mount (Form mock now forwards its ref) closed; 20 mutation claims agree. **Open:** Likert `useMemo` deps (real production bug, `it.skip` kept) and `FormRenderer`'s `getALMConfig()?.themeData.name` crash path (production robustness, not a test gap) |
| almLib/components/ALMGoToTop | **1 / 1 ✓** | ~100% | CLEAN — tiny component, exact-boundary scroll-threshold testing (300 hidden / 301 shown), debounced listener add/remove with the exact function reference, click-to-scroll all asserted; no gaps found |
| almLib/components/ALMLpLeaderBoard | **2 / 2 ✓** | ~80% | Item component EXEMPLARY; parent's 3-way display-mode state machine (NONE/ALL_LEARNERS/TOP_LEARNERS) thoroughly covered incl. both empty-leaderboard sub-conditions; tie-rank separator styling, empty-`gamificationRules` branch, and a leaked `getWidgetConfig` mock (test-hygiene risk) are gaps |
| almLib/components/ALMPopup | **1 / 1 ✓** | ~45% | Click-outside handling EXEMPLARY (7 tests, every guard sub-condition); the entire trigger-relative positioning effect (`getPositionStyles` — direction/top-bottom/left-right-center math) is completely untested despite a `getBoundingClientRect` mock set up for exactly that purpose; the no-`direction` fallback references CSS classes (`almDialogCenter`/`almDialogBottom`) that look like a copy-paste bug from `ALMDialog` and would never be caught since no test omits `direction` |
| almLib/components/ALMRatings | **1 / 1 ✓** | ~95%\* | STRONG on everything actually rendered (interactive 5-star mode, avg-display, i18n, a11y all thoroughly tested) — but the entire half-star/full-star `numFullStars`/`numHalfStars`/`numEmptyStars`/`template` computation (the `decimalRating > 0.8`/`> 0.2` branching) is dead code, never referenced by any render path, so no test could ever meaningfully protect it |
| almLib/components/ALMSkills | **3 / 3 ✓** (+3 new specs) | ~85% | **GAPS CLOSED** (was ~38%) — ALMSkills folder 73 → 207 tests; `ALMSkillComponent` tooltip cluster/deselect/ADD-mode/PRL paths and the whole interactive `ExternalSkillGraphComponent` (canvas select/deselect, hover, search + typeahead, keyboard, account-toggle refetch, node add/remove, reset, cluster pagination) now asserted; 357 mutation claims agree (353 killed + 4 documented equivalents). Several suspected production oddities logged in the rows (not fixed) |
| almLib/components/ActiveFields | **1 / 1 ✓** | ~33% | `ActiveFieldsContainter.tsx` itself ADEQUATE (14 tests: init-map both branches, field-update merge, switch on/off, save gating); but its child `ALMActiveFields.tsx` — the component that actually renders the text/dropdown/multi-value-switch fields — is entirely mocked away and has **no spec of its own anywhere in the repo**, so 100% of its render logic (showTextField/showDropdown/isMultiValuedTextField/hasPredefinedMultiValues branching, `dropDownValue()`) is unprotected |
| almLib/components/Author | **1 / 1 ✓** | ~60% | `PrimeAuthorPage.spec.tsx` (21 tests) covers authorType derivation, avatar/name for both internal/external authors, list-vs-tile rendering, empty/loading states, sort picker (desktop) vs sort icon (mobile), view-toggle, back button, and the feedback wrapper — but the entire mobile sort-dialog `ListBox` subsystem (open-on-click, both `onSelectionChange` branches), the `containsSubstr`-true authorId query-string-split path, and the `navigateToLOPage`/`handleLoEnrollment` card-callback wiring are all unexercised |
| almLib/components/Badges | **3 / 3 ✓** | ~65% | `BadgeList`/`Badges` (BadgesPage) STRONG→EXEMPLARY — mobile-visibility, URL construction, download-count aria/text swap, and the loading/list/empty three-way branch (incl. `rerender` transitions) all solidly covered; `BadgeElement` ADEQUATE — good branch breadth (achieved/in-progress, mobile-checkbox-hidden, course-vs-skill navigation, num increment/decrement) but 7 of 22 tests wrap their key assertion in `if (element) {...}`, silently no-op-ing rather than failing if the target ever isn't found, and the split-based `renderBadgeTypeText` sentence assembly is never meaningfully verified against a realistic (non-identity) translation string; `Badgr.tsx` has no spec but appears unused/orphaned (not imported anywhere outside its own directory, marked "Please Do not use this Component") |
| almLib/components/CategoryBrowser | **1 / 1 ✓** | ~40% | Navigation/query-string building (`navigateToCatalog`'s catalog/skill/tag filter joining, incl. empty and multi-value cases) is thoroughly tested (5 of 9 tests) — but the carousel's entire scroll mechanic (`scroll()`'s left/right index tracking, `disableLeftScroll`/`disableRightScroll` toggling, `getScrollOffset()` DOM measurement) is never exercised, and the fixture's 2-category list never exceeds `ELEMENTS_IN_VIEW` (hardcoded to the `carouselWidth≥900` value of 3 via a fixed `offsetWidth:1000` mock), so the "there's more to scroll" (`disableRightScroll=false`) branch — the main real-world case for this component — never triggers in any test |
| almLib/components/Catalog | **13 / 13 ✓** | ~65% | Small/mid filter components (`PrimeCheckBox`, `PrimeSelectedFiltersList`, `PrimeCatalogFilterListItem`) EXEMPLARY (each also has a **duplicate spec file in two different test directories** testing the exact same production component); `PrimeCatalogFilters`/`Mobile`/`Search`, `PrimeTrainingCard`, `PrimeTrainingList`, `PrimeTrainingsContainer`, `PrimeCatalogContainer` all STRONG on structure; ~~`PrimeTrainingCardV2.helper.ts` (326 lines, 19 exported functions incl. `canStart`, `handleRedirectionForLoggedIn`, `getActiveInstance`) has no spec anywhere and is wholesale-mocked by the card's own spec — zero real coverage~~ — **FIXED**: new `PrimeTrainingCardV2.helper.spec.ts` (81 tests) covers all 19 functions un-mocked, incl. `canStart`'s 5-condition gate and `handleRedirectionForLoggedIn`'s per-loType routing; 9/9 mutation claims agree (`Validate_audit/claims-trainingcardv2-helper.json`); `PrimeTrainingCardV2.tsx` itself now STRONG (65 tests, 2 skipped — click-handler dispatch closed and mutation-validated via `fixing-react-test-gaps`; the 2 skipped rows are blocked on real production bugs, not test gaps: `actionText`'s useMemo missing `isEnrollExtensionPresent` in its deps, and the extra-actions outside-click effect's stale-ref deps); `PrimeCatalogContainer`'s own ~90-line `getSelectedFilters` filter-chip-building logic is 100% dark because `getQueryParamsFromUrl` is mocked to `{}` in every one of its 44 tests; `PrimeCatalogFiltersMobile.tsx` has a confirmed ~60-line dead-code `useMemo` (`selectedFiltersForDialog`) that's computed but never rendered |
| almLib/components/Common | **8 / 8 ✓** | ~72% | All 8 spec'd components (`ALMBackButton`, `ALMLoader`, `ALMImage`, `ALMTooltip`, `ALMErrorBoundary`, `ALMEffectivenessDialog`, `ALMCustomPicker`, `AlmModalDialog`) are CLEAN→EXEMPLARY — every meaningful branch (incl. tricky ones like the floor-percentage math in `ALMEffectivenessDialog` and the no-op-on-no-match guard in `ALMCustomPicker`) is directly asserted. The area's one real gap is structural: **`ALMExtensionIframeDialog.tsx` (134 lines — `postMessage` JWT-token handling, invoke-point/enroll-result branching, mobile-vs-desktop iframe sizing) is actively used by `ALMFooter`, `PrimeInstancePage`, and `PrimeTrainingPage`, but has no spec anywhere.** `StickyActionBar.tsx` (8-line style wrapper, no branches) also has no spec but is too trivial to matter |
| almLib/components/CustomPages | **8 / 8 ✓** (+7 new specs) | ~85% | **GAPS CLOSED** (was ~50%) — 9 → 17 spec files, 97 → 229 tests (+2 skipped on real production bugs); the dispatch renderer, DOMPurify-backed HTML widget (real DOMPurify), recursive layout, recommendations engine and registry now covered; 289 mutation claims agree. Follow-up pass (2026-10-30) closed the residuals: `ALMPageNotFound` (new spec, 10 tests) and `ALMWidgetInspectMode` (new spec, 15 tests) now covered; `ALMCategoryWidget` heading/description fallbacks + `itemsPerPage` math, `ALMIframeWidget` `|| ''` fallbacks, `ALMWidgetEmptyState` single-prop combinations closed; the stale `widgetRegistry` row corrected. 19 spec files; no open rows remain in this area except the 2 `it.skip`s on production bugs |
| almLib/components/ExternalLearning | **6 / 6 ✓** | ~68% | Utility/hook-facing files (`externalLearningDetailUtils`, `ExternalLearningBreadcrumb`, `ExternalLearningFormFields`) are EXEMPLARY — the last has ~90 tests covering an unusually intricate date-range/min-date validation matrix down to precedence ordering. But the two page-level orchestrators split sharply: `PrimeExternalLearningDetailContainer` is STRONG (32 tests) while **`PrimeExternalLearningAddForm` is WEAK — its 5 tests cover only a Provider-locale prop, leaving a security-relevant access-denial gate (`canAddExternalLearning`), the entire submit-confirm flow, and mobile/desktop layout switching completely unexercised**. Worse, **`InlineEditForm.tsx` (149 lines) — the edit-flow's near-identical counterpart to that same untested submit-confirm flow — has no spec anywhere**, nor does `AttachmentPreviewDialog.tsx` (111 lines, the actual preview-modal rendering). Net effect: both the add-flow and the edit-flow's core submission logic for external learning are essentially unprotected, even though the form-field rendering they both depend on is exhaustively tested |
| almLib/components/Channels | **1 / 1 ✓** | ~75% | `RecordingDetailView.spec.tsx` (27 tests) thoroughly covers breadcrumb nav, hero banner (pattern precedence/accent/watched badge), watch/like/stats, and the full comment thread (post/Enter/paginate/loading/empty/unavailable/error) — gaps are the `canLike:false` term in isolation, the `resolvedPostId` 3-way fallback's middle case (`recording.postId` used when `stats.postId` is absent), and `isPosting`-disables-the-comment-UI |
| almLib/components/CalendarWidget | **1 / 1 ✓** | ~80% | **GAPS CLOSED** (was ~10%, weakest suite) — 20 → 166 tests: the misleading stub tests replaced by tests that drive month grids (28/29/30/31 days), navigation with fetch args, keyboard, filters, detail view, multi-day splitting and timezone placement; 389 mutation claims agree (387 killed + 2 documented survivors for a real stale-closure bug) |
| almLib/components/Community | **29 / 29 ✓** | ~76% | The community board/post/comment/reply system (~28 components). Mostly EXEMPLARY/STRONG with three confirmed production bugs the suite doesn't catch: a broken certification-URL regex (`LinkPreview`), a copy-pasted wrong-prop guard (`ObjectActions`), and a skill-filter visibility guard that only handles `undefined` (not `''`/`,,,`/whitespace) — the last one masked by 3 vacuous assertions that `resetMocks: true` silently defanged. Recurring minor pattern: the "no results found → shows 'No' label" branch of the search-count handler is untested in every container that has one (`BoardList`, `Posts`) |
| almLib/components/Footer | **1 / 1 ✓** | ~60% | ADEQUATE — 16 tests give solid coverage of the styling toggle, link click, disableLinks, and extension-dispatch branches, but the component imports `DOMPurify` and never calls `.sanitize()` before injecting raw HTML via `dangerouslySetInnerHTML` (the spec's own dompurify mock is dead code); the separator CSS-class ternary, the extension button's `disabled` attribute, and an unmatched extension `launchType` are also unasserted |
| almLib/components/GamificationModal | **1 / 1 ✓** | ~50% | ADEQUATE — small file; core points/congrats/image render, leaderboard-link toggle, and both click handlers (Awesome-close, leaderboard-navigate) solidly tested; the 3 misses are peripheral: `DialogContainer`'s native `onDismiss` (ESC/backdrop) is never triggered, and the `themeData?.`/`widgetConfig?.` undefined-fallback paths are unexercised |
| almLib/components/Header | **1 / 1 ✓** | ~75% | STRONG — 22 meticulous tests cover logo/name styling combos, search submit/clear guards (present+absent), children toggle, and JSON-parse-throws; gaps are the SEARCH-page search-text-preserving effect branch (mock always returns non-SEARCH), the neither-LOGO-nor-NAME styling edge case, and one test whose assertion targets the wrong mock (`mockNavigateToCatalogPage` instead of `mockNavigateToCustomPage`) |
| almLib/components/Instance | **4 / 4 ✓** | ~70% | STRONG on the 3 leaf components (`PrimeInstanceItem`/`CardMobile`/`Card` — seat/date/location/progress/instructor/extension branches all well tested); WEAK on the `PrimeInstancePage` orchestrator — sorting, extension-iframe dispatch, the view-toggle buttons, and the language-dropdown/price-gating effects are almost entirely unexercised because the hooks/utils driving them are hardcoded in the mocks to always bypass those branches |
| almLib/components/Masthead | **1 / 1 ✓** | ~85% | **GAPS CLOSED** (was WEAK ~15%) — 5 → 94 tests (+2 skipped on real production bugs); carousel navigation, autoplay, keyboard, swipe, video/Brightcove and announcement mapping now asserted; 177 mutation claims agree |
| almLib/components/NavMenu | **1 / 1 ✓** | ~55% | ADEQUATE — `isItemActive`'s 7-branch active-state logic and `navigateToItem`'s 4 dispatch branches are exemplary (26 tests total); but the entire responsive overflow ("More" dropdown + nested-submenu positioning) is silently dead code in this spec because the real `setTimeout(100)`+`requestAnimationFrame` that recalculates `visibleCount` never fires without fake timers, so `overflowItems` stays empty in every test — plus a real, comment-documented bug (pageId sub-items can never get their own `dropdownItemSelected` highlight) that's flagged in a code comment but never turned into an actual assertion |
| almLib/components/NavigationBar | **1 / 1 ✓** | ~68% | ADEQUATE — `showLogo`/`showOrgName`'s 3-way styling logic, all 4 link hrefs, registration-URL wiring, and the full mobile-menu open/close cycle are all solidly tested (19 tests); but `setActiveButtonCss`'s entire border-highlight effect (and the `setActiveTab` mount/route-change trigger for it) is structurally unverifiable because the test's `getElementById` mock returns a fresh throwaway `<div>` on every call instead of the real rendered node — plus opening the mobile menu creates duplicate `id="home"`/`id="catalog"` elements that no test ever exercises together |
| almLib/components/Notifications | **5 / 5 ✓** | ~65% | Mixed — `PrimeNotificationList`/`PrimeNotificationContainer` STRONG (loading/empty/polling/click-outside all thoroughly tested); `PrimeAnnouncementContainer`/`PrimeNotificationItem`/`PrimeNotificationText` ADEQUATE — the dialog's own dismiss behavior, the icon-selection switch's 4 non-announcement branches, and `PrimeNotificationText`'s entire "reversed placeholder order" code path are all unexercised; two genuinely dead (unreachable) keyboard/effect handlers found along the way |
| almLib/components/PrlPreferenceSection | **4 / 4 ✓** | ~85% | STRONG-to-EXEMPLARY — the best-tested area so far (80 tests across 4 files); `PrlPreference` and `PrlPreferenceSection` in particular exercise nearly every conditional (mobile/desktop × edit/view × levels-enabled combos, save enable/disable logic, success/error/loading save flow) with exact-value assertions rather than presence checks; the few real gaps are `getLevelString`'s label-text differentiation (switch runs but its output is never asserted), an `isEmptyJson({})` true-branch never exercised in `PrlChips`, and the window-`resize` listener effect in `PrlPreferenceSection` (only initial viewport is ever set, never a live resize) |
| almLib/components/PrlWizard | **1 / 1 ✓** | ~45% | WEAK — the init/`getData` lifecycle (show/cannot-show/error, reload-event re-init, cleanup) is solidly tested, but every test drives the same 2-step products→roles happy path with both criteria always enabled; the entire LEVELS wizard step, the back button, all 4 chip add/remove handlers, `updateLevel`, and the products-only/roles-only step-indicator variants are never reached by any of the 13 tests |
| almLib/components/SessionConflict | **1 / 1 ✓** | ~95% | CLEAN — a small async "component" (called directly, not rendered) with no real conditional logic beyond a list `.map` and a `setTimeout` delay; both are precisely tested, including the exact-boundary delay timing (499ms vs. 500ms) |
| almLib/components/Sidebar | **1 / 1 ✓** | ~78% | STRONG — 20 tests thoroughly cover navigation dispatch (incl. missing-method guards), active-state detection, and submenu hover show/hide/click-close; gaps are the parent item's own `menuLinkSelected` CSS class when a *child* route matches (never asserted via className, only the child's own state is checked), submenu positioning/scroll-reset, and `showIcons={false}` (never tested at the component level) |
| almLib/components/Social | **3 / 3 ✓** | ~65% | Mixed, and the whole area is dead code — all 3 spec'd files (plus 3 more with no spec) are headed "Please Do not use this Component" and confirmed unimported anywhere else in `almLib`. `SectionLine` is EXEMPLARY; `RightSideBar`'s tests only check section-header visibility for the follow/leaderboard sections, missing a real bug where those two `<Section>` calls never pass a `data` prop, so their item lists are silently always empty regardless of `followData`/`leaderBoard` content; `LeftSideBar` has a dead `keyPressHandle` (never wired to `onKeyDown`) and an unasserted hover-class DOM side effect |
| almLib/components/StarRatingSubmitDialog | **1 / 1 ✓** | ~90% | EXEMPLARY — unchanged/changed rating gating, submit success (incl. exact 5-second auto-hide and post-hide rating restoration), and submit-error paths are all precisely tested; the only gaps are the `rating` falsy (`0`) edge case and an `errorOnSubmit` state that's set on error but never actually read/rendered anywhere (dead state) |
| almLib/components/UserProfile | **1 / 1 ✓** | ~68% | STRONG — all four handler flows (change→edit, delete, cancel-upload, image-select incl. mixed-type filtering) and their UI state transitions are asserted on observable output; **flakiness confirmed absent by running the spec 6× (13/13 each time)** despite the fake-timers + `waitFor` + Spectrum-`onPress` combo. Gaps: the *successful*-upload UI reset (`setIsUploading(false)`/`setChangeImage(false)` after `updateProfileImage` resolves) is executed but never asserted; the entire `setInterval` progress-polling → `ProgressBar value` path is never advanced or asserted; and the no-image-file `file.name` crash path is unhandled and untested |
| almLib/utils | **32 / 32 ✓** | ~72% | Mixed, trending STRONG. EXEMPLARY/STRONG: `locationCompound`, `price`, `almvc-recording-utils`, `gradebookUtils` (exhaustive it.each + boundary rounding), `catalog` (~33 fns real output asserts), `global` (real module, exact-value branches), `hooks` (every hook+helper), `filters` (real asserts; 1 singleton order-dependence risk). ADEQUATE: `instance`, `prlWizardUtils`, `externalLearning` (branchless delegation), `lo-utils` (half-strong but ~18 type-only/wrong-signature/dup tests — `shouldShowContinueButton` called with wrong args; continue-button/locked-display/flexLP-launch unprotected). **WEAK: `fontLoading`** (tests an inline re-implementation, never imports the module → 0% protection, all 7 removable), **`jsonAPIAdapter`** (core relationship-flattening proxy + enrollment-merge + `parseESResponse` untested — high-value since ~everything depends on it), `breadcrumbUtils`, `dateTime`. `social-utils` trivial-CLEAN. EXEMPLARY additions: `restAdapter` (mock-XHR every callback), `swipeDetector` (real TouchEvent dispatch), `native-extensibility`, `translationService` (all 15 fns), `widgetHelperALM`. All 32 files audited ✓ |
| almLib/store/reducers | **6 / 6 ✓** | ~88% | STRONG-to-EXEMPLARY — pure Redux reducers, the ideal test target, and the specs do it right: 304 tests exercise **each action case plus the default/unknown-action** across all 19 reducers, with the tricky branches asserted — `catalog` offline-trainings (JsonApiParse try-catch, dedupe-by-id, DELETE filter) + `autoCorrectMode` `'false'`-string handling + `snippetType` concat-vs-discussion; `notification` `isUpdate` map-merge + calculate-unread-fallback + `UPDATE_NOTIFICATION` rebuild; `social` item-update-by-id + `findIndex<0` guards + LOAD_COMMENTS/REPLIES "keep other, merge current" + delete filters + previewData; `channels` `SET_VIEWED_POSTS` MAX_VIEWED_CACHE(500) trim; `post`/`small-reducers` all slices. Minor: `social`'s favorite-toggle mutates state in place (functional but a smell). No flakiness; no removable tests of note |
| almLib/hooks/widgets | **9 / 9 ✓** | ~85% | STRONG — and it **closes the biggest gap flagged in `components/Widgets`**: `usePrimeStrip.spec` (49 tests) comprehensively covers the strip data engine the ALMPrimeStrip *component* spec had mocked away — every widget-type branch in `getApiOptions` (MYLEARNING/BOOKMARKS/CATALOG/ADMIN_RECO/TRENDING_RECO/AOI_RECO consolidated+multi_skill/SEARCH with+without query/CATALOG_BROWSER/VIRTUAL_COACH/PERSONALIZED_PATH_STRIP), the **RECOMMENDATIONS_STRIP POST path with roles/skills config + CPENEW/prlCriteria fork**, cursor-vs-offset pagination, maxItemToFetch, shuffle, action-element push, and the recommendation-relationship `updateLearningObject` branch — all asserted. `useSocialLearning` (empty/showExploreBox/userId-guard), `useCalendar`, `useWidgetLayout` (custom-page/multiCard/resize), `useScriptExecution`/`useStyleInjection` (no-code-warn/exec/error/cleanup) all covered. Over-testing in the tiny hooks (`useLeaderboard` 32, `useMasthead` 24 tests for near-trivial hooks; `useALMPrimeWidgets` returns `{}`). 196 tests pass; no flakiness |
| almLib/hooks/useJobAids | **1 / 1 ✓** | ~90% | STRONG — 21 tests cover every branch of the job-aid hook: init `isEnrolled` (enrollment ternary), `handleJobAidClick` (contentTypeUrl→new-tab vs player + mobile→100% dimension), `unenroll` all three catch forks (success→false, generic-error→true+alert, **UPDATE_LO_ERROR→removeTrainingFromList**), `enroll` (success/no-handler-early-return/handler-throws-rethrow), `enrollJobAid`/`unenrollJobAid` handler args, `nameClickHandler` 3-way (url→launch / enrolled→launch / not-enrolled→showAlert with fake-timer setTimeout), `launchJobAid` (enrolled→fetch+open / unenrolled→throw+alert / api-error→alert / **finally→clear JOB_AID_ID param**). Minor gaps: desktop-70%/tablet dimension default and `!enrollmentId` guard not distinctly asserted. No flakiness |
| almLib/hooks/useFocusTrap | **1 / 1 ✓** | ~78% | STRONG — 15 tests cover the scroll-lock lifecycle (isOpen→overflow hidden, false→no-lock, preventScroll=false→no-modify, true→false restore, unmount cleanup), Escape→onClose (and isOpen-false→no-onClose), Tab-on-last→first + Shift+Tab-on-first→last cycling, ArrowDown/Up→onArrowNavigation delegation, custom onKeyDown-before-default + preventDefault-skips-default, and keydown-listener removal on unmount. **Gaps:** `getFocusableElements` visibility/disabled filtering (display:none/visibility:hidden/opacity:0/disabled) is UNCOVERED (all fixture buttons are visible+enabled), and the initial-focus-on-open + `initialFocusIndex` min-clamp and the `restoreFocus` `previousFocus.focus()` are EXEC-ONLY (overflow asserted, focus not). No flakiness |
| almLib/hooks/training | **2 / 2 ✓** | ~91% | STRONG-to-EXEMPLARY — two gradebook memo hooks. `useCourseGradebook` (14 tests, mocks `gradebookUtils`) covers `gradebookOrderedResources` (empty→[]-no-call vs delegate) and `showGradebook` including the `isEnrolled &&` short-circuit (no util call when not enrolled), undefined/null account, and graceful-disabled states. `usePrimeGradebookDerivedMetrics` (23 tests, uses the **real** gradebookUtils) is effectively an integration spec: `isCoursePassed`, `aggregateFormatted` (no-enrollment→dash / formatted / decimal-2dp / **score 0→"0%" not dash** boundary), `summaryState` (NOT_STARTED/IN_PROGRESS/PASSED/FAILED), `progressMetrics`, `passingCriteriaText` (all-modules / required-modules / unavailable / completionCount variants), plus per-instance enrollment isolation (no grade bleed between instances sharing a training) and reattempt FAILED→PASSED transitions. 37 tests pass; no flakiness |
| almLib/hooks/social | **1 / 1 ✓** | ~88% | STRONG — 25 tests over a 67-line hook cover both fetch functions fully: `fetchFollowers` (getALMUser + URL + parse + API-error + getALMUser-null), `fetchFavouriteBoards` (filter param + isLoading true→false + dispatch + empty-boardList + `|| []` undefined-fallback + API-error). Over-tested (~10 removable: `useCallback`-memoization, redux-integration, and config tests are implementation-coupled/trivial). Production has 2 debug `console.log` leaks. No flakiness |
| almLib/hooks/profile | **1 / 1 ✓** | ~82% | STRONG — one 34-test spec (`hooks-profile.spec`) covers **all four** profile hooks (`useProfile` 232L, `useRecommendations` 159L, `useSkills`, `useUserSkillInterest`) with meaningful branch assertions: profile setup + error, `updateProfileImage` success + upload-error, `deleteProfileImage`, account-active-fields success + error-alert, `hasUserPreferencesChanged` (changed/no-change/null-users), `getRecommendationsForType` `isProducts` products-vs-roles fork, `saveUserRecommedations` (POST-response refresh vs 204-fallback-refetch vs throw), skills fetch/search/loadMore/no-next/error, userSkillInterest fetch-on-mount/save/remove/loadMore/error. Minor gaps: `deleteProfileImage` error path and `getRecommendation*` catch branches not distinctly tested. No flakiness |
| almLib/hooks/notifications | **1 / 1 ✓** | ~85% | STRONG — 40 tests over a 451-line, ~13-function hook cover the genuinely tricky branches with real assertions: `markReadSingleNotification` optimistic update **and revert-on-error** and notification-not-found; `updateNotification` **retry recursion + fail-after-max-retries**; `redirectOverviewPage` jobaid→`LaunchPlayer` vs navigate; `fetchNotifications`/`poll` mobile-channels + not-logged-in guard + API error; `fetchAnnouncements`/`getUserNotification` invalid-response + error→null paths; `loadMoreNotifications` error. All the error/rollback/retry logic that usually goes untested is protected here. Minor gaps: `markReadNotification` `data?.length ? data : notifications` fork and `redirectOverviewPage` metadata ternary are only implicitly covered. No flakiness |
| almLib/hooks/lpLeaderBoard | **1 / 1 ✓** | ~88% | STRONG — 25 tests cover the mount effect (check gamificationEnabled), the enabled-vs-disabled fork (fetch trio when enabled, no-fetch when disabled), all four endpoints (leaderboard w/ limit, myRank→currentUser, gamificationSettings→rules), and `getResponse` (RestAdapter.get + headers + JsonApiParse + query params). All branches protected; ~8 redundant init/constant/endpoint tests. Real smell: a stray `import { get } from 'http'` (unused wrong Node import). No flakiness |
| almLib/hooks/loadMore | **1 / 1 ✓** | ~90% | STRONG — 24 tests over a 54-line IntersectionObserver hook cover every branch: observer creation (elementRef present/null/undefined), option merge + `containerId`→`root` (present/non-existent/preserve-custom), `observe`, `isIntersecting` true→callback / false→no-callback / callback-instanceof-Function, cleanup `unobserve` (on unmount / no-observer / dep-change), and re-creation on callback/items/containerId/options change. Over-tested (~6 redundant dependency-change/edge tests) but fully protected. No flakiness |
| almLib/hooks/instance | **1 / 1 ✓** | ~90% | STRONG — 35 tests cover the fetch effect (success/error/custom-include/refetch-on-id-change/empty), `activeInstances` filter (Active+deadline-not-passed OR enrollment, no-instances/undefined/passed-deadline), localized-metadata (no-training→empty), `selectInstanceHandler` nav, `getSummary` then/catch, `extensionLocalizedMetadata` undefined-guard, `loFormat` ternary, `languageText` ternary, and the intricate nested `seatsAvailableText` (seats>0 / waitlist-WAITING / no-seats / CR-VC-no-limit / empty) — all branches. No flakiness; light redundancy |
| almLib/hooks/footer | **1 / 1 ✓** | ~88% | STRONG — 31 tests cover both config paths (props-based `injectCssString`+dedup vs account `templatesConfig` JSON.parse → footerStyling/footerContent → CSS/HTML fetch with `returnOrigin=true`), the CSS inject/remove-existing/not-twice logic, `DOMPurify.sanitize` + all 3 `afterSanitizeAttributes` link-target hook branches (`target=_blank`, `xlink:show` for xlink:href and href), and every error path (JSON-parse, CSS-fetch, HTML-fetch, continue-after-CSS-error). All branches protected; ~5 redundant init/props-edge tests. No flakiness |
| almLib/hooks/feedback | **1 / 1 ✓** | ~90% | STRONG — 37 tests protect every branch of the 124-line L1-feedback hook: `handleL1FeedbackLaunch` (incl. notificationId provided-vs-not), `getNotificationsForUser` `!userId` guard, `fetchCurrentLo` (includes + `catch` 400→closeFeedbackPopUp vs non-400→no-op + `!response`→undefined), `submitL1Feedback` (success + throw + content-type + stringify + undefined-enrollment), `closeFeedbackWrapper` reset. Moderate redundancy (~12 removable: 6 per-field init-state tests + 6 per-field reset tests re-prove single multi-field state updates). No flakiness; a stray `console.log` in `closeFeedbackWrapper` (production debug leak) |
| almLib/hooks/externalLearning | **5 / 5 ✓** | ~90% | STRONG-to-EXEMPLARY — the **best-tested hooks area** in the audit. `useExternalLearningForm` (58 tests) is EXEMPLARY: every branch of `handleFiles` (empty/multiple/invalid-mime/too-large/upload-success/null/throws), `buildPayload` (date startDate/endDate/both/none, score, duration period-uppercase/default/weeks, checkbox, disabled/attachments exclusion, JSON:API shape, null-settings), and `validateForm` (all core + custom field types incl. `checkTimestamp` and disabled-skip) is asserted with specific values. `useExternalLearning` (pagination + loadMore chaining + isLoadingMore), `useExternalLearningDetail` (reviewer present/absent/no-name, field enrichment found/not-found, localized-record vs default translation, null-fields), `useExternalLearningAddForm`/`Settings` (fetch success/null/undefined/error-status/generic + submit) all STRONG. Meaningful assertions throughout (a shared `createRenderHook` util, real `act(async)`), minimal redundancy. 96 tests pass; no flakiness. Only micro-gap: the reviewer-fetch `.catch(()=>'')` path (`getUserById` never rejects) |
| almLib/hooks/customPages | **5 / 5 ✓** | ~72% | STRONG — the best-tested hooks area so far. `useStripScroll` (33 tests) genuinely covers the scroll mechanics — `onScroll` fetch-trigger, disable-icon computation, `rollAPage`, timer debounce via fake timers — that were left *un*tested in the ALMPrimeStrip component. `useALMCategoryWidget` (paginated fetch + parse) and the two tiny hooks `useWidgetInspectMode`/`useCategoryCard` (every branch protected, though over-tested). The one real gap: **`useALMCoursePathWidget`'s recommendation path is UNCOVERED** — its 53 tests exercise only the *training* branch (`getCoursePathWidgetTrainings` for catalog/MYLEARNING/SKILLS); the ADMIN/TRENDING/AOI/DISCOVERY recommendation-type switch (`getCoursePathWidgetRecommendations`, AOI consolidated-vs-multi_skill, `recommendationConfig` products/roles/skills, CPENEW branch) is never called (0 references in the spec). Bookmark handlers + the 4-branch bookmark-changed event + enrollment ARE covered. 178 tests pass; no flakiness. Redundancy is moderate (~35 removable across the two tiny hooks) |
| almLib/hooks/compliance | **1 / 1 ✓** | ~85% | **GAPS CLOSED** (was WEAK ~20%) — `useCompliance` 28 → 68 tests (67 run, 1 skipped on a real production bug); data engine (categorize, pagination, batch fetch, alt-completion, label filtering, scroll gate, chained effects) now driven with real responses; 129 mutation claims agree |
| almLib/hooks/community | **11 / 11 ✓** | ~85% | STRONG branch protection but **heavily bloated** — the inverse of the catalog problem. These are thin RestAdapter-wrapper hooks (1073 lines of production) tested by **429 tests across 8603 lines of spec** (~8:1). Every meaningful branch IS protected: `usePost`'s POLL/`isResourceModified`/BAD_WORD-throw, `getPollPostObject` empty-option filtering + sequential IDs, `useBoards`' `getSelectedSkill` (empty/not-in-list→first) + `myBoards` + error-dispatch-empty, `usePosts`' `searchPostResult` BOARD/SKILL/empty-skill types, and the pagination `!next` guards + JSON:API dispatch across every hook. The waste is ~30-40% of tests: `useCallback`-memoization/stable-reference assertions (implementation-coupled), parameterized "different IDs" URL dups, "URL without trailing slash", and "calls getALMConfig each operation" count checks. 429 tests pass; no flakiness. Assessed via full production read + full read of representative specs + targeted branch-coverage verification across the rest |
| almLib/hooks/channels | **4 / 4 ✓** (+1 new) | ~85% | **GAPS CLOSED** (was WEAK-to-ADEQUATE ~35%) — 37 → 135 tests across 6 suites; the interactive recording hooks (optimistic like with rollback, comments, view tracking) now genuinely tested; 173 mutation claims agree; no production bugs found |
| almLib/hooks/catalog | **6 / 6 ✓** | ~85% | **ALL GAPS CLOSED** — was WEAK-to-ADEQUATE (~33%). `useTrainingPage` 3 → 253 tests (loading/effects/memos + all ~30 handlers), `useFilter` 14 → 65, `useTrainingCard` 13 → 42 (`cardClickHandler` 22 branch tests), `useCatalog` 20 → 35, `useSearch` 30 → 34, `useTrainingPageHelper` 29 → 22 (7 redundant deleted). 658 mutation claims across the area, all agree. No production bugs found; two oddities noted (useSearch trimmed-vs-untrimmed Redux query; `updateCertificationProofUrl` non-JSON `responseText` SyntaxError) |
| almLib/hooks/badges | **1 / 1 ✓** | ~80% | STRONG — the tricky part (PDF-download job-polling with `setInterval`) is handled well: `jest.useFakeTimers` + `advanceTimersByTime(2000)` drive the poll, and the COMPLETED path asserts the real `<a>` click + `href === s3Url` + attributes. Fetch/loggedin/no-userId guards, error paths (badges/pdf/img all assert `console.error`), and image download all covered. **Flakiness confirmed absent (3× run, 18/18);** the spec explicitly clears the polling interval to prevent leak. Gaps: the getDownloadLink *non*-COMPLETED (keep-polling) branch is UNCOVERED, and the "response without badgeList/next" + "empty userBadgeList" tests only assert the API was called, not the `|| []`/`|| ''` dispatch payload (EXEC-ONLY). 1 redundant image test |
| almLib/hooks/author | **1 / 1 ✓** | ~72% | STRONG — a 204-line Redux-backed author hook; most functions have **both** success and error paths asserted (fetchTrainings success + 404/500 error, loadMore next-empty/success/error, bookmark add/remove success + failure, enroll-failure translated, hasMoreItems both, internal-vs-external `getUserDetails` dispatch). **Gaps:** `updateLearningObject`'s and `enrollmentHandler`'s *success* paths are UNCOVERED (only their throw paths are tested); `getUserDetails` success sets `authorDetails` but no test asserts the resulting state (EXEC-ONLY), and its `catch → throw` is untested; the `index === -1` bookmark-not-found branches and the `response?.x || fallback` defaults are unexercised. Real smell: a stray `import { Light } from 'three'` pulls in three.js for nothing. No flakiness |
| almLib/hooks/account | **1 / 1 ✓** | ~80% | STRONG branch protection but **wasteful** — a 46-line fetch-on-mount hook with no transformation logic, tested by 15 tests of which **~9 are removable** (7 near-identical success-value pass-throughs: minimal/full/empty/null/undefined/extra-props/mislabeled-"AbortController", plus 2 redundant call-once variants and 1 WEAK `typeof unmount === 'function'` cleanup test). Real branches covered: init-empty, success `setAccount`, AbortError-silent-catch, unmount cleanup `setAccount({})`, effect-runs-once. **Gap:** the non-AbortError `throw error` rethrow branch is UNCOVERED (no test rejects with a generic error). **Code smell:** the `AbortController` is created and `.abort()`ed but its `.signal` is never passed to `getALMAccount`, so it can never actually cancel the fetch (dead). No confirmed flakiness |
| almLib/contextProviders/CommerceContextProviders | **1 / 1 ✓** | ~100% | EXEMPLARY (CLEAN) — a 28-line gate: both branches of `usageType !== 'aem-commerce'` are asserted (non-commerce → children only + Apollo provider absent; commerce → the `React.lazy` provider resolves, awaited via `findByTestId`). No gaps, no flaky signals (async lazy import correctly awaited), no removable tests |
| almLib/contextProviders/CommerceApolloProvider | **1 / 1 ✓** | ~85% | STRONG (near-EXEMPLARY) — the auth-link header logic (Bearer token vs empty, store vs `'default'`, header spread) and the error-link handler (graphql-authorization → logout+redirect, non-auth ignored, network-error log, all-clear no-throw) are all both-sided and asserted on the *actual closure return / mock effects*, not just render. **Determinism confirmed by 3× run (8/8 each).** The two gaps are the module-load `uri = graphqlProxyPath \|\| commerceURL` primary branch (only the fallback is asserted, so dropping the proxy preference wouldn't be caught) and the `extensions?.` optional-chain guard (never exercised with a missing `extensions`). The spec's capture-fn-before-resetMocks and `doMock`+`resetModules` patterns are correct for testing module-load-time closures |
| almLib/components/Widgets | **10 / 10 ✓** | ~55% | Sharp split: the small components are exemplary, the large orchestrators + **both helpers** are under-protected. `ALMBrowseCatalog`/`ALMCustomContentBox` EXEMPLARY (every branch both-sided); `ALMSimpleRowLayoutEngine`/`ALMLeaderboard`/`ALMSocialLearning`/`ALMPrimeRecommendations`(.tsx)/`ALMPrimeStrip`(.tsx) STRONG on their visible states. **Biggest risks:** `recommendations.helper.ts` (202L — `getSeeAllLink` query-building + 5-case `makeStripsConfig`) is **mocked in its only spec and has no spec of its own → 100% dark**; `ALMPrimeStrip.helper.ts` covers only **3 of ~21 exported functions** (`sendSkipLinksEvent`, `getEmptyActionCardDetails`, `showActionElement`, `updateLOBookmark`… all untested); `ALMCompliance.tsx` (1190L) leaves `addDonutSvgPath` (~140L geometry) executed-only, `renderComplianceDonut` never rendered (fixture always `hasEmptyEnrollmentList`), and the entire keyboard-nav (`keydown`) untested; `ALMPrimeWidgets.tsx`'s whole event runtime (`loadMoreStrips`/`hideExtraStrips`/`doForceLayout`/resize/window-message) is dark; `ALMPrimeStrip`'s `onScroll` + all card-callback handlers are dark (card mocked). **193 tests, all pass; 0 confirmed flaky** (Recommendations + Compliance each run 5×). Real bugs the suite doesn't catch: `getStripMetaInfo`'s dead `numRows=2` (immediately overwritten by `numRows=1`), `ALMPrimeWidgets`'s `FORCE_RELAYOUT` listener added-but-never-removed (cleanup leak), `ALMSocialLearning`'s dead `handleMentionClick`, and a leftover `console.log` in `ALMPrimeRecommendations` |
_Estimate = MEANINGFULLY-PROTECTED ÷ (all meaningful branches − cannot-determine), by reading not instrumentation._

## Findings

_Verdict scale: EXEMPLARY > STRONG > ADEQUATE > WEAK. `Rm` = removable/no-value tests._

## components/TrainingOverview

**22/22 spec files audited (AREA COMPLETE — PrimeTeamPanel added 2026-09-24 as a new M47 component)
· ~72% protected-branch (estimate) · Verdict: STRONG on small/medium components, WEAK-to-ADEQUATE on
the large containers.** Zero flakiness across the whole area (user-event v7 is synchronous; every
timer/async UI — gradebook popover, share menu, cert-proof, download-gating — uses
jest.useFakeTimers / act() correctly; the debounced header handler is mocked to sync). Removable
tests: ~5, all low-severity. Clear pattern: **leaf & mid components are well-to-exemplary tested;
the big orchestrators are under-tested.** Ranked gaps — (1) ~~**PrimeCourseOverview** WEAK: 661L
tabbed component, 2 tests, notes/discussion/testout tabs untested~~ — **FIXED**: 46 tests, all 5 rows closed, 52/52 mutation claims agree; (2) ~~PrimeTrainingPageMetadata
ADEQUATE: 3657L, action-button state machine (12+ actions) + flex-LP enrollment engine +
cart/share/unenroll untested~~ — **FIXED**: all 8 originally-named gap rows FIXED; a 2026-09-07
independent single-file re-audit then found 9 more real gaps missed by those "FIXED" rows
(`isButtonDisabled()`/`shouldDisableRevisit()` themselves, `showEnrollmentInfoText`, new-style
author objects, registerInterest dispatch, extension-blocked enroll text, guest-mode,
preview-disable, download-completed delete) — all subsequently closed too, 134 tests total (was 36),
76/76 mutation claims agree (see per-file detail below), no open rows remain; (3)
**PrimeTrainingPage** ADEQUATE: 1484L, cert-upload/extension/instance-redirect/flex-LP untested; (4)
**PrimeCourseItemContainer** ADEQUATE: flex-LP instance-switch validation untested (M47
team-activity banner gap closed 2026-09-24 — 5 tests, 4/4 mutation-validated; sibling
**PrimeTeamPanel** had zero spec file at all, also closed — 5 tests, 5/5 mutation-validated); (5)
~~PrimeModuleItem EXEMPLARY but file-upload + VC-sessions-template still uncovered~~ — **FIXED**:
all 7 original findings plus 3 more found by an independent re-audit (isParentFlexLP,
showReattemptButton's dead branch, VC session recordings) closed and mutation-validated, 10/10 (see
per-file detail below); a 2026-09-23 review comment on the M47 team-submissions PR then found 38
newly-added symbols with zero coverage — 11 more gaps closed and mutation-validated, 11/11, 118
tests total (was 107).

### Group summary

| Spec                                                                          | Verdict   | Tests | Flaky | Rm  | Headline                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------- | --------- | ----: | :---: | :-: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PrimeModuleItem](#primemoduleitem)                                           | EXEMPLARY |   118 |   0   |  0  | all 10 findings (7 original + 3 from re-audit) FIXED and mutation-validated; +11 M47 team-submission gaps also FIXED                                                                                                                                                                                                                               |
| [PrimeGradebookModuleTable](#primegradebookmoduletable)                       | EXEMPLARY |    57 |   0   |  0  | also the only test of PrimeGradebookModuleRow; essentially fully protected                                                                                                                                                                                                                                                                         |
| [PrimeNoteItem](#primenoteitem)                                               | STRONG    |    30 |   0   |  0  | marker formatting + module-lock timing fully asserted                                                                                                                                                                                                                                                                                              |
| [PrimeTrainingGradebookSummary](#primetraininggradebooksummary)               | STRONG    |    29 |   0   |  2  | popover deterministic via fake timers; 2 weak/redundant touch tests                                                                                                                                                                                                                                                                                |
| [PrimeModuleList](#primemodulelist)                                           | STRONG    |    17 |   0   |  0  | lock matrix well covered; checklist sub-branches uncovered                                                                                                                                                                                                                                                                                         |
| [PrimeNoteList](#primenotelist)                                               | STRONG    |    15 |   0   |  0  | clean list component; separators + passthrough asserted                                                                                                                                                                                                                                                                                            |
| [PrimeDiscussionItem](#primediscussionitem)                                   | STRONG    |    14 |   0   |  0  | delete visibility + catch/finally retry asserted                                                                                                                                                                                                                                                                                                   |
| [PrimeGradebook](#primegradebook)                                             | STRONG    |    14 |   0   |  0  | wrapper + derived-metrics integration asserted                                                                                                                                                                                                                                                                                                     |
| [PrimeDiscussionList](#primediscussionlist)                                   | STRONG    |     7 |   0   |  0  | clean; empty/sort/delete asserted                                                                                                                                                                                                                                                                                                                  |
| [PrimeTrainingGradebookBanner](#primetraininggradebookbanner)                 | ADEQUATE  |     6 |   0   |  1  | presentational; 1 mergeable redundant test                                                                                                                                                                                                                                                                                                         |
| [PrimeTrainingRelatedLoList](#primetrainingrelatedlolist)                     | STRONG    |    43 |   0   |  2  | thorough modal/see-all behavior; a few always-true / tautological assertions                                                                                                                                                                                                                                                                       |
| [PrimeTrainingRelatedLO](#primetrainingrelatedlo)                             | STRONG    |    14 |   0   |  0  | bookmark toggle + navigation + keyboard all asserted                                                                                                                                                                                                                                                                                               |
| [PrimeTrainingPageExtraDetailsJobAids](#primetrainingpageextradetailsjobaids) | STRONG    |    13 |   0   |  0  | enroll/unenroll + alert effect + hook wiring asserted                                                                                                                                                                                                                                                                                              |
| [PrimeTrainingOverview](#primetrainingoverview)                               | STRONG    |    14 |   0   |  0  | loType dispatcher well covered; external-LO branch untested                                                                                                                                                                                                                                                                                        |
| [PrimeLPItemContainer](#primelpitemcontainer)                                 | STRONG    |    19 |   0   |  0  | collapse + section labels + child-prop passthrough + flex visibility asserted                                                                                                                                                                                                                                                                      |
| [PrimeTrainingItemContainerHeader](#primetrainingitemcontainerheader)         | EXEMPLARY |    37 |   0   |  0  | complex header fully asserted; debounce mocked to sync so no flakiness                                                                                                                                                                                                                                                                             |
| [PrimeCourseItemContainer](#primecourseitemcontainer)                         | ADEQUATE  |    23 |   0   |  0  | collapse/visibility + team-banner (M47) covered; entire flex-LP instance-switch validation untested                                                                                                                                                                                                                                                |
| [PrimeTeamPanel](#primeteampanel)                                             | STRONG    |     5 |   0   |  0  | M47: had zero spec file — added and fully mutation-validated (5/5)                                                                                                                                                                                                                                                                                 |
| [PrimeCourseOverview](#primecourseoverview)                                   | STRONG    |    46 |   0   |  0  | all 5 original gaps FIXED; 52/52 mutation claims agree (was 2 tests, WEAK) |
| [PrimeTrainingOverviewHeader](#primetrainingoverviewheader)                   | EXEMPLARY |    36 |   0   |  0  | complex header incl. cert-expiry + share fully asserted; fake timers correct                                                                                                                                                                                                                                                                       |
| [PrimeTrainingPage](#primetrainingpage)                                       | ADEQUATE  |    21 |   0   |  0  | 1484L orchestrator: render-conditionals covered; interactive flows untested                                                                                                                                                                                                                                                                        |
| [PrimeTrainingPageMetadata](#primetrainingpagemetadata)                       | STRONG    |   134 |   0   |  0  | 3657L: every gap row now FIXED (including 9 found by an independent 2026-09-07 re-audit: `isButtonDisabled()`/`shouldDisableRevisit()`'s own branches, `showEnrollmentInfoText`, new-style author objects, registerInterest dispatch, extension-blocked enroll text, guest-mode, preview-disable, download-completed delete) — no open rows remain |

### Per-file detail

#### PrimeModuleItem — EXEMPLARY (all 10 original findings + 11 M47 team-submission gaps FIXED and mutation-validated)

118 tests (was 107, was 103, was 88) · flaky 0 · removable 0

_Covered:_ icons & fallback; inert aria-disabled (5 boundary cases); resourceClickHandler
(guest/preview/retired/canLaunch/linkedIn/**isParentFlexLP vs course LP-unenrolled formula**);
itemClickHandler (prereq/preview/updatePlayerLoState); 11 deep-link autoplay cases; file-submission
switch (4 states) **plus the upload flow itself** (real file-input change event, success + empty-URL
paths); checklist status; LTI banner; weightage/scoring/geography/credit-duration; **filename
truncation** (>15 chars and ≤15 chars, exact-string asserted); **VC session-link completion-deadline
guard** (past → confirmation dialog, future → opens location); **VC session recordings** (visible vs
`isHidden`-filtered); **same-day vs multi-day session date formatting**; **calculateAttemptsLeft's
PLAYER_CLOSE branch** (exact `attemptsLeft: 1` text asserted); **attemptDescription's
no-attempts-left label** and its **infinite+started `showReattemptButton()` branch** (previously
dead code for tests). M47 team submissions: **team assignment gating**
(`hideTeamSubmission`/`isNotAssignedToTeam` derived from real `trainingInstance.team`); **all 4 team
submission-state branches** (PENDING_SUBMISSION/PENDING_APPROVAL/APPROVED incl. the
`reviewerApprovalEnabled` label gate in both directions/REJECTED); **evaluation-plan dialog**
(`handleEvaluationPlan`/`getRubricAssessment` — rubric absent, author-hidden, and real fetch+render
cases); **evaluation-result dialog** (`handleEvaluationResult`/`getEvaluationResult` — real
fetch+render, and the loading-state shell).

A review comment on PR #2709 (almAI) found this file's 38 changed/added team-submission symbols had
zero test coverage — no test named `isTeamActivity`, `showFileSubmission`, `handleEvaluationPlan`,
or either new dialog. All 11 gaps below were closed via the `fixing-react-test-gaps` skill (4 new
describe blocks) and empirically validated — every mutation named is killed
(`Validate_audit/claims-moduleitem-teamsubmission.json`, 17/17 agreement).

Post-merge, live QE testing (not an audit finding) surfaced that `reviewerApprovalEnabled`/
`enableGradeScoring` had been wired to a `?evalVariant=` dev-preview fallback because the team
assumed 2 new backend fields (`reviewerApprovalRequired`/`hasQuiz`) were needed. Backend code
tracing proved both are unnecessary: `submissionState` reaching APPROVED/REJECTED already implies
reviewer approval was required (verified against `public-api`'s `getFileSubmissionState`, whose
`internalReviewerApprovalRequired` source field is `@AcapJsonApiIgnore`d on purpose), and a real
`loResourceGrade.maxScore > 0` already signals scoring is enabled. `evalVariant` and the
`reviewerApprovalRequired`/`enableGradeScoring` model fields were deleted entirely in favor of
deriving both flags from data already fetched; the now-impossible "approved but reviewer-approval-
disabled" test scenario was removed and replaced with 2 tests proving the `maxScore`-based
derivation (see table below).

An earlier independent, from-scratch re-audit (ignoring this ledger, single-file scope) found 3
additional gaps beyond the original 7: `isParentFlexLP` was never once set to `true` anywhere in the
spec (making the LP-specific `isNotEnrolled` formula indistinguishable from the course formula),
`attemptDescription`'s `infiniteAttempts && dateStarted` branch was unreached (making
`showReattemptButton()` fully dead code), and the entire VC session-recordings block (incl. the
`isHidden` filter and the real `buildRecordingLaunchUrl`/`isALMVC` helpers) had no test at all. All
10 rows below (7 original + 3 new) were closed via the `fixing-react-test-gaps` skill and
empirically validated — every mutation named is killed (`Validate_audit/claims-moduleitem.json`,
10/10 agreement). Two production-adjacent test mocks (`isSameDayInTimezone`, plus
`courseIsNotCrVcOrTimingEnabled`/`disableStart`/`filterLoReourcesBasedOnResourceType` used elsewhere
in this file) were converted from static functions to `jest.fn()` so they could be overridden per
test — they were previously untestable in principle, not just untested.

| Item                                                                                | Kind   | Finding | Why / change a bug could slip through                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hideTeamSubmission gating (`isPartOfParentLO \|\| isNotAssignedToTeam`)             | branch | FIXED   | closed by "Team activity — assignment gating" (not-assigned-to-team hides submission UI, still shows the "Team activity" label); mutation (`\|\|`→`&&`) validated killed                                                                          |
| isNotAssignedToTeam derivation (`!(trainingInstance)?.team`)                        | branch | FIXED   | closed by "Team submission-state branches" (assigned team via a real `trainingInstance.team` fixture); mutation (drop the negation) validated killed                                                                                              |
| PENDING_APPROVAL team-activity label + view/change-submission link                  | branch | FIXED   | closed by `pendingApproval_showsReviewPendingAndViewChangeSubmissionLink` (exact translation-key assertion); mutation (wrong key) validated killed                                                                                                |
| APPROVED label — split "Evaluated" + colored "(Submission approved)" suffix        | branch | FIXED   | Design change (2026-09-25): row text changed from a single "Submission approved" label to a two-part "Evaluated (Submission approved)" ("Evaluated" muted, suffix colored). Closed by `approved_showsEvaluatedAndApprovedInlineLabelAndEvaluationOutcomeLink`; mutations (swap the inline suffix key) validated killed |
| enableGradeScoring derivation (`(loResourceGrade?.maxScore ?? 0) > 0`)               | branch | FIXED   | closed by `loResourceGradeMaxScorePositive_showsScoringSectionUsingMaxScoreNotScore` (score=0, maxScore=100 → shown) and `loResourceGradeMaxScoreZero_hidesScoringSectionDespiteNonZeroScore` (score=67, maxScore=0 → hidden); mutations (swap `maxScore`→`score`, `>`→`>=`) both validated killed |
| REJECTED label — split "Evaluated" + colored "(Submission rejected)" suffix         | branch | FIXED   | Same design change as APPROVED above, applied to REJECTED. Closed by `rejected_showsEvaluatedAndRejectedInlineLabelAndCommentsLink`; mutation (swap the inline suffix key) validated killed                                                       |
| COMPLETED submission state — was entirely unhandled                                 | branch | FIXED   | Real bug found while implementing the "Evaluated" design change (2026-09-25): public-api's `getFileSubmissionState` returns `COMPLETED` (not APPROVED/REJECTED) whenever reviewer approval isn't required and the module was evaluated — the switch statement had zero case for it and silently fell into PENDING_SUBMISSION's rendering (upload button, "no submissions" text) even though the module was already evaluated. Added a real `case COMPLETED:` — team activities show a plain "Evaluated" label (no colored suffix) + the evaluation-result link; individual (non-team) submissions intentionally fall back to the unchanged PENDING_SUBMISSION rendering (no dedicated UI exists for that combination yet, out of scope). Closed by `completed_reviewerApprovalNotRequired_showsPlainEvaluatedLabelWithoutColoredSuffix` and `completed_individualSubmission_fallsBackToPendingLabelUnchanged`; mutation (flip the isTeamActivity guard) validated killed |
| REJECTED comments link — always shown (dropped stray `?comments=0` gate)            | branch | FIXED   | closed by `rejected_showsEvaluatedAndRejectedInlineLabelAndCommentsLink`; mutation (hide the whole branch) validated killed. Found while auditing dev overrides: this row had a `noCommentsParam` gate the identical APPROVED row never had, and the dialog already has a real, data-driven "no comments" placeholder |
| additionalRemarks real passthrough (dropped stray `?comments=0` force-undefined)     | branch | FIXED   | closed by `resultRemarksPresent_showsRealRemarksNotPlaceholder` (real remarks render) and `resultRemarksAbsent_showsNoCommentsPlaceholder` (absent remarks fall back to the dialog's own placeholder); mutation (hardcode undefined) validated killed |
| enableEvaluationPlan derivation (`!!loResource.rubric`)                             | branch | FIXED   | closed by `noRubricAttached_hidesEvaluationPlanLink`; mutation (hardcode `true`) validated killed                                                                                                                                                 |
| canViewEvaluationPlan's `canLearnerSeeEvaluationPlan` term                          | branch | FIXED   | closed by `rubricAttachedButLearnerCannotSeePlan_hidesLinkDespiteRubric`; mutation (drop the term) validated killed                                                                                                                               |
| handleEvaluationPlan → getRubricAssessment fetch (args + real render)               | branch | FIXED   | closed by `rubricAttachedAndVisible_clickingLinkFetchesAndRendersRubricQuestions` (asserts exact `(trainingId, loResourceId, locale)` args and the fetched question text rendering); mutation (swap trainingId for loResourceId) validated killed |
| mapToEvaluationResultViewModel real-data mapping (`submittedBy`)                    | branch | FIXED   | closed by `click_fetchesWithLoResourceGradeIdAndLocale_rendersRealSubmittedBy` (asserts the real fixture value renders post-fetch); mutation (drop real data) validated killed                                                                    |
| evaluation-result loading/error dialog shell                                        | branch | FIXED   | closed by `whileFetchPending_showsLoadingState` (fetch promise never resolves); mutation (invert the loading/error ternary) validated killed                                                                                                      |

| Item                                                                                                               | Kind   | Finding | Why / change a bug could slip through                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------ | ------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| fileSelected upload flow (getUploadInfo→uploadFile→setSubmissionState)                                             | branch | FIXED   | closed by `fileSelected_uploadSucceeds_flipsStateToPendingApprovalAndStoresUrl` + its empty-URL sibling; mutation (`PENDING_APPROVAL`→`DRAFT`) re-validated killed                                                                             |
| getSubmissionFileName >15-char truncation                                                                          | branch | FIXED   | closed by the two `getSubmissionFileName_*` tests (exact truncated string + unchanged-short-name); mutation (`substring(0,15)`→`substring(0,5)`) re-validated killed                                                                           |
| getSessionsTemplate: handleVcUrlClick isSessionPassed guard                                                        | branch | FIXED   | closed by "VC session link — completion-deadline guard" (past vs future `completionDeadline`); mutation (`isSessionPassed`→`!isSessionPassed`) re-validated killed                                                                             |
| seat-limit "no limit" fallback (showSeatLimit = seatLimit >= 0)                                                    | branch | FIXED   | closed by the "Seat limit" describe block — seatLimit=0/20/-1 cases; mutation (`>=0`→`>0`) re-validated killed                                                                                                                                 |
| getTimeInfo same-day vs multi-day date                                                                             | branch | FIXED   | closed by "getTimeInfo — same-day vs multi-day date formatting"; mutation (`isSameDayInTimezone`→`!isSameDayInTimezone`) re-validated killed                                                                                                   |
| calculateAttemptsLeft PLAYER_CLOSE→1                                                                               | branch | FIXED   | closed by "PLAYER_CLOSE criteria with attempts over the max" (asserts the exact `alm.mqa.attemptsLeft: 1` text); mutation (`return 1`→`return 0`) re-validated killed                                                                          |
| attemptDescription attemptsLeft<=0 (noAttemptLeft)                                                                 | branch | FIXED   | closed by "non-PLAYER_CLOSE criteria with attempts exhausted exactly" (asserts the noAttemptLeft label text directly, previously only executed); mutation (label swap) re-validated killed                                                     |
| resourceClickHandler isNotEnrolled: `isParentFlexLP` term (`!isParentFlexLP && !isRootLOEnrolled`)                 | branch | FIXED   | closed by "resourceClickHandler — isParentFlexLP / LP-unenrolled formula" (isParentFlexLP=false vs true, isRootLOEnrolled=false held constant); mutation (drop the `!isParentFlexLP &&` term) validated killed                                 |
| attemptDescription `infiniteAttempts && dateStarted` branch (`showReattemptButton()` vs `displayNoLimitAttempt()`) | branch | FIXED   | closed by `multipleAttempt_hasQuiz_infinite_startedWithAttemptInfo_showsReattemptButtonViaShowReattemptButton` (dateStarted + `learnerAttemptInfo` both set); mutation (invert the `loResource.learnerAttemptInfo ?` ternary) validated killed |
| VC session recordings `isHidden` filter (`sessionRecordingInfo` useMemo)                                           | branch | FIXED   | closed by the "VC session recordings" describe block (one visible + one `isHidden:true` recording); mutation (drop the `!rec.isHidden` filter) validated killed                                                                                |

#### PrimeGradebookModuleTable — EXEMPLARY

57 tests · flaky 0 · removable 0

_Covered:_ meta-separator combinatorics (0/1/2 dots); status pill
(passed/failed/inProgress/notStarted); score dash/percent/fraction/highest; weight
none/zero/positive/fractional-no-round; mobile scroll-fade show/hide/re-show; content-locale
fallback; full a11y (scope, aria-label, title, focus order); contribution tooltip toggle.

| Item                                                                     | Kind | Finding          | Why / change a bug could slip through                                                                                                      |
| ------------------------------------------------------------------------ | ---- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| asserts absence of a nonexistent gradebook-optional pill                 | test | LOW (vacuous)    | feature never rendered; `hasOptionalLoResources` prop is destructured but unused in the component — keep or drop, no protection either way |
| gradebookUtils helpers (getModuleStatusPill / getModuleScorePercent / …) | note | CANNOT-DETERMINE | exercised real here but their own branch maps belong to the utils area — judged there                                                      |

#### PrimeNoteItem — STRONG

30 tests · flaky 0 · removable 0

_Covered:_ marker fmt (video/audio/CP-slide/pdf/non-elearning/unknown); module-lock timing
(current/last attempt end, lock passed); whitespace→delete boundary; LP/cert updatePlayerLoState;
launch-player args.

| Item                           | Kind   | Finding              | Why / change a bug could slip through                                                                               |
| ------------------------------ | ------ | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| marker-absent junk-format path | branch | EXEC-ONLY (cosmetic) | marker="" produces NaN:NaN text in a hidden span; the visibility branch itself is asserted, so effectively harmless |

#### PrimeTrainingGradebookSummary — STRONG

29 tests · flaky 0 · removable 2

_Covered:_ variant icon/text incl unknown-state null fallback; passing-score no-round boundaries
(70.125, 74.9, 0/null/undefined); popover open/hide-after-grace/escape/blur/focus-within — all with
jest.useFakeTimers so deterministic.

| Item                                                    | Kind   | Finding                  | Why / change a bug could slip through                                                                                          |
| ------------------------------------------------------- | ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| "opens the popover when the info button is clicked" | test | FIXED — deleted | WEAK test removed; suite stays green; popover content still asserted by the main tooltip test (claims remove each paragraph → killed) |
| "popover contains both tooltip paragraphs (smoke test)" | test | FIXED — deleted | redundant with the main tooltip describe block |
| onFocus={show} (focus opens popover) | branch | FIXED | focus test now fires `focusIn` (React 17 listens for focusin, so `fireEvent.focus` never reached `onFocus`) and asserts the popover shows + `aria-expanded=true`; mutation-validated |

#### PrimeModuleList — STRONG

17 tests · flaky 0 · removable 0

_Covered:_ isModuleLocked matrix via data-can-play: isLocked, order-enforced, first-child-training
(parent enforced / not-first / trainingEnforced), prework-testout unlocked, no-enrollment
first-unlocked/rest-locked, prereq-enforced lock.

| Item                                        | Kind   | Finding   | Why / change a bug could slip through                                           |
| ------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------- |
| checklist previous-PENDING → lock | branch | FIXED — see PrimeModuleList.spec | real util restored via requireActual in a scoped describe; mutation-validated (also fixed an old mock that matched `'Checklist'` while the real constant is `'CHECKLIST'`, so the old checklist tests never reached the branch) |
| empty previous-grade → lock | branch | FIXED | `previousChecklistHasNoGrade_orderEnforced_nextModuleLocked` |
| non-blocking checklist → unlock | branch | FIXED | real `isNonBlockingChecklistModule` restored in scoped describe |
| checkLoResourceForModuleLocking true-return | branch | FIXED | two tests (no previous grades → locked second / completed previous → unlocked) |

#### PrimeNoteList — STRONG

15 tests · flaky 0 · removable 0

_Covered:_ separator count (0/1/2 notes), render order, prop passthrough
(update/delete/updatePlayerLoState/isPartOfLP/cert) via mocked child.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### PrimeDiscussionItem — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ owner/admin/non-owner delete-button visibility; undefined-roles no-throw; isDeleting
double-click guard; catch+finally retry (error re-enables button, retry succeeds); avatar/name
fallbacks; timestamp uiLocale fallback.

| Item                    | Kind | Finding                  | Why / change a bug could slip through |
| ----------------------- | ---- | ------------------------ | ------------------------------------- | --------- | --------------------------------------------------- | --- | -------------------------------------------------------------- |
| user = useUserContext() \|\| {} null-context fallback | branch | BLOCKED on a production bug | the fallback gives `user` undefined but the JSX reads `user.id` unguarded (`learner.id === user.id`, line ~82), so a null context throws regardless of the `\|\| {}`. Intended-behavior test is `it.skip` until the code uses `user?.id`; claim recorded as a known survivor |

#### PrimeGradebook — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ wrapper + usePrimeGradebookDerivedMetrics integration; summaryState (NOT_STARTED/PASSED),
aggregate scoreDash, progressMetrics; gradebookPassingScore boundaries (set / 0 / disabled /
undefined).

| Item                                              | Kind | Finding          | Why / change a bug could slip through                                                       |
| ------------------------------------------------- | ---- | ---------------- | ------------------------------------------------------------------------------------------- |
| usePrimeGradebookDerivedMetrics internal branches | note | CANNOT-DETERMINE | judged only via observable output here; full branch map deferred to the hooks/training area |

#### PrimeDiscussionList — STRONG

7 tests · flaky 0 · removable 0

_Covered:_ empty vs non-empty (no-discussion text + picker hidden), sort new/old →
getAllDiscussion(true/false), delete passthrough with (trainingId, discussionId).

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### PrimeTrainingGradebookBanner — ADEQUATE

6 tests · flaky 0 · removable 1

_Covered:_ onViewGradebook wiring, role=region / aria-label, info icon, body + link text.

| Item                         | Kind | Finding           | Why / change a bug could slip through                                         |
| ---------------------------- | ---- | ----------------- | ----------------------------------------------------------------------------- |
| "calls onViewGradebook once" | test | FIXED — deleted | subsumed by the "each time (2×)" test, which catches both an unwired handler and a double-fire |

#### PrimeTrainingRelatedLoList — STRONG

43 tests · flaky 0 · removable 2

_Covered:_ displayed-3 slice + separators; See-All gating (count>3 / ≤3 / undefined / remaining 0);
modal open/title/subheader/portal/ALMPopup; loadAllItems (called when unloaded / skipped when loaded
/ skipped when undefined); body noScroll add on open + remove on close; edge cases
(empty/single/exactly-3/negative remaining).

| Item                                                            | Kind   | Finding                  | Why / change a bug could slip through                                                                                      |
| --------------------------------------------------------------- | ------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------ |
| isLoading → <ALMLoader/> shown during load | branch | FIXED | deferred-promise test asserts loader mid-load and gone after resolve |
| "should pass updateBookMark function to related LO components" | test | FIXED — rewritten | mocked child now invokes the prop; asserts the callback receives `(true, 'lo2')` |
| "should clean up noScroll class on unmount" | test | FIXED — rewritten | unmount inside `act()` (React defers passive-effect cleanup) and asserts `not.toContain('noScroll')`; mutation-validated |
| several `getByTestId(x).getAttribute("data-testid")===x` checks | test   | LOW (tautological)       | existence already proven by getByTestId; the attribute re-assert is noise — not removable, just style                      |

#### PrimeTrainingRelatedLO — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ bookmark toggle (updateBookMark true/false + icon switch); bookmarked vs not icon;
navigate logged-in vs non-logged; null training-response → no redirect; skill
present/absent/missing-level; Enter-key keyboard nav (WCAG 2.1.1); add/remove aria-label.

| Item                                  | Kind   | Finding   | Why / change a bug could slip through                                    |
| ------------------------------------- | ------ | --------- | ------------------------------------------------------------------------ |
| navigateToLoOverview catch(e) → throw | branch | FIXED | handler invoked directly (React drops the async promise) asserting rejection and no redirect |

#### PrimeTrainingPageExtraDetailsJobAids — STRONG

13 tests · flaky 0 · removable 0

_Covered:_ enroll/unenroll icon + title by isEnrolled; add/remove click → enroll/unenrollJobAid;
name click preventDefault + handler; AI_COACH virtual-coach icon vs not; showAlert effect false/true
and false→true rerender; useJobAids called with (training, enroll, fn, unenroll).

| Item                      | Kind | Finding          | Why / change a bug could slip through                                      |
| ------------------------- | ---- | ---------------- | -------------------------------------------------------------------------- |
| useJobAids hook internals | note | CANNOT-DETERMINE | hook fully mocked; its own branch map belongs to the hooks/useJobAids area |

#### PrimeTrainingOverview — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ loType dispatch COURSE / LEARNING_PROGRAM / unknown→nothing; course skip when
showUnselectedLOs && !parentFlexLP; LP skip when non-flex or flex+allSelected; areAllCoursesSelected
(empty/all/partial/none); mixed types; empty list; course with no instances.

| Item                                                                  | Kind   | Finding   | Why / change a bug could slip through                                                                                                        |
| --------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| EXTERNAL_LEARNING_OBJECT branch (contentUrl present/absent, imageUrl) | branch | FIXED | 5 tests: link href/target/rel/name, thumbnail + alt, no thumbnail without imageUrl, nothing without contentUrl, empty-metadata safe |
| isTrainingLocked / isPartOfFirstChildTraining passthrough | branch | FIXED | mock children expose `data-locked`/`data-first-child`; per-training values asserted for course and LP |

#### PrimeLPItemContainer — STRONG

19 tests · flaky 0 · removable 0

_Covered:_ collapse/expand (mount-collapsed → chevron-down + subLOs hidden; expand → subLOs +
chevron-up; second click collapse; aria-expanded/label); section labels (optional / partial
x-out-of-y / fully-mandatory none); showMandatoryLabel / isTrainingLocked /
isParentLOEnrolled(training.enrollment) / parentHasSubLoOrderEnforced passthrough to children; subLO
loIds ordering; flex-LP visibility (all-selected section hidden, partial → unselected course shown).

| Item                                                   | Kind   | Finding                              | Why / change a bug could slip through                                         |
| ------------------------------------------------------ | ------ | ------------------------------------ | ----------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------- |
| areAllInstancesOfSectionSelected nested-LP else-branch | branch | FIXED | 3 tests: nested flex LP all selected (hidden), partially selected (shown), non-flex nested LP (hidden) |
| isLocked = isTrainingLocked \|\| checkIsTrainingLocked(...) true path | branch | FIXED | util driven per sub-LO; locks only c2 and asserts c2 locked while c1 is not |

#### PrimeTrainingItemContainerHeader — EXEMPLARY

37 tests · flaky 0 · removable 0

_Covered:_ duration (present / prereqLO-hidden / zero-hidden); mandatory label; lock (locked class,
lock icon, flex-LP not-disabled); rating (nonzero/zero); status (completed+checkmark / in-progress /
hidden when not parent-enrolled); alt-completion (enabled/disabled); preview
(shown/hidden/click→launch); header-click player launch (5 branch conditions); locked click →
displayPendingRequirements (course vs non-course); title-click navigation (breadcrumb /
overview-page / instance-page / multienroll); prerequisite message (shown / completed-hidden /
order-locked-hidden / order-unlocked-shown); decorative thumbnail navigates (not launch).

| Item                                                                      | Kind   | Finding   | Why / change a bug could slip through                                                       |
| ------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------- |
| debounce(onClickHandler) wrapping | branch | FIXED — see 'Click debouncing (real debounce)' | identity-debounce mock gets a `mockUseRealDebounce` switch (inline copy of the 250 ms contract, since real `utils/catalog` drags in the store graph); rapid clicks launch once after the delay under fake timers; mutation-validated |
| parentLoId URL parsing: trainingId/ , CERTIFICATION/ , COURSE/ prefixes | branch | FIXED | `it.each` over every prefix + no-known-segment URL asserting the exact `pushToBreadcrumbPath` argument (e.g. `abc123::Parent`, `certification:cert9::Parent`) |
| displayedAuthorName external-author branch (shouldShowOnlyExternalAuthor) | branch | FIXED | external label text + title asserted; false case shows joined author names; 10/10 claims agree (`claims-batchC.json`) |

#### PrimeCourseItemContainer — ADEQUATE

23 tests (was 18) · flaky 0 · removable 0

_Covered:_ collapse/expand (module count singular/plural, aria, courseInstanceMapping-match &
lastPlayingCourseId expansion); flex-LP dropdown label presence + hr separator + collapse-button
gating; list-row visibility (showUnselectedLOs + mapping gate); flex-LP enrolled label (parent
enrolled on matching instance); **M47 team activity banner** (`showTeamBanner`/`isAssignedToTeam` —
assigned vs not-assigned states, the LP/certification gate, the no-team-activity gate, and the
view-team-members dialog open flow).

A review comment (almAI) on the M47 team-submissions PR found the stub-removal fix here
(`isAssignedToTeam` now derived from real `trainingInstance.team`) had zero test coverage in either
state, unlike its sibling fix in `PrimeModuleItem.tsx` in the same PR (11 mutation-validated tests).
Closed via the `fixing-react-test-gaps` skill — 5 new tests, all mutation-validated
(`Validate_audit/claims-courseitemcontainer-teambanner.json`, 4/4 agreement).

| Item                                                                                      | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| handleFlexLPValidations (unenrollment-deadline / enrollment-deadline / seat-limit errors) | branch | FIXED — see 'flex LP instance switch flow' (12 tests) | real `checkIfEnrollmentDeadlineNotPassed`/`checkIfUnenrollmentDeadlinePassed` via requireActual driven by past/future dates; each error key asserted with exact `.toBe` (substring matching let 3 key mutants survive on the first pass); validation-disabled case |
| updateInstanceIdHandler / isNewInstanceSelected / getSelectedInstance | branch | FIXED | reselecting the enrolled instance, parent-LP-not-enrolled, list-index key; mutation-validated |
| getInstanceInfo error / unenrollment-deadline / seats / enrollment-deadline branches | branch | FIXED | seats + enrollment-deadline labels, unenrollment text with the "passed" note. (The `checkEnrollment` "switch instance" label was not in the audit row and is untested) |
| createInstanceList retired-instance filtering | branch | FIXED | `retiredInstanceWithEnrollment_isListed_retiredWithoutEnrollment_isExcluded` |
| showNotes={isEnrolled} passed to PrimeCourseOverview | branch | FIXED | enrolled → `true`, not enrolled → `false` asserted; 26/26 claims agree for this file |
| showTeamBanner (isPartOfLP\|\|isPartOfCertification) && hasTeamBasedActivity gate         | branch | FIXED     | closed by the "Team activity banner" describe block (LP-with-team-activity vs not-in-LP vs no-team-activity-module); mutation (`\|\|`→`&&`) validated killed                                                       |
| isAssignedToTeam derivation (`Boolean(team)`)                                             | branch | FIXED     | closed by the assigned/not-assigned pair using a real `trainingInstance.team` fixture; mutation (invert the boolean) validated killed                                                                              |
| not-assigned banner text + illustration image gating                                      | branch | FIXED     | closed by the not-assigned test (exact-string label assertion, not `.toContain` — a wrong-but-similar key would otherwise survive as a substring match); mutation (wrong key / drop the negation) validated killed |
| view-team-members dialog open flow                                                        | branch | FIXED     | closed by `viewTeamLink_clicked_opensTeamMembersDialogWithNameAndMembers` (real `PrimeTeamMembersDialog`, not mocked — asserts team name + both member names render)                                               |

#### PrimeTeamPanel — STRONG (new spec file, all 5 findings FIXED and mutation-validated)

5 tests (was 0) · flaky 0 · removable 0

_Covered:_ team absent → "not started" message with the assigned body hidden; team present → team
name + view-members link with the not-started message hidden; collapse/expand toggle (chevron
direction + body visibility); view-members link opens `PrimeTeamMembersDialog` with the real team
name and both member names rendered (not mocked); the dialog's own overlay-click `onClose` wiring
actually removes it.

The same review comment that flagged `PrimeCourseItemContainer`'s team-banner gap noted this
component — which independently re-derives the identical `isAssignedToTeam = Boolean(team)` logic
and has its own assigned/not-assigned body — had **no spec file at all**. Closed via the
`fixing-react-test-gaps` skill; all 5 rows below mutation-validated
(`Validate_audit/claims-primeteampanel.json`, 5/5 agreement).

| Item                                                                   | Kind   | Finding | Why / change a bug could slip through                                                                                                                  |
| ---------------------------------------------------------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| isAssignedToTeam derivation (`Boolean(team)`)                          | branch | FIXED   | closed by the teamAbsent/teamPresent pair; mutation (invert the boolean) validated killed                                                              |
| not-started message (exact translation key)                            | branch | FIXED   | closed by an exact `.toBe` assertion (not `.toContain`, which a wrong-but-similar key would survive); mutation (wrong key) validated killed            |
| collapse/expand body visibility (`!isCollapsed && getTeamPanelBody()`) | branch | FIXED   | closed by the toggle test (body visible pre-click, hidden post-click); mutation (drop the negation) validated killed                                   |
| chevron direction (`isCollapsed ? ChevronDown : ChevronUp`)            | branch | FIXED   | closed by the same toggle test (chevron-up while expanded, chevron-down once collapsed); mutation (swap the ternary branches) validated killed         |
| members-dialog `onClose` wiring (`closeMembersDialog`)                 | branch | FIXED   | closed by opening the dialog then clicking its overlay to trigger `onClose`, asserting it's gone; mutation (setter flipped to `true`) validated killed |

#### PrimeCourseOverview — STRONG

46 tests (was 2) · flaky 0 · removable 0

_Covered:_ gradebook tab + banner shown when the course is standalone (showGradebook &&
!isPartOfParentLO), hidden inside an LP; all 5 originally-UNCOVERED rows below now FIXED and mutation-validated (52/52 claims agree, `Validate_audit/claims-courseoverview.json`).

| Item                                                                                                                                         | Kind   | Finding          | Why / change a bug could slip through                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- | ------------------------------------------------------------------------------------------------------ |
| Discussion tab (comment box, remainingChar, min-length post-disable, postDiscussionHandler async, getDiscussionList / moreDiscussionHandler) | branch | FIXED — see 'discussion tab' (9 tests) | enrollment gate, maxLength, remaining-chars math, exact min-length boundary, post args/clear/progress-class/error path, show-more gate + loader all mutation-validated |
| Notes tab (notesByModuleName grouping reduce, marker sort, download/email handlers, noNotes fallback) | branch | FIXED — see 'notes tab' (9 tests) | grouping, bookmark filter, module-position order, orphan-last, same-marker reverse vs numeric marker sort, first-group-only actions, download/email args mutation-validated |
| tabSelectionChangeHandler side effects (DISCUSSION→getDiscussionList, NOTES→getNotes) | branch | FIXED — see 'tab selection side effects' (6 tests) | fetch triggers, loader-until-resolved, reject path, no-fetch for other tabs, panel switching mutation-validated |
| Modules tab: prework section, coreContent duration header, empty-modules InlineAlert | branch | FIXED — see 'modules tab' (8 tests) | prework header/duration/merge-into-LP ordering, coreContent header + showDuration + zero-duration, empty-modules alert mutation-validated |
| showTestout / showNotesTab / showDiscussionTab gating (external user, enableSocial) | branch | FIXED — see 'tab visibility gating' (11 tests) | every gate term (parent-LO, userType, enableSocial, testout length, showTabs/hide class, modules label) mutation-validated |
| useCourseGradebook hook internals                                                                                                            | note   | CANNOT-DETERMINE | mocked; its branch map belongs to the hooks/training area                                              |

#### PrimeTrainingOverviewHeader — EXEMPLARY

36 tests · flaky 0 · removable 0

_Covered:_ format label (LP / internal-cert / external-cert / course-no-resources / mixed→blended);
bookmark toggle + isCourseNotEnrollable hide; share (desktop/mobile, menu open, copyURL→clipboard +
menu close, email→mailto, handleShareExternally→postMessage) under jest.useFakeTimers; rating
zero/nonzero; enrollment count (not-enrolled/enrolled/undefined); progress bar (enrolled /
not-enrolled / external-cert-hidden); certification status (external:
proof-pending/pending-approval/rejected/completed; internal: expired/expiring via relative dates);
breadcrumbs (empty / parent-path / all-instances); a11y aria-labels.

| Item                                                                          | Kind   | Finding   | Why / change a bug could slip through                                                        |
| ----------------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------------------------------------------- |
| handleClickOutside (document click closes share menu) | branch | FIXED — see 'Share menu outside click' | closes on outside click, stays open on inside click; mutation-validated |
| showCopiedUrlMsg effect → almAlert success | branch | FIXED — see 'Copied URL alert' | alert asserted (`true, 'URL copied successfully', 'success'`), no alert before copy, fires once, flag resets after 2s so a second copy re-alerts |
| external-cert expired/expiring status + getBannerUrlGradient (mobile/desktop) | branch | FIXED — see 'External certification expiry status' + 'Banner background' | 18/18 claims agree (`claims-overviewheader.json`). **Suspected production logic issue (not fixed):** `isCertificationInNotificationPeriod` builds its window start as `now - gracePeriod`, always in the past, so `currentDate > start` is always true and `gracePeriod` never limits the "expiring" message (expiry 60 days out with gracePeriod 30 still shows it). Intended semantics unclear (maybe `expiry - gracePeriod`) — confirm with owners; no test pins either behavior |

#### PrimeTrainingPage — ADEQUATE

88 tests (86 run, 2 skipped on a real production bug) · flaky 0 · removable 0

_Covered:_ loading gate; back button (hide/show); description (show/hide/fallback); duration (LP
shown / course hidden / moduleId query-param strip); gamification modal (0 / >0); feedback wrapper
(false/true); alternate-completion banner (off / on / more-info toggle); cert-proof section presence
(ENROLLED file-submission / PENDING_APPROVAL awaiting); prerequisite label (null / course /
expired-filtered).

| Item                                                                                                                           | Kind   | Finding          | Why / change a bug could slip through                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| startFileUpload cert-proof flow (upload/updateCertificationProofUrl/error) + cancel/getSubmissionFileName + button enable gating | branch | FIXED — see 'Certificate Proof Upload flow' (6 tests) | 9/9 mutation claims agree (`Validate_audit/claims-trainingpage-certproof.json`) |
| convertDate (completion-date merge with current time when `completionDateSameAsApprovalDate` is false) | branch | FIXED — see 'Completion date for proof upload' | DatePicker stubbed with a real `CalendarDate` emitter; bounds (min = creation date, max = today), show/hide rules (uploaded, same-as-approval, REJECTED), button needs file AND date, and the sent ISO string = chosen date + current local H:M:S (clock pinned) — 13 claims agree |
| getCertUploadSection COMPLETED (getFileApprovedSection) + manager-approved-no-url message                                       | branch | FIXED — see 'Certificate Proof Upload flow' | approved section, filename-from-URL and manager-approved message asserted; mutation-validated              |
| getFileUploadNote | branch | FIXED — see 'Certificate upload note' | ENROLLED/REJECTED vs PENDING/COMPLETED text asserted; 3/3 mutation claims agree (`claims-trainingpage-gaps2.json`) |
| native extension flow (handleExtensionApp / extToken effect / processEnrollment / iframe proceed+close) | branch | FIXED — see 'Native extension flow' (14 tests, 2 skipped) | 18/18 mutation claims agree. **2 rows blocked on a real production bug, not a test gap:** `iframeProceedHandler` calls `processEnrollment(token)` unconditionally AND again in the non-flex `else`, and for flexible instances also calls `flexLpEnrollHandler` — proceeding from the extension iframe double-enrolls. Exactly-once tests are `it.skip` until fixed (the claim `ext-iframe-proceed-enrolls` is recorded as a known survivor) |
| navigate-to-instance redirect effect (multi-instance / auto-instance / LP-no-active-instance) | branch | FIXED — see 'Navigate-to-instance redirect' (10 tests) | 8/8 mutation claims agree |
| handlePlayerClose → L1 feedback launch effect | branch | FIXED — see 'PLAYER_CLOSE feedback launch' (5 tests) | 6/6 mutation claims agree |
| flex-LP view (getFlexLpBox / coursesViewHandler / areAllInstancesSelected / recursive getSubLOsDuration) | branch | FIXED — see 'Flex LP view' (6 tests) | 12/12 mutation claims agree; the `Radio` toggle → section hide/show path is asserted end-to-end |
| loType routing to child overviews (COURSE / CERTIFICATION / LP sections) | branch | FIXED — see 'loType routing to child overviews' | child stubs expose props; course/cert/LP/PP routing, showNotes, first-child, section order/filter, mandatory/optional/x-out-of-y labels, coreContent header — 14 claims agree (`claims-trainingpage-gaps3.json`) |
| useTrainingPage / useFeedback hook internals                                                                                   | note   | CANNOT-DETERMINE | both fully mocked; their branch maps belong to hooks/catalog and hooks/feedback                            |

#### PrimeTrainingPageMetadata — STRONG

134 tests (was 36) · flaky 0 · removable 0

_Covered:_ metadata section presence (skills / badge / cert type+validity / authors /
completion+unenroll deadlines / who-should-attend / supplementary resources external+local); primary
action button (enroll shown / courseNotEnrollable no-button); preview
(shown/hidden/enrolled-hidden); bookmark (shown/hidden/toggle→updateBookMark); unenroll button
(shown/notEnrolled/completed-hidden); deep-link autoplay enroll (enrollOnClick / courseNotEnrollable
/ no-id / error-clears / retired / success→player+notifyParent / no-moduleId); download-alert gating
(user-initiated completed/failed alert vs not-user-initiated silence) via a live redux store.

| Item                                                                                                                                                                                                                                  | Kind   | Finding | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| action memo other states (CONTINUE/REVISIT/START/WAITING/PENDING_APPROVAL/PENDING_ACCEPTANCE/UPDATE_ENROLLMENT/REGISTER_INTEREST/UNREGISTER_INTEREST)                                                                                 | branch | FIXED   | closed by "Action memo — other enrollment/interest states" (9 tests); mutation re-validated killed (start-boundary, revisit-completed, register-interest-negation) via `Validate_audit/claims-trainingpagemetadata.json`. Corrected to the highest reachable seam: `getEnrollment(training, trainingInstance)` is a pure derivation over those props (for a course, just `trainingInstance.enrollment`), so each test now sets `trainingInstance.enrollment` via `makeInstance(...)` and the describe block restores `getEnrollment`'s real implementation (`mockImplementation(jest.requireActual('@utils/hooks').getEnrollment)`) instead of mocking a canned `getEnrollment` return value. ADD_TO_CART\*/BUY_NOW dispatch still deferred to the separate "cart actions" row below                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| flex-LP enrollment engine (getFlexLpPayload / updateOrEnrollFlexibleSubLOs / updateOrEnrollFlexLP / showFlexLpEnrollmentAlert / flexLPInstanceConfirmationMessage)                                                                    | branch | FIXED   | closed the core dispatch path via 3 tests in "Flex-LP enrollment engine": confirmation-dialog open (title/labels/callback), empty-courseInstanceMapping enroll (direct `enrollmentHandler` call), and a mapped course with `isInstanceSwitchAllowed:false` triggering `showFlexLpEnrollmentAlert`. Along the way, confirmed (by testing the code as it actually behaves, not as it "should") that `getFlexLpPayload`'s 3rd parameter `instanceSwitchAllowedForParentLO` is reassigned **inside** the function but that reassignment never propagates to either caller in `updateOrEnrollFlexibleSubLOs` (JS passes booleans by value) — so the root-training `if (instanceSwitchAllowedForParentLO)` gate at PrimeTrainingPageMetaData.tsx:1012 always sees the caller's own (reset-to-`true`) value, meaning `updateOrEnrollFlexLP` fires even when a course was just marked unenrollable; the alert-plus-enroll double-fire this session's third test observes is a direct symptom, not a test artifact — this is a real production bug, left unfixed since fixing it is a production-code change outside this skill's scope (flag for a follow-up ticket). All 4 remaining sub-gaps subsequently closed too: the nested-flex-LP-within-flex-LP recursion ("confirming with a nested flex-LP sub-LO" — asserts the nested LP's own `flexLpEnrollHandler` dispatch, distinct from the root's `enrollmentHandler`), `flexLpEnrollmentHandler`'s extension-redirect branch ("an enroll-time extension is allowed for this LO" — `isExtensionAllowedForLO` converted from a static mock to `jest.fn()`; asserts `setActiveExtension` fires and the normal enroll dispatch does not), `flexLPInstanceConfirmationMessage`'s per-section/per-course rendering ("flex-LP confirmation dialog lists each section's courses..." — restores `getCourseInstanceMapping`/`checkIfEntityIsValid` to real and renders the message element `almConfirmationAlert` was called with directly, since that mock never mounts its own args), and `updateEnrollmentHandler`'s non-empty UPDATE_ENROLLMENT_ACTION path ("primaryEnrollment is waitlisted" — requires `courseInstanceMapping`'s `isInstanceUpdated` set explicitly, since `getFlexLpPayload`'s `isInstanceUpdated = action===ENROLL_ACTION \|\| course.isInstanceUpdated` has a false first operand outside ENROLL_ACTION). 8 new claims total (26→34, then 34→38 for the 4 sub-gaps, see `Validate_audit/claims-trainingpagemetadata.json`); all AGREE. **Still not covered** (separate from this row's named scope): `enrollmentClickHandler`'s own internal error branches (waitlist-full/course-limit-reached/prereqs/linkedIn) and `personalizedPathEnrollmentHandler`'s dispatch — see the "unenroll + instance-switch" row below, which first deferred them here |
| cart actions (addToCart / addToCartNative / buyNowNative) + error handling                                                                                                                                                            | branch | FIXED   | closed by the "Cart actions" describe block (7 tests: web/ADOBE_COMMERCE success + 2 error-key variants, native success + already-added error, buy-now redirect success + error); mutation re-validated killed (7 new claims, 13/13 total) via `Validate_audit/claims-trainingpagemetadata.json`. Seam: `isPricingEnabled` reads `getALMConfig()` (never mocked in this file — reads the real `window.ALM.getALMConfig()`, which returns the shared `mockALMConfig` object), so tests mutate that object directly + restore in `afterEach`, rather than mocking a hook return value. Uncovered a second, unrelated `getALMAccount()`-driven effect (`computeIsSynced`, PrimeTrainingPageMetaData.tsx:1808-1822) that disables the cart button unless the account fixture sets `lastSyncedDateCreatedForMagento` — all 3 action variants share that fixture requirement now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| share menu (shareHandler / copyURL clipboard+timeout / sendEmail / almTrainingShareInTeams / copied-url alert)                                                                                                                        | branch | FIXED   | closed by the "Share menu" describe block (4 tests: menu-open vs Teams-postMessage dispatch, copyURL clipboard+close+alert, sendEmail mailto:); mutation re-validated killed (3 new claims, 16/16 total) via `Validate_audit/claims-trainingpagemetadata.json`. `shareButtonHTML()` only renders inside the mobile sticky popup (`isMobile && <ALMPopup isOpen={true}>`), so tests drive `isMobile` via the real `useDeviceTypeContext` mock, reusing the seam+console.error-suppression the "Download alert gating" describe below already established for that same popup. Clipboard mocked once at module scope (`Object.assign(navigator, {clipboard:{writeText:jest.fn()}})`, matching `PrimeTrainingOverviewHeader.spec.tsx`'s established pattern); the sendEmail test wholesale-replaces `window.location` and restores it in `finally` to avoid leaking into the later Deep-Link describes' `window.location.hash` assertions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| unenroll + instance-switch/multi-enroll confirmation handlers                                                                                                                                                                         | branch | FIXED   | closed by "Unenroll click → confirmation dialog" (4 tests: default vs refund-info copy, confirm→success+offline-cleanup, confirm→error) and "Enroll click → instance-switch / multi-enrollment confirmation" (2 tests, exercising `handleEnrollment`'s dispatch when `hasMultipleInstances && primaryEnrollment`); mutation re-validated killed (3 new claims, 19/19 total) via `Validate_audit/claims-trainingpagemetadata.json`. `training.enrollment` (primaryEnrollment, drives handleEnrollment's dispatch) and `trainingInstance.enrollment` (drives the `action` memo via `getEnrollment`) are deliberately different props here — the multi-instance scenario is exactly "enrolled on training.enrollment's instance, viewing a different trainingInstance". Uncovered a missing mock: `deleteDownloadedContentForTraining` wasn't in the `@utils/mobileAppUtils/downloadUtils` jest.mock factory, so every unenroll-success path threw synchronously inside `removeOfflineContentAfterUnenroll` and silently fell into the _error_ branch instead — added `jest.fn(() => Promise.resolve())` for it. `enrollmentClickHandler`'s own internal branches and `personalizedPathEnrollmentHandler` dispatch are now closed too, via the new "Plain enrollment (enrollmentClickHandler / personalizedPathEnrollmentHandler)" describe (6 tests): the 3 catch-block outcomes (waitlist-full → confirmation dialog, course-limit-reached → error alert with the loType-suffixed key, unrecognized error → generic alert), the post-enrollment `hasPrerequisites` early-return (blocks `playerHandler`, converts `doesFirstTrainingHavePrerequisites` from a static mock to `jest.fn()`), the LinkedIn-course external-redirect branch (mocks `@utils/restAdapter`'s `RestAdapter.ajax` — the real I/O boundary `launchContentUrlInNewWindow` calls — so the real redirect logic runs end-to-end, and spies on `window.open`), and `personalizedPathEnrollmentHandler(training.id)`'s dispatch. 6 new claims (45→51), all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| completion status (showCompletionStatus / coreContentCompleted / mandatoryModulesCount / alternateCompletedCount)                                                                                                                     | branch | FIXED   | closed the render-gating logic via 6 tests in "Completion status" (mandatoryModulesCount >0/=0 boundary, course-enrolled vs not-enrolled `showCoreContent`, LP subLOs branch, alternate-completed via account flag). The count-arithmetic gap (previously unassertable — `GetTranslationsReplaced`'s file-wide mock ignored its params argument and returned only the translation key) is now closed too: upgraded the mock to echo params (`` `${key}::${JSON.stringify(params)}` ``) and added exact-text assertions to the same 4 tests, proving `coreContentCompleted`'s course `.forEach` and LP `.forEach` bodies and `alternateCompletedCount`'s `.filter` body (the alternate-completed test now uses 3 sub-LOs so its count (1) and the coincidental core-content count (2) are distinguishable). One pre-existing assertion updated for the new mock format (`'alm.instance.switch.confirmation::{"x":"Other Instance","y":"Default Instance"}'`). 3 new claims (23→26, then interleaved with other rows to 34+), all AGREE via `Validate_audit/claims-trainingpagemetadata.json`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| recommendations / job-aids / alternate-languages / instance-configuration / native-extensions sections                                                                                                                                | branch | FIXED   | closed by "Recommendations / job-aids / alternate-languages / native-extensions / instance-configuration sections" (10 tests: jobAidsForCourse/jobAidsForLp shown + hidden, showResource hidden-when-empty, alternate-languages shown/hidden, native-extensions shown/hidden, instance-configuration shown/hidden). Two permanently-unreachable-by-mock findings, same pattern as `getEnrollment`/`useUserContext` earlier in this file: `getExtension` (`@utils/native-extensibility`) was a static mock always returning `null`, and the real `isExtensionAllowed` (`@utils/global`, spread through unmocked) short-circuits via `getALMObject().isExtensionAllowed` — which `window.ALM`'s mock object never defined — so `showNativeExtensions` could never render regardless of fixtures; converted `getExtension` to `jest.fn()` and added an `isExtensionAllowed` method to the `window.ALM` mock. The recommendations half is now closed too: added a "Recommendations (isRecommendationAvailable / showRecomendations)" describe (4 tests — no products/roles hides the container; products with a level shows the card + `(Intermediate)` level label; roles without a level shows the card with no level suffix; an unrecognized level falls back to `(Beginner)`), catching that every fixture's default `products:[]`/`roles:[]` are both truthy (so `isRecommendationAvailable` was never actually falsified before). `getInstanceLanguage`'s `account.contentLocales` lookup is closed too, via "instance has a locale → getInstanceLanguage resolves the name via account.contentLocales" in the Instance configuration describe. 5 new claims, all AGREE via `Validate_audit/claims-trainingpagemetadata.json`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| delete-personalized-path flow (handleDeletePath + navigateToHomePage)                                                                                                                                                                 | test   | FIXED   | closed by the "Delete personalized path" describe block (not-creator hidden, confirm-dialog copy, success→alert+navigate, error→alert only); mutation re-validated killed via `Validate_audit/claims-trainingpagemetadata.json`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| isButtonDisabled / disableStartForCourse\|LP\|Lo / shouldDisableRevisit gating                                                                                                                                                        | branch | FIXED   | disableStartForCourse's CR/VC-first-module + order-enforced logic closed by "Start button disable logic" (3 tests); `disableStartForLPOrCert`/`shouldDisableRevisit`'s AND-vs-OR distinction closed too (per the earlier session's work). **Re-audit (2026-09-07) found `isButtonDisabled()`/`shouldDisableRevisit()` themselves — the functions this row is named for — were never independently exercised**: all 3 original "Start button disable logic" tests only ever reached `isButtonDisabled()` via its `disableStartForLo(training)` term, holding the other 3 top-level OR-terms (and 2 of 3 sub-terms of the first clause) at their no-op defaults. Closed via 4 new tests added to the same describe (`prerequisites not enforced/completed`, `hasPrerequisites` as a direct disable, `courseInstanceNotSelected`, flex-LP `courseInstanceInsideFlexLPSelected`, `timeBetweenAttemptEnabled` — 5 tests total), each driving one term against an otherwise-launchable fixture; `arePrerequisitesEnforcedAndCompleted` converted from a static mock to `jest.fn()`. `shouldDisableRevisit()`'s 2 guard branches (`!lastPlayedloResource` early-return, and the `multipleAttemptEnabled && dateStarted && multipleAttempt` guard-false fallthrough) closed via 2 new tests in "Revisit button disable logic". 9 new claims, all AGREE (58→76 total, see `Validate_audit/claims-trainingpagemetadata.json`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| showEnrollmentInfoText (enrollment-status text block, PrimeTrainingPageMetaData.tsx:2058-2113)                                                                                                                                        | branch | FIXED   | re-audit (2026-09-07) found this whole function — rendered on nearly every non-certification desktop view — had zero test coverage. Closed by the new "Enrollment info text (showEnrollmentInfoText)" describe (8 tests, one per branch: courseInstanceNotSelected, pending-approval-on-a-different-instance, WAITING enrolled-vs-not-on-this-instance ×2, manager-approval-required, `isSwitchToOtherInstanceDisabled` ×2 via the deadline-passed/already-completed contrast, and the final primaryEnrollment-but-undefined-enrollment fallback). `getEnrollment` restored to real locally, since branches E/F check `enrollment === undefined` by strict equality and the outer default mock returns `null`. 6 new claims, all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| renderAuthorDetails "new-style" author objects (`training.authorDetails`/`training.authors`, `getAuthorDetails`, `navigateToAuthorPage`, `isAuthorExternal`, `shouldShowOnlyExternalAuthor`, PrimeTrainingPageMetaData.tsx:1620-1658) | branch | FIXED   | re-audit (2026-09-07) found the 3 pre-existing "Author Section" tests only ever exercised the legacy `training.authorNames`/`getAuthorDetailElement` fallback path. Closed by 3 new tests: `training.authorDetails` with an external author (asserts the 3-arg `navigateToAuthorPage` call), `training.authors` (new-style, asserts the 1-arg call), and `shouldShowOnlyExternalAuthor=true` (converted from a static mock to `jest.fn()`). Added `window.ALM.navigateToAuthorPage` mock (previously undefined — clicking any author link would have thrown). 3 new claims, all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| registerInterestHandler dispatch (`handleRegisterInterest`, PrimeTrainingPageMetaData.tsx:2906-2917)                                                                                                                                  | branch | FIXED   | re-audit (2026-09-07) found the 2 retired-instance tests only asserted button presence, never clicked. Closed by 3 new tests (click register-interest → success alert with POST; handler rejects → error alert; click unregister-interest → success alert with DELETE). 3 new claims, all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `enrollButtonNotAvailableText` extension-blocked branch (`isEnrollExtensionAllowed`, PrimeTrainingPageMetaData.tsx:2260-2269, 2959-2964)                                                                                              | branch | FIXED   | re-audit (2026-09-07) found `enrollExtension` was never set to a truthy value in any test, so this whole action-button takeover branch never rendered. Closed by 1 new test arranging `getExtension`(LEARNER_ENROLL)=truthy + `isExtensionAllowedForLO`=true + `isExtensionAllowed`=false, asserting the takeover text replaces the enroll button. 1 new claim, AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `guest` config branches (bookmark/preview `!guest` gates, enroll-click `navigateToLoggedInLO` dispatch, PrimeTrainingPageMetaData.tsx:2999, 3148, 3160, 3457)                                                                         | branch | FIXED   | re-audit (2026-09-07) found `mockALMConfig.guest` was `false` in every test in the file. Closed by the new "Guest mode" describe (2 tests: bookmark/preview hidden; enroll click dispatches `navigateToLoggedInLO` not `checkConflictingSessions`). Added `window.ALM.handleLogIn` mock (previously undefined — `navigateToLoggedInLO`'s real implementation calls it and would have thrown). 2 new claims, all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `showPreviewButtonHTML`'s `disabled={!areAllInstancesSelected()}` (PrimeTrainingPageMetaData.tsx:3166)                                                                                                                                | branch | FIXED   | re-audit (2026-09-07) found `areAllInstancesSelected` was a static `jest.fn(() => true)` never overridden. Closed by 1 new test in "Preview Button" overriding it to `false` and asserting the button is disabled. 1 new claim, AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `isTeamSubmissionInstanceSwitchBlocked` (PrimeTrainingPageMetaData.tsx, M47 team submissions) — real derivation + client-side switch block | branch | FIXED | This was a `?instanceSwitchBlocked=1` dev-preview flag with zero test coverage. Traced `server-core`'s `switchCourseInstance`/`switchInstanceImpl` end to end and confirmed the backend has **no** validation preventing an instance switch after a team submission — so the banner text ("Instance cannot be switched...") would have been misleading once shown for real, since nothing actually stopped the switch. Replaced the dev flag with a real derivation from `primaryEnrollment.loInstance.loResources` (already fetched via `enrollment.loInstance.loResources.resources`, same fields `PrimeModuleItem.tsx` already uses) — checking the **source** instance being switched away from, not the target `trainingInstance` (an initial draft of this fix wrongly checked the target instance; caught by mutation `instance-switch-block-source-instance`). Also added client-side blocking of the actual switch click in `handleEnrollment` (alerts instead of opening the switch-confirmation dialog), since backend enforcement doesn't exist. Closed by 3 new tests in "Enroll click → instance-switch..." (blocked-by-real-submission alerts and skips the confirmation dialog; team activity with no submission yet still switches normally; a non-team-based module's submission doesn't block). 4 new claims + 1 pre-existing claim's find/replace updated to match the new nested branch structure, 80/80 AGREE (`Validate_audit/claims-trainingpagemetadata.json`). |
| `handleOfflineDownloadControlClick`'s `downloadCompleted===true` branch (delete-confirmation dialog + `confirmAndDeleteCompletedDownload`, PrimeTrainingPageMetaData.tsx:3340-3347)                                                   | branch | FIXED   | re-audit (2026-09-07) found the existing "Download alert gating" tests never clicked the download button while already completed. Closed by 2 new tests in the same describe: clicking it opens the delete-confirmation dialog with the exact args, and confirming it calls `deleteDownloadedContentForTraining`. 2 new claims, all AGREE                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## almLib/common

**7/7 spec files audited (AREA COMPLETE) · ~38% protected-branch (estimate) · Verdict:
EXEMPLARY/STRONG on the Alert widgets and the tiny AkamaiCustomHooks adapter, WEAK-to-ADEQUATE on
the three pluggable API adapters.** Zero flakiness across the whole area (all 7 specs mock every I/O
boundary — RestAdapter, apolloClient, react-dom's `render`, `document.dispatchEvent` — and every
`act()`/timer usage is correctly wrapped; the two Alert hooks hold module-level `let` state shared
across a file's tests, but every test in both files re-sets that state via its own
`almAlert`/`almConfirmationAlert` call before reading it, so no cross-test order-dependence was
found). Zero removable tests except one (`CommerceCustomHooks.spec.tsx`'s "should export a singleton
instance" — passes for any object, protects nothing). The dominant, repeated pattern across all
three adapters (`ALMCustomHooks`, `CommerceCustomHooks`, `ESCustomHooks`) is that each implements
the **same ~30-method `ICustomHooks` contract**, but each spec only reaches roughly half of it — and
the biggest, highest-branch-count method in every adapter, **`getFilters`**, is either completely
unexercised (ALM, Commerce) or exercised-but-unasserted (ES). The single most severe finding in this
batch, though, has no spec file at all: **`APIService.ts`** — the singleton dispatcher every
component in the app calls through — is never imported un-mocked by any of the 251 spec files in
this repo, so its own dispatch logic (including the "silent null on unknown `usageType`" gotcha the
module's own `AGENTS.md` calls out, and the cart-deduplication check in `addProductToCartNative`)
has zero real coverage anywhere.

### Group summary

| Spec                                          | Verdict     | Tests | Flaky | Rm  | Headline                                                                                                   |
| --------------------------------------------- | ----------- | ----: | :---: | :-: | ---------------------------------------------------------------------------------------------------------- |
| [AkamaiCustomHooks](#akamaicustomhooks)       | EXEMPLARY   |    10 |   0   |  0  | tiny adapter, fully protected incl. logged-in/CDN branches + multi-colon edge case                         |
| [AlertDialog](#alertdialog)                   | EXEMPLARY   |     8 |   0   |  0  | icon switch + show toggle + html message + theme fallback all asserted                                     |
| [useConfirmationAlert](#useconfirmationalert) | STRONG      |    15 | 0 | 0 | secondary-label fallback, no-handler dismiss, re-render-to-hide asserted |
| [useAlert](#usealert)                         | STRONG      |     5 | 0 | 0 | pre-alert default state now asserted |
| [ESCustomHooks](#escustomhooks)               | STRONG      |   110 |   0   |  0  | guest `getFilters`, every delegate/fallthrough branch, all previously-untested methods closed |
| [ALMCustomHooks](#almcustomhooks)             | STRONG      |   192 | 0 | 0 | `getFilters`, `getTrainings`, external-learning cluster, personalized path, widget methods closed (78 existing + 114 new); real count at start was 78, not 41 |
| [CommerceCustomHooks](#commercecustomhooks)   | STRONG      |    96 |   0   |  0  | guest `getFilters` (cache-miss, sorting/storage, max price, catch), redirect-gated cluster, 5 untested methods, external-learning cluster closed; singleton-export test deleted. Left: guest `loadMoreTrainings`, `getTrainings` catch/next-page, `getTransformedFilter` filter branches. `transformFilters` `value = label` cases are equivalent mutants |
| [APIService](#apiservice)                     | STRONG      |    87 | 0 | 0 | new spec: adapter selection, unknown-usageType null gotcha, all 32 dispatch methods, cart null fallbacks + de-dup; 452 claims agree across ALM + APIService |

### Per-file detail

#### AkamaiCustomHooks — EXEMPLARY

10 tests · flaky 0 · removable 0

_Covered:_ logged-in delegation to `ALMCustomHooksInstance.getTraining` (call args, result
passthrough, no-CDN-call, error propagation); not-logged-in CDN path (URL construction incl.
multi-colon id edge case, parse+return, no-ALM-call, error propagation); `setConfigUrls` refresh.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### AlertDialog — EXEMPLARY

8 tests · flaky 0 · removable 0

_Covered:_ `renderAlert` success/error icon+class switch; `show` true/false toggle incl. rerender;
success-vs-error icon exclusivity; `dangerouslySetInnerHTML` message rendering; missing `themeData`
→ `undefined` theme fallback.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### useConfirmationAlert — STRONG

7 tests · flaky 0 · removable 0

_Covered:_ disable-background event dispatch on show; full prop passthrough
(title/body/labels/variant); default-variant fallback when `variantType` omitted; primary/secondary
action handlers invoked + enable-background dispatch; missing `#alertDialog` container → no render,
no throw; missing primary handler → no-throw fallback.

| Item                                                                           | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------ | ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `alertSecondaryActionLabel = secondaryActionLabel \|\| ''` fallback | branch | FIXED | asserted on the rendered prop (`noSecondaryLabel_rendersEmptyString…`) |
| `secondaryActionHandler = onSecondaryAction \|\| function(){}` fallback | branch | FIXED | **ledger/code mismatch:** the code has since changed to `pending.onSecondaryAction?.()` inside a ref-based dismiss; test + claims cover that form (`noSecondaryHandler_doesNotThrow…`) |
| `showConfirmation \|\| alertDialogContainer.hasChildNodes()` re-render-to-hide | branch | FIXED | `afterDismiss_reRendersDialogWithShowFalse` (primary + secondary) asserts the resulting `show:false`; plus `dialogContainerAlreadyCleared_doesNotRenderAgain` |

#### useAlert — STRONG

4 tests · flaky 0 · removable 0

_Covered:_ `almAlert` renders correct props (message/type) into `#alertDialog`; error type; default
3000ms timeout auto-dismiss; custom timeout boundary (999ms held, 1000ms dismissed).

| Item                                                                                                                 | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| initial state before any `almAlert` call | branch | FIXED | `useAlert.initial.spec.tsx` (separate file because message/type are module-level state shared across a file's tests) |

#### ESCustomHooks — ADEQUATE

39 tests · flaky 0 · removable 0

_Covered:_ `setConfigUrls`; `getTraining` always delegates to Akamai regardless of login;
`getTrainings` (logged-in delegate / guest ES POST / null-`esBaseUrl` config refresh);
`loadMoreTrainings` (delegate / guest POST); `loadMore` (redirect / delegate / guest — full 3-branch
coverage); `getCoursePathWidgetTrainings` (delegate, loIds-priority, product/role/catalog source,
page+size URL, null-`esBaseUrl` refresh — 8 tests, near-exhaustive); `getCategoryWidgetData`
(delegate, all 3 sources incl. id-prefixing, has-more pagination boundary, error branch,
null-`esBaseUrl` refresh — 7 tests, near-exhaustive); stub cart methods.

| Item                                                                                                                                                                                   | Kind   | Finding                      | Why / change a bug could slip through                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getFilters` guest-mode body (ES) | branch | FIXED (see `ESCustomHooks.methods.spec.tsx`) | returned shape, the 7 `setALMAttribute` calls and conditions, level OR-fallback, null payload. Left unprotected: the `productsList && {…}` / `rolesList && {…}` / `levelsList && {…}` spreads always see a truthy `[]`, so no mutation of them is observable |
| `getTrainingsForAuthor` / `getTrainingInstanceSummary` / `getUsersBadges` / `getCatalogsByIds` / `fetchCourseInstanceMapping` logged-in→ALM-delegate branch | branch | FIXED | delegation asserted for all 5 |
| `enrollToTraining` / `unenrollFromTraining` / `getAllDiscussions` logged-in and fallthrough branches | branch | FIXED | both the delegate and the silent-fallthrough branches, not only the redirect short-circuit |
| `loadMoreBadges` / `loadMoreDiscussion` / `postDiscussion` / `deleteDiscussion` | branch | FIXED | all four now tested |
| `enrollToPersonalizedPath` / `deletePersonalizedPath` | branch | FIXED | both tested |
| `getCoursePathWidgetRecommendations` | branch | FIXED | delegate and return-null branches |
| `getSearchFilterList` | branch | FIXED | delegate and `getESSearchFilterList` guest branch |
| `getExternalLearningSettings` / … / `getUserById` (7 delegates) | branch | FIXED | each asserted wired to the CORRECT ALM method with the same args |
| `getCoursePathWidgetTrainings` no-loIds + unmatched-source fallthrough | branch | FIXED | incl. null `sourceDetails`; the `!Array.isArray` / `typeof === 'object'` guards are equivalent mutants (arrays/strings have no `.name`), not claimed |
| `item.contentImageUrl` → `imageUrl` spread in `getCategoryWidgetData` | branch | FIXED | remap asserted |

#### ALMCustomHooks — STRONG

41 tests · flaky 0 · removable 0

_Covered:_ `getTraining` (enforced fields, certification vs non-cert branch, 400/null-response →
`sendLoNotFoundEvent`, personalized-path error propagation incl. 400-still-fires-event);
`getTrainingInstanceSummary`; `enrollToTraining`; `unenrollFromTraining` (incl. default-empty-id
branch); `enrollToPersonalizedPath`; `loadMore`; `getUsersBadges` (success + swallowed error);
`getCatalogsByIds` (empty→null, chunking at 10, dedup, all-fail→null); `loadMoreBadges`;
`sendLoNotFoundEvent`; `addProductToCart`/`addProductToCartNative`/`buyNowNative` (success + error);
`getAllDiscussions`/`loadMoreDiscussion` (success + swallowed error);
`postDiscussion`/`deleteDiscussion` (success only); `getCoursePathWidgetTrainings` (SKILLS source
string/object/empty, loIds-priority — but only 1 of 4 source branches); `fetchCourseInstanceMapping`
(success + error).

This is the largest production file in the group (~1,158 lines, ~37 interface methods) and the
audit's biggest single gap: **roughly half its public surface has no test at all**, and the untested
half includes the method most central to the catalog experience.

| Item                                                                                                                                                                                                                                                                                                                   | Kind   | Finding                  | Why / change a bug could slip through                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getFilters` (~215 lines: 10 parallel `catalogAttributes.*` gated fetches, `isMyLearning` branch incl. different `learnerState` filtering + `skillsList.unshift`, `enableAlternateCompletion`, `showPrice`/`structuredLocationEnabled` interplay, `maxPrice` computation, conditional products/roles/levels spread-in) | branch | FIXED | see `ALMCustomHooks.more.spec.tsx` (114 tests); `getFilters_*` 36 tests: gates, price, my-learning, learner states, structured location, URL-checked selections, rejected fetch. Equivalent mutants not claimed: structured-location/cities `\|\|` fallback is dead (cities endpoint not fetched when structured locations on), `showPrice &&` before `pricePromise` is redundant, `defaultFiltersState.learnerState.list = learnerStateList` is the same array just pushed to |
| `getTrainings` (search vs non-search branch, `searchText && showSearch==='true'` gate, `sendEvent` side effect) | branch | FIXED | see `ALMCustomHooks.more.spec.tsx` (114 tests); `getTrainings_*` search vs non-search, `searchText && showSearch==='true'` gate, `sendEvent` side effect |
| `getTrainingsForAuthor` (url-provided vs non-search-request branch) | branch | FIXED | `getTrainingsForAuthor_*` url-provided vs non-search-request |
| `loadMoreTrainings` (searchText branch rebuilding the request body) | branch | FIXED | `loadMoreTrainings_*` searchText branch rebuilds the request body. (`handleSearchRequest` `params['sort'] = sort` is already set by the caller — equivalent mutant, not claimed) |
| `getCoursePathWidgetRecommendations` | branch | FIXED | `getCoursePathWidgetRecommendations_*` |
| `getCategoryWidgetData` (CATALOG/PRODUCT/ROLE source branching, sourceIds id-prefixing + re-sort-by-formattedIds) | branch | FIXED | `getCategoryWidgetData_*` CATALOG/PRODUCT/ROLE, sourceIds id-prefixing + re-sort |
| `getCoursePathWidgetTrainings` PRODUCT_SOURCE / ROLE_SOURCE / CATALOG_SOURCE branches; `learnerState`/`bookmarks`/`subLOsLang`/`externalCertifications`/`enrollmentType`/`excludeIgnoredRecommendations`/`recommendationConfig.*` optional filters; cursor-vs-offset pagination | branch | FIXED | remaining `getCoursePathWidgetTrainings` source branches, filters and pagination (the ledger's "only SKILLS tested" note was already stale) |
| `deletePersonalizedPath` | branch | FIXED | `deletePersonalizedPath_*` |
| `getPersonalizedPath` success path (locale extraction, `completedCount`/`progressPercent` calc incl. zero-subLOs guard, `pp.enrollment` truthy branch, `!pp` early-return) | branch | FIXED | `getTraining_personalizedPath*` full success path (locale, completedCount/progressPercent incl. zero-subLOs guard, `pp.enrollment`, `!pp` early return) |
| `getSearchFilterList` | branch | FIXED | `getSearchFilterList_*` |
| `getExternalLearningSettings` / `getExternalLearnings` / `getExternalLearningsByUrl` / `getExternalLearningById` / `submitExternalLearning` / `updateExternalLearning` / `getUserById` | branch | FIXED | external-learning cluster: each asserted with exact URL/method/body |
| `postDiscussion` / `deleteDiscussion` catch-and-swallow branch | branch | FIXED | swallow branch asserted |
| `getCatalogsByIds` partial-failure aggregation (`Promise.allSettled` mixed fulfilled/rejected) | branch | FIXED | mixed fulfilled/rejected case |
| `fetchCourseInstanceMapping` falsy-`response`-without-throwing branch (`if (response) { return JsonApiParse(...) }` implicit undefined fallthrough) | branch | FIXED | falsy-response fallthrough |

#### CommerceCustomHooks — STRONG

35 tests · flaky 0 · removable 1

_Covered:_ `getTraining` (always delegates to Akamai regardless of login);
`getTrainingsForAuthor`/`getCatalogsByIds`/`getCoursePathWidgetTrainings`/`getCategoryWidgetData`
(both branches each — logged-in delegate + not-logged-in null/undefined); `getTrainings` guest
filter-transform (skillName empty-map omits filter / populated-map includes it); `addProductToCart`
very thoroughly (SKU underscore→colon conversion, redirect-gate, cartId-from-storage, Apollo
mutation error, success cart data, empty SKU, null cartId — 7 tests); stub
`addProductToCartNative`/`buyNowNative`.

The suite's own header comment self-describes as "lean...recommend integration tests for complete
Apollo/GraphQL flows" — an accurate self-assessment. Note the header also says the production file
is "527 lines"; it is actually 593 (a stale count, likely predating a later addition such as the
external-learning/`getUserById` cluster).

| Item                                                                                                                                                                                                                    | Kind   | Finding                      | Why / change a bug could slip through                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `"should export a singleton instance"` (`expect(typeof ...).toBe('object')`) | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getFilters` guest-mode body (the `ALM_LO`/`ALM_DELIVERY`/`ALM_DURATION`/`ALM_SKILL_LEVELS`/`ALM_SKILLS`/`ALM_TAGS`/`ALM_CATALOG` switch, `maxPrice` computation via `GET_MAX_PRICE`, `items` falsy branch, catch→`{}`) | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `enrollToPersonalizedPath` / `deletePersonalizedPath` / `fetchCourseInstanceMapping` / `getCoursePathWidgetRecommendations` / `getSearchFilterList` | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getExternalLearningSettings` / `getExternalLearnings` / `getExternalLearningsByUrl` / `getExternalLearningById` / `submitExternalLearning` / `updateExternalLearning` / `getUserById` | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `loadMoreTrainings` guest (non-logged-in) branch | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getTrainingInstanceSummary` / `getUsersBadges` logged-in→ALM-delegate branch | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `enrollToTraining` / `unenrollFromTraining` / `loadMoreBadges` / `getAllDiscussions` / `loadMoreDiscussion` / `postDiscussion` / `deleteDiscussion` logged-in and not-logged-in-fallthrough branches | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getTrainings` not-logged-in catch branch + `next`-page-exists pagination boundary | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getTransformedFilter` loTypes/loFormat/duration/skillLevel/tagName/price filter branches | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |
| `getOrUpdateFilters` fetch-and-sort-and-cache path (`apolloClient.query(GET_COMMERCE_FILTERS)`, skills/tags `sortList`, `setItemToStorage`, catch) | branch | FIXED — see `CommerceCustomHooks.residual.spec.tsx` (25 tests): guest `loadMoreTrainings` (request args, next vs last page, parser-returns-nothing fallback, catch path resolves undefined + logs, no delegation to Prime hooks), `getTrainings` catch and next-page boundary (`<` vs `<=`), `getTransformedFilter` for catalogs/loTypes/loFormat/duration/skillLevel/tagName/price, empty skillName/tagName guards, first-wins on duplicate attribute codes, empty cache; 49/49 claims agree (`claims-commerce-residual.json`). Equivalent mutants not claimed: `transformFilters` `value = label`, `|| []` on the `filterMap.get` calls |

#### APIService — STRONG (new spec file)

0 tests · flaky — · removable —

_Covered:_ nothing directly. `APIService.ts` (~214 lines) is production code inside this group's
subtree but has no dedicated spec anywhere in the 251-file suite; the 3 adapter specs only ever
`jest.mock('@common/APIService', ...)` it wholesale, so its own logic is never executed for real.

| Item                                                                                                                                                              | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registerServiceInstance(serviceType, customHook)` guard (`if (getALMConfig().usageType === serviceType)`) | branch | FIXED | see new `APIService.spec.ts` (87 tests, spec mocks the three adapters + `jsonAPIAdapter`; takes the real singleton via `jest.requireActual` since `setupTests.ts` globally mocks `@common/APIService`); `registerServiceInstance_*` adapter selection by `usageType`, incl. the unknown-`usageType` silent-null gotcha |
| ~30 proxy methods' `this.customHooks?.method(...)` optional-chain (null-`customHooks` fallback) | branch | FIXED | see new `APIService.spec.ts` (87 tests, spec mocks the three adapters + `jsonAPIAdapter`; takes the real singleton via `jest.requireActual` since `setupTests.ts` globally mocks `@common/APIService`); `<method>_delegatesSameArgsToSelectedAdapter_returnsItsResult` and `<method>_noAdapterRegistered_resolvesUndefined` for each of the 32 dispatch methods |
| `addProductToCartNative` cart-already-added check (`cartItems.find(...)` matching by parsed `loId`) | branch | FIXED | see new `APIService.spec.ts` (87 tests, spec mocks the three adapters + `jsonAPIAdapter`; takes the real singleton via `jest.requireActual` since `setupTests.ts` globally mocks `@common/APIService`); `addProductToCartNative_*` de-duplication by parsed `loId` |
| `addProductToCart` / `addProductToCartNative` / `buyNowNative` null-`customHooks` fallback (`{ ...defaultCartValues, error: true }` / `{ ...defaultCartValues }`) | branch | FIXED | see new `APIService.spec.ts` (87 tests, spec mocks the three adapters + `jsonAPIAdapter`; takes the real singleton via `jest.requireActual` since `setupTests.ts` globally mocks `@common/APIService`); `addProductToCart*` / `buyNowNative_*` null-adapter fallbacks (`{...defaultCartValues, error:true}` / `{...defaultCartValues}`) |

## almLib/components/ALMDialog

**1/1 spec file audited (AREA COMPLETE) · ~55% protected-branch (estimate) · Verdict: ADEQUATE.**
Zero flakiness (the one timer-dependent test correctly uses
`jest.useFakeTimers()`/`act()`/`useRealTimers()`; scroll/DOM globals are reset in `beforeEach`).
Zero removable tests — every assertion checks a concrete class, style, or callback. The component's
structural behavior (overlay-click gating, height/sticky styling, scroll-position save-and-restore)
is solidly covered, but `ALMDialogHelper.ts` — the pure class-lookup module this component exists to
delegate to, with no spec file of its own — is only partially sampled through the component: 2 of 5
`direction` values and 2 of 5 `borderRadius` values are exercised, the entire non-desktop/mobile
device-fallback branch never runs (device context is always mocked `isDesktop:true`), and — most
notably — **the closing-vs-opening animation class swap (`isClosing` true vs false), which is the
specific reason the component keeps rendering for 300ms after close, is never asserted anywhere**;
only the eventual disappearance is checked, not the transitional animation itself.

### Group summary

| Spec                                             | Verdict     | Tests | Flaky | Rm  | Headline                                                                                 |
| ------------------------------------------------ | ----------- | ----: | :---: | :-: | ---------------------------------------------------------------------------------------- |
| [ALMDialog](#almdialog)                          | ADEQUATE    |    20 |   0   |  0  | core dialog behavior solid; helper module's class-lookup branches only ~40% sampled      |
| [ALMDialogHelper](#almdialoghelper-no-spec-file) | — (no spec) |     0 |   —   |  —  | pure class-lookup module, exercised only indirectly and partially via the component spec |

### Per-file detail

#### ALMDialog — STRONG

20 tests (16 `ALMDialog` + 1 `ALMDialogHeader` + 1 `ALMDialogContent` + 2 `ALMDialogFooter`) · flaky
0 · removable 0

_Covered:_ open→shows content / closed-after-300ms-animation→returns null (via
`jest.useFakeTimers`); overlay click closes when `overlayClose=true`, not when `false`; click on the
dialog body itself does not close (propagation stop); `height` provided/omitted/zero (all correctly
resolve min/max height, including the `0` falsy-but-explicit edge case); `stickyPosition` true/false
→ sticky/relative; `direction` top/bottom explicit classes; `borderRadius`
default('all')/explicit('top'); scroll-lock save-on-open (`body.style.top`, `noScroll` class) and
restore-on-unmount (`scrollTo`, class removed); `ALMDialogHeader`/`ALMDialogContent` render
children; `ALMDialogFooter` explicit `align` and the desktop default (`right`).

| Item                                                                                                                                                  | Kind   | Finding     | Why / change a bug could slip through                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------- |
| closing-animation class (`isClosing===true` branch of `getAnimationClass`, e.g. `slideOutToBottom`/`fadeOut`) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| `direction` = `left` / `right` / `center` (explicit) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| `borderRadius` = `bottom` / `left` / `right` (explicit) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| `getDirectionClass`/`getAnimationClass` non-desktop/non-tablet device fallback (mobile → `almDialogBottom`/`slideInFromBottom` or `fadeOut` variants) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| `getBorderRadiusClass`/`directionClasses` lookup-miss fallback (` | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| dialog mounting already-closed (no open→close transition ever occurring) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |
| `savedScrollPositionRef.current !== undefined` cleanup guard                                                                                          | note   | DEAD BRANCH | the ref is initialized via `useRef<number>(0)`, so this condition can never evaluate false — not a coverage gap, just an unreachable check worth removing if noticed during a refactor                                                                                                             |
| `ALMDialogFooter` mobile fallback (`justifyContent: 'space-around'`) | branch | FIXED — see `ALMDialogHelper.spec.ts` (30 tests) + `ALMDialogVariants.spec.tsx` (17 tests); 34/34 claims agree (`claims-comp-almdialog.json`). **Stale row:** the closing-vs-opening animation swap no longer exists in the component (`ALMDialog` has no closing state; it calls `getAnimationClass(direction, deviceContext)` with no `isClosing`) — the closing classes are tested through the helper directly; the dead `savedScrollPositionRef` is also gone |

#### ALMDialogHelper (no spec file)

0 tests · flaky — · removable —

_Covered:_ nothing directly. `ALMDialogHelper.ts` is a small, pure, trivially-unit-testable module
(3 lookup functions, no dependencies beyond a CSS-module import) but has no dedicated spec; every
branch discussed above is only ever reached as a side effect of rendering `ALMDialog`, which is why
so much of its lookup-table surface (3/5 directions, 3/5 border radii, the mobile device path, both
`|| ''` fallbacks, and the `isClosing` animation swap) goes unexercised — a direct unit spec would
be able to assert all of these cheaply and directly, without needing to render the full dialog or
fake timers at all.

| Item                               | Kind | Finding                  | Why / change a bug could slip through                                              |
| ---------------------------------- | ---- | ------------------------ | ---------------------------------------------------------------------------------- |
| see `ALMDialog` detail table above | note | (same gaps, listed once) | this module has no independent test surface — every finding above applies here too |

## almLib/components/ALMFeedback

**3/3 spec files audited (AREA COMPLETE) · ~40% protected-branch (estimate) · Verdict: STRONG on the
two spec'd components, WEAK on the utility file, and a total blind spot on the orchestrator.** Zero
flakiness (fake timers correctly scoped with `act()`/`useRealTimers()`; user-event v7 sync so
un-awaited clicks are safe, matching this repo's established pattern). Zero removable tests — every
assertion in all 3 specs checks concrete, specific output. `PrimeFeedbackDialog.spec.tsx` (33 tests)
and `PrimeFeedbackForm.spec.tsx` (14 tests) are both genuinely thorough — all 3 question types
(scaleTen/likeability/qualitative), both form variants (legacy inline form vs. `FormRenderer` V2),
the 2s-timer close, and 2 layers of enrollment-override resolution are all exercised with real
assertions. But `FeedbackUtil.spec.ts` only unit-tests 2 of its 5 exported functions (thoroughly);
the other 3 — all side-effecting `emit*` functions — are never called for real anywhere in the
suite, only referenced as jest mocks from the Dialog spec. And **`PrimeFeedbackWrapper.tsx` (427
lines) — the component that actually decides whether/when a feedback dialog appears at all, polls
for notifications via `setInterval` retries, sequences feedback across multiple sub-LOs in a
Learning Program, and handles the email deep-link entry point — has no spec file anywhere in the
251-file suite.** This is architecturally more consequential than the Dialog it wraps (which is
exhaustively tested), yet it is a complete blind spot.

### Group summary

| Spec                                                       | Verdict     | Tests | Flaky | Rm  | Headline                                                                                                          |
| ---------------------------------------------------------- | ----------- | ----: | :---: | :-: | ----------------------------------------------------------------------------------------------------------------- |
| [PrimeFeedbackDialog](#primefeedbackdialog)                | STRONG      |    33 |   0   |  0  | all 3 question types × both form variants × success/error paths tested; mobile-layout branch entirely unexercised |
| [PrimeFeedbackForm](#primefeedbackform)                    | STRONG      |    14 |   0   |  0  | all 3 render modes + char-counter tested; 500-char truncation clamp never exercised at its actual limit           |
| [FeedbackUtil](#feedbackutil)                              | WEAK        |    11 |   0   |  0  | `mapQuestionType`/`getPrimeFeedbackAnswer` exemplary; all 3 `emit*` functions untested in isolation               |
| [PrimeFeedbackWrapper](#primefeedbackwrapper) | STRONG | 41 (+1 skipped) | 0 | — | 427L notification-polling orchestrator now fully driven; 106 claims agree |

### Per-file detail

#### PrimeFeedbackDialog — STRONG

33 tests · flaky 0 · removable 0

_Covered:_ mount → `L1_FEEDBACK_DIALOG_LAUNCHED` postMessage; header title (course vs. LP) +
resolved loName; legacy-form rendering (one `PrimeFeedbackForm` per question) vs. V2 `FormRenderer`
(mutually exclusive with the "done" footer); close button (calls `closeFeedbackPopUp` +
`emitL1FeedbackClosed([])`); legacy-form mandatory-question validation (error shown, submit
blocked); legacy-form submission for all 3 question types (scaleTen score×10, likeability,
qualitative-textarea) incl. success banner, `updateNotificationAPI` call (and its skip when
`getUserId` resolves null), and the 2s-timer close+`emitL1FeedbackClosed`; "already given" error
(failure banner, still updates notification, still closes after timer) vs. unrelated error (silently
swallowed, no banner, no close) for the legacy form; V2-form submission
success/already-given/cancel; two layers of enrollment resolution (`isParentCourse` selecting
`training.enrollment` vs `trainingInstance.enrollment`, and `enrolledInstance.enrollment` override
when non-null).

| Item                                                                                                      | Kind   | Finding                                   | Why / change a bug could slip through                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mobile layout (`getWidgetConfig().isMobile` footer-column swap; `!isMobileBreakpoint` dialog-width style) | branch | FIXED — see `PrimeFeedbackDialog.gaps.spec.tsx` (10 tests); 13/13 claims agree (`claims-comp-feedbackdialog.json`). One row NOT fixable: the `enrolledInstance &&` guard is unreachable (`connectedCallback` dereferences `loInstance` first and would throw) — equivalent mutant |
| `enrolledInstance` falsy guard (`enrolledInstance && launchL1Feedback(...)`) | branch | FIXED — see `PrimeFeedbackDialog.gaps.spec.tsx` (10 tests); 13/13 claims agree (`claims-comp-feedbackdialog.json`). One row NOT fixable: the `enrolledInstance &&` guard is unreachable (`connectedCallback` dereferences `loInstance` first and would throw) — equivalent mutant |
| V2-form (`handleSubmitButtonV2`) unknown-error branch | branch | FIXED — see `PrimeFeedbackDialog.gaps.spec.tsx` (10 tests); 13/13 claims agree (`claims-comp-feedbackdialog.json`). One row NOT fixable: the `enrolledInstance &&` guard is unreachable (`connectedCallback` dereferences `loInstance` first and would throw) — equivalent mutant |
| `feedbackInfo.showAutomatically` truthy value in the submission payload | branch | FIXED — see `PrimeFeedbackDialog.gaps.spec.tsx` (10 tests); 13/13 claims agree (`claims-comp-feedbackdialog.json`). One row NOT fixable: the `enrolledInstance &&` guard is unreachable (`connectedCallback` dereferences `loInstance` first and would throw) — equivalent mutant |

#### PrimeFeedbackForm — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ mandatory/optional class toggle; question-number-from-index; current-locale text vs.
fallback-to-`en-US`; scaleTen (10 radios + rating labels), likeability (5 radios + vertical class),
qualitative-text (textarea + maxLength) — mutually exclusive render branches; char-counter
initializes at full limit and updates on `keyUp`; counter update skipped when the counter `div` is
missing from the DOM.

| Item                                                                                                    | Kind   | Finding   | Why / change a bug could slip through                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | ------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| neither-locale-matches fallback (current locale absent AND `en-US` absent from `localizedMetadata`) | branch | FIXED — see `PrimeFeedbackForm.gaps.spec.tsx` (6 tests); 7/7 claims agree (`claims-comp-feedbackform.json`) |
| 500-char truncation clamp (`Math.min(value.length, characterLimitValue)`) at or beyond the actual limit | branch | FIXED — see `PrimeFeedbackForm.gaps.spec.tsx` (6 tests); 7/7 claims agree (`claims-comp-feedbackform.json`) |

#### FeedbackUtil — WEAK

11 tests · flaky 0 · removable 0

_Covered:_ `mapQuestionType` — all 4 known `questionType` values
(SCALE_TEN/LIKEABILITY/L1_QUALITATIVE/NPS) incl. NPS min/max range and mandatory true/false,
unknown-type → `null`, empty-`localizedMetadata` → throws; `getPrimeFeedbackAnswer` — full field
mapping, missing-answer → `undefined`, empty-questions → `[]`, locale hyphen→underscore replacement
(incl. only-first-hyphen boundary with a multi-hyphen locale).

| Item                                                                                                                                          | Kind   | Finding                    | Why / change a bug could slip through                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `emitL1FeedbackLaunchSetup` (`hideBody()` + `sendEvent(ALM_DISABLE_NAV_CONTROLS)`) | branch | FIXED — see `FeedbackUtilEmit.spec.ts` (7 tests) | 14/14 claims agree (`claims-feedbackutil.json`) |
| `emitL1FeedbackLaunched` (`SendMessageToParent({type: L1_FEEDBACK_LAUNCHED}, ...)`) | branch | FIXED — see `FeedbackUtilEmit.spec.ts` (7 tests) | 14/14 claims agree (`claims-feedbackutil.json`) |
| `emitL1FeedbackClosed` (`showBody()` + `sendEvent(ALM_ENABLE_NAV_CONTROLS)` + `SendMessageToParent(...)`, incl. default `notificationIds=[]`) | branch | FIXED — see `FeedbackUtilEmit.spec.ts` (7 tests) | 14/14 claims agree (`claims-feedbackutil.json`) |

#### PrimeFeedbackWrapper — STRONG (new spec file) | production gap: the retry `setInterval` is never cleared on unmount (keeps polling and setting state after unmount) — `unmount_whilePolling_stopsPolling` is an `it.skip`

0 tests · flaky — · removable —

_Covered:_ nothing. `PrimeFeedbackWrapper.tsx` (427 lines) is production code in this group's
subtree with no dedicated spec anywhere in the 251-file suite, and nothing else in the repo imports
it un-mocked either — it is a genuine, total blind spot.

| Item                                                                                                                                                                                                                                                                                              | Kind   | Finding                    | Why / change a bug could slip through                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `fetchLoDetails` orchestration (instance resolution from `trainingInstanceId` vs. enrollment's own instance; no-enrollment → immediate close; LP-with-per-course-feedback branch vs. single-LO branch; `emitL1FeedbackLaunchEvent`-config branch that hands off to the parent instead of polling) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `getFeedbackEnabledSubLOs_lxpv` (per-sub-LO `shouldShowFeedbackPopup` gate incl. `dateCompleted` vs. `playerLaunchTimeStamp` comparison; recursive nested-LP `fetchCurrentLo` expansion) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `getNotificationsForLOs` retry/poll state machine (immediate-close when 0 LOs; immediate-launch when all notifications already present; the `setInterval` 3-retry loop at 3000ms incl. the retry-exhausted "taking longer" dialog vs. found-some-notifications-then-launch paths) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `getAndRetryNotificationsForLOs` (per-LO notification matching by `modelIds`, `actionTaken` filtering, "already have enough" bail-out at `size>=10`) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `processL1FeedbackEmailNotification` (email deep-link entry point: notification found-and-unactioned → launch, found-and-actioned → close, not-found → falls through) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `onL1FeedbackClose` sequencing (LP multi-course queue: pops the completed LO, re-launches for the next one, or closes the wrapper when the queue is empty; non-LP → always closes) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `launchL1Feedback` empty-queue / missing-LO guards | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |
| `modalDialogBody` / `openAlmModalDialog` (generating-feedback vs. taking-longer dialog variants, incl. `showCrossButton`/`showCloseButton` gating) | branch | FIXED — see `PrimeFeedbackWrapper.spec.tsx` (41 tests + 1 skipped) | polling with fake timers, retries and "taking longer" modal, notification filtering, LP + per-course flows, email launch, nested-LP/timestamp-fallback eligibility, close handling; 106/106 claims agree (`claims-feedbackwrapper.json`) |

## almLib/components/ALMFeedbackV2

**6/6 spec files audited (AREA COMPLETE) · ~67% protected-branch (estimate) · Verdict: STRONG — the
best-tested area of the audit so far.** Zero flakiness (fake timers scoped correctly with
`afterEach(jest.runOnlyPendingTimers)`; no order-dependence). Zero removable tests — every one of
the ~78 tests across 6 files asserts something specific and non-trivial, and several go well beyond
the norm: `ALMLikertQuestion.spec.tsx` tests the responsive orientation switch at the _exact_
750px/749px pixel boundary, and `ALMQuestionRenderer.spec.tsx` verifies each of the 4 question-type
branches renders its component **and** that the other 3 do not. The one small shared helper,
`getErrorMessagehandler` in `question-renderer-props.ts`, has no spec of its own and is never
invoked by any of the 4 question-component specs (all of them stub out `RadioGroup`/`TextArea`
without calling the `errorMessage` prop function), so its TEXT-vs-other branching and `isInvalid`
true/false paths are entirely unverified. The most interesting finding is in `FormRenderer`: its
"focus the first question on mount" `useEffect` never actually executes meaningfully in any test,
because the spec mocks `@react-spectrum/form`'s `Form` as a plain function component that doesn't
forward the `ref` — so `formRef.current` stays `null` throughout the whole suite, and the effect's
entire body (the very feature it exists to implement) is dead code as far as the tests are
concerned.

### Group summary

| Spec                                                              | Verdict     | Tests | Flaky | Rm  | Headline                                                                                                       |
| ----------------------------------------------------------------- | ----------- | ----: | :---: | :-: | -------------------------------------------------------------------------------------------------------------- |
| [ALMLikertQuestion](#almlikertquestion)                           | EXEMPLARY   |    15 |   0   |  0  | exact-pixel responsive boundary (750/749) tested; `useMemo`'s incomplete deps never exercised via rerender     |
| [ALMNPSQuestion](#almnpsquestion)                                 | EXEMPLARY   |    17 |   0   |  0  | full min/max/theme/disabled/required matrix                                                                    |
| [ALMTextQuestion](#almtextquestion)                               | EXEMPLARY   |    10 |   0   |  0  | char-counter incl. live typing; `errorMessage` prop never invoked                                              |
| [ALMQuestionRenderer](#almquestionrenderer)                       | EXEMPLARY   |     8 |   0   |  0  | all 4 type branches + mutual-exclusivity + locale fallback chain                                               |
| [ALMCourseEffectivenessQuestion](#almcourseeffectivenessquestion) | STRONG      |    11 |   0   |  0  | the "always mandatory / always required" hardcoding (no ternary, unlike its siblings) is never itself asserted |
| [FormRenderer](#formrenderer)                                     | STRONG      |    12 |   0   |  0  | submit/cancel/theme/locale/dividers all solid; focus-on-mount effect is dead code in every test                |
| [getErrorMessagehandler](#geterrormessagehandler-no-spec-file)    | — (no spec) |     0 |   —   |  —  | shared error-message factory, never invoked by any of the 4 question-component specs                           |

### Per-file detail

#### ALMLikertQuestion — EXEMPLARY

15 tests · flaky 0 · removable 0

_Covered:_ label/locale/mandatory-class true+false; order passed to aria span; all 5 translation-key
pairs requested; responsive orientation+labelPosition (wide→horizontal/top, narrow→vertical/side)
with exact boundary tests at 750px (wide) and 749px (narrow); `radio_label` class present/absent by
width; click→`onAnswerChange`; disabled; required-false.

| Item                                                                                                                              | Kind   | Finding                     | Why / change a bug could slip through                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `useMemo(..., [onAnswerChange])` incomplete dependency array (the memo ignores `isNarrow`/`disabled`/`question.required` changes) | branch | BLOCKED — real production bug | test written and confirmed failing on real code (width 800→600 rerender leaves `orientation="horizontal"`); kept as `it.skip` in ALMLikertQuestion.spec. Fix: add `isNarrow`, `disabled`, `question.required`, `handleAnswerChange` to the deps, then unskip |
| `getErrorMessagehandler(QuestionType.LIKERT)`                                                                                     | branch | FIXED — see question-renderer-props.spec | direct unit spec drives both branches × isInvalid true/false with exact translation keys; 5/5 mutation claims killed (`Validate_audit/claims-feedbackv2-errormessagehandler.json`) |

#### ALMNPSQuestion — EXEMPLARY

17 tests · flaky 0 · removable 0

_Covered:_ label/locale/mandatory-class true+false; order + min/max passed to aria spans; radio
count for default (0-10=11) and custom (1-5=5) ranges incl. min/max passed through to the
description; theme light/dark class; click→`onAnswerChange`; disabled true+false; required-false;
both helper labels requested.

| Item                                       | Kind   | Finding   | Why / change a bug could slip through                 |
| ------------------------------------------ | ------ | --------- | ----------------------------------------------------- |
| `getErrorMessagehandler(QuestionType.NPS)` | branch | FIXED — see question-renderer-props.spec | direct unit spec drives both branches × isInvalid true/false with exact translation keys; 5/5 mutation claims killed (`Validate_audit/claims-feedbackv2-errormessagehandler.json`) |

#### ALMTextQuestion — EXEMPLARY

10 tests · flaky 0 · removable 0

_Covered:_ label/locale/mandatory-class true+false; order passed to aria span; char-counter
initializes at full `maxLength` and updates live while typing; `onAnswerChange` called with typed
value; disabled; required-false → textarea not required.

| Item                                            | Kind   | Finding   | Why / change a bug could slip through                                                                                    |
| ----------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `getErrorMessagehandler(QuestionType.TEXT)`     | branch | FIXED — see question-renderer-props.spec | direct unit spec drives both branches × isInvalid true/false with exact translation keys; 5/5 mutation claims killed (`Validate_audit/claims-feedbackv2-errormessagehandler.json`) |
| char-counter at/beyond the 500-char `maxLength` | branch | FIXED | `textInput_typingUpToMaxLength_counterReachesZero` (maxLength 5, type 5 chars → count 0); mutation (floor the counter at 1) validated killed, 3/3 claims in `claims-feedbackv2-textquestion.json` |

#### ALMQuestionRenderer — EXEMPLARY

8 tests · flaky 0 · removable 0

_Covered:_ all 4 `QuestionType` branches (TEXT/NPS/LIKERT/COURSE_EFFECTIVENESS) each render their
own component **and** verified not to render any of the other 3; `questionText` locale-match /
no-match-falls-back-to-`questionText` / empty-`translations`-falls-back, all 3 explicitly
distinguished; order passed to the question-number translation call.

| Item                                               | Kind   | Finding   | Why / change a bug could slip through                                                                     |
| -------------------------------------------------- | ------ | --------- | --------------------------------------------------------------------------------------------------------- |
| `question.type` matching none of the 4 known types | branch | FIXED | `type_unrecognized_rendersNoQuestionComponentButKeepsQuestionNumber`; mutations (TEXT or COURSE_EFFECTIVENESS becomes the default fallback) validated killed |

#### ALMCourseEffectivenessQuestion — STRONG

11 tests · flaky 0 · removable 0

_Covered:_ label/locale; order passed to aria span; exactly 10 radio options with values 1–10 in
order; click→`onAnswerChange`; disabled true+false; theme light/dark class; both helper labels
requested.

| Item                                                                                                                                                        | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| unconditional `className={styles.feedback_mandatory}` (unlike its 3 sibling components, this one has no `required`-ternary — it is always styled mandatory) | branch | FIXED | `render_questionNotRequired_labelStillMandatoryAndRadioGroupStillRequired`; mutations (drop class / follow `question.required`) validated killed |
| `isRequired={true}` hardcoded on `RadioGroup` (ignores `question.required`)                                                                                 | branch | FIXED | spec `RadioGroup` mock now exposes `data-required`; mutations (`isRequired={question.required}` / `{false}`) validated killed |
| `getErrorMessagehandler(QuestionType.COURSE_EFFECTIVENESS)`                                                                                                 | branch | FIXED — see question-renderer-props.spec | direct unit spec drives both branches × isInvalid true/false with exact translation keys; 5/5 mutation claims killed (`Validate_audit/claims-feedbackv2-errormessagehandler.json`) |

#### FormRenderer — STRONG

12 tests · flaky 0 · removable 0

_Covered:_ renders one entry per question with 1-based order; divider shown between questions (N-1
count) for 2 questions, hidden for 1; locale and theme (`getModalTheme` result) passed to
`Provider`; submit collects all `handleAnswerChange` updates into one object (incl. last-write-wins
on repeated changes to the same question) and calls `onFormSubmit`; cancel calls `onCancel` and
never `onFormSubmit`; cancel button is `type="button"` (won't trigger native submit) while the other
is `type="submit"`.

| Item                                                                                                              | Kind   | Finding                                 | Why / change a bug could slip through                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| focus-on-mount `useEffect` (focuses the first `textarea` when `questions[0].type===TEXT`, else the first `input`) | branch | FIXED | `Form` mock now forwards a ref exposing `UNSAFE_getDOMNode`; new "focus on first question" describe (TEXT→textarea, other→first input, 99ms nothing, stale timer cancelled on feedbackForm change); 6/6 mutations killed incl. the `clearTimeout` cleanup (unmount alone could NOT observe it — React nulls the ref) |
| `getALMConfig()?.themeData.name` (optional-chained on the config call, but **not** on `.themeData` itself)        | branch | UNCOVERED                               | if `getALMConfig()` ever returns an object without a `themeData` field, this throws (`Cannot read properties of undefined`) instead of degrading gracefully; every test's mock always supplies `themeData`, so this latent crash path is never exercised                                                                           |

#### getErrorMessagehandler — spec added

8 tests · flaky 0 · removable 0

_Originally uncovered (now closed by `question-renderer-props.spec.ts`):_ nothing directly. `getErrorMessagehandler` (in `question-renderer-props.ts`) is a tiny
pure factory (TEXT → one required-message key, all other types → another) called by all 4 question
components as their `RadioGroup`/`TextArea` `errorMessage` prop, but every one of those 4 specs
mocks `RadioGroup`/`TextArea` down to a plain wrapper that never calls the `errorMessage` function
it's handed — so neither branch, nor either `isInvalid` true/false path inside them, is ever
executed anywhere in the suite.

| Item                                                                                                                                          | Kind   | Finding                    | Why / change a bug could slip through                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------- | --------------------------------------------------------------------------------------------- |
| `questionType === QuestionType.TEXT` branch vs. the `else` (LIKERT/NPS/COURSE_EFFECTIVENESS) branch, and each branch's `isInvalid` true/false | branch | FIXED — see question-renderer-props.spec | direct unit spec drives both branches × isInvalid true/false with exact translation keys; 5/5 mutation claims killed (`Validate_audit/claims-feedbackv2-errormessagehandler.json`) |

## almLib/components/ALMGoToTop

**1/1 spec file audited (AREA COMPLETE) · ~100% protected-branch (estimate) · Verdict: EXEMPLARY.**
Zero flakiness (the debounced scroll handler is captured and invoked manually via a mock, so no real
timers or real `scroll` events are needed; `act()` wraps every state-changing call). Zero removable
tests. This tiny component (one `useState`, one debounced scroll listener, one memoized class
string, one click handler) is fully and precisely protected, including the one detail that's easy to
get wrong: the `>300` (strict) threshold is verified at the exact boundary (300 → still hidden, 301
→ shown), not just with comfortably-clear values.

### Group summary

| Spec                      | Verdict   | Tests | Flaky | Rm  | Headline                                                                                                                    |
| ------------------------- | --------- | ----: | :---: | :-: | --------------------------------------------------------------------------------------------------------------------------- |
| [ALMGoToTop](#almgototop) | EXEMPLARY |     9 |   0   |  0  | exact scroll-threshold boundary (300/301); debounced listener add/remove with the exact function reference; click-to-scroll |

### Per-file detail

#### ALMGoToTop — EXEMPLARY

9 tests · flaky 0 · removable 0

_Covered:_ initial render hidden + accessible `aria-label`; scroll above/at/just-above/back-below
the 300px threshold (incl. the exact 300-vs-301 boundary, proving the comparison is strictly `>` not
`>=`); click calls `scrollTo({top:0, behavior:'smooth'})`; mount registers the scroll listener via
`debounce(toggleVisible, 100)` with the exact debounced function; unmount removes that same exact
listener reference.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

## almLib/components/ALMLpLeaderBoard

**2/2 spec files audited (AREA COMPLETE) · ~80% protected-branch (estimate) · Verdict: STRONG on the
parent, EXEMPLARY on the item component.** No confirmed flakiness, but one static test-hygiene risk:
`ALMLpLeaderBoard.spec.tsx`'s "should not render 'View All' when widget link is disabled" test calls
`getWidgetConfig.mockReturnValue({disableLeaderBoardWidgetLink: true})` and never resets it —
`jest.clearAllMocks()` in the file's `beforeEach` clears call history but **not** a configured
`mockReturnValue`, so every test declared after this one in the file silently runs with
`disableLeaderBoardWidgetLink: true` instead of the intended default. No currently-failing test
depends on the polluted value (the 4 tests that run afterward don't check "View All" visibility), so
nothing is broken today — but it's exactly the kind of missing-reset/shared-mutable-state signal
that turns into a real flaky failure the next time someone adds or reorders a test in this file.
Zero removable tests. The parent's 3-way display-mode logic (`NONE`/`ALL_LEARNERS`/`TOP_LEARNERS`)
is unusually well covered: both independent sub-conditions of "is the leaderboard empty"
(zero-length list vs. top learner has 0 points) are tested separately rather than assumed
equivalent.

### Group summary

| Spec                                          | Verdict   | Tests |   Flaky    | Rm  | Headline                                                                                                       |
| --------------------------------------------- | --------- | ----: | :--------: | :-: | -------------------------------------------------------------------------------------------------------------- |
| [ALMLpLeaderBoardItem](#almlpleaderboarditem) | EXEMPLARY |     6 |     0      |  0  | rank-tie styling, avatar fallback, current-user highlight all asserted                                         |
| [ALMLpLeaderBoard](#almlpleaderboard)         | STRONG    |    20 | 0 (1 risk) |  0  | display-mode state machine thoroughly covered; leaked `getWidgetConfig` mock is a latent order-dependence risk |

### Per-file detail

#### ALMLpLeaderBoardItem — STRONG

6 tests · flaky 0 · removable 0

_Covered:_ rank differs from previous → shows rank number + `leaderBoardItem` class (not
`leaderBoardExistingItem`); rank same as previous → hides rank + uses `leaderBoardExistingItem`
class; image URL present → renders `<img>`; empty image URL → renders the default-avatar SVG instead
(and no `img` role); `isCurrentUser` true/false → highlight class present/absent.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMLpLeaderBoard — STRONG

20 tests · flaky 0 (1 hygiene risk) · removable 0

_Covered:_ `isGamificationEnabled` true→renders / false→`null`; collapse/expand toggle (both
directions); the full 3-way `learnersDisplay` derivation — empty list→`NONE`,
all-top-learner-points-zero→`NONE` (tested as a **separate** case from the empty-list case),
current-user-in-list→`ALL_LEARNERS` (top 5 shown), current-user-not-in-list→`TOP_LEARNERS` (top 3 +
current-user-with-dots-separator shown); rules modal open/display-rules/close; gamification rule
enabled/disabled display for all 3 rule types; "View All" link shown/hidden by both its gating
conditions (`learnersDisplay!=NONE` and `disableLeaderBoardWidgetLink`) and its click wiring to
`handleLpLeaderBoardSeeAllModal(training.id, trainingInstanceId.id)`.

| Item                                                                                                            | Kind   | Finding                  | Why / change a bug could slip through                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tie-rank separator (`user.rank === leaderBoardUserList[index+1].rank` → `smallSeparator` vs. `seperator`) | branch | FIXED — see `ALMLpLeaderBoardGaps.spec.tsx` (11 tests): tie-rank separator styling, empty-`gamificationRules` branch; 16/16 claims agree (`claims-comp-almlpleaderboard.json`). The 'leaked `getWidgetConfig` mock' was not real — `resetMocks: true` already resets it before every test; a 'view all shown by default' test was added so it cannot silently return |
| `getSpecifiedRuleItem` empty-`gamificationRules`-array branch (`gamificationRules.length > 0 ? find(...) : {}`) | branch | FIXED — see `ALMLpLeaderBoardGaps.spec.tsx` (11 tests): tie-rank separator styling, empty-`gamificationRules` branch; 16/16 claims agree (`claims-comp-almlpleaderboard.json`). The 'leaked `getWidgetConfig` mock' was not real — `resetMocks: true` already resets it before every test; a 'view all shown by default' test was added so it cannot silently return |
| `getALMObject().handleLpLeaderBoardSeeAllModal &&` guard when the handler is falsy/undefined | branch | FIXED — see `ALMLpLeaderBoardGaps.spec.tsx` (11 tests): tie-rank separator styling, empty-`gamificationRules` branch; 16/16 claims agree (`claims-comp-almlpleaderboard.json`). The 'leaked `getWidgetConfig` mock' was not real — `resetMocks: true` already resets it before every test; a 'view all shown by default' test was added so it cannot silently return |
| `getCollapseOrExpandImage` (`ChevronDown` vs. `ChevronUp` selection by `isCollapsed`) | branch | FIXED — see `ALMLpLeaderBoardGaps.spec.tsx` (11 tests): tie-rank separator styling, empty-`gamificationRules` branch; 16/16 claims agree (`claims-comp-almlpleaderboard.json`). The 'leaked `getWidgetConfig` mock' was not real — `resetMocks: true` already resets it before every test; a 'view all shown by default' test was added so it cannot silently return |
| `getWidgetConfig` mock leak (test-hygiene) | branch | FIXED — see `ALMLpLeaderBoardGaps.spec.tsx` (11 tests): tie-rank separator styling, empty-`gamificationRules` branch; 16/16 claims agree (`claims-comp-almlpleaderboard.json`). The 'leaked `getWidgetConfig` mock' was not real — `resetMocks: true` already resets it before every test; a 'view all shown by default' test was added so it cannot silently return |

## almLib/components/ALMPopup

**1/1 spec file audited (AREA COMPLETE) · ~45% protected-branch (estimate) · Verdict: ADEQUATE.**
Zero flakiness (no real timers; `getBoundingClientRect` is mocked deterministically;
unmount/listener-cleanup explicitly tested). Zero removable tests — all 14 tests assert something
concrete. The click-outside interaction — arguably the most bug-prone part of any popup component —
is exemplary: 7 tests exercise essentially every sub-condition of the compound guard (outside click,
inside click, feature disabled, post-unmount no-op, not-open means no listener at all,
missing-`onClose` doesn't throw, click on the trigger element itself is excluded). But the
component's _other_ major piece of logic — the `useEffect` that positions the popup relative to its
trigger (`getPositionStyles`: top-vs-bottom placement, left/right/center horizontal offset, the
`.closest('.alm-popup-almPopupContent')`-vs-fallback trigger-rect resolution) — has **zero**
assertions anywhere, even though the spec's global `beforeEach` mocks
`Element.prototype.getBoundingClientRect` with specific, deliberately-shaped values that only this
effect would ever consume. Nothing in the suite ever reads
`popup.style.top`/`.left`/`.right`/`.bottom` to confirm the math is right. Compounding this, the
no-`direction`-prop fallback branch of `getDirectionClass` returns `styles.almDialogCenter` /
`styles.almDialogBottom` — class names that match `ALMDialog`'s CSS module, not
`ALMPopup.module.css`'s own naming convention (`almPopupTop`, `almPopupBottom`, etc., used
everywhere else in this same file) — a strong signal of a copy-paste bug from the sibling
`ALMDialogHelper.ts`. No test ever omits the `direction` prop, so this likely-broken fallback
(probably resolving to an undefined/no-op class) is invisible to the suite.

### Group summary

| Spec                  | Verdict  | Tests | Flaky | Rm  | Headline                                                                                                                                         |
| --------------------- | -------- | ----: | :---: | :-: | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| [ALMPopup](#almpopup) | STRONG | 58 (+2 skipped) | 0 | 0 | positioning math, every direction/radius class, fallbacks closed; 58 claims agree; 2 real production bugs (wrong fallback CSS classes, missing `position` dep) |

### Per-file detail

#### ALMPopup — STRONG

14 tests (13 `ALMPopup` + 1 `ALMPopupContent`) · flaky 0 · removable 0

_Covered:_ `isOpen` false→renders nothing / true→renders children; `direction` top/bottom explicit
classes; `borderRadius` default(`all`)/explicit(`top`) classes; combined class application
(`almPopup` + direction + borderRadius together); click-outside closes (outside click calls
`onClose`, inside-popup click doesn't, `closeOnClickOutside=false` disables it entirely, no listener
attached at all when not open, listener removed after unmount so a later click is a no-op, missing
`onClose` doesn't throw); clicking the exact trigger element is excluded from "outside";
`ALMPopupContent` renders children.

| Item                                                                                                                                                                                                                                                                                                                                                                                      | Kind   | Finding                     | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------- |
| trigger-relative positioning `useEffect` (`getPositionStyles`: `direction==='top'` → `top`/`bottom:auto` vs. default → `bottom`/`top:auto`; `position` left/right/center → left/right offset incl. the `25%` `CENTER_POSITION` constant and `24px` `POPUP_OFFSET`; `trigger.closest('.alm-popup-almPopupContent')` vs. `trigger.getBoundingClientRect()` fallback; `!popup` early return) | branch | FIXED — see `ALMPopup.behavior.spec.tsx` (44 + 2 skipped) | every position × direction combination asserted with exact values (top = trigger.top − height − 24, bottom = trigger.bottom + height + 24, left/right/25%/auto) captured via `Object.assign` because jsdom drops `auto` on read-back; enclosing `.alm-popup-almPopupContent` rect, height scaling, no trigger, recompute on open/direction/id change; 58 claims agree (`claims-almpopup.json`). No scroll/resize recomputation exists. Equivalent mutants not claimed: the `isOpen &&` guard in the position effect and `if (isOpen)` around adding the mousedown listener. **Production bug (`it.skip`):** `position` is missing from the effect dependency list, so changing only `position` while open leaves stale left/right styles |
| `getDirectionClass` no-`direction` fallback returning `styles.almDialogCenter`/`styles.almDialogBottom` | branch | BLOCKED on a production bug | `almDialogCenter`/`almDialogBottom` are ALMDialog classes and are NOT in `ALMPopup.module.css`, so in a real build the no-`direction` popup gets no layout class. Skipped test expects `almPopupCenter` (desktop/tablet) and `almPopupBottom` (mobile); the live test only checks desktop==tablet and mobile differs (passes under identity-obj-proxy) |
| `direction` = `left` / `right` / `center` (explicit) | branch | FIXED | all five direction classes |
| `borderRadius` = `bottom` / `left` / `right` (explicit) | branch | FIXED | all five border-radius classes |
| `directionClasses`/`borderRadiusClasses` lookup-miss fallback (` | branch | FIXED | unknown-direction fallback and device-width fallback incl. the 450 and 1024 boundaries |
| `handleClickOutside`'s `!triggerRef?.current?.contains(target)` sub-condition, isolated from the `!==` exact-match check | branch | FIXED | click-outside sub-conditions isolated incl. listener cleanup |
| `dialogClass` prop | branch | FIXED | `dialogClass` asserted |

## almLib/components/ALMRatings

**1/1 spec file audited (AREA COMPLETE) · ~95% protected-branch on live code (estimate, dead code
excluded) · Verdict: STRONG.** Zero flakiness (no timers;
`userEvent.click`/`fireEvent.mouseEnter`/`mouseLeave` are all synchronous and consistent with this
repo's user-event v7 sync behavior). Zero removable tests. Every code path that actually reaches the
DOM is thoroughly tested: the interactive 5-star radio mode (radio count, per-index `aria-label`,
click→`submitRating(index)`, `checked` state from `ratingGiven`, hover-shows-full-stars-up-to-index,
hover-leave-reverts, the `ratingGiven===-1`→empty-container edge case), the average-rating display
(`avgRating===0`→"No Rating" text incl. Spanish i18n, truthy `avgRating`→icon+"`X/5`" text), and
accessibility (`aria-hidden` on the display container, `label[for]`↔`input[id]` association).

**The single most important finding isn't a coverage gap at all: it's dead code.**
`numFullStars`/`numHalfStars`/`numEmptyStars` state and the `template` array built from them
(ALMStarRating.tsx:38-42, 72-93) — including all the `decimalRating > 0.8` / `> 0.2`
half-star-rounding branches inside the first `useEffect` (lines 56-66) — are computed on every
render but **`template` is never read anywhere in the component's return value**.
`avgRatingRender()` only ever renders the single `AVG_RATING_STAR` icon plus a plain "`X/5`" text
string; it does not consult `template` at all. This means the whole half-star computation is
vestigial: no test could ever meaningfully protect it, not because of a test-writing gap, but
because changing it has zero observable effect on anything the app renders. This is excluded from
the protected-branch estimate above (treated like CANNOT-DETERMINE) rather than counted as an
UNCOVERED gap, since no test — however written — could close it without the component also being
fixed to actually use `template`.

### Group summary

| Spec                            | Verdict | Tests | Flaky | Rm  | Headline                                                                                                                         |
| ------------------------------- | ------- | ----: | :---: | :-: | -------------------------------------------------------------------------------------------------------------------------------- |
| [ALMStarRating](#almstarrating) | STRONG  |    16 |   0   |  0  | everything actually rendered is thoroughly tested; the half-star computation feeding `template` is dead code no test can protect |

### Per-file detail

#### ALMStarRating — STRONG

16 tests · flaky 0 · removable 0

_Covered:_ avg-rating text (`5/5`) and icon presence; "No Rating" text when `avgRating===0` incl.
Spanish-locale translation; interactive mode: exactly 5 radio inputs, per-index `aria-label`
(`"1 star"`…`"5 star"`), click sets `checked`/calls `submitRating(index)`, initial `checked` state
from `ratingGiven`; hover shows full stars up to the hovered index and empty beyond, reverts to
`ratingGiven` on mouse-leave; `ratingGiven===-1` with no `avgRating` renders an empty container;
`submitRating` called on mount for both `ratingGiven` and `avgRating` props; `aria-hidden` on the
avg-display container; `label`↔`input` `htmlFor`/`id` association.

| Item                                                                                                                                                            | Kind   | Finding     | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `numFullStars`/`numHalfStars`/`numEmptyStars`/`template` computation, incl. `decimalRating > 0.8` (round up to next full star) and `> 0.2` (half star) branches | note   | DEAD CODE   | `template` (built by the second `useEffect`) is never read by any render path — `avgRatingRender()` only shows the single `AVG_RATING_STAR` icon + "`X/5`" text, never the computed full/half/empty star array. No `avgRating` value (e.g. 4.9 to hit the `>0.8` branch) could ever make a test observe a difference here without the component itself being fixed to render `template` |
| `avgRatingStars()`'s `avgRating !== undefined && avgRating !== null` guard                                                                                      | branch | DEAD BRANCH | only ever called from `avgRatingRender()`, which is only reached when `displayRating()` has already confirmed `avgRating` is truthy — the guard's false path is unreachable from any caller                                                                                                                                                                                             |

## almLib/components/ALMSkills

**3/3 spec files audited (AREA COMPLETE) · ~38% protected-branch (estimate) · Verdict: ADEQUATE
overall — EXEMPLARY utils, ADEQUATE container, WEAK 3D graph.** Zero confirmed flakiness across all
3 files (no `jest.useFakeTimers` misuse observed; `ExternalSkillGraphComponent.spec.tsx` correctly
fakes timers/rAF for its 3D loop). One static **risk** flag: `ALMSkillComponent.spec.tsx`'s
`selectingExternalTab_loadsExternalSkillFrame_rendersExternalSkillGraph` test relies on a real
(unmocked) 300ms `setTimeout` inside `updateFrameLoaded` completing within `waitFor`'s polling
window rather than advancing fake timers — reliable today but a real-timer dependency, not a
deterministic wait. Zero removable tests found. The area's shape is bimodal:
`ALMSkillComponent.utils.ts` (pure DOM/string helpers) is thoroughly tested including every branch
of `getCssFromParentFrame` and all 4 combinations of `sendSkillsSkipLinks`; `ALMSkillComponent.tsx`
(the 900-line container) has solid mode/tab/save/remove/search structural coverage but an entire
cluster of tooltip-formatting functions (`getSkillLevelName`, `getFormattedSourceString`,
`getCreditsPercent`, `populateUserSkillInterestLevelData`) is dead in every test because the only
fixture (`DEFAULT_ITEMS`) has `source: 'USER_SELECTED'` (the one value that suppresses the source
label) and `userSkills: []` (which makes the level/credits loop a no-op); **biggest risk in the
whole area**: `ExternalSkillGraphComponent.tsx` (~1,370 lines of three.js graph interaction logic)
has only 13 tests, all checking initial render structure and the two mount-time API calls — every
interactive path (canvas click/hover node selection, search+typeahead with keyboard nav,
account-specific-checkbox refetch, node add/remove + reset-graph, the thundering-effect interval) is
completely unexercised.

### Group summary

| Spec                                                        | Verdict   | Tests |         Flaky         | Rm  | Headline                                                                                                                    |
| ----------------------------------------------------------- | --------- | ----: | :-------------------: | :-: | --------------------------------------------------------------------------------------------------------------------------- |
| [ALMSkillComponent.utils](#almskillcomponentutils)          | EXEMPLARY |    33 |           0           |  0  | every helper + branch combination covered, incl. all 4 `sendSkillsSkipLinks` combos                                         |
| [ALMSkillComponent](#almskillcomponent)                     | STRONG    |    55 | 0 | 0 | tooltip cluster, deselect, ADD-mode, PRL paths, tab-hiding terms closed |
| [ExternalSkillGraphComponent](#externalskillgraphcomponent) | STRONG    |   107 | 0 | 0 | the interactive graph driven through real canvas/DOM events; not testable in jsdom: WebGL drawing/pixels, OrbitControls damping, tween easing curve, raycast hit geometry (mocked), real touch coordinates |

### Per-file detail

#### ALMSkillComponent.utils — EXEMPLARY

33 tests · flaky 0 · removable 0

_Covered:_ `getCssFromParentFrame` (first-match / append-join / multi-match-join / no-match empty /
STYLE-vs-LINK ownerNode filter / empty stylesheets); `getExternalSkillFrameCss` template content
(class names, hover states, media query, checkbox styling, keyframes); `getAttrStyle` (present /
null); `addBodyStyles` (copies styles / empty / multiple props); `addExternalFontLink` (link
found+copied incl. all attributes / no link found → no-op); `addExternalSkillFrameCss` (style
element created with generated CSS); `copyStyleSheetsToChildFrame` (copies N links / no links →
no-op / correct selector query); `sendSkillsSkipLinks` (all 4 combinations of
`isPrlEnabled`×`hasItems`, correct label per PRL state, correct event type + emit-links target).

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMSkillComponent — STRONG

25 tests · flaky 0 (1 real-timer risk) · removable 0

_Covered:_ VIEW-mode structure (heading, skill-interest item id/role, name, Go-to-Home, Add-Interest
shown/hidden by PRL+exploreSkills, empty-state icon, View-more-when-hasMoreItems, tab-menu shown
when `enableExternalSkills`); external-tab iframe mount (`ExternalSkillGraphComponent` rendered
inside the iframe's own `contentDocument`); PRL-enabled hides standard header; ADD-mode-from-URL
heading; Add-Interest→update-mode transition (calls `fetchSkills`, shows search input);
Back→VIEW-mode (calls `fetchUserSkillInterest`); Add/save (empty-selection error message + no save
call, vs. selecting a skill → `saveUserSkillInterest(['1'])`); Remove-skill-interest (calls
`removeUserSkillInterest` with id); search Enter-with-term→`searchSkill` /
Enter-empty→`fetchSkills`; View-more→`loadMoreUserSkillInterest`; Go-to-Home→`SendLinkEvent`; a11y
skip-link target attribute.

| Item                                                                                                                                                                                                                | Kind   | Finding                        | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| tooltip-formatting cluster: `getSkillLevelName` (1/2/3/default switch), `getFormattedSourceString` (ADMIN_ASSIGN/LO_ENROLL/USER_SELECTED/default switch), `getCreditsPercent`, `populateUserSkillInterestLevelData` | branch | FIXED — see `ALMSkillComponent.behavior.spec.tsx` (30 tests) | tooltip-formatting cluster with exact strings; 357 claims agree across the folder (`claims-alm-skills.json`). Oddity: `getFormattedSourceString('USER_SELECTED')` is unreachable because the `!== 'USER_SELECTED'` guard hides it |
| `toggleSkillSelection` deselect path (`skillIndex > -1` → splice + `removeHighlight`) | branch | FIXED | deselect path asserted |
| `highlightSelectedSkill`/`removeHighlight`/`highlightAllSelectedSkills` DOM mutations (className, `ariaPressed`, `children[1].style.display`) | branch | FIXED | DOM mutations (className, aria-pressed, `children[1].style.display`) asserted |
| `saveSkillInterest`'s `isAddMode() ? goToHomeHandler() : loadDefaultState()` — ADD-mode branch | branch | FIXED | ADD-mode save branch |
| `getAccount` effect's `prlCriteria.enabled \|\| recommendationAccountType===CPENEW/CPE` short-circuit forcing `shouldShowTabs=false` | branch | FIXED | CPENEW/CPE/PRL tab-hiding terms |
| `noSkillInterestPresent`'s single-GENERAL-item branch; `getViewModeSection`'s GENERAL-name filter; `noSkillPresent`/`getNoSkillSection('...noSkill')` (all-filtered-out skills) | branch | FIXED | GENERAL / non-ACTIVE filtering, no-skill sections, Explore-more button. Oddity: on first mount `internalSkillInterestIds` is still empty when the skills effect runs, so the exclusion of skills already in the user's interests only takes effect after a re-fetch (the working re-fetch path is tested) |
| `landingPage` useMemo (`getALMObject()?.getLandingPageFromMenu` truthy+function branch) | branch | FIXED | custom landing-page navigation |
| `selectingExternalTab_loadsExternalSkillFrame_rendersExternalSkillGraph` relies on the real 300ms `updateFrameLoaded` timeout resolving inside `waitFor` | branch | NOT TOUCHED | the 300ms real-timer flaky risk lives in the OLD spec, which was not modified |

#### ExternalSkillGraphComponent — STRONG

13 tests · flaky 0 · removable 0

_Covered:_ initial render structure (search input type, graph-area element, account-specific
checkbox, selected-skills heading, search role+aria-label); `learnerMobileApp` config toggling the
`displayNone` class on the graph area; `stopThreeJS` imperative handle (cancels animation frame,
disconnects the `ResizeObserver`); `fetchGraphData` on mount (calls `/cc/init_external_skill_graph`,
omits `account_id` when `ALL_ACCOUNTS` default); `selectedExternalInterest` pre-population (fetches
`/cc/get_node_meta` for a pre-selected id not yet in the graph, skips the fetch when the prop is
empty).

| Item                                                                                                                                                                                         | Kind   | Finding                                                                                 | Why / change a bug could slip through                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handleClickOnCanvas` (node select/deselect via raycaster intersection, camera move, edge redraw, `hideNonRelatedNodes`) | branch | FIXED — see `ExternalSkillGraphComponent.canvas.spec.tsx` (66) / `.search.spec.tsx` (28) + shared `graphHarness.tsx` | `three`, `OrbitControls`, `tween.js`, `three-spritetext` mocked at the module boundary; driven through real canvas/DOM events | canvas select/deselect, camera move, edge redraw, `hideNonRelatedNodes`. Oddity: deselecting by canvas click does not bring back the "no interest selected" message (only the chip remove button does) |
| `handleMouseOverOnCanvas` (hover label add/remove) | branch | FIXED | hover label add/remove |
| `handleAccountSpecificCheckboxClick` (stops timers, clears graph, toggles `ALL_ACCOUNTS`, refetches) | branch | FIXED | account-toggle refetch (timers stopped, graph cleared, `ALL_ACCOUNTS` toggled) |
| search + typeahead (`handleSkillInput`'s min-character guard, `search()`'s API call + result-count capping, `handleKeydown`'s arrow-up/down/enter navigation, `handleClickOutsideTypeahead`) | branch | FIXED | min-character guard, API call + result-count capping, arrow/enter navigation. Equivalent mutants not claimed: `<` vs `<=` max-options (same at exactly five results), dropping the `return` after the no-result message, `typeaheadElement?.remove()` on null, the unread `is_main` write in `makeNodeAsMain` (recorded as 4 `EQUIVALENT` claims) |
| `handleClickOnSkillsArea` (remove-via-close-button vs. select-via-node-chip, `getNodeId`'s parent-tag branching) | branch | FIXED | remove-via-close-button vs select-via-node-chip, `getNodeId` parent-tag branching |
| `handleResetButtonClick`/`showResetGraphIcon`/`showAllHiddenNodes` (reset-graph icon shown once, restores all hidden nodes) | branch | FIXED | reset-graph icon shown once, restores hidden nodes |
| `getAllNodesBelongingToNearbyClusters` (paginated cluster-loading on camera movement) | branch | FIXED | paginated cluster loading on camera movement. Oddity: the "cluster already loaded" de-duplication splices by value as if it were an index, so a re-request for an already-loaded cluster can still be sent. Also `isNodeConnected` always returns `false` (linked nodes stay visible only via a `currentNodeList` side effect) and a throwing first `animate()` frame still starts the 750ms timer |

_Rewrite sketch for the highest-value gap (canvas node selection) — the raycaster path can be driven
deterministically by mocking `Raycaster.intersectObjects` to return a fixed object, then firing a
real `click` on the rendered `<canvas>`:_

```tsx
(Raycaster as unknown as jest.Mock).mockImplementation(() => ({
  setFromCamera: jest.fn(),
  intersectObjects: jest.fn(() => [
    { object: { name: 101, material: { color: { setHex: jest.fn() } } } },
  ]),
}));
// ...render with a node already present in `nodes` (via fetchGraphData mock returning nodes_data for id 101)...
const canvas = mockCanvas; // the WebGLRenderer.domElement mock, appended to GRAPH_AREA
fireEvent.click(canvas);
expect(props.setSelectedExternalInterest).toHaveBeenCalledWith([101]);
```

## almLib/components/ActiveFields

**1/1 spec file audited (AREA COMPLETE) · ~33% protected-branch (estimate) · Verdict: ADEQUATE
container, but the area as a whole is WEAK because its render-logic-heavy child has zero coverage.**
Zero flakiness (all 14 tests are synchronous `fireEvent` + one `waitFor` on a resolved promise).
Zero removable tests — every assertion checks a concrete outcome. `ActiveFieldsContainter.spec.tsx`
mocks `ALMActiveFields` completely (`jest.mock('@components/ActiveFields/ALMActiveFields', ...)`),
which is the right call _for testing the container in isolation_, but there is no companion spec
anywhere in the repo that renders the real `ALMActiveFields.tsx` — confirmed via a repo-wide grep
for the name. That file (~200 lines) contains all of the field-type-dispatch logic (plain text vs.
dropdown vs. multi-value text vs. predefined-multi-value switches) and is 100% unprotected. Within
the container itself, one asymmetry is worth flagging: `onSwitchValueUpdate`'s "switch turned on"
branch mutates `fields[fieldName]` in place but **never calls `setUserFieldData`** (only the "switch
off" branch does) — the suite's own `onSwitchValueUpdate_valueSelected_noDataUpdate` test explicitly
asserts this _is_ the current behavior, which locks in the asymmetry as "expected" rather than
flagging it as a state-management smell (the on-path only "works" because the mutated array object
is shared by reference with whatever `useProfile()` returns, so it surfaces on the next unrelated
re-render rather than being explicitly committed).

### Group summary

| Spec                                              | Verdict  | Tests | Flaky | Rm  | Headline                                                                         |
| ------------------------------------------------- | -------- | ----: | :---: | :-: | -------------------------------------------------------------------------------- |
| [ActiveFieldsContainter](#activefieldscontainter) | ADEQUATE |    14 |   0   |  0  | container logic well covered; its child `ALMActiveFields.tsx` has no test at all |

### Per-file detail

#### ActiveFieldsContainter — STRONG

14 tests · flaky 0 · removable 0

_Covered:_ two-section render with config-driven titles; save button shown when fields exist /
hidden when the fields array is empty; `getConfigurableAttributes` called with the config's CSS
selector; `predefinedMultiValues` map init — null `user.fields` → all entries `false`, existing
`user.fields` → matching allowed values `true`, values not in `allowedValues` excluded from the map;
`onActiveFieldUpdate` merges a new field and preserves existing ones; `onSwitchValueUpdate` deselect
removes the attr from the array (incl. when the array is `undefined`); `updateSelectedMultiValues`
updates the map only (no `setUserFieldData` call); save-button click calls
`updateAccountActiveFields` with the current fields + user id.

| Item                                                                                                                                                                                                                                                            | Kind   | Finding                                                              | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ALMActiveFields.tsx` — entire component (showTextField/showDropdown/isMultiValuedTextField/hasPredefinedMultiValues branch selection, `dropDownValue()`'s option-list building, the multi-value label text, per-allowed-value `Switch`/bold-vs-normal styling) | branch | FIXED — see `ALMActiveFields.spec.tsx` (27 tests) | showTextField/showDropdown/isMultiValuedTextField/hasPredefinedMultiValues branch selection, `dropDownValue()`; 54/54 claims agree (`claims-activefields.json`) |
| `onSwitchValueUpdate`'s attrValue-truthy ("switch on") branch never calling `setUserFieldData` | branch | FIXED — see `ActiveFieldsContainter.gaps.spec.tsx` (15 tests); 16/16 claims agree (`claims-comp-activefieldscontainer.json`). Equivalent mutants not claimed: the shared `multiValues` across `forEach` iterations (pinned the resulting map instead) and the empty-`allowedValues` check. Production concerns (not fixed): the `|| user?.fields` fallback then checks `.length` but real `user.fields` is a plain object map, so the save button can never show via the fallback for realistic data; switch-on never calls `setUserFieldData`, and when `userFieldData.fields` is undefined the change goes to a throwaway object and is lost |
| useEffect's else-branch `multiValues` variable reused across `accountActiveFields.fields.forEach` iterations (declared outside the loop, never reset per-field) | branch | FIXED — see `ActiveFieldsContainter.gaps.spec.tsx` (15 tests); 16/16 claims agree (`claims-comp-activefieldscontainer.json`). Equivalent mutants not claimed: the shared `multiValues` across `forEach` iterations (pinned the resulting map instead) and the empty-`allowedValues` check. Production concerns (not fixed): the `|| user?.fields` fallback then checks `.length` but real `user.fields` is a plain object map, so the save button can never show via the fallback for realistic data; switch-on never calls `setUserFieldData`, and when `userFieldData.fields` is undefined the change goes to a throwaway object and is lost |
| `showActiveFieldButton = accountActiveFields?.fields \|\| user?.fields` OR-fallback (falling through to `user?.fields` when `accountActiveFields.fields` is nullish, as opposed to just empty) | branch | FIXED — see `ActiveFieldsContainter.gaps.spec.tsx` (15 tests); 16/16 claims agree (`claims-comp-activefieldscontainer.json`). Equivalent mutants not claimed: the shared `multiValues` across `forEach` iterations (pinned the resulting map instead) and the empty-`allowedValues` check. Production concerns (not fixed): the `|| user?.fields` fallback then checks `.length` but real `user.fields` is a plain object map, so the save button can never show via the fallback for realistic data; switch-on never calls `setUserFieldData`, and when `userFieldData.fields` is undefined the change goes to a throwaway object and is lost |
| `getActiveFieldAttributes`'s `getConfigurableAttributes(cssSelector) | branch | FIXED — see `ActiveFieldsContainter.gaps.spec.tsx` (15 tests); 16/16 claims agree (`claims-comp-activefieldscontainer.json`). Equivalent mutants not claimed: the shared `multiValues` across `forEach` iterations (pinned the resulting map instead) and the empty-`allowedValues` check. Production concerns (not fixed): the `|| user?.fields` fallback then checks `.length` but real `user.fields` is a plain object map, so the save button can never show via the fallback for realistic data; switch-on never calls `setUserFieldData`, and when `userFieldData.fields` is undefined the change goes to a throwaway object and is lost |

## almLib/components/Author

**1/1 spec file audited (AREA COMPLETE) · ~60% protected-branch (estimate) · Verdict: ADEQUATE.**
Zero flakiness (`userEvent.click` used directly without explicit `act()` wrapping, consistent with
this repo's synchronous user-event v7 — no timers, no unresolved promises left dangling). Zero
removable tests — all 21 tests assert a concrete, specific outcome (text content, `aria-label`,
presence/absence of a testid, or a mock's call args). The component's structural surface
(author-type derivation from props vs. URL, avatar/name for both author types, list-vs-tile
rendering, empty/loading states, desktop-vs-mobile sort controls, view-toggle, back button, feedback
wrapper) is thoroughly exercised. The biggest gap is that the entire **mobile sort dialog** —
`ALMDialog`/`ListBox` rendered when `isOpen('alm-sort-dialog')` is true, plus its
`onSelectionChange` handler's two branches (empty selection → close-only, vs. a real selection →
`handleOptionSelected` + close) — is never reached, because `useDialog`'s `isOpen` mock always
returns `false` and no test ever clicks the mobile sort-icon button to open it.

### Group summary

| Spec                                | Verdict  | Tests | Flaky | Rm  | Headline                                                                                   |
| ----------------------------------- | -------- | ----: | :---: | :-: | ------------------------------------------------------------------------------------------ |
| [PrimeAuthorPage](#primeauthorpage) | ADEQUATE |    21 |   0   |  0  | structural coverage strong; mobile sort-dialog subsystem and card-callback wiring untested |

### Per-file detail

#### PrimeAuthorPage — STRONG

21 tests · flaky 0 · removable 0

_Covered:_ `useAuthor` called with external type from props / internal type derived from URL params
when props absent; external author → default-avatar span (not `<img>`) + `authorName` prop text with
correct `aria-label`; internal author → `<img>` with hook's `avatarUrl` + hook's
`authorDetails.name` with correct `aria-label`; list view renders `PrimeTrainingList` not
`PrimeTrainingCardV2` and vice versa for tile view; "no results" shown only when empty + not
loading; loader shown when `isLoading` or `hasMoreItems`, hidden otherwise; desktop shows the sort
picker (hides the sort icon) and non-desktop the reverse; sort-option click calls `fetchTrainings`
with the option id; both view-toggle buttons call `setTrainingsLayout` with the correct view + a
setter function; back button calls `window.history.back`; feedback wrapper shown/hidden by
`shouldLaunchFeedback`.

| Item                                                                                                                                                                                                                                                                                | Kind   | Finding                     | Why / change a bug could slip through                                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| mobile sort dialog: opening (`openDialog('alm-sort-dialog')` on sort-icon click), `ALMDialog`/`ListBox` rendering when `isOpen(...)` is true, and `onSelectionChange`'s two branches (`selectedSort.length===0` → close-only vs. a real selection → `handleOptionSelected` + close) | branch | FIXED — see `PrimeAuthorPageSortAndCallbacks.spec.tsx` (20 tests): mobile sort dialog and both selection branches, the `?` split of the author id, partial-prop/URL-param mixes, card callback wiring, null user-context fallback; 54/54 claims agree (`claims-comp-authorpage.json`) |
| `containsSubstr(pathParams[AUTHOR_ID_STR], '?')` true branch (`authorId.split('?')[0]`) | branch | FIXED — see `PrimeAuthorPageSortAndCallbacks.spec.tsx` (20 tests): mobile sort dialog and both selection branches, the `?` split of the author id, partial-prop/URL-param mixes, card callback wiring, null user-context fallback; 54/54 claims agree (`claims-comp-authorpage.json`) |
| `navigateToLOPage`/`handleLoNameClick` and `handleLoEnrollment`/`enrollmentHandler &&` guard, passed into `PrimeTrainingCardV2` | branch | FIXED — see `PrimeAuthorPageSortAndCallbacks.spec.tsx` (20 tests): mobile sort dialog and both selection branches, the `?` split of the author id, partial-prop/URL-param mixes, card callback wiring, null user-context fallback; 54/54 claims agree (`claims-comp-authorpage.json`) |
| `useUserContext() | branch | FIXED — see `PrimeAuthorPageSortAndCallbacks.spec.tsx` (20 tests): mobile sort dialog and both selection branches, the `?` split of the author id, partial-prop/URL-param mixes, card callback wiring, null user-context fallback; 54/54 claims agree (`claims-comp-authorpage.json`) |
| partial props / URL-param mix (`if (!(authorId && authorName && isLegacyAuthor))` guard, when only _some_ of the three props are supplied) | branch | FIXED — see `PrimeAuthorPageSortAndCallbacks.spec.tsx` (20 tests): mobile sort dialog and both selection branches, the `?` split of the author id, partial-prop/URL-param mixes, card callback wiring, null user-context fallback; 54/54 claims agree (`claims-comp-authorpage.json`) |

## almLib/components/Badges

**3/3 spec files audited (AREA COMPLETE) · ~65% protected-branch (estimate) · Verdict:
STRONG→EXEMPLARY on `BadgeList`/`Badges`, ADEQUATE on `BadgeElement`.** Zero confirmed flakiness
(all synchronous `fireEvent`/`userEvent.click`, no timers). Zero fully-removable tests, but a real
structural risk in `BadgeElement.spec.tsx`: 7 of its 22 tests wrap the assertion in
`if (element) { fireEvent.click(element); expect(...) }` — since `element` is always found today,
these currently do protect what they claim to, but the pattern means a future change that makes the
target _stop rendering_ (e.g. a translation-key/text change breaking the
`find(a => a.textContent === ...)` lookup) would make the guard false and the test pass vacuously
instead of failing loudly. `BadgeList.spec.tsx` (11 tests) and `Badges.spec.tsx` (7 tests) are both
excellent for their size: every visibility branch, URL-substitution, count-driven aria-label/text
swap, and the loading/populated/empty three-way branch (including `rerender`-driven transitions
between all three) are covered with direct, unconditional assertions. `Badgr.tsx` (a
Badgr-integration dialog, also marked "Please Do not use this Component") has no spec anywhere in
the repo, but a repo-wide search found no import of it outside its own directory — it appears to be
dead/orphaned code rather than an active gap, so it's excluded from the effectiveness estimate
rather than counted as UNCOVERED.

### Group summary

| Spec                                      | Verdict   | Tests | Flaky | Rm  | Headline                                                                                                                           |
| ----------------------------------------- | --------- | ----: | :---: | :-: | ---------------------------------------------------------------------------------------------------------------------------------- |
| [BadgeElement](#badgeelement)             | ADEQUATE  |    22 |   0   |  0  | good branch breadth; brittle `if (element)`-guarded assertions in 7 tests; split-based sentence assembly not meaningfully verified |
| [BadgeList](#badgelist)                   | STRONG    |    11 |   0   |  0  | mobile-visibility, URL construction, count-driven text/aria-label swap, list rendering all covered                                 |
| [Badges (BadgesPage)](#badges-badgespage) | EXEMPLARY |     7 |   0   |  0  | loading/list/empty three-way branch + `rerender` transitions + useLoadMore wiring all asserted                                     |

### Per-file detail

#### BadgeElement — STRONG

22 tests · flaky 0 · removable 0

_Covered:_ badge image render; achieved-vs-in-progress status text; PDF/Badge download link click →
handler call (and no-op when unachieved); download-link `tabIndex` 0 (achieved) vs -1 (unachieved);
checkbox disabled-when-unachieved / enabled-when-achieved / hidden entirely in `learnerMobileApp`;
`handleSelect` increments/decrements `num` via `setNum` (incl. a non-zero starting `num`);
course-loType → `navigateToTrainingOverviewPage(loDetails)` vs skill-type →
`navigateToMyLearningPage({skillName})`; `SKILL_LEVEL` type renders `skill.name`, other types render
`localizedMetadata.name`; aria-label/aria-hidden on download links and the checkbox.

| Item                                                                                                                                                                                                                                                        | Kind   | Finding                               | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------- |
| "should call handleDownloadPdfClick...", "...handleDownloadImgClick...", "...not call download handlers...", "should increment num...", "should decrement num...", "should navigate to training overview...", "should navigate to my learning..." (7 tests) | test   | BRITTLE (`if (element) {...}` guard)  | each wraps its `fireEvent.click` + `expect` inside an `if (foundElement) {...}` with no `else`/fail branch; today the element is always found so the assertion does run, but if a future change (translation-key rename, restructured DOM) made the `find()` lookup fail, the test would pass with zero assertions executed instead of failing — `expect.hasAssertions()` in `beforeEach`, or asserting via `getByText`/`getByRole` (which throw when not found) instead of `find()`, would close this                                         |
| `renderBadgeTypeText`'s split-based sentence assembly (`completedText.split(badgeAquiredForType)` / `notCompletedText.split(...)`, then re-interpolating `parts[0]` + text + link + `parts[1]`) | branch | FIXED — the `if (element) {...}` guards were removed from the 7 tests — several never ran at all because they searched for the text `'PDF'` while the mocked translation returns `'alm.text.pdf'`; `BadgeElementSentence.spec.tsx` adds 15 tests with realistic translation templates; 49/49 claims agree (`claims-comp-badgeelement.json`). `be-checkbox-aria-hidden` is an equivalent mutant: the `aria-hidden` prop on the Spectrum Checkbox never reaches the DOM (dead prop, not blocking) |
| `badgeName = badge?.name \|\| ''` fallback | branch | FIXED — the `if (element) {...}` guards were removed from the 7 tests — several never ran at all because they searched for the text `'PDF'` while the mocked translation returns `'alm.text.pdf'`; `BadgeElementSentence.spec.tsx` adds 15 tests with realistic translation templates; 49/49 claims agree (`claims-comp-badgeelement.json`). `be-checkbox-aria-hidden` is an equivalent mutant: the `aria-hidden` prop on the Spectrum Checkbox never reaches the DOM (dead prop, not blocking) |
| `uiLocale = user?.uiLocale \|\| ENGLISH_LOCALE` fallback | branch | FIXED — the `if (element) {...}` guards were removed from the 7 tests — several never ran at all because they searched for the text `'PDF'` while the mocked translation returns `'alm.text.pdf'`; `BadgeElementSentence.spec.tsx` adds 15 tests with realistic translation templates; 49/49 claims agree (`claims-comp-badgeelement.json`). `be-checkbox-aria-hidden` is an equivalent mutant: the `aria-hidden` prop on the Spectrum Checkbox never reaches the DOM (dead prop, not blocking) |
| `useUserContext() | branch | FIXED — the `if (element) {...}` guards were removed from the 7 tests — several never ran at all because they searched for the text `'PDF'` while the mocked translation returns `'alm.text.pdf'`; `BadgeElementSentence.spec.tsx` adds 15 tests with realistic translation templates; 49/49 claims agree (`claims-comp-badgeelement.json`). `be-checkbox-aria-hidden` is an equivalent mutant: the `aria-hidden` prop on the Spectrum Checkbox never reaches the DOM (dead prop, not blocking) |

#### BadgeList — STRONG

11 tests · flaky 0 · removable 0

_Covered:_ download section shown/hidden by `learnerMobileApp`; PDF/img link `href` correctly
substitutes `accountId`/`userId`; header text switches from "downloadAll" to a count once a badge is
selected (via the mocked `BadgeElement`'s `setNum`); PDF link's aria-label/text switch from the
"all" variant to the count variant on selection; one `BadgeElement` rendered per badge with the
correct id, and zero when `badges` is `null`.

| Item                                                                                            | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| img-link's count-driven aria-label/text swap (`alm.badge.downloadNumImg` / `alm.text.badgeNum`) | branch | FIXED — see `BadgeListSelection.spec.tsx` (8 tests): image-link count swap and handler/prop passthrough; 24/24 claims agree (`claims-comp-badgelist.json`) |
| `handleDownloadPdfClick`/`handleDownloadImgClick` passthrough to `BadgeElement` | branch | FIXED — see `BadgeListSelection.spec.tsx` (8 tests): image-link count swap and handler/prop passthrough; 24/24 claims agree (`claims-comp-badgelist.json`) |

#### Badges (BadgesPage) — EXEMPLARY

7 tests · flaky 0 · removable 0

_Covered:_ loading branch shows the loader and hides both list and empty-state; populated branch
shows `BadgeList` with the correct count and hides the other two; empty branch shows the empty-state
icon/link and hides the other two; empty-state link's `href`/`target`/`rel`; `useLoadMore` called
with `{items, callback, containerId:'badges', elementRef}`; `rerender`-driven transitions from
loading→populated and loading→empty both verified end-to-end.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

## almLib/components/CalendarWidget

**1/1 spec file audited (AREA COMPLETE) · ~10% protected-branch (estimate) · Verdict: WEAK — the
weakest suite found so far.** Zero confirmed flakiness in the traditional sense (no dangling timers
— the December/January rollover tests correctly use `jest.useFakeTimers()`/`jest.setSystemTime()`
and restore real timers), but the suite has a much more serious problem than flakiness: roughly half
its 20 tests are **confidence theater** — specifically named, plausible-sounding tests whose body
never exercises the behavior the name promises, and instead re-asserts that an always-present
element (the filter button, the `nextMonth` button, or the outer `role="complementary"` section)
exists. This is worse than a missing test, because it makes 1484 lines of month-grid generation,
keyboard navigation, session filtering, multi-day date-splitting, and per-session detail rendering
_look_ covered in a summary table without actually being protected. Nothing here is a
removable/redundant test in the classic sense (each has a distinct name and passes), so none are
marked `Rm` below — but nearly all of them should be rewritten, and that's called out per-row.

### Group summary

| Spec                              | Verdict | Tests | Flaky | Rm  | Headline                                                                                                                                                                  |
| --------------------------------- | ------- | ----: | :---: | :-: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [CalendarWidget](#calendarwidget) | STRONG | 165 (+1 skipped) | 0 | 0 | month grid, navigation, keyboard, filters, detail view, multi-day splitting, timezone placement driven for real; 20 → 166 tests (15 deleted stubs replaced); 389 claims agree; 1 real production bug + dead focus-trap code + month-wrap focus loss logged |

### Per-file detail

#### CalendarWidget — STRONG

20 tests · flaky 0 · removable 0

_Covered:_ calendar header renders with a translated month/year title; filter button present;
single-card vs. double-card layout renders a `role="grid"`; a genuinely valuable `it.each([1,2])`
check that the rendered grid is a valid ARIA grid for _both_ layouts — exactly 7 `columnheader`s,
every body row has exactly 7 `gridcell`s (padding verified), and every day button has a unique id.

| Item                                                                                                                                                                                                                                                                             | Kind   | Finding                                                             | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| all 6 "Filter Functionality" tests ("should open filter view...", "...toggle enrolled sessions filter", "...display locations in filter view", "...toggle city selection", "...apply filters when apply button is clicked", "...show filter indicator when filters are applied") | test/branch | FIXED — stubs deleted, replaced by `CalendarWidget.interaction.spec.tsx` (55 tests, 1 skipped): filter toggling and apply, enrolled-first sorting. 389 claims agree (`claims-calendarwidget.json`): 387 killed + 2 documented survivors. Finding (not pinned): with both a city and enrolled-only selected, only the city filter applies |
| both "Links Disabled" tests ("should not navigate when links are disabled", "...respect disableLinks prop") | test/branch | FIXED — stubs deleted, replaced by course-link tests in `CalendarWidget.detail.spec.tsx` (55 tests) incl. links-disabled |
| both "Custom Page Mode" tests ("should render widget header in custom page mode", "...standard header in non-custom page mode") | test/branch | FIXED — stubs deleted, replaced by standard vs custom-page header tests in `CalendarWidget.grid.spec.tsx` (49 tests) |
| "should show empty state when no sessions for selected date" | test/branch | FIXED — stubs deleted, replaced by loading/error/empty-state tests |
| 4 "Month Navigation" tests (next/prev month, December→next-year rollover, January→previous-year rollback) | test/branch | FIXED — stubs deleted, replaced by prev/next navigation asserting the displayed month AND the fetch args, incl. year rollover both ways (timezone claims only died once tests used a second zone, America/Los_Angeles, alongside Asia/Kolkata; system date pinned to 15 June 2024) |
| keyboard navigation (`keydown` handler: Escape, Shift+Tab / Tab focus-trap at the detail-view boundary, ArrowUp/Down/Left/Right via `handleArrowKeys`, including the `generateNextMonth`/`generatePreviousMonth` rollover from `handleArrowKeys`) | test/branch | FIXED (partly) | arrow keys, Escape, Tab focus trap, month wrap via keyboard. **Not implemented by the component:** Home/End/PageUp/PageDown/Enter. **Production findings (not fixed):** (1) dead focus-trap code — the detail view's course button has no `loLink` class, so `getDetailViewLinks()` is always empty and the Tab/Shift+Tab trap + Escape/tabbable handling never act on real elements in production (tested by injecting `.loLink` anchors); (2) after an arrow key crosses a month boundary `focusDateElement` runs before the new month renders, so no day ends up focused (tests assert month + fetch only) |
| `DetailView` sub-component (enrolled/pending/waitlisted status badges, VC-vs-CR session-type label + `TransformToUpperCase`, image-vs-`GetTileImageFromId`-fallback thumbnail, room/city location string, `formatTimeRangeWithTimezone` composition) | test/branch | FIXED | status badges, session-type label, thumbnail fallback, room/city string, timezone day placement. Unused: the `location` variable in `DetailView` is dead (`fullText` uses `entry.location`) |
| `getLoViewRefLink`'s 5-way `switch` (course incl. the enrolled/course-instance/no-instance sub-branches, learningProgram, certification, jobAid→`null`, default→`null`) | test/branch | FIXED | all five `getLoViewRefLink` branches |
| `processCalendarData`'s multi-day session splitting (the `diffBetweenDays > 0` loop, `DAYS_IN_A_YEAR` cap, `isAfter` break, and the `try/catch` error fallback) | test/branch | FIXED | multi-day splitting across days/weeks/month boundaries. Equivalent/unobservable mutants not claimed: overlap early-exit, month filtering inside the slot loop, `diffBetweenDays > 0` vs `>= 0`, `dateEnd` rewriting (only time of day shown), empty-timezone branch of `fullText`, error-path `setFetchingMonth(false)` |
| day-button `tabIndex` nested ternary (session-present → `0`; else today+in-view-month → `0`; else `focusDates && day===1` → `0`; else `-1`) for both the `noOfCards===2` and `noOfCards===1` button templates | test/branch | FIXED | day-button `tabIndex` nested ternary for both card layouts. **BLOCKED sub-row (production bug, `it.skip`):** `showDetailView`'s day-button `onClick` is created in `generateMonthFor` and captures `lastFocusedDayElement` as `undefined`, so selecting a new day never un-presses the previous one or drops its tab stop (2 predicted-survivor claims) |

_Rewrite sketch for the highest-value fix (Filter Functionality) — actually drive the UI instead of
re-checking the button exists:_

```tsx
it('toggles a city selection and reflects it as checked', async () => {
  mockUseCalendarReturn.getCities.mockResolvedValue(['New York']);
  const { container } = render(
    <TestWrapper>
      <CalendarWidget widget={mockWidget} doRefresh={false} />
    </TestWrapper>
  );
  await waitFor(() => expect(container.querySelector('#calendar-filter-sessions')).not.toBeNull());

  userEvent.click(container.querySelector('#calendar-filter-sessions')!); // open filter view
  await waitFor(() => expect(screen.getByText('New York')).toBeInTheDocument());

  const cityCheckbox = container.querySelector('#New York') as HTMLInputElement;
  userEvent.click(cityCheckbox);
  expect(cityCheckbox.checked).toBe(true); // toggleCitySelection actually ran
});
```

## almLib/components/Catalog

**13/13 spec files audited (AREA COMPLETE) · ~65% protected-branch (estimate) · Verdict: STRONG
overall — EXEMPLARY on the small filter components, ADEQUATE on the two largest orchestrators
(`PrimeTrainingCardV2`, `PrimeCatalogContainer`).** Zero confirmed flakiness across all 13 files
(synchronous `userEvent`/`fireEvent`, no dangling timers). Two structural findings stand out. First,
**`PrimeCheckBox` and `PrimeSelectedFiltersList` each have two separate spec files** — one under
`tests/components/Catalog/`, one under `tests/components/PrimeCatalogFilters/` — that both
exhaustively (and almost identically) test the same production component; neither is wrong, but one
of each pair is pure duplication and could be deleted with zero loss of protection. Second, and far
more consequential: **`PrimeTrainingCardV2.helper.ts`** — a 326-line, 19-function module holding the
card's core business logic (`canStart`'s 5-condition eligibility gate,
`handleRedirectionForLoggedIn`'s per-loType routing, `getActiveInstance`'s deadline-checking loop,
`getLoViewRefLink`'s 4-way switch, `isExtensionAllowed`, `launchPlayerHandler`) — had no spec file
anywhere in the repo and was wholesale-mocked (`jest.mock(...PrimeTrainingCardV2.helper...)`) by the
one spec that imports it — **FIXED**: `PrimeTrainingCardV2.helper.spec.ts` now exercises all 19
functions for real (see per-file detail below). Within the two large orchestrators, both follow the
same shape: extensive, well-built coverage of _what renders_, but the _interactive_ layer
(click-driven enrollment/download/extra-actions flows in the card; the container's own
`getSelectedFilters` filter-chip builder, fed a permanently-empty query-params mock) goes untested.
One more dead-code finding, smaller in scope: `PrimeCatalogFiltersMobile.tsx`'s
`selectedFiltersForDialog` `useMemo` (~60 lines building CATALOGS/PRICE_RANGE/generic filter chips)
is computed every render but never actually passed to anything — the component renders
`getSelectedFilters(filterState)` (a prop function) instead.

### Group summary

| Spec                                                                                             | Verdict   |          Tests | Flaky | Rm  | Headline                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------ | --------- | -------------: | :---: | :-: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [PrimeCheckBox (Catalog/)](#primecheckbox-catalog)                                               | EXEMPLARY |              9 |   0   |  0  | every branch covered; duplicate of the PrimeCatalogFilters/ spec below                                                                                                                                                                           |
| [PrimeCheckBox (PrimeCatalogFilters/)](#primecheckbox-primecatalogfilters)                       | EXEMPLARY |              9 |   0   |  0  | near-identical duplicate of the Catalog/ spec above                                                                                                                                                                                              |
| [PrimeSelectedFiltersList (Catalog/)](#primeselectedfilterslist-catalog)                         | EXEMPLARY |              9 |   0   |  0  | every branch incl. show-more/less boundary + 3-way removeFilter dispatch                                                                                                                                                                         |
| [PrimeSelectedFiltersList (PrimeCatalogFilters/)](#primeselectedfilterslist-primecatalogfilters) | EXEMPLARY |              9 |   0   |  0  | near-identical duplicate of the Catalog/ spec above                                                                                                                                                                                              |
| [PrimeCatalogFilterListItem](#primecatalogfilterlistitem)                                        | EXEMPLARY |             20 |   0   |  0  | store-vs-list checked-state precedence, device/store visibility matrix all covered                                                                                                                                                               |
| [PrimeCatalogFilters](#primecatalogfilters)                                                      | STRONG    |             25 |   0   |  0  | all visibility-gating branches covered; interactive price-range slider/NumberField math untested                                                                                                                                                 |
| [PrimeCatalogFiltersMobile](#primecatalogfiltersmobile)                                          | STRONG    |             16 |   0   |  0  | dialog/labels/buttons/cleanup all covered; ~60-line `selectedFiltersForDialog` memo is dead code                                                                                                                                                 |
| [PrimeCatalogSearch](#primecatalogsearch)                                                        | STRONG    |             25 |   0   |  0  | exhaustive on the 1/2/3-char + 200-char-truncation input thresholds; "Search In" checkbox interaction untested                                                                                                                                   |
| [PrimeTrainingCard](#primetrainingcard)                                                          | STRONG    |             24 |   0   |  0  | exhaustive job-aid/price/progress/hover matrix; `completionDeadline`'s `loInstance` fallback untested                                                                                                                                            |
| [PrimeTrainingCardV2](#primetrainingcardv2)                                                      | STRONG    | 65 (2 skipped) |   0   |  0  | click-handler dispatch (enroll, card/job-aid click, extra-actions, bookmark-undo, player-close) now closed and mutation-validated; 2 rows blocked on real production bugs found while writing their tests; helper module still has zero coverage |
| [PrimeTrainingList](#primetraininglist)                                                          | STRONG    |             33 |   0   |  0  | best interactive-click coverage in the group (guest/error paths tested); ctrlKey-new-tab + closeModal+RAF branches untested                                                                                                                      |
| [PrimeTrainingsContainer](#primetrainingscontainer)                                              | STRONG    |             17 |   0   |  0  | list/card dispatch, feedback wrapper, nav callbacks all covered; `trainings===null` (vs. `[]`) edge case untested                                                                                                                                |
| [PrimeCatalogContainer](#primecatalogcontainer)                                                  | STRONG    |             44 |   0   |  0  | very thorough structural/layout coverage; its own `getSelectedFilters` logic never runs (query params always mocked to `{}`)                                                                                                                     |

### Per-file detail

#### PrimeCheckBox (Catalog/) — EXEMPLARY

9 tests · flaky 0 · removable 0

_Covered:_ translated vs. raw (`isListDynamic`) label; checked true/false; `changeHandler` called
with `{filterType, checked, label}` on both check and uncheck; `automationId` present/absent.

| Item | Kind | Finding | Why / change a bug could slip through                                                                   |
| ---- | ---- | ------- | ------------------------------------------------------------------------------------------------------- |
| — | branch | FIXED — residual row covered; 10/10 claims agree (`claims-comp-dup-checkbox.json`); the redundant `Catalog/PrimeCheckBox.spec.tsx` copy (9 tests) was deleted after every mutation killed the same set in both copies |

#### PrimeCheckBox (PrimeCatalogFilters/) — EXEMPLARY

9 tests · flaky 0 · removable 0 (whole file arguably removable as a duplicate)

_Covered:_ identical surface to the Catalog/ spec above, via a different render helper
(`withProviders`) and `getByRole('checkbox')` instead of a custom checkbox mock.

| Item        | Kind | Finding                                                        | Why / change a bug could slip through                                                                                                                                                                                                                                                       |
| ----------- | ---- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| entire file | test | FIXED — residual row covered; the `automationId` spread is an equivalent mutant (React omits an undefined attribute) |

#### PrimeSelectedFiltersList (Catalog/) — EXEMPLARY

9 tests · flaky 0 · removable 0

_Covered:_ ≤5 filters shows all with no toggle; >5 shows first 5 + Show More; click Show More
reveals all + Show Less; click Show Less collapses back; `null` `selectedFilters` renders without
crashing; `removeFilter`'s 3-way dispatch (standard → `updateFilters({checked:false})`;
`PRICE_RANGE` → `updatePriceRangeFilter` with start/end reset to 0; `CATALOGS` with `data.id` →
`updateFilters({label:data.id})`; `CATALOGS` without `data.id` → falls through to standard).

| Item | Kind | Finding | Why / change a bug could slip through                                                                   |
| ---- | ---- | ------- | ------------------------------------------------------------------------------------------------------- |
| — | branch | FIXED — boundary "exactly 5 filters, no Show More" covered in `PrimeSelectedFiltersList.boundary.spec.tsx` (3 tests); 15/15 claims agree (`claims-comp-dup-selectedfilterslist.json`); this copy killed a strict subset of its twin and was deleted (9 tests) |

#### PrimeSelectedFiltersList (PrimeCatalogFilters/) — EXEMPLARY

9 tests · flaky 0 · removable 0 (whole file arguably removable as a duplicate)

_Covered:_ identical branch surface to the Catalog/ spec above (same 3-way `removeFilter` dispatch,
same show-more/less boundary), via a `withProviders` render helper and a `getRemoveButtons()`
aria-label filter instead of `getByRole('button', {name})`.

| Item        | Kind | Finding                                                                   | Why / change a bug could slip through                                           |
| ----------- | ---- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| entire file | test | FIXED — boundary "exactly 5 filters, no Show More" covered in `PrimeSelectedFiltersList.boundary.spec.tsx`; 15/15 claims agree |

#### PrimeCatalogFilterListItem — EXEMPLARY

20 tests · flaky 0 · removable 0

_Covered:_ `null` filter → renders nothing; aria-labelledby/levels-class structural branches;
checkbox rendering + checked-state from filter list; `isListDynamic` skips translation;
`showNoResultsFound` message replaces checkboxes; `isLoading` on a searched filter type shows the
loader; the `SEARCHED_FILTER_TYPES.has(filterType)` precedence switch — list-state wins for searched
types, Redux-store state wins for non-searched types (both directions explicitly distinguished);
checkbox click → `updateFilters`; search input → `searchFilters`; clear → `clearFilterSearch`;
search-field shown/hidden by `canSearch`; the full device×store visibility matrix (desktop always
shows; mobile+`ALL` shows; mobile+matching-type shows; mobile+different-type hides).

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### PrimeCatalogFilters — STRONG

25 tests · flaky 0 · removable 0

_Covered:_ `filterState.isLoading` → loader only; `areFiltersLoading` (desktop) → skeleton, hides
filter items; desktop heading + enabled-filter-item rendering; mobile/tablet dialog
open→`PrimeCatalogFiltersMobile` / closed→nothing; "Clear All" button — active query-param match
shows it, no match hides it, catalogs-disabled-attribute skips catalogs and hides it,
click→`resetFilters`; catalog-attribute-false hides an item; empty list hides a non-searchable
filter but still shows `SKILL_NAME`/`CATALOGS`/`TAG_NAME` (their "no results" branch); Levels
visibility (products-can-show / roles-can-show / neither→hidden); Learner-state visibility by login;
Price visibility; Price-range visibility (all 4 gating conditions: attribute, `maxPrice`,
`canShowPriceFilter`, each isolated); the levels-reset `useEffect` (reset-true→calls
`resetFilterList`+dispatches, reset-false→no-op, `prlCriteria` disabled→no-op).

| Item                                                                                                                                                                                       | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `changeTrainingPriceHandle`'s START/END min/max clamping (`Math.max(0, Math.min(...))` / `Math.min(maxPrice, Math.max(...))`) and `inputEnterKeyHandler`'s comma-stripping Enter-key parse | branch | FIXED — see `PrimeCatalogFilters.interactions.spec.tsx` (21 tests); 25/25 claims agree (`claims-comp-catalogfilters.json`) |
| `priceRange` sync `useEffect`'s `list[1].value \|\| priceRange.maxPrice` fallback | branch | FIXED — see `PrimeCatalogFilters.interactions.spec.tsx` (21 tests); 25/25 claims agree (`claims-comp-catalogfilters.json`) |
| mobile/tablet `PRICE_RANGE` branch (`isMobileOrTablet ? (showPriceRangeFilter(filter) ? filter.type : null) : ...`) and `getEnabledFilters()`'s null-filtering | branch | FIXED — see `PrimeCatalogFilters.interactions.spec.tsx` (21 tests); 25/25 claims agree (`claims-comp-catalogfilters.json`) |

#### PrimeCatalogFiltersMobile — STRONG

16 tests · flaky 0 · removable 0

_Covered:_ dialog id/overlayClose/stickyPosition static attrs; mobile→height 80/top-radius vs.
tablet→height 60/all-radius; left-pane label list (one per `filterOrder` entry, empty-non-searchable
hidden, empty-searchable shown, missing-filterState-entry skipped); chevron shown only for the
selected filter; label click dispatches `updateShowFilterLists(type)`; right pane — non-price shows
`PrimeCatalogFilterListItem` with the selected filter, price-range calls
`renderPriceRangeFilter(selectedFilter)`; selected-filters-list passthrough; Cancel resets to the
captured initial filters + closes; Apply calls `updateFilterList` + closes; unmount calls
`clearFilterSearch` for both `SKILL_NAME` and `TAG_NAME`.

| Item                                                                                                                                        | Kind | Finding   | Why / change a bug could slip through                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `selectedFiltersForDialog` `useMemo` (CATALOGS-name resolution, PRICE_RANGE chip building, static-vs-dynamic label translation — ~60 lines) | note | DEAD CODE | the memo is computed on every `filterState` change but its result is never passed to `<PrimeSelectedFiltersList>` — the component instead passes `getSelectedFilters(filterState)` (a prop function). No test could ever meaningfully protect this memo without the component being fixed to actually use it |

#### PrimeCatalogSearch — STRONG

25 tests · flaky 0 · removable 0

_Covered:_ Enter-key search with both `autoCorrectMode` values; search-icon click with
non-empty/empty input; `query` prop rerender syncs the input; `openSuggestionList`'s full branch set
— 1–2 chars → close+skip-fetch, 3+ chars → fetch+dispatch, >200 chars → truncated to 200, empty
input → fetches `''`, guest user → no fetch at all; autocomplete rendering (user-history-only,
popular-only, both-with-divider, one-without-divider, both-empty, autocomplete-disabled, guest-user
— all distinct); suggestion click/Enter-key selection; "Search In" filter button visibility by
login + click-to-open; 4 end-to-end typing-progression tests (threshold-exactly-3,
latest-value-wins, per-query dispatch payloads, full pipeline through to rendered suggestions);
click-outside dispatches close + listener registered with the capture flag.

| Item                                                                                                                  | Kind   | Finding   | Why / change a bug could slip through                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------- | ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Search In" dropdown's `Checkbox onChange={checked => updateSnippet(checked, item)}` | branch | FIXED — see `PrimeCatalogSearch.searchin.spec.tsx` (7 tests); 8/8 claims agree (`claims-comp-catalogsearch.json`) |
| `handleClickOutside`'s second condition (`searchFilterDropdownRef` contains-check → `setShowSearchInDropdown(false)`) | branch | FIXED — see `PrimeCatalogSearch.searchin.spec.tsx` (7 tests); 8/8 claims agree (`claims-comp-catalogsearch.json`) |

#### PrimeTrainingCard — STRONG

24 tests · flaky 0 · removable 0

_Covered:_ card click → `cardClickHandler`; price shown/hidden by commerce-enabled × null-price;
rating shown/hidden by `useCanShowRating`; skills value shown/hidden; progress-percent vs.
"Complete" vs. nothing (3-way, by enrollment/hasPassed); due-date shown/hidden; hover add/remove
class on mouse enter/leave; the full job-aid matrix (view/add/remove buttons + their clicks,
no-instances hides download, `contentType==='OTHER'` hides download vs. other types show it,
course-type hides all job-aid UI, `hasPassed`+jobAid suppresses "Complete").

| Item                                                                                                                                                                                            | Kind   | Finding   | Why / change a bug could slip through                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------ |
| `completionDeadline` memo's `loInstance?.completionDeadline` fallback (used when `enrollment.completionDeadline` itself is falsy) | branch | FIXED — see `PrimeTrainingCard.gaps.spec.tsx` (14 tests); 14/14 claims agree (`claims-comp-trainingcard.json`) |
| `descriptionHtml`/`imageUrl`-truthy backdrop branches | branch | FIXED — see `PrimeTrainingCard.gaps.spec.tsx` (14 tests); 14/14 claims agree (`claims-comp-trainingcard.json`) |
| the "extra" header's exclusivity (`hasCompletedTrainingHtml \|\| (skillsAsString ? ... : extraIconHtml)` — an in-progress enrollment's progress bar suppresses the skills-icon header entirely) | branch | FIXED — see `PrimeTrainingCard.gaps.spec.tsx` (14 tests); 14/14 claims agree (`claims-comp-trainingcard.json`) |

#### PrimeTrainingCardV2 — STRONG (6 of 8 findings FIXED and mutation-validated; 2 BLOCKED on real production bugs)

65 tests, 2 skipped (was 47) · flaky 0 · removable 0 · plus a new
`PrimeTrainingCardV2.helper.spec.ts` (81 tests, see its own row below) closing the "no spec exists"
finding for the helper module

_Covered:_ title (anchor vs. button for job aids, `tabIndex`/`href` under `disableLinks`);
description shown/hidden; job-aid action-button text (View vs. AI-Coach "Start"); format label +
virtual-coach icon; progress bar shown/hidden; enrolled tag; duration badge shown/hidden by
`showDurationInfo`×duration; due-vs-published date id; price shown/hidden; completion status
(standard/alternate icon + text); skills (shown/hidden, and both PRL-recommendation branches —
CPENEW-skill vs. heart-in-circle-product); rating/effectiveness (shown/hidden,
`effectivenessIndex===0` hidden); job-aid add/remove icons (as real `<button>`s with a discernible
name — a regression pin for a prior a11y fix); bookmark save/unsave rendering **and** click →
`handleAddBookmark`/`handleRemoveBookmark` with the training id; action-button text (`text.start` /
hidden / `lo.strip.view` for `PERSONALIZED_PATH_STRIP`); author info shown/hidden by `isAuthorPage`;
downloadable-training extra-options button + its aria-label's non-doubled-space construction;
**`actionClickHandler`'s full dispatch** (PERSONALIZED_PATH_STRIP navigate, not-logged-in redirect,
enrolled-and-startable direct launch, unenrolled-and-startable
checkConflictingSessions→enroll→launch chain, canStart-false redirect); **`cardClickHandler`'s full
dispatch** (widget.attributes.disableLinks early-return, not-logged-in redirect, jobAid
enroll-then-open, non-jobAid redirect); **`jobAidActionHandler`/`handleClickForJobAidDownload`**
(guest redirect, enroll-then-open, enroll-then-download from the extra-actions menu, catch→almAlert
error); **the extra-actions menu's open state and its block/undo/unblock recommendation flow**;
**`removeBookmarkHandler`'s undo flow** (BOOKMARKS-widget removeItemFromList+toast vs. auto-clearing
undo banner, via fake timers); **`handlePlayerClose`** (ignores other trainings' events,
updates+focuses without launching feedback below 100%, launches L1 feedback at 100%).

Fixed via the `fixing-react-test-gaps` skill; all 6 mutation claims agree
(`Validate_audit/claims-trainingcardv2.json`, 6/6 killed as predicted). Two ledger rows below are
**BLOCKED**, not fixed: writing their named tests surfaced real production bugs (not test gaps) —
per the skill's scope, those are left for a separate fix; the two tests are `it.skip()`ed in the
spec with comments explaining exactly what's broken and why, rather than deleted or silently forced
to pass.

| Item                                                                                                                                                                                                                                                                                                                              | Kind   | Finding         | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PrimeTrainingCardV2.helper.ts` — all 19 exported functions (`canStart`, `handleRedirectionForLoggedIn`/`ForNonLoggedIn`, `getActiveInstance`, `hasSingleActiveInstance`, `getLoViewRefLink`, `isExtensionAllowed`, `launchPlayerHandler`, `checkIfRecoOrCPENEWDiscoveryStrip`, `getAuthorName`, `openJobAid`, `showToast`, etc.) | note   | FIXED           | closed by a new `PrimeTrainingCardV2.helper.spec.ts` (81 tests, un-mocked, one describe block per function); mutation claims sampling `canStart`'s 5-condition gate + flexible-instance guard, `handleRedirectionForLoggedIn`'s per-loType routing (4 branches), `isExtensionAllowed`, `getActiveInstance`'s last-match loop, `ratingFormatter`'s threshold, and `showToast`'s default timeout — 9/9 agree (`Validate_audit/claims-trainingcardv2-helper.json`)                                                                                                                                                                                                                   |
| `actionClickHandler` (PERSONALIZED_PATH_STRIP→navigate / not-logged-in→redirect / `canStart`→launch-or-enroll-then-launch / else→redirect-for-logged-in, incl. the `checkConflictingSessions`→`handleEnroll` chain)                                                                                                               | branch | FIXED           | closed by the `actionClickHandler (action button click)` describe block (5 tests); mutation (`canStart(...)` →`!canStart(...)`) validated killed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `cardClickHandler` (`widget.attributes.disableLinks` early-return, not-logged-in redirect, jobAid-enroll-then-open vs. `handleRedirectionForLoggedIn`)                                                                                                                                                                            | branch | FIXED           | closed by the `cardClickHandler (title/thumbnail click)` describe block (4 tests); mutation (`training.loType === JOBAID` →`!==`) validated killed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `jobAidActionHandler`/`handleClickForJobAidDownload` (enroll-then-open / enroll-then-download, guest redirect, catch→`almAlert` error)                                                                                                                                                                                            | branch | FIXED           | closed by the `job aid action button` describe block (4 tests, incl. the download-from-menu flow and the fetchJobAidResource-rejects→almAlert error path); mutation (login guard inverted) validated killed                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `toggleExtraActions` + outside-click-closes-menu, `blockLORecommendationHandler`/`unblockLORecommendationHandler`, the download/dontRecommend extra-action buttons                                                                                                                                                                | branch | PARTIALLY FIXED | menu-open and the block→undo→unblock-recommendation flow closed by the `extra actions menu` describe block; mutation (`setUndoContainerType(UNDO_ACTIONS.dontRecommend)` → `''`) validated killed. **Outside-click-to-close is BLOCKED**: the effect at `PrimeTrainingCardV2.tsx:407` depends on `[extraActionsContainerRef?.current, showExtraActions]`; empirically the `mousedown` listener is never attached the _first_ time the menu opens (0 registrations observed) — only from the second open onward (1 registration after a close+reopen cycle). A stale-ref-in-deps bug, not a test gap; the written test is `it.skip()`ed with this explanation pending a source fix |
| `removeBookmarkHandler`'s undo flow (`UNDO_ACTIONS.unSaved`, the 3-second `setTimeout` → `removeItemFromList` when `widget.type===BOOKMARKS` vs. auto-clearing the undo banner otherwise)                                                                                                                                         | branch | FIXED           | closed by the `bookmark removal undo flow` describe block (2 tests, fake timers + `advanceTimersByTime`); mutation (`widget?.type === WidgetTypeNew.BOOKMARKS` →`!==`) validated killed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `handlePlayerClose` (`PrimeEvent.PLAYER_CLOSE` document listener → `updateLearningObject` → 100%-progress check → `handleL1FeedbackLaunch`)                                                                                                                                                                                       | branch | FIXED           | closed by the `handlePlayerClose` describe block (3 tests: ignores other trainings, <100% no-feedback, 100%→feedback launched); mutation (`HUNDERED_PERCENT !== ...` →`===`) validated killed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isEnrollExtensionPresent`/`isLinkedinLO` branches feeding `actionText`                                                                                                                                                                                                                                                           | branch | BLOCKED         | the `isLinkedinLO` half is now covered (closed alongside this row). The `isEnrollExtensionPresent` half is **blocked on a real bug**: `actionText`'s `useMemo` at `PrimeTrainingCardV2.tsx:313` depends on `[training, enrollment, widget]`, omitting `isEnrollExtensionPresent` (and `account`). The effect that flips `isEnrollExtensionPresent` to `true` runs _after_ the first render, but since none of the memo's actual deps change as a result, React never recomputes it — confirmed empirically (`actionText` stays `"text.start"` even with the extension mocked present). The written test is `it.skip()`ed with this explanation pending a source fix               |

#### PrimeTrainingList — STRONG

33 tests · flaky 0 · removable 0

_Covered:_ completion-status icon (standard/started-hides/alternate/jobAid-always-hides); price
shown/hidden; rating/effectiveness shown/hidden + click-open/click-close the effectiveness dialog;
state-button label (Explore for jobAid, Visit for enrolled, Explore otherwise); job-aid metadata
actions (guest hides both, not-enrolled shows add, enrolled shows remove, downloadable content-type
shows download icon, `OTHER` type hides it); job-aid click handlers — `exploreClick`
guest→`redirectToLoginAndAbort`, non-guest→enroll-then-`handleJobAidClick`, `addToMyList`
success→success alert, error→error alert; progress bar shown/hidden by enrollment;
snippets-vs-description mutual exclusivity; published-date source (LP uses `dateUpdated`, course
uses `datePublished`); title/thumbnail anchor-vs-button for job aids incl.
click→enroll+`handleJobAidClick` (not `cardClickHandler`); skills value / "not applicable" fallback.

| Item                                                                                                                                                          | Kind   | Finding   | Why / change a bug could slip through                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------- | --------------------------------------------------------------------------------------------------------------------- |
| `redirectActionHandler`'s ctrl/meta-key "open in new tab" branch (`getALMObject().getTrainingUrl && (event.ctrlKey \|\| event.metaKey)` → let default happen) | branch | FIXED — see `PrimeTrainingList.gaps.spec.tsx` (17 tests); 23/23 claims agree (`claims-comp-traininglist.json`); the `if (jobAidDownloadUrl)` download guard is equivalent (the button only renders when the URL is truthy) |
| `redirectActionHandler`'s `closeModal` branch (`closeModal()` + `requestAnimationFrame(...)` deferred click) | branch | FIXED — see `PrimeTrainingList.gaps.spec.tsx` (17 tests); 23/23 claims agree (`claims-comp-traininglist.json`); the `if (jobAidDownloadUrl)` download guard is equivalent (the button only renders when the URL is truthy) |
| `downloadClickHandler` (not-enrolled→enroll-then-alert, then `downloadFile(jobAidDownloadUrl)`) | branch | FIXED — see `PrimeTrainingList.gaps.spec.tsx` (17 tests); 23/23 claims agree (`claims-comp-traininglist.json`); the `if (jobAidDownloadUrl)` download guard is equivalent (the button only renders when the URL is truthy) |
| `getMetaDataHtml`'s device-based due-date visibility (`(isMobile && dueDate.value) \|\| isTablet \|\| isDesktop`) | branch | FIXED — see `PrimeTrainingList.gaps.spec.tsx` (17 tests); 23/23 claims agree (`claims-comp-traininglist.json`); the `if (jobAidDownloadUrl)` download guard is equivalent (the button only renders when the URL is truthy) |
| `dueDate` memo's `loInstance?.completionDeadline` fallback                                                                                                    | branch | FIXED — stale row | already covered by `PrimeTrainingList.gaps.spec.tsx` ('enrollmentCompletionDeadline_isPreferred…', 'loInstanceCompletionDeadline_usedWhenEnrollmentHasNone'); 2/2 mutations killed (`claims-trainingList-duedate-verify.json`) |

#### PrimeTrainingsContainer — STRONG

17 tests · flaky 0 · removable 0

_Covered:_ list-view renders the list container + one item per training (not the card container);
tile-view renders the card container + one card per training (not the list) with the correct
per-`li` width style and per-training `showProgressBar` (enrollment-driven); empty-state message
shown only when not loading; `useLoadMore` called with `{items, callback, elementRef}`; feedback
wrapper shown/hidden by `shouldLaunchFeedback`; `handleActionClick`→`navigateToLo`,
`handleLoNameClick` jobAid→`openJobAid` vs. course→`navigateToLo` (both directions, each asserting
the other wasn't called); `showRating`/`showEffectivenessIndex` called per training with the
account.

| Item                                                    | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------- | ------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trainings === null` (as opposed to `trainings === []`) | branch | FIXED — see `PrimeTrainingsContainer.null.spec.tsx` (4 tests); 3/3 claims agree (`claims-comp-trainingscontainer.json`). Please confirm: `trainings === null` silently skips the "no results" message (pinned as "null means not loaded yet") |

#### PrimeCatalogContainer — STRONG

44 tests · flaky 0 · removable 0

_Covered:_ page heading (props heading / default-translated / search-results text / query-in-quotes
/ corrected-query-in-quotes); description shown only without an active query; search component
shown/hidden by `showSearch` attribute and by `hideSearchInput` config; clear-search
click→`resetSearch`; social-learning link click→`navigateToSocial`, hidden when `learnerMobileApp`;
autocorrect "search instead for" link→`handleSearch(original, false)`; filters panel shown/hidden by
`showFilters`; selected-filters-list shown on desktop, hidden on mobile; trainings container shown
only when `user` present; loader shown/hidden by `isLoading`; view-toggle buttons (initial
`aria-pressed`, click→`setTrainingsLayout` both directions); sort widget (desktop picker vs. mobile
button); mobile dialogs (sort/filter buttons call `openDialog`, sort-dialog content renders when
open); mount effects (`hydrateSelectedCatalogs` called, default sort dispatched, invalid-stored-sort
reset to context default); focus handler dispatches `closeSuggestionsList`; DOM-position assertions
proving the sort picker and view toggles live inside `catalogTrainingsContainer` on desktop but not
inside `catalogDescription`; description HTML rendering (tags vs. plain text) via
`dangerouslySetInnerHTML`; external-learning button placement (desktop shown+positioned correctly,
click→`navigateToExternalLearningPage`, hidden on mobile in the desktop-only slot).

| Item                                                                                                                                                                                                                | Kind   | Finding                         | Why / change a bug could slip through                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getSelectedFilters`'s entire ~90-line implementation (canSearch mobile-vs-desktop selection-state merge, `CATALOGS` persisted-name resolution, `PRICE_RANGE` chip parsing, generic per-filter-array chip building) | branch | FIXED — see `PrimeCatalogContainer.filters.spec.tsx` (27 tests); the ~90-line `getSelectedFilters` chip logic and sort handlers now run for real with fresh query-param objects per render and the real `splitStringIntoArray`; 33/33 claims agree (`claims-comp-catalogcontainer.json`). `filtersArr?.length` guard is an equivalent mutant (the real split always returns length >= 1) |
| `handleJobAidParam` / the `PrimeEvent.ALM_TRAININGS_LOADED` listener (only registered when `params[JOB_AID_ID]` is present and the user is logged in) | branch | FIXED — see `PrimeCatalogContainer.filters.spec.tsx` (27 tests); the ~90-line `getSelectedFilters` chip logic and sort handlers now run for real with fresh query-param objects per render and the real `splitStringIntoArray`; 33/33 claims agree (`claims-comp-catalogcontainer.json`). `filtersArr?.length` guard is an equivalent mutant (the real split always returns length >= 1) |
| mobile sort dialog's `ListBox onSelectionChange` (`selectedSort.length===0`→close-only vs. a real selection→`handleSelectedOption`+close) | branch | FIXED — see `PrimeCatalogContainer.filters.spec.tsx` (27 tests); the ~90-line `getSelectedFilters` chip logic and sort handlers now run for real with fresh query-param objects per render and the real `splitStringIntoArray`; 33/33 claims agree (`claims-comp-catalogcontainer.json`). `filtersArr?.length` guard is an equivalent mutant (the real split always returns length >= 1) |
| desktop `ALMCustomPicker`'s `onOptionSelected`→`handleSelectedOption` (dispatch + `updateURLParams`) | branch | FIXED — see `PrimeCatalogContainer.filters.spec.tsx` (27 tests); the ~90-line `getSelectedFilters` chip logic and sort handlers now run for real with fresh query-param objects per render and the real `splitStringIntoArray`; 33/33 claims agree (`claims-comp-catalogcontainer.json`). `filtersArr?.length` guard is an equivalent mutant (the real split always returns length >= 1) |

## almLib/components/CategoryBrowser

**1/1 spec file audited (AREA COMPLETE) · ~40% protected-branch (estimate) · Verdict: ADEQUATE.**
Zero flakiness (all synchronous `fireEvent`, no timers). Zero removable tests. The component has two
halves with very different treatment: `navigateToCatalog`'s query-string building
(`getFormatedData`'s comma-joining, the `?`/`&` separator logic for catalog/skill/tag filters) is
thoroughly exercised — all-filters, no-filters, catalog-only, and multi-value-per-filter are each
their own test, plus a same-behavior check for the image click vs. the Explore-button click. The
carousel-scrolling half (`scroll()`, `getScrollOffset()`, the
`disableLeftScroll`/`disableRightScroll`/index state machine) has no interaction tests at all — only
the _static initial_ disabled state of the left arrow is checked. Compounding this, every test's
`#carousel` mock returns a fixed `offsetWidth:1000`, so `ELEMENTS_IN_VIEW` is always 3; since the
fixture never supplies more than 2 categories, `initCategoryIndex`'s "more categories than fit"
branch (which would enable the right-arrow) never fires in any test — the right arrow is _always_
rendered disabled in this suite, which is a plausible but unverified assumption about the
component's real-world default state.

### Group summary

| Spec                                      | Verdict  | Tests | Flaky | Rm  | Headline                                                                                                                              |
| ----------------------------------------- | -------- | ----: | :---: | :-: | ------------------------------------------------------------------------------------------------------------------------------------- |
| [ALMCategoryBrowser](#almcategorybrowser) | STRONG | 27 | 0 | 0 | carousel scroll mechanic, both-end states and every breakpoint asserted; 36 claims agree. Equivalent mutants not claimed: `offset +=` → `=` (only one `<li>` measured), the unreachable `categoryRightIndex + 1 <= length - 1` bound, the else-branch index |

### Per-file detail

#### ALMCategoryBrowser — STRONG

9 tests · flaky 0 · removable 0

_Covered:_ heading + category titles render; Explore-button navigation with all 3 filter types, with
all filters empty (`search:'?'`), with only a catalog filter, and with multiple values per filter
(comma-joined); clicking the category image navigates with the same params as Explore; left arrow
starts disabled; `categoryBrowsers===undefined` renders the section without crashing.

| Item                                                                                                                                   | Kind   | Finding                    | Why / change a bug could slip through                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scroll(1)`/`scroll(-1)` (index tracking, `getScrollOffset()`'s DOM-width measurement, `categoryList.scrollLeft` mutation) | branch | FIXED — see `ALMCategoryBrowser.behavior.spec.tsx` (18 tests; spec dir is `tests/components/ALMCategoryBrowser/`) | scroll offsets asserted exactly (215/430/315) with `offsetWidth` mocked on the prototype and a real `scrollLeft` on the `<ul>`; 36/36 claims agree (`claims-categorybrowser.json`) |
| `disableLeftScroll`/`disableRightScroll` state transitions as the user scrolls (enabling the opposite arrow, re-disabling at the ends) | branch | FIXED — see `ALMCategoryBrowser.behavior.spec.tsx` (18 tests; spec dir is `tests/components/ALMCategoryBrowser/`) | both arrows' disabled transitions at both ends and the full round trip |
| `initCategoryIndex`'s "categories.length > ELEMENTS_IN_VIEW" branch (→ `disableRightScroll=false`, the "there's more to scroll" state) | branch | FIXED — see `ALMCategoryBrowser.behavior.spec.tsx` (18 tests; spec dir is `tests/components/ALMCategoryBrowser/`) | "more to scroll" branch triggered with 5 categories vs 3 in view |
| `ELEMENTS_IN_VIEW`'s `<500`/`<900` breakpoints | branch | FIXED — see `ALMCategoryBrowser.behavior.spec.tsx` (18 tests; spec dir is `tests/components/ALMCategoryBrowser/`) | every `ELEMENTS_IN_VIEW` breakpoint incl. the boundaries at widths 499/500/899/900 |
| `getHeadingElement(DESCRIPTION)` | branch | FIXED | description heading asserted |

## almLib/components/Channels

**1/1 spec file audited (AREA COMPLETE) · ~75% protected-branch (estimate) · Verdict: STRONG.** Zero
flakiness (synchronous `fireEvent`, one `await Promise.resolve()` microtask flush for an `onPress`
async handler — a standard, not risky, pattern). Zero removable tests. This is a thorough spec (27
tests) for a fairly complex component: breadcrumb navigation, hero banner (pattern-image precedence,
accent color, watched badge), watch/like/stats interactions, and a full comment thread (post,
Enter-to-submit, pagination, loading/empty/unavailable/error states) are all covered with concrete
assertions. `useRecordingSocial`/`useRecordingComments`/`useRecordingView` are mocked wholesale here
— their own internals are deferred to `almLib/hooks/channels` (not yet audited).

### Group summary

| Spec                                        | Verdict | Tests | Flaky | Rm  | Headline                                                                                                                     |
| ------------------------------------------- | ------- | ----: | :---: | :-: | ---------------------------------------------------------------------------------------------------------------------------- |
| [RecordingDetailView](#recordingdetailview) | STRONG  |    27 |   0   |  0  | breadcrumb/hero/like/comments thoroughly covered; `canLike`-false and the `resolvedPostId` mid-fallback are the notable gaps |

### Per-file detail

#### RecordingDetailView — STRONG

27 tests · flaky 0 · removable 0

_Covered:_ renders without throwing; title/speaker/tag/duration/date; breadcrumb `onBackToList` vs.
`onBack` (each asserting the other wasn't called); watch-video opens a safe URL in a new tab, and
does _not_ open a `javascript:` URL (`safeHttpUrl` gating); deleted recording shows the unavailable
button; watched badge shown when `viewedAtMs` provided; hero pattern — none when both
`patternUrl`/`thumbUrl` are empty, falls back to `thumbUrl`, prefers `patternUrl` over `thumbUrl`;
hero accent color from `titleBg`; stats view/like counts shown, hidden entirely when `stats` is
`null`; like toggle calls `toggleLike` + `onLikeToggled`; unlike label when already liked; like
button disabled while `isLiking`; comment submit via button and via Enter key (+ `onChange` wiring);
comments list renders author/text; load-more reveals the 6th (page-size-exceeding) comment; loading
spinner while comments load; empty-comments message; "unavailable, no post id" message hides the
comment input; comment error alert; singular comment-count label.

| Item                                                                                                                                     | Kind   | Finding          | Why / change a bug could slip through                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isDisabled={isLiking \|\| !canLike}`'s `!canLike` term in isolation | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| `resolvedPostId = stats?.postId \|\| recording.postId \|\| null` — the middle fallback (`stats.postId` falsy, `recording.postId` truthy) | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| `isPosting`-disables-UI (`TextField`/`ActionButton` `isDisabled={isPosting}` / `isPosting \|\| !commentText.trim()`) | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| `trackView()` call on watch-video press | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| plural comment-count label (`evc.learner.comments.count.plural`) | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| comment `initials`-missing→`'U'` fallback and `dateCreated`-missing→no-date-span branch | branch | FIXED — see `RecordingDetailView.gaps.spec.tsx` (13 tests): `canLike:false` in isolation, the `resolvedPostId` 3-way fallback's middle case, `isPosting` disabling the comment UI; 14/14 claims agree (`claims-comp-recordingdetailview.json`) |
| `useRecordingSocial`/`useRecordingComments`/`useRecordingView` internals                                                                 | note   | CANNOT-DETERMINE | fully mocked here; their own branch maps belong to `almLib/hooks/channels` (not yet audited)                                                                                                                              |

## almLib/components/Common

**8/8 spec files audited (AREA COMPLETE) · ~72% protected-branch (estimate) · Verdict: EXEMPLARY
across every spec'd component.** Zero flakiness (the one timer-dependent case,
`ALMEffectivenessDialog`'s `hideDialog` setTimeout, correctly uses `jest.useFakeTimers()`/`act()`).
Zero removable tests. This is the strongest area in the whole audit so far in relative terms: all 8
small, focused components have every meaningful branch directly asserted, including easy-to-miss
ones — `ALMEffectivenessDialog`'s floor-percentage math
(100%/50%/32%-floored/0-completions-falls-back), `ALMCustomPicker`'s
no-op-on-unmatched-selection-key guard, `ALMErrorBoundary`'s logged-in-vs-guest error-logging branch
and the loadOldUI-true-vs-false distinction (retry-button click sends the reload message; the
initial auto-retry from `componentDidCatch` does not), and `AlmModalDialog`'s
mount-effect-fires-once-not-on-rerender guard. The one real structural gap in this area:
**`ALMExtensionIframeDialog.tsx`** — a 134-line component handling `postMessage`-based JWT
extension-token validation, invoke-point/enroll-result branching, and mobile-vs-desktop iframe
sizing, actively imported by `ALMFooter`, `PrimeInstancePage`, and `PrimeTrainingPage` — **has no
spec file anywhere in the repo.** `StickyActionBar.tsx` also has no spec, but at 8 lines with zero
branches (a pure className wrapper) it isn't a meaningful gap.

### Group summary

| Spec                                                                         | Verdict     | Tests | Flaky | Rm  | Headline                                                                                                                                       |
| ---------------------------------------------------------------------------- | ----------- | ----: | :---: | :-: | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [ALMBackButton](#almbackbutton)                                              | EXEMPLARY   |     3 |   0   |  0  | click→history.back, translated label, default-message fallback all covered                                                                     |
| [ALMLoader](#almloader)                                                      | EXEMPLARY   |     5 |   0   |  0  | custom/null/empty loader image, classes prop, alt text all covered                                                                             |
| [ALMImage](#almimage)                                                        | EXEMPLARY   |     4 |   0   |  0  | className, onError fallback (present/absent/empty) all covered                                                                                 |
| [ALMTooltip](#almtooltip)                                                    | EXEMPLARY   |     8 |   0   |  0  | a11y wiring (role/tabindex/aria-describedby resolving to real text), unique per-instance ids, click-stopPropagation all covered                |
| [ALMErrorBoundary](#almerrorboundary)                                        | EXEMPLARY   |     8 |   0   |  0  | catch→error UI, retry logged-in/guest/API-error, retry-button vs. auto-retry loadOldUI distinction all covered                                 |
| [ALMEffectivenessDialog](#almeffectivenessdialog)                            | EXEMPLARY   |    18 |   0   |  0  | full helperText branch matrix (no-data/no-L1/100%/50%/floored-32%/zero-completions), toggle expand/collapse, hideDialog timer flow all covered |
| [ALMCustomPicker](#almcustompicker)                                          | EXEMPLARY   |    16 |   0   |  0  | selection, no-match guard, rerender-driven aria-label update, empty/single/duplicate-name option lists all covered                             |
| [AlmModalDialog](#almmodaldialog)                                            | EXEMPLARY   |    18 |   0   |  0  | both buttons' show/hide/click, mount-once effect, a11y, edge cases (empty title, missing handler) all covered                                  |
| [ALMExtensionIframeDialog](#almextensioniframedialog) | STRONG | 32 (+2 skipped) | 0 | — | postMessage/JWT handling, sizing, auto-launch, cleanup asserted; 45 claims agree; **security gap: no `event.origin` check** |

### Per-file detail

#### ALMBackButton — EXEMPLARY

3 tests · flaky 0 · removable 0

_Covered:_ click calls `window.history.back()`; localized label rendered; missing translation falls
back to the default message.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMLoader — EXEMPLARY

5 tests · flaky 0 · removable 0

_Covered:_ `customLoaderImage` provided → used as `src`; absent (`null`) and empty-string → both
fall back to the bundled default image; `classes` prop appended to the container; alt text from
`formatMessage`.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMImage — EXEMPLARY

4 tests · flaky 0 · removable 0

_Covered:_ `UNSAFE_className` applied; `onError` with `defaultImageSrc` swaps the `src`; `onError`
with no `defaultImageSrc` leaves `src` unchanged; `onError` with an empty-string `defaultImageSrc`
also leaves `src` unchanged (the falsy-string case, distinct from `undefined`).

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMTooltip — EXEMPLARY

8 tests · flaky 0 · removable 0

_Covered:_ message text rendered; empty message doesn't crash; icon rendered via `ALM_TOOLTIP()`;
prop-change rerender swaps the text; full a11y wiring (`role="img"`, `tabindex=0`, `aria-label`, and
— going beyond attribute-presence — resolving `aria-describedby` to a real element that actually
carries the tooltip text); two instances get distinct `aria-describedby` ids (protects the
module-level `tooltipIdCounter`); click on the trigger does not bubble to a clickable ancestor.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMErrorBoundary — EXEMPLARY

8 tests · flaky 0 · removable 0

_Covered:_ no error → renders children; child throws → shows error UI, hides children;
`retryHandler` (auto-invoked from `componentDidCatch`) when logged-in calls the log-error API with
the correct account/user ids; when not logged-in, skips the API call entirely; when the API call
itself rejects, logs to console without crashing and still shows the error UI; clicking the visible
Retry button (which passes `loadOldUI=true`) calls `SendMessageToParent`; the initial automatic
retry from `componentDidCatch` (`loadOldUI` defaulting `false`) does **not** call
`SendMessageToParent` — both sides of that boolean distinction are explicitly asserted.

| Item                                                                                             | Kind   | Finding   | Why / change a bug could slip through                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `userResponse?.user?.account \|\| {}` / `userResponse?.user \|\| {}` optional-chaining fallbacks | branch | FIXED | `retryHandler_%s_stillLogsTheUiErrorInsteadOfThrowing` (no account / no user / null response); 3/3 mutations killed (`claims-errorboundary-fallbacks.json`) |

#### ALMEffectivenessDialog — EXEMPLARY

18 tests · flaky 0 · removable 0

_Covered:_ mount disables nav controls; the `showAlert` button is auto-clicked exactly once on
mount, not again on rerender (protects the `showDialog` ref guard); effectiveness index displayed
when truthy, "not rated" for both `null` and `0`; loType-driven translation keys for `course` and
`learningProgram`; `helperText`'s full branch set — no `effectivenessData` → meaning-only,
`effectivenessData` present but no `L1` → meaning-only, 100%-of-completions gave feedback, a partial
50%, a non-round percentage explicitly floored (25/77→32, not 33), and the
zero-completions/zero-percent case correctly falling back to meaning-only rather than showing "0%";
toggle link expands (chevron swap + description/pie-chart section appears) and collapses on a second
click; `hideDialog` (via the dialog's `onDismiss`) enables nav controls and calls `onClose` after
the fake-timer-flushed `setTimeout(0)`.

| Item                                  | Kind   | Finding   | Why / change a bug could slip through                                                                                                 |
| ------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `typeof onClose === 'function'` guard | branch | FIXED | tests for undefined / null / non-function `onClose` (no throw, nav still re-enabled) and for the deferred call; 3/3 mutations killed (`claims-effectivenessdialog-onclose.json`) |

#### ALMCustomPicker — EXEMPLARY

16 tests · flaky 0 · removable 0

_Covered:_ renders all option items with automation ids; default-selected key passed to `Picker`;
aria-label seeded from the default selection via `GetTranslationsReplaced` (exact key + replacement
args asserted); selection change calls `onOptionSelected` with the new id and updates the
aria-label; selecting a key with **no matching option is a no-op**
(`selectedOption && onOptionSelected(...)` guard); rapid sequential selection changes fire in order;
no call on initial render; aria-label updates correctly when `options`/`defaultSelectedOptionId`
change via rerender; empty/single-option/duplicate-name option lists all render correctly.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### AlmModalDialog — EXEMPLARY

18 tests · flaky 0 · removable 0

_Covered:_ body content rendered; cross button shown/hidden by `showCrossButton` +
click→`closeDialog`; close (OK) button shown/hidden by `showCloseButton` + click→`closeDialog`,
translation call for its label; mount sends `MODAL_DIALOG_LAUNCHED` exactly once, not again on
rerender; a11y (overlay `tabIndex=-1`, title text); edge cases (empty title, missing `closeDialog`
doesn't crash, both buttons hidden simultaneously); rerender updates the title text.

| Item | Kind | Finding | Why / change a bug could slip through                 |
| ---- | ---- | ------- | ----------------------------------------------------- |
| —    | —    | CLEAN   | all meaningful branches protected; no removable tests |

#### ALMExtensionIframeDialog — STRONG (new spec file) | **SECURITY GAP (not fixed, `it.skip` `message_foreignOrigin_isIgnored`):** the handler never checks `event.origin`, only `data.type === 'ALM_EXTENSION_APP'`, so any window can post a forged `extToken`. **Crash (`it.skip` `render_noExtension_doesNotThrow`):** with no `extension` prop `#showAlert` is never rendered and the auto-launch `launchDialog.click()` throws on null

0 tests · flaky — · removable —

_Covered:_ nothing. `ALMExtensionIframeDialog.tsx` (134 lines) is production code actively imported
by `ALMFooter.tsx`, `PrimeInstancePage.tsx`, and `PrimeTrainingPage.tsx`, but has no dedicated spec
anywhere in the 251-file suite (confirmed via repo-wide search — none of those consumers' specs
render it un-mocked either).

| Item                                                                                                                                                                    | Kind   | Finding                   | Why / change a bug could slip through                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `handleMessageFromIframe`'s `postMessage` handler — JWT-token parsing (`getParsedJwt`), `invokePoint===LEARNER_ENROLL` gate, `extResult===1` success-vs-error branching | branch | FIXED — see `ALMExtensionIframeDialog.spec.tsx` (32 tests + 2 skipped) | token handling and message filtering (wrong type/missing type/null/string data ignored), enroll success/failure, other invoke points, unparseable/missing tokens, mobile vs desktop sizing, theme backgrounds, auto-launch, locale labels, listener cleanup; 45/45 claims agree (`claims-extensioniframedialog.json`) |
| mobile-vs-desktop iframe sizing (`isScreenBelowDesktop()` → 90% width/height override vs. the `width`/`height` props) | branch | FIXED — see `ALMExtensionIframeDialog.spec.tsx` (32 tests + 2 skipped) | token handling and message filtering (wrong type/missing type/null/string data ignored), enroll success/failure, other invoke points, unparseable/missing tokens, mobile vs desktop sizing, theme backgrounds, auto-launch, locale labels, listener cleanup; 45/45 claims agree (`claims-extensioniframedialog.json`) |
| `themeData`-driven background color (`getModalBackgroundColor(themeData.name)`) | branch | FIXED — see `ALMExtensionIframeDialog.spec.tsx` (32 tests + 2 skipped) | token handling and message filtering (wrong type/missing type/null/string data ignored), enroll success/failure, other invoke points, unparseable/missing tokens, mobile vs desktop sizing, theme backgrounds, auto-launch, locale labels, listener cleanup; 45/45 claims agree (`claims-extensioniframedialog.json`) |
| `extension` falsy → renders nothing (`{extension && (...)}`) and the `extensionLocalizedMetadata` memo's `!extension` early-return | branch | FIXED — see `ALMExtensionIframeDialog.spec.tsx` (32 tests + 2 skipped) | token handling and message filtering (wrong type/missing type/null/string data ignored), enroll success/failure, other invoke points, unparseable/missing tokens, mobile vs desktop sizing, theme backgrounds, auto-launch, locale labels, listener cleanup; 45/45 claims agree (`claims-extensioniframedialog.json`) |
| `hideDialog`'s `loadOldUI`-equivalent message parameter (`message` passed through to `onClose`) | branch | FIXED — see `ALMExtensionIframeDialog.spec.tsx` (32 tests + 2 skipped) | token handling and message filtering (wrong type/missing type/null/string data ignored), enroll success/failure, other invoke points, unparseable/missing tokens, mobile vs desktop sizing, theme backgrounds, auto-launch, locale labels, listener cleanup; 45/45 claims agree (`claims-extensioniframedialog.json`) |

## almLib/components/Community

**29/29 spec files audited (AREA COMPLETE) · ~76% protected-branch (estimate) · Verdict: mostly EXEMPLARY/STRONG, with three real production bugs found, zero removable tests beyond 3 flagged-for-rewrite.** This was the largest remaining group (29 specs across ~28 production components — the community board/post/comment/reply system). Three concrete, previously-unknown bugs surfaced by reading production code against its tests: (1) **`PrimeCommunityLinkPreview.tsx`'s certification-link regex** (`'/certificationId=(d+)/'`) is missing the backslash on `\d+` — it matches the literal character `'d'`, not digits, so it can never actually extract a certification id from a real URL; the certification-link branch has no test, so this has never been caught. (2) **`PrimeCommunityObjectActions.tsx`'s `actionClickHandler`** guards on `typeof props.downVoteButtonClickHandler === 'function'` instead of `props.actionClickHandler` (a copy-paste artifact) — the one test that exercises this path always supplies both props together in its fixture, so the wrong-guard bug is invisible to the suite. (3) **`PrimeCommunityBoardFilters.tsx`'s skill-dropdown visibility guard** (`!skills || skills.length === 0`) only correctly hides the dropdown for a truly `undefined` `skills` prop — for `''`, `,,,`, or whitespace-only skills it still renders an empty dropdown (confirmed by direct render: 2 dropdowns instead of 1 in all three cases). The three tests meant to catch this ("hides skills dropdown when...") are vacuous: this repo's Jest config sets `resetMocks: true`, which silently wipes the custom implementation given to `jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn(realImpl) }))` before every test (any `jest.fn(impl)` set inline at mock-factory time, rather than inside `beforeEach`, is reset to return `undefined`) — so the dropdown's label is always blank, and `screen.queryByText('Skills')` trivially returns null regardless of whether the dropdown actually rendered. A recurring minor pattern across containers: the search-count handler's falsy-results ("No" label) branch is untested in both `PrimeCommunityBoardList` and `PrimeCommunityPosts`. The final batch (Poll/Post/PostFilters/Posts/PostsContainer/Search) was the strongest of the area — `PrimeCommunityPoll`'s tricky percentage-rounding math (`getVotePercent`, incl. `.00`-trimming and 2-decimal truncation) and `PrimeCommunityPosts`'s 3-condition `isNewPostAllowed()` OR-gate are both exhaustively covered branch-by-branch; the one gap found there is `PrimeCommunityPoll`'s `pollSubmitCss` DOM-style mutation (fill-bar width/border), which is never asserted even though the parallel percentage-text computation is. Zero flakiness observed across all 29 files (synchronous `userEvent`/`fireEvent`, `wait`, or `act`; two files correctly use `jest.useFakeTimers()` for their debounce). Zero removable tests except the 3 vacuous BoardFilters assertions (flagged for rewrite, not deletion — they test something real, just incorrectly).

### Group summary (29 of 29 audited — AREA COMPLETE)

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [PrimeAlertDialog](#primealertdialog-community) | STRONG | 11 | 0 | 0 | show/hide, both action handlers (incl. handler-absent no-throw), light/dark theme derivation all covered; mount-once ref-guard and `classes` prop untested |
| [PrimeCommunityAddPost](#primecommunityaddpost) | EXEMPLARY | 4 | 0 | 0 | desktop/mobile save wiring, event-listener lifecycle (incl. no-fire-after-unmount), confirmation dialog all covered |
| [PrimeCommunityAddPostButton](#primecommunityaddpostbutton) | EXEMPLARY | 5 | 0 | 0 | label passthrough, save-handler guard (incl. null-prop no-throw), mobile-view forwarding all covered |
| [PrimeCommunityAddPostDialogTrigger](#primecommunityaddpostdialogtrigger) | STRONG | 9 | 0 | 0 | visible/hidden button modes, mobile-toggle state machine, save/close arg-dropping all covered; the `openDialog=true` hidden-button auto-click effect itself is untested |
| [PrimeCommunityLinkPreview](#primecommunitylinkpreview) | ADEQUATE | 11 | 0 | 0 | debounce timing + external/ALM-URL routing covered; **certification-link regex bug found**; 2 of 3 URL-classification branches, `copiedUrl`-true rendering, and several `setPreviewData` sub-branches untested |
| [PrimeCommunityMobileBackBanner](#primecommunitymobilebackbanner) | EXEMPLARY | 4 | 0 | 0 | click→history.back, i18n label + fallback all covered |
| [PrimeCommunityMobileScrollToTop](#primecommunitymobilescrolltotop) | EXEMPLARY | 1 | 0 | 0 | click→scrollTo(0,0); trivial, no-branch component |
| [PrimeCommunityObjectActions](#primecommunityobjectactions) | STRONG | 12 | 0 | 0 | type-based visibility, vote-icon toggling, RIGHT ANSWER badge all covered; **`actionClickHandler`'s wrong-prop guard bug found**, masked by the fixture always providing both props together |
| [PrimeCommunityObjectBody](#primecommunityobjectbody) | EXEMPLARY | 49 | 0 | 0 | description-by-type, view-more truncation math, link/poll integration, fullscreen, all 4 resource-type iframes, edge cases — near-total branch coverage |
| [PrimeCommunityObjectHeader](#primecommunityobjectheader) | EXEMPLARY | 31 | 0 | 0 | delete/report/edit for all 3 object types with confirmation flow, right-answer handler, unknown-type default branch, edge-case throws — near-total branch coverage |
| [PrimeCommunityObjectOptions](#primecommunityobjectoptions) | EXEMPLARY | 22 | 0 | 0 | every owner/poll/QUESTION-type visibility combination, click-outside, one-time user fetch — near-total branch coverage |
| [PrimeDropdown](#primedropdown) | EXEMPLARY | 6 | 0 | 0 | toggle open/close, option click + close, non-function-handler guard, click-outside-closes all covered |
| [PrimeCommunityAddPostDialog (no spec)](#primecommunityaddpostdialog-no-spec-file) | — (no spec) | 0 | — | — | 436-line post-composition form (question/poll type, file upload+progress, bad-word confirmation, update-mode hydration) — zero coverage |
| [PrimeCommunityBoard](#primecommunityboard) | EXEMPLARY | 26 | 0 | 0 | visibility/activity/skills/options/report/copy-URL/tooltip all covered |
| [PrimeCommunityBoardFilters](#primecommunityboardfilters) | ADEQUATE | 23 | 0 | 3 | comma-parsing/sort/i18n solid; **real bug found** — 3 "hides dropdown" tests are vacuous (`resetMocks` wipes their `jest.fn(impl)`) and miss that the skill dropdown wrongly renders for `''`/`,,,`/whitespace |
| [PrimeCommunityBoardList](#primecommunityboardlist) | STRONG | 18 | 0 | 0 | sort/skill/search/load-more wiring covered; falsy-results branch of search count untested |
| [PrimeCommunityBoardOptions](#primecommunityboardoptions) | EXEMPLARY | 9 | 0 | 0 | copy-URL construction, report, click-outside (incl. listener cleanup), i18n all covered |
| [PrimeCommunityBoardPage](#primecommunityboardpage) | STRONG | 4 | 0 | 0 | boardId derivation + item null/present gating both covered |
| [PrimeCommunityBoardsContainer](#primecommunityboardscontainer) | EXEMPLARY | 6 | 0 | 0 | null/list boards, hasMoreItems both states, load-more click, i18n all covered |
| [PrimeCommunityComment](#primecommunitycomment) | STRONG | 18 | 0 | 0 | vote toggling, reply/edit/delete flows all covered; downvote's upvote-clearing mirror branch + 3 no-op prop guards untested |
| [PrimeCommunityComments](#primecommunitycomments) | STRONG | 12 | 0 | 0 | filtering, right-answer state, load-more, i18n, error path all covered; the delete-comment wrapper is entirely unexercised |
| [PrimeCommunityReplies](#primecommunityreplies) | EXEMPLARY | 12 | 0 | 0 | filtering (incl. null items), load-more, both prop-guards (present/absent) for delete, update all covered |
| [PrimeCommunityReply](#primecommunityreply) | EXEMPLARY | 21 | 0 | 0 | vote toggling incl. both switch-directions, edit/cancel, both prop-guards (present/absent) for delete + update all covered |
| [PrimeCommunityObjectInput](#primecommunityobjectinput) | STRONG | 23 | 0 | 0 | char-limit/overflow-undo, send/cancel incl. bad-word confirmation, enable/disable callbacks, link-preview show/hide all covered; toolbar-config ternary and tooltip-placeholder effect entirely untested |
| [PrimeCommunityPoll](#primecommunitypoll) | EXEMPLARY | 22 | 0 | 0 | percentage math (rounding/truncation/`.00`-trim), pre-loaded-vs-fresh stats, guard-absent all covered; `pollSubmitCss`'s DOM style mutation untested |
| [PrimeCommunityPost](#primecommunitypost) | STRONG | 24 | 0 | 0 | vote toggling incl. both switch-directions, comments show/hide/add/delete, edit+confirmation, poll submit, layout all covered |
| [PrimeCommunityPostFilters](#primecommunitypostfilters) | EXEMPLARY | 6 | 0 | 0 | sort mapping, guard-absent, clearSortFilter reset/preserve all covered |
| [PrimeCommunityPosts](#primecommunityposts) | STRONG | 17 | 0 | 0 | `isNewPostAllowed()`'s 3 OR-conditions each independently covered; falsy-results "No" label branch untested |
| [PrimeCommunityPostsContainer](#primecommunitypostscontainer) | EXEMPLARY | 5 | 0 | 0 | null/list posts, hasMoreItems both states, load-more click all covered |
| [PrimeCommunitySearch](#primecommunitysearch) | EXEMPLARY | 10 | 0 | 0 | button/Enter/debounce search paths, debounce-reset-on-keystroke, empty-vs-short-vs-valid input all covered |

### Per-file detail

#### PrimeAlertDialog (Community) — STRONG
11 tests · flaky 0 · removable 0

_Covered:_ renders when `show=true`, renders nothing when `show=false`; sends `ALM_DISABLE_NAV_CONTROLS` on mount only when `show=true`; primary/secondary action click calls the handler **and** always sends `ALM_ENABLE_NAV_CONTROLS` — tested both with the handler provided and **explicitly absent** (guards `typeof props.onXAction === 'function'`); theme/colorScheme derived from `getALMConfig().themeData.name` via `getModalTheme`/`getModalColorScheme`, tested for light, dark, and absent `themeData` (passing `undefined` through).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showDialog.current` ref guard (prevents re-sending `ALM_DISABLE_NAV_CONTROLS`/re-clicking `showAlert` on rerender) | branch | FIXED — see `PrimeAlertDialog.gaps` spec: launch ref-guard and `classes`; 10/10 claims agree (`claims-community-alertdialog.json`) |
| `props.classes` truthy branch building the dialog's extra className | branch | FIXED — see `PrimeAlertDialog.gaps` spec: launch ref-guard and `classes`; 10/10 claims agree (`claims-community-alertdialog.json`) |

#### PrimeCommunityAddPost — EXEMPLARY
4 tests · flaky 0 · removable 0

_Covered:_ desktop button click calls `addPost(boardId, ...args)`; mobile button click calls the same; unmount removes the `ALM_SHOW_POST_CONFIRMATION` listener (dispatching the event post-unmount does not call the alert); the event handler calls `almConfirmationAlert` with the correct i18n strings and `props.reloadPosts`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityAddPostButton — EXEMPLARY
5 tests · flaky 0 · removable 0

_Covered:_ localized `buttonLabel` passed through; `saveHandler`'s `typeof savePostHandler === 'function'` guard, both with a real handler (call args verified) and `null` (no-throw); `inMobileView` forwarded true/false.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityAddPostDialogTrigger — STRONG
9 tests · flaky 0 · removable 0

_Covered:_ visible trigger button (with label) shown when `openDialog=false`; hidden trigger button shown instead when `openDialog=true`; `onClickHandler` calls `getUploadInfo`; mobile view disables the trigger button after click and re-enables it after both save and close; desktop view never disables it; `savePostHandler` drops the `event`/`close` args before forwarding to `props.savePostHandler`; `closeDialogHandler` invoked on dialog close.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `openDialog=true`'s `useEffect` (`showDialog.current` guard → auto-clicks the hidden `#hiddenActionButton` exactly once) | branch | FIXED — see `…DialogTrigger.gaps` spec: hidden-button auto-click once, absent-prop guards; 14/14 claims agree (`claims-community-addpostdialogtrigger.json`) |
| `closeDialogHandler`'s and `savePostHandler`'s `typeof ... === 'function'` guards when the prop is absent | branch | FIXED — see `…DialogTrigger.gaps` spec: hidden-button auto-click once, absent-prop guards; 14/14 claims agree (`claims-community-addpostdialogtrigger.json`) |

#### PrimeCommunityLinkPreview — STRONG
11 tests · flaky 0 · removable 0

_Covered:_ container shown/hidden by `showLinkPreview` (incl. toggling via rerender); no API call when `currentInput` is empty or has no linkified URLs; iframely API called for an external URL; the ALM-internal `app/learner` URL routes to the `/learningObjects/:loId` endpoint instead; debounce fires at exactly 1000ms, not before; rapid input changes are debounced to only the final value; a successful response with a thumbnail renders the title text; a rejected API call doesn't crash.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| certification-link id extraction: `` const regex = '/certificationId=(d+)/' `` | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| the "AEM training links" branch (`url.indexOf(getALMConfig().trainingOverviewPath) !== -1`) | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| `props.viewMode && currentInput.indexOf('href="') > -1` (extracting the URL from an `href="..."` attribute string, used when rendering already-posted HTML content) | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| `copiedUrl===true` rendered output (the ALM-internal/certification preview's own JSX branch — thumbnail + title + `alm.community.post.thumbnail.description.${postLoType}`) | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| `setPreviewData`'s `lo.imageUrl` truthy branch (sets `backgroundImage` from the LO's own image) vs. the falsy theme-color-fallback branch | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| empty/falsy `description` fallback (`GetTranslation('alm.no.description.available', true)`) in the sharedUrl branch | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |
| `postPreviewUrl !== '' && url === postPreviewUrl` de-dup early-return | branch | FIXED — see `…LinkPreview.gaps` spec: six rows closed; 25 claims (`claims-community-linkpreview.json`, 2 deliberate survivors). **CONFIRMED production bug (`it.skip checkPreview_certificationUrl_requestsCertificationLearningObject`):** the certification-URL regex is the string `'/certificationId=(d+)/'` (literal slashes, no `\d`), so `url.match` returns null and `match![1]` throws a TypeError. **Suspected 2nd bug (`it.skip checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint`):** `firstLink.href.indexOf('app/learner')` is truthy for `-1`, so any URL on the ALM host without `app/learner` is treated as a learning-object link and requests `/learningObjects/:learningmanager.adobe.com` |

#### PrimeCommunityMobileBackBanner — EXEMPLARY
4 tests · flaky 0 · removable 0

_Covered:_ click calls `window.history.back`; i18n label rendered; non-English locale translation; missing-translation falls back to the default message.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityMobileScrollToTop — EXEMPLARY
1 test · flaky 0 · removable 0

_Covered:_ click calls `window.scrollTo(0, 0)`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | trivial component, no branches to protect |

#### PrimeCommunityObjectActions — STRONG
12 tests · flaky 0 · removable 0

_Covered:_ view button click; upvote/downvote click; reply (comment-type-only) button shown + click, hidden for non-comment types; view button hidden for reply type; filled-vs-unfilled vote icons by `myUpVoteStatus`/`myDownVoteStatus` (both toggle directions via rerender); RIGHT ANSWER badge shown/hidden by `object.id===answerCommentId`, hidden when `object` is absent, translated for non-English locale.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `actionClickHandler`'s guard checks `typeof props.downVoteButtonClickHandler === 'function'` instead of `props.actionClickHandler` | branch | FIXED — see `…ObjectActions.guards` spec; 5 claims (`claims-community-objectactions.json`, 1 deliberate survivor = the corrected guard). **CONFIRMED production bug (2 `it.skip`: `actionClick_onlyActionHandlerProvided_callsActionHandler`, `actionClick_onlyDownVoteHandlerProvided_doesNotThrow`):** `actionClickHandler` guards on `props.downVoteButtonClickHandler` (copy-pasted wrong prop) — with only `actionClickHandler` supplied the call is silently dropped; with only `downVoteButtonClickHandler` supplied it throws |

#### PrimeCommunityObjectBody — EXEMPLARY
49 tests · flaky 0 · removable 0

_Covered:_ description source by type (POST/COMMENT/REPLY/BOARD); CSS class by type/QUESTION; question icon shown/hidden; link-formatting (`target="_blank"`, `rel="noopener noreferrer"`, no links when none present); view-more threshold (450 chars) shown/hidden, initial truncation, expand-on-click, hides once fully expanded, re-syncs on `description` prop change; link-preview integration shown for non-BOARD / hidden for BOARD, with `viewMode`/`showLinkPreview` passed correctly; poll integration shown only for POLL-type non-BOARD posts, `submitPoll` wiring; image resource (src + lazy loading); fullscreen toggle (`requestFullscreen`/`exitFullscreen`, body-overflow set/restored, `fullscreenchange` listener removed on unmount); video/audio/document iframe attributes and `src` construction; BOARD type suppresses link-preview/poll/media entirely; edge cases (null/undefined object throws, no `resource`, unrecognized `contentType`, description >10000 chars, whitespace-only description); i18n for "View more".

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | essentially every meaningful branch is protected; no removable tests |

#### PrimeCommunityObjectHeader — EXEMPLARY
31 tests · flaky 0 · removable 0

_Covered:_ avatar/name/date rendering (incl. missing `avatarUrl`, locale-driven date formatting); options-menu toggle (open/close); delete flow for POST/COMMENT/REPLY — each shows the correctly-worded confirmation, calls the right server function, and (for comment/reply) calls `deleteObjectHandler`; no API call before confirmation; delete-error propagation; report-abuse flow for all 3 types, no-API-before-confirmation, error propagation; edit flow for all 3 types (POST opens the update dialog, COMMENT/REPLY call `updateObjectHandler` directly), dialog close, save-then-close; `updateRightAnswerHandler` provided/absent (no-throw); edge cases (`object` null/undefined throws, missing `createdBy` throws, unknown `type` logs "object type is missing" via the switch's default branch).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | essentially every meaningful branch is protected; no removable tests |

#### PrimeCommunityObjectOptions — EXEMPLARY
22 tests · flaky 0 · removable 0

_Covered:_ Report option always rendered (owner and non-owner) + click; Edit option shown only for the owner with no poll vote submitted, hidden for non-owners and for a submitted poll vote (but shown again for an *empty* `myPoll` object), + click; Delete option shown only for the owner (regardless of poll-vote state) + click; poll Mark/Unmark options shown only when owner + `parentPost.postingType===QUESTION` + `object.id===answerCommentId` (each of the 3 conditions individually falsified and shown to hide the options) + both clicks with the correct boolean arg; the separator shown when either Edit or the poll options are visible, hidden when neither is; click-outside calls `toggleOptions`, click-inside does not; `getALMUser` called once on mount, not again on rerender.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | essentially every meaningful branch is protected; no removable tests |

#### PrimeDropdown — EXEMPLARY
6 tests · flaky 0 · removable 0

_Covered:_ label + selected option shown, option list hidden initially; toggle opens/closes on repeated clicks; all options rendered when open; `optionClickHandler` called with the option text + closes the dropdown; `typeof props.optionClickHandler === 'function'` guard — when absent, clicking an option doesn't throw and doesn't close the dropdown; clicking outside the dropdown closes it.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityAddPostDialog (no spec file)
0 tests · flaky — · removable —

_Covered:_ nothing. `PrimeCommunityAddPostDialog.tsx` (436 lines) is the actual post-composition form rendered by `PrimeCommunityAddPostDialogTrigger` — it owns posting-type selection (including QUESTION/POLL sub-modes with dynamic poll-option fields), file upload with progress tracking, a bad-word-detection confirmation flow (`getAlmConfirmationBadwordParams`), a 4000-char comment limit, and update-mode hydration from an existing post (including re-parsing `otherData` back into poll options) — but has no dedicated spec anywhere in the repo; the Trigger's own spec mocks it away entirely.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| entire component | note | NO SPEC EXISTS | none of the posting-type switching, file-upload progress/cancel flow, bad-word confirmation, character-limit enforcement, or update-mode hydration logic is exercised anywhere |

#### PrimeCommunityBoard — EXEMPLARY
26 tests · flaky 0 · removable 0

_Covered:_ board name span + navigation on click + a11y (role=button, tabIndex=0); options toggle open/close on repeated click, report/copy-url buttons rendered when open; report → confirmation alert with exact args, confirmation callback → `reportBoard(board.id)`; copy-URL → success alert; visibility PUBLIC/PRIVATE/RESTRICTED (icon + title text, all 3); activityLevel HIGH/NORMAL/LOW + unrecognised-value fallback to LOW (all 4); showBorder true/false; post/view/user counts incl. zero; creation date formatting + creator name incl. empty-name→"Anonymous" fallback; skills join (multi with comma, single without comma, absent→section hidden); tooltip show-on-touch, hide-on-outside-click, content text.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `useBoardOptions().reportBoard` internals | note | CANNOT-DETERMINE | hook fully mocked; its own branch map belongs to the hooks/community area (pending) |
| `getTooltipElement()` returning null (`element?.setAttribute`) | branch | FIXED — see `…Board.tooltip` spec: null-guard on the tooltip element; 9/9 claims agree (`claims-community-board-tooltip.json`). The CANNOT-DETERMINE `reportBoard` row stays with the hooks area |

#### PrimeCommunityBoardFilters — ADEQUATE
23 tests · flaky 0 · removable 3

_Covered:_ comma-splitting incl. empty-entry filtering and special characters; skill-click / sort-click handlers incl. missing-handler no-throw guards; independent skill vs. sort routing; `firstRun` guard (skills prop changes post-mount are ignored); i18n for sort label + defaultMessage fallback.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showSkillFilter` hide-condition (`!skills \|\| skills.length === 0`) for `''` / `,,,` / whitespace-only `skills` | branch | FIXED — see `…BoardFilters.skillVisibility` spec (plain-function `GetTranslation` mock so `resetMocks` cannot defang it; asserts dropdown count and labels); 15 claims (`claims-community-boardfilters.json`, 1 deliberate survivor). **CONFIRMED production bug + CONFIRMED cause of the 3 vacuous assertions:** `''.split(',')` is `['']`, so `skills.length === 0` never fires — `''`, `',,,'` and whitespace-only values all render an empty skill dropdown (two dropdowns instead of one). The `''` and `,,,` cases are `it.skip`; the whitespace case is also skipped but whether the component should trim is ambiguous. Removing `skills.length === 0` is an equivalent mutant (it can never be true after `split`) |
| "hides skills dropdown when skills prop is empty string" | test | FIXED — see `…BoardFilters.skillVisibility` spec (plain-function `GetTranslation` mock so `resetMocks` cannot defang it; asserts dropdown count and labels); 15 claims (`claims-community-boardfilters.json`, 1 deliberate survivor). **CONFIRMED production bug + CONFIRMED cause of the 3 vacuous assertions:** `''.split(',')` is `['']`, so `skills.length === 0` never fires — `''`, `',,,'` and whitespace-only values all render an empty skill dropdown (two dropdowns instead of one). The `''` and `,,,` cases are `it.skip`; the whitespace case is also skipped but whether the component should trim is ambiguous. Removing `skills.length === 0` is an equivalent mutant (it can never be true after `split`) |
| "hides skills dropdown when skills contains only commas" | test | FIXED — deleted (production bug) | the strong assertion fails on real code (an empty skills dropdown IS rendered for `,,,`), so the vacuous test was removed; the correct assertions remain as `it.skip` in `PrimeCommunityBoardFilters.skillVisibility.spec.tsx`. Fix the `skills` guard, then unskip |
| "hides skills dropdown when skills contains only whitespace entries" | test | FIXED — see `…BoardFilters.skillVisibility` spec (plain-function `GetTranslation` mock so `resetMocks` cannot defang it; asserts dropdown count and labels); 15 claims (`claims-community-boardfilters.json`, 1 deliberate survivor). **CONFIRMED production bug + CONFIRMED cause of the 3 vacuous assertions:** `''.split(',')` is `['']`, so `skills.length === 0` never fires — `''`, `',,,'` and whitespace-only values all render an empty skill dropdown (two dropdowns instead of one). The `''` and `,,,` cases are `it.skip`; the whitespace case is also skipped but whether the component should trim is ambiguous. Removing `skills.length === 0` is an equivalent mutant (it can never be true after `split`) |
| GetTranslation mock pattern (`jest.mock(..., () => ({ Fn: jest.fn(realImpl) }))` with no `beforeEach` re-application) | note | TEST-INFRA GOTCHA | this repo's `jest.config.js` sets `resetMocks: true`; any module mock in this codebase that inlines its implementation this way (instead of setting it via `mockFn.mockReturnValue(...)`/`mockImplementation(...)` inside `beforeEach`) silently degrades to returning `undefined` on every call, in every test of the file — worth grep-checking other spec files for the same pattern during future batches, though not verified beyond this file this session |

Suggested rewrite (Jest + RTL):
```tsx
// before (vacuous — passes regardless of showSkillFilter):
it('hides skills dropdown when skills prop is empty string', () => {
  renderComponent({ skills: '' });
  expect(screen.queryByText('Skills')).toBeNull();
});

// after — assert on dropdown count (mock-independent) and fix the underlying
// GetTranslation mock so label assertions become meaningful too:
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
beforeEach(() => {
  (GetTranslation as jest.Mock).mockImplementation((key: string) =>
    key === 'alm.community.board.skills' ? 'Skills' : key
  );
});

it('hides skills dropdown when skills prop is empty string', () => {
  renderComponent({ skills: '' });
  expect(screen.getAllByTestId('prime-dropdown')).toHaveLength(1); // sort dropdown only
  expect(screen.queryByText('Skills')).toBeNull();
});
```

#### PrimeCommunityBoardList — STRONG
18 tests · flaky 0 · removable 0

_Covered:_ filters/search/mobile children rendered; boards passed through to container; "No boards found" empty state; sort-change and skill-change both call `fetchBoards` with correct args (incl. cross-retention of the other filter) and show the loader mid-fetch; load-more click + hasMoreItems true/false passthrough; search mode shows result count/query/Clear and hides the boards container, renders posts when present; Clear and the search component's own `resetSearchHandler` both re-fetch with the previously-selected skill retained; URL query-param skill passed to `useBoards`, defaulting to `''` when query params are `null`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `searchCountHandler`'s falsy-`results` branch (`formatMessage({id: 'alm.community.search.no.label', defaultMessage: 'No'})`) | branch | FIXED — see `…BoardList.searchStatus` spec: the "No" label and loader-during-search; 12/12 claims agree (`claims-community-boardlist-searchstatus.json`) |
| loader visibility *during* search (`isSearchMode && showLoader` state) | branch | FIXED — see `…BoardList.searchStatus` spec: the "No" label and loader-during-search; 12/12 claims agree (`claims-community-boardlist-searchstatus.json`) |

#### PrimeCommunityBoardOptions — EXEMPLARY
9 tests · flaky 0 · removable 0

_Covered:_ Copy URL/Report options rendered; Copy URL constructs the exact protocol+host+port+path+boardId URL and writes to clipboard, calls `props.copyBoardUrlHandler` when provided and still writes when it's absent; Report calls `props.reportBoardHandler`; click-outside calls `boardOptionsHandler`, click-inside does not, listener removed on unmount (via `removeEventListener` spy); i18n for both labels + defaultMessage fallback.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected (commented-out favourite/delete code is dead, not live); no removable tests |

#### PrimeCommunityBoardPage — STRONG
4 tests · flaky 0 · removable 0

_Covered:_ `boardId` derived from `getALMConfig().communityBoardDetailsPath` via `getPathParams`/`customEncode` and passed to `useBoard`; board + posts rendered with correct data when `item` exists; both hidden when `item` is null; mobile banners always rendered regardless of `item` state.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `useBoard` internals | note | CANNOT-DETERMINE | hook fully mocked; its own branch map belongs to the hooks/community area (pending) |

#### PrimeCommunityBoardsContainer — EXEMPLARY
6 tests · flaky 0 · removable 0

_Covered:_ renders all boards with `showBorder=true`; renders nothing when `boards` is `null`; "Load more" shown/hidden by `hasMoreItems`; click calls `loadMoreBoards`; i18n translation + defaultMessage fallback.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityComment — STRONG
18 tests · flaky 0 · removable 0

_Covered:_ up/downvote toggle in both directions with count +/-1 (incl. clearing an active downvote when upvoting); reply-input show + save (addReply, replyCount+1, fetchReplies, section shown); view-replies toggle (label swap, fetchReplies on open) + auto-hide when replyCount reaches 0 (via delete) + suppressed when replyCount is already 0; edit-comment show/save (updateComment call, text updates, exits edit mode)/cancel (restores original text); delete-comment click.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `downVoteButtonClickHandler`'s mirror guard (`if (!myDownVoteStatus && myUpVoteStatus) setMyUpVoteStatus(false)`) | branch | FIXED — see `…Comment.gaps` spec: downvote clears upvote and 3 absent-prop guards; 15/15 claims agree (`claims-community-comment.json`) |
| `updateComment`'s `typeof setComment === 'function'` guard, `deleteCommentHandler`'s and `updateRightAnswerHandler`'s own `typeof ... === 'function'` guards | branch | FIXED — see `…Comment.gaps` spec: downvote clears upvote and 3 absent-prop guards; 15/15 claims agree (`claims-community-comment.json`) |

#### PrimeCommunityComments — STRONG
12 tests · flaky 0 · removable 0

_Covered:_ filters comments by `parent.id===postId`; "Show more comments" shown/hidden by `hasMoreItems` + click calls `loadMoreComments`; `answerCommentId` derived from the `isCorrectAnswer` item on mount (incl. none-correct → stays empty); `markCommentAsRightAnswer` success updates `answerCommentId` (and clears the previous answer), rejection is caught and logged; `patchComment` called via `updateComment`; i18n + defaultMessage fallback.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `deleteCommentHandler` wrapper (`typeof props.deleteCommentHandler === 'function'` guard calling through) | branch | FIXED — see `…Comments.gaps` spec: the delete wrapper; 4/4 claims agree (`claims-community-comments.json`) |

#### PrimeCommunityReplies — EXEMPLARY
12 tests · flaky 0 · removable 0

_Covered:_ filters replies by `parent.id===commentId`, incl. `items` being `null`; "Show more replies" shown/hidden by `hasMoreItems` + click calls `loadMoreReplies`; `deleteReplyHandler`'s `typeof ... === 'function'` guard tested **both** with a real handler and explicitly absent (no-throw); `patchReply` called via `updateReply` with the reply id + new value.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityReply — EXEMPLARY
21 tests · flaky 0 · removable 0

_Covered:_ initial vote-state derivation (UPVOTE/DOWNVOTE/absent, all 3); up/downvote toggle in both directions incl. **both** switch-directions (up→down and down→up, each clearing + decrementing the opposite count); edit show/save (`updateReply(id, value)` call, text updates, exits edit) tested **both** with the prop present and explicitly absent (stays in edit mode, no call); cancel restores header without saving; delete click tested both with the handler present and absent (no-throw).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected — notably more complete than its `PrimeCommunityComment` sibling (which misses the symmetric downvote-clears-upvote case); no removable tests |

#### PrimeCommunityObjectInput — STRONG
23 tests · flaky 0 · removable 0

_Covered:_ placeholder/defaultValue/characterLimit(custom+default); Send/Cancel button presence gated by handler props; character countdown incl. HTML-stripping for accurate counts; overflow → quill `history.undo()` + state left unchanged; send blocked when editor empty (`characterCount<=0`); successful send clears editor/counter/link-preview via `exitActions`; `BAD_WORD_FOUND` error shows the confirmation alert with exact params, unrelated errors don't; cancel mirrors the same reset + calls `secondaryActionHandler` with current text; `enablePrimaryAction`/`disablePrimaryAction` callbacks for non-empty vs. whitespace-only input; link-preview hidden initially for empty `defaultValue`, shown on first input, shown on mount for a non-empty `defaultValue`; lazy-loaded (`React.lazy`) export resolves and renders.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `toolbarOptions` ternary (`props.concisedToolbarOptions` true vs. false — two different Quill toolbar configs) and the paired `.ql-tooltip { position: absolute vs fixed }` style | branch | FIXED — stale row | already covered by `PrimeCommunityObjectInput.gaps.spec.tsx` (concise vs full toolbar + absolute vs fixed tooltip); 3/3 mutations killed (`claims-community-objectinput-toolbar-verify.json`) |
| `processInput`'s `else if (userInputText === emptyString)` branch (hiding the link preview when the user manually clears the input back to empty, as opposed to via `exitActions` after send/cancel) | branch | FIXED — see `…ObjectInput.gaps` spec: toolbar and tooltip position, `processInput` empty branch, tooltip-placeholder listener incl. cleanup; 21/21 claims agree (`claims-community-objectinput.json`) |
| tooltip-placeholder click-listener effect (`handleTooltipClick` rewriting the Quill link-tooltip's placeholder) | branch | FIXED — see `…ObjectInput.gaps` spec: toolbar and tooltip position, `processInput` empty branch, tooltip-placeholder listener incl. cleanup; 21/21 claims agree (`claims-community-objectinput.json`) |

#### PrimeCommunityPoll — EXEMPLARY
22 tests · flaky 0 · removable 0

_Covered:_ one radio per option, all enabled pre-vote; submit button hidden until an option is selected, remains visible when switching options; `submitPoll(index)` called with the correct 1-based index for multiple options, guarded by `typeof props.submitPoll === 'function'` (tested both present and absent); post-submission hides the submit button, shows "submitted" message, disables all radios; `updatePostStats`'s both branches — fresh stats (`pollStats.length===0` → initialize to 1) and existing stats (increment, incl. the `isNaN` sub-branch for an option with no prior votes in a sparse loaded array); pre-voted-on-mount state (`myPoll.optionId`) disabling radios and showing the submitted message via `postSubmitActions`; `getVotePercent`'s full math — 2-decimal truncation (not rounding, 1/7→14.28% not 14.29%), `.00` trimming to a bare integer (50% not 50.00%), and zero-vote options correctly omitted from stats display.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `pollSubmitCss`'s direct DOM mutation (`selectedElement.style.borderBottom` / `.style.width` on the `#{postId}-fill-{i}` bar element) | branch | FIXED — see `…Poll.fillBars` spec: `pollSubmitCss`; 15 claims (`claims-community-poll.json`, 1 deliberate survivor). **Suspected production bug (`it.skip fillBars_pollAlreadyVotedOnLoad_sizesBarsFromLoadedStats`):** for an already-voted poll on load (`myPoll` set) the bars are never sized — the `[alreadyVoted]` effect runs once on mount before `pollStats` is populated and never re-runs |

#### PrimeCommunityPost — STRONG
24 tests · flaky 0 · removable 0

_Covered:_ initial vote-state derivation (all 3); up/downvote toggle in both directions incl. **both** switch-directions (this component, unlike its `PrimeCommunityComment` sibling, tests the downvote-clears-upvote mirror case too); comments show/hide/no-show-at-zero, `fetchComments` call; add-comment (call args, count+1, section shown, shown-even-if-previously-hidden); delete-comment (decrement, hide-at-zero); post edit → `patchPost` with exact args + confirmation dialog with exact message args; poll submission → `submitPollVote(postId, optionId)`; border-vs-no-border layout (wrapper class + `hr` presence, both directions).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showConfirmationDialog`'s success callback (`() => setPostText(input)`, updating `postDescription`) | branch | FIXED — see `…Post.description` spec: description updates only after confirmation; 13/13 claims agree (`claims-community-post.json`) |

#### PrimeCommunityPostFilters — EXEMPLARY
6 tests · flaky 0 · removable 0

_Covered:_ defaults to "Date Created" with both options listed; click maps to the correct sort value and updates the selected option (both options, incl. switching back); `typeof props.sortFilterChangeHandler === 'function'` guard tested with the prop absent (still updates local state, doesn't throw); `clearSortFilter` prop resets the selection on `true` and preserves it when it stays `false` across a rerender.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrimeCommunityPosts — STRONG
17 tests · flaky 0 · removable 0

_Covered:_ empty vs. populated posts (container/filters shown or hidden, "No post found"); `isNewPostAllowed()`'s all 3 OR-conditions independently exercised (`PUBLIC` visibility, `postingAllowed`, moderator-membership) plus the all-false case; mount effect calling `getALMUser` + `fetchBoardModerators(boardId)`; loader shown/hidden across add-post reload, sort-filter apply, and search start/finish; search result count + query display, Clear button; sort filter builds the comma-joined post-id list and resets `clearSortFilter`; reset-search hides status, sets `clearSortFilter`, and re-fetches with default args.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `searchCountHandler`'s falsy-`results` branch (`formatMessage({id: 'alm.community.search.no.label', defaultMessage: 'No'})`) | branch | FIXED — see `…Posts.searchStatus` spec: the same two rows; 12/12 claims agree (`claims-community-posts-searchstatus.json`) |
| loader visibility *during* search (`isSearchMode && showLoader`) | branch | FIXED — see `…Posts.searchStatus` spec: the same two rows; 12/12 claims agree (`claims-community-posts-searchstatus.json`) |

#### PrimeCommunityPostsContainer — EXEMPLARY
5 tests · flaky 0 · removable 0

_Covered:_ renders one `PrimeCommunityPost` per item; renders nothing when `posts` is `null`; "Load more" shown/hidden by `hasMoreItems`; click calls `loadMorePosts`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests (i18n defaultMessage-fallback isn't separately tested here, unlike its `BoardsContainer` sibling, but the component is trivial enough that this doesn't matter) |

#### PrimeCommunitySearch — EXEMPLARY
10 tests · flaky 0 · removable 0

_Covered:_ button-click search (call args, loader shown-then-hidden in order, results delivered), incl. an empty-string query; Enter-key triggers the full search flow and clears the input; debounced keyUp fires at exactly 1500ms for ≥3 non-whitespace characters, does **not** fire for <3, and resets the debounce timer on each keystroke so rapid typing produces exactly one search (with the final value); empty-input keyUp calls `resetSearchHandler`, non-empty content does not.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected, including the debounce-reset and empty/short/valid three-way input split; no removable tests |

## almLib/components/CustomPages

**8/8 spec files audited (AREA COMPLETE) · ~50% protected-branch (estimate) · Verdict: EXEMPLARY→STRONG on the 8 spec'd components, but the area as a whole is WEAK because 6 of its 13 production components have no spec at all.** Zero flakiness across all 8 files (synchronous `fireEvent`/`userEvent`, no timers). Zero removable tests among the 8 spec'd files, but `widgetRegistry.spec.ts` itself is a near-vacuous single-test file. The pattern here differs from most other areas: it isn't that individual test *files* are weak — `ALMCategoryCard`, `ALMIframeWidget`, and `ALMStripWidgetHeader` are all essentially fully covered, and `ALMCategoryWidget`/`ALMCoursePathWidget`/`ALMCustomPage` are STRONG with only narrow, real gaps (the `element.learningObject`-wrapped recommendation-item branch, the `onMetaReceived`/`hideList` props, the `sendCustomPageSkipLinks` call, the `loadMore` pagination callback itself). The real risk is structural: **`widgetRegistry.ts` registers 11 widget-type mappings but its spec verifies only 1 (`BOOKMARKS`)**, leaving 10 mappings and the "unsupported type" fallback branch free to silently break, and **6 production components have no spec anywhere in the repo** — most consequentially `ALMCustomWidgetRenderer.tsx` (the widget-dispatch mechanism every single custom-page widget routes through, with its own 3-branch error-handling chain), `ALMHtmlWidget.tsx` (renders arbitrary per-widget HTML through `DOMPurify.sanitize` — a security-relevant sanitization boundary), `ALMLayout.tsx` (the recursive row/column layout renderer used by every custom page), and `ALMRecommendationsWidget.tsx` + `recommendations.helper.ts` (492 combined lines implementing two entirely separate recommendation-rendering modes — AOI strips vs. legacy CPENEW/PRL-filtered strips — each with its own pagination and API-response-filtering logic).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMCategoryCard](#almcategorycard) | EXEMPLARY | 10 | 0 | 0 | image-header 3-way branch, description visibility, navigation (catalog/custom-page/disabled) all covered |
| [ALMCategoryWidget](#almcategorywidget) | STRONG | 16 | 0 | 0 | content/nav-icons/inspect-mode/card-attribute branches covered; translation-fallback derivation and the itemsPerPage-calculation effect untested |
| [ALMCoursePathWidget](#almcoursepathwidget) | STRONG | 38 | 0 | 0 | card callback surface (bookmark/enroll/name-click by loType) closed; 32 claims agree |
| [ALMCustomPage](#almcustompage) | STRONG | 25 | 0 | 0 | `loadMore`, skip-links call and guards, `desktop || []` fallback closed; 20 claims agree |
| [ALMIframeWidget](#almiframewidget) | EXEMPLARY | 13 | 0 | 0 | logged-in/guest URL params, invalid-URL error handling, layout, inspect-mode (all 3 combos), hover all covered |
| [ALMStripWidgetHeader](#almstripwidgetheader) | EXEMPLARY | 15 | 0 | 0 | null-heading guard, nav-icon visibility/disabled/click (incl. disabled-blocks-click), aria-labels all covered |
| [ALMWidgetEmptyState](#almwidgetemptystate) | STRONG | 3 | 0 | 0 | full-props render+click, description-omitted covered; the two "only one of actionLabel/onAction provided" combinations aren't individually tested |
| [widgetRegistry](#widgetregistry) | STRONG | 18 | 0 | 0 | all 12 mappings, unsupported-type fallback, overwrite, singleton; 32 claims agree (was 1 test, WEAK) |
| [ALMCustomWidgetRenderer](#almcustomwidgetrenderer) | STRONG | 10 | 0 | — | new spec; 21 claims agree |
| [ALMHtmlWidget](#almhtmlwidget) | STRONG | 15 | 0 | — | new spec with REAL DOMPurify; 26 claims agree |
| [ALMLayout](#almlayout) | STRONG | 9 | 0 | — | new spec; 27 claims agree |
| [ALMPageNotFound (no spec)](#almpagenotfound-no-spec-file) | — (no spec) | 0 | — | — | 3-way page-name derivation + conditional nav link — zero coverage |
| [ALMRecommendationsWidget + helper](#almrecommendationswidget) | STRONG | 64 (+2 skipped) | 0 | — | new specs; 131 claims agree; 2 real production bugs (module-level page-size state leak, empty-array `[0].name` crash) |
| [ALMWidgetInspectMode (no spec)](#almwidgetinspectmode-no-spec-file) | — (no spec) | 0 | — | — | dev-only inspect overlay, 10-entry widget-type-name map — zero coverage, low business risk |
| [ALMNoAccessContainer / ALMWidgetLoader (no spec)](#trivial-no-spec-files) | — (no spec) | 0 | — | — | trivial static markup, no branches — no spec, but not a meaningful gap |

### Per-file detail

#### ALMCategoryCard — EXEMPLARY
10 tests · flaky 0 · removable 0

_Covered:_ anchor rendering with title/description from the hook; hook called with `{item, source, hideImage}`; image header's 3-way branch (imageUrl present+shown → `role="img"` + background-image + color; `hideImage=true` → height-only, no role/background; empty `imageUrl` → background-color kept, no background-image/role); description shown/hidden by `hideDescription`; navigation dispatch (no-`pageId` → `navigateToCatalog`; `pageId` present → `navigateToCustomPage`, each asserting the other wasn't called) and `disableLinks` blocking both + setting `tabIndex=-1`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### ALMCategoryWidget — STRONG
16 tests · flaky 0 · removable 0

_Covered:_ content rendering (items-present / loading+empty / no-access+empty, mutually exclusive); nav-icons shown/hidden by `items.length` vs. `itemsPerPage`; inspect-mode overlay (all 3 combinations of `isInspectMode`×`isHovered`); card attributes (`hideImage`/`hideDescription` both directions from `showImage`/`showDescription`, `disableLinks` passthrough); the `fetchMore`-on-mount side effect's both branches (`items.length < itemsPerPage*2` true/false).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `heading`/`widgetDescription`'s `GetTranslation(...) || FIXED | 'heading and description fallback chain' describe (translation missing → attribute; translation wins; both missing → ''; keys from widget id); mutations validated killed (`claims-custompages-categorywidget.json`) | ''` fallback chain | branch | UNCOVERED | the mock always returns a truthy translation; no test verifies the fallback to `widget.attributes.title`/`.description` when the translation is absent |
| the `widgetContainerWidth`-driven `itemsPerPage` calculation `useEffect` (`noCardsWithGap`/`cardWithoutGap` math → `updateItemsPerPage`) | branch | FIXED | 'itemsPerPage from widgetContainerWidth' (800→2, 1000→3, 906→3 via the partial-card term, 616→2, 0/undefined→0, rerender recompute); 8/8 killable mutations killed. The outer `? :` zero-guard is a documented EQUIVALENT mutant (the two inner guards also yield 0) |

#### ALMCoursePathWidget — STRONG
22 tests · flaky 0 · removable 0

_Covered:_ content rendering's full 5-way branch (items-present / loading+empty / no-access+empty / loader-before-first-fetch / loader-during-post-reset-refetch); BOOKMARKS-type empty state + its action button navigating to the catalog; nav-icons shown/hidden; feedback wrapper shown/hidden by `shouldLaunchFeedback`; inspect-mode overlay (all 3 combinations); `disableLinks` passthrough to cards (both values); the `fetchMore`-on-mount effect's both branches.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `isPrimeLearningObject(element.learningObject) ? element.learningObject : element` branch in `rowTemplate` | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |
| `onMetaReceived` effect (`if (onMetaReceived && meta) onMetaReceived(meta)`) | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |
| `hideList` inline style (`display: hideList ? 'none' : ''`) | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |
| `recoReason`/`recoReasonModel` passthrough (`element?.reason`/`element?.reasonModel`) | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |
| `handleLoNameClick`'s `training.loType===JOBAID` branch (`openJobAid`) vs. default (`handleLinkCLick`) | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |
| `handleAddBookmark`/`handleRemoveBookmark`/`handleLoEnrollment` (each guards `prop && await prop(...)`) | branch | FIXED — see `ALMCoursePathWidgetCardCallbacks.spec.tsx` (16 tests) | card stub now captures/invokes its props; 32/32 claims agree (`claims-custompages-coursepath.json`) |

#### ALMCustomPage — STRONG
17 tests · flaky 0 · removable 0

_Covered:_ empty-layout returns `null`; `BATCH_SIZE`(4)-row slicing into `visibleRows`; loader shown/hidden by whether more rows remain beyond the batch; inspect-mode toggle shown/hidden by `disableLinks`, initial "Off" state, toggling on and off via the switch; mount effects (`setIsCustomPage(true)`/`(false)` on mount/unmount, `setupALMConfigEventListener`/`setupHTMLWidgetNavigationListener` called with `pageConfig.widgets`, both cleanups run on unmount, page-title `SendMessageToParent` call); keyboard shortcut (Alt+1-4 fires `KEYBOARD_SHORTCUTS`, non-Alt doesn't, Alt+key-outside-1-4-range doesn't).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `loadMore` callback itself (the infinite-scroll pagination that appends the next `BATCH_SIZE` rows to `visibleRows`) | branch | FIXED — see `ALMCustomPageLoadMore.spec.tsx` (8 tests) | 20/20 claims agree (`claims-custompages-page.json`) |
| `almObject.sendCustomPageSkipLinks(visibleRows, pageConfig)` call | branch | FIXED — see `ALMCustomPageLoadMore.spec.tsx` (8 tests) | 20/20 claims agree (`claims-custompages-page.json`) |
| `almObject &&`/`almObject.sendCustomPageSkipLinks &&` guards when either is falsy | branch | FIXED — see `ALMCustomPageLoadMore.spec.tsx` (8 tests) | 20/20 claims agree (`claims-custompages-page.json`) |
| `pageConfig.desktop || []` fallback (undefined `desktop`) | branch | FIXED — see `ALMCustomPageLoadMore.spec.tsx` (8 tests) | 20/20 claims agree (`claims-custompages-page.json`) |

#### ALMIframeWidget — EXEMPLARY
13 tests · flaky 0 · removable 0

_Covered:_ iframe `src` URL construction — logged-in appends `userId`/`authToken`/`accountId`/`locale`, guest omits `userId`/`authToken` but keeps the rest, existing query params are preserved, empty `url` → empty `src`, an invalid URL is caught and logged (`console.error`) with an empty `src` fallback; layout (`section` id, height style present/absent); inspect-mode overlay (all 3 combinations); hover (`mouseEnter`/`mouseLeave` both call `changeHoverState`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `user.id \|\| FIXED | `loggedInButIdsAndTokenMissing_appendsEmptyStringsNotUndefinedText` (also covers the `authToken` fallback); 4/4 mutations (drop each `|| ''`) killed | ''` / `config.locale \|\| ''` fallbacks | branch | UNCOVERED (low severity) | every fixture supplies non-empty values for all three; the empty-string fallback terms are never exercised |

#### ALMStripWidgetHeader — EXEMPLARY
15 tests · flaky 0 · removable 0

_Covered:_ returns `null` when `heading` is falsy; heading rendered via `dangerouslySetInnerHTML` with all attributes (title/aria-label/automationid/skip-link-target/tabindex), incl. that HTML markup in the heading is preserved verbatim; description shown with correct attributes / omitted when falsy; nav icons shown/hidden by `showNavIcons`; both buttons' disabled+`aria-disabled` state; both buttons' click → `rollAPage(false/true)`, and — critically — that a **disabled** button's click does *not* call `rollAPage` (both directions); aria-labels combining heading + translated direction text.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### ALMWidgetEmptyState — STRONG
3 tests · flaky 0 · removable 0

_Covered:_ full props (icon/title/description/action) render and the action button click fires `onAction`; `description` omitted when not provided; action button omitted when *both* `actionLabel` and `onAction` are absent.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `actionLabel && onAction` — the two "only one provided" combinations | branch | FIXED | two new tests (only `actionLabel`; only `onAction`); mutations dropping either half of the `&&` killed |

#### widgetRegistry — WEAK
1 test · flaky 0 · removable 0

_Covered:_ `getWidget(WidgetType.BOOKMARKS)` returns `ALMCoursePathWidget`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| 10 of the 11 registered widget-type mappings (`HTML_WIDGET`, `CUSTOM_CONTENT_BOX`, `CATEGORY`, `COURSES_AND_PATHS`, `IFRAME`, `CALENDAR`, `COMPLIANCE`, `SOCIAL`, `LEADERBOARD`, `MYLEARNING`) | branch | FIXED — stale row | already closed by `widgetRegistryMappings.spec.ts` (see the FIXED rows below it); `claims-custompages-registry.json` agrees |
| `getWidget()`'s "not found" branch (`console.warn` + returns `undefined`) | branch | FIXED — see `widgetRegistryMappings.spec.ts` (17 tests) | verified 12 mappings (not 11: `PERSONALIZED_PATH_STRIP` is also registered), the `console.warn` + `undefined` fallback, overwrite and singleton reuse; 32/32 claims agree (`claims-custompages-registry.json`) |
| `registerWidget()` overwrite behavior (registering the same type twice) | branch | FIXED — see `widgetRegistryMappings.spec.ts` (17 tests) | verified 12 mappings (not 11: `PERSONALIZED_PATH_STRIP` is also registered), the `console.warn` + `undefined` fallback, overwrite and singleton reuse; 32/32 claims agree (`claims-custompages-registry.json`) |
| `getInstance()` singleton reuse | branch | FIXED — see `widgetRegistryMappings.spec.ts` (17 tests) | verified 12 mappings (not 11: `PERSONALIZED_PATH_STRIP` is also registered), the `console.warn` + `undefined` fallback, overwrite and singleton reuse; 32/32 claims agree (`claims-custompages-registry.json`) |

Suggested additions (Jest, no rewrite needed — this file just needs more `it()` blocks):
```ts
it.each([
  [WidgetType.HTML_WIDGET, ALMHtmlWidget],
  [WidgetType.CATEGORY, ALMCategoryWidget],
  [WidgetType.COURSES_AND_PATHS, ALMCoursePathWidget],
  [WidgetType.IFRAME, ALMIframeWidget],
  // ...remaining 6 types
])('registers %s', (type, component) => {
  expect(widgetRegistry.getWidget(type)).toBe(component);
});

it('warns and returns undefined for an unregistered widget type', () => {
  const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
  expect(widgetRegistry.getWidget('NOT_A_REAL_TYPE' as WidgetType)).toBeUndefined();
  expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('NOT_A_REAL_TYPE'));
  warnSpy.mockRestore();
});
```

#### ALMCustomWidgetRenderer — spec added
10 tests · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ This 68-line component is the dispatch mechanism `ALMLayout` calls for every leaf widget in a custom page: it resolves `componentProps` from `widgets[widgetId]`, looks up the component via `widgetRegistry.getWidget(componentProps.widgetRef)`, and renders it through `withSuspense`, with 3 distinct `handleError`-driven early-return branches (missing `widgetId`/`widgets`, missing `componentProps`, unsupported `widgetRef`) plus a `try/catch` around the render itself.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| all 3 `handleError` branches + the render `try/catch` | branch | FIXED — new `ALMCustomWidgetRenderer.spec.tsx` (10 tests) | all 3 `handleError` branches + the render try/catch; 21/21 claims agree (`claims-custompages-renderer.json`) |

#### ALMHtmlWidget — spec added
15 tests · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ Renders admin-authored widget HTML/CSS/JS: sanitizes `html` via `DOMPurify.sanitize` before `dangerouslySetInnerHTML`, injects `css` via `useStyleInjection` and `javascript` via `useScriptExecution` (both hooks, not covered here either), and shows the inspect-mode overlay under the same `isInspectMode && isHovered` condition seen elsewhere in this area.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `DOMPurify.sanitize(html)` sanitization boundary | branch | FIXED — new `ALMHtmlWidget.spec.tsx` (15 tests) | uses the REAL DOMPurify: script tags, `onerror`/`onclick`/`onload` handlers, `javascript:` hrefs and iframes stripped, safe markup preserved; asserts the exact `sanitize(html)` call with no extra config; 26/26 claims agree (`claims-custompages-html.json`) |

#### ALMLayout — spec added
9 tests · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ Recursively renders `Row`/`Column` trees: a `Column` either nests further `Row`s (recursion) or renders a leaf widget via the injected `renderWidget` (i.e. `ALMCustomWidgetRenderer`) inside a `try/catch`, and a `Row` applies a full-width class when `isFullStretchRow`. `ALMLayout` itself early-returns `null` for a falsy `layout`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| the `Column` recursion vs. leaf-widget branch, the `try/catch` around `renderWidget`, `isFullStretchRow` styling, and the top-level `!layout` guard | branch | FIXED — new `ALMLayout.spec.tsx` (9 tests) | Column recursion vs leaf widget, try/catch around `renderWidget`, `isFullStretchRow` styling, `!layout` guard; 27/27 claims agree (`claims-custompages-layout.json`) |

#### ALMPageNotFound — spec added
10 tests · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ `getPageName`'s 3-way branch (no `page` → "HOME" default; `page.isDefault` → type-specific translation key; otherwise → `getLocalizedData` on the page's own metadata), the conditional navigation link (`showNavigationLink`, `url` fallback to `javascript:void(0)`, the `handleNavigation` presence guard), and the not-found image/message are all unexercised.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getPageName`'s 3-way branch and the navigation-link's guards | branch | FIXED — see ALMPageNotFound.spec | new spec (10 tests): null→HOME, isDefault→type key, custom→localized name for config locale, link gating, `javascript:void(0)` fallback, handler guard + args; 9/9 mutations killed (`claims-custompages-pagenotfound.json`) |

#### ALMRecommendationsWidget + recommendations.helper — spec added
43 tests + 1 skipped · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ This is the largest unprotected surface found in this area (297 + 195 = 492 lines): the component renders in one of **two entirely separate modes** depending on `isAoiRecoWidget(widget)` — an AOI-strips mode (consolidated-vs-individual view, per-strip `onMetaReceived` title/count updates via `getHeading`, its own `handleAoiLoadMore` pagination capped at `MAX_AOI_STRIP_COUNT`) and a legacy mode (fetches `/users/:id/recommendationStrips`, then for `CPENEW`-without-`prlCriteria` accounts filters out `DISCOVERY_STRIP` and further filters to/from `SUPER_RELEVANT_STRIP` depending on `widget.attributes.view`, caps at a different `MAX_STRIPS_TO_SHOW`/`STRIPS_TO_LOAD_COUNT` per account type, and has its own `handleLoadMore`/`renderLoadMore` pagination) — plus a `showSkillInterestViewUpdate` gate for the skills-view/update links.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| the AOI-vs-legacy mode dispatch, both modes' independent pagination/load-more logic, the CPENEW/prlCriteria strip-filtering rules, and `showSkillInterestViewUpdate`'s gating | branch | FIXED — new `ALMRecommendationsWidget.spec.tsx` (43 tests + 1 skipped, loaded via `jest.isolateModules`) and `recommendations.helper.spec.ts` (21 tests + 1 skipped) | AOI-vs-legacy dispatch, both modes' pagination/load-more, CPENEW/prlCriteria filtering, `showSkillInterestViewUpdate` gating; 131/131 claims agree (`claims-custompages-recommendations.json`). **2 production bugs (both `it.skip`, confirmed failing when un-skipped):** (1) `MAX_STRIPS_TO_SHOW`/`STRIPS_TO_LOAD_COUNT` are module-level `let`s that the CPENEW-without-PRL branch sets to 5/2 and never restores, so a later standard account in the same page session shows 2 strips instead of 4; (2) `recommendationStrip.products?.[0].name` (same for `roles`/`skills`) throws a TypeError on an empty array instead of falling back to `''`. Not tested: `fetchData` has `try/finally` with no `catch`, so a failed `getRecommendationStrips` is an unhandled rejection |

#### ALMWidgetInspectMode — spec added
15 tests · flaky 0 · removable 0

_Originally uncovered (now closed — see rows below):_ A dev-only overlay shown when authoring a custom page in inspect mode: a 10-entry `WidgetType → translated label` map lookup, and a `dimension ? dimension+PIXEL_SYMBOL : NOT_APPLICABLE` formatter for width/height.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| the widget-type-name map lookup and the dimension-formatting ternary | branch | FIXED — see ALMWidgetInspectMode.spec | new spec (15 tests): all 10 map entries by exact key, unmapped type, px formatting, `NOT_APPLICABLE` for undefined/0, overlay; 8/8 mutations killed (`claims-custompages-widgetinspectmode.json`) |

#### ALMNoAccessContainer / ALMWidgetLoader (no spec files)
0 tests · flaky — · removable —

_Covered:_ nothing, but neither file has any conditional logic (both are pure static markup — an icon + translated text, and a loading spinner div respectively). Not a meaningful gap.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CANNOT-DETERMINE (low priority) | no branches exist to protect; a spec would only guard against accidental markup deletion |

---

## almLib/components/ExternalLearning

**6/6 spec files audited (AREA COMPLETE) · ~68% protected-branch (estimate) · Verdict: sharply split — EXEMPLARY on pure logic/utility files, WEAK on the add-flow orchestrator.** The area's utility and presentational files (`externalLearningDetailUtils`, `ExternalLearningBreadcrumb`, `ExternalLearningFormFields`) are extremely well tested — `ExternalLearningFormFields.spec.tsx` alone runs ~90 tests covering file-upload state machines, a 3-way date-type radio group, and a min-date/date-range validation matrix down to precedence ordering (min-date error takes priority over reversed-range error). `externalLearningConstants.spec.ts` thoroughly covers the attachment-type/duration-label helpers but never exercises the real `getLocalizedRecord` (6-branch locale-fallback cascade) or `safeGetFileName` (try/catch URL parsing) — both are only ever invoked through jest mocks in every other spec that needs them. The two page-level orchestrators diverge sharply: `PrimeExternalLearningDetailContainer` is STRONG (32 tests, thorough on attachment-type/device-responsive dispatch) but **`PrimeExternalLearningAddForm` is WEAK — all 5 of its tests exercise only the `Provider`'s locale-normalization prop; the `accessDenied` gate (`canAddExternalLearning`), the entire submit-confirm flow (validate → confirm dialog → API call → toast → delayed navigation, success and error paths), the loading state, and mobile-vs-desktop layout switching are completely unexercised.** Confirmed by reading `InlineEditForm.tsx` (149 lines, no spec anywhere) — it duplicates that exact same submit-confirm flow for the edit path (`updateExternalLearning` instead of `submitExternalLearning`), meaning **both the add-flow and the edit-flow's core submission logic are unprotected**, not just one. `AttachmentPreviewDialog.tsx` (111 lines, also no spec) — the actual image/PDF preview-modal renderer, with its own safe-URL/supported-type/load-error branch matrix — is mocked away in the one spec that references it. Zero flakiness (synchronous `fireEvent`/`userEvent`; `resetMocks: true` gotcha correctly worked around via `beforeEach` re-application in every file here, unlike the `PrimeCommunityBoardFilters` case found earlier this session). Zero removable tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [externalLearningConstants](#externallearningconstants) | STRONG | 43 | 0 | 0 | real `getLocalizedRecord` fallback cascade and `safeGetFileName` now tested unmocked; 21 claims agree |
| [externalLearningDetailUtils](#externallearningdetailutils) | EXEMPLARY | 45 | 0 | 0 | isNullish/isSafeUrl/safeParseDate/getFieldLabel/renderFieldValue/buildInitialFormState/handleDownload all covered in depth; the CHECKBOX branch of `renderFieldValue` is the one gap |
| [ExternalLearningBreadcrumb](#externallearningbreadcrumb) | EXEMPLARY | 11 | 0 | 0 | with/without onExternalLearningClick, with/without currentLabel, both nav callbacks, separator counts all covered |
| [ExternalLearningFormFields](#externallearningformfields) | EXEMPLARY | ~90 | 0 | 0 | file-upload state machine, score/date/duration fields, custom-field type dispatch, and date-range validation precedence all exhaustively covered; 2 tests named around the mandatory-field indicator don't actually assert it |
| [PrimeExternalLearningAddForm](#primeexternallearningaddform) | STRONG | 49 | 0 | 0 | access gate, loader vs fields, layout, submit/confirm/success/error flows, unmount cleanup closed; 63 claims agree (was 5 tests, WEAK) |
| [PrimeExternalLearningDetailContainer](#primeexternallearningdetailcontainer) | STRONG | 56 | 0 | 0 | load-error, reviewer line, `modifiedAt` falsy, Submit while editing, `onSuccess` closed; 43 claims agree |
| [InlineEditForm](#inlineeditform) | STRONG | 26 | 0 | — | new spec; 50 claims agree |
| [AttachmentPreviewDialog](#attachmentpreviewdialog) | STRONG | 27 | 0 | — | new spec; 38 claims agree |

### Per-file detail

#### externalLearningConstants — STRONG
25 tests · flaky 0 · removable 0

_Covered:_ `isImageAttachment`/`isPdfAttachment`/`isPreviewableAttachment` across image/pdf/doc/docx/zip/no-extension/case-insensitivity; `DURATION_PERIODS` ordering and label-key mapping; `getDurationPeriodLabelKey` for all 6 periods plus the unknown-period fallback to MINUTES.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getLocalizedRecord` (locale match → normalized → denormalized → `en_US` → `en-US` → first value → `''`, 6-deep fallback cascade) | branch | FIXED — see `externalLearningConstantsLocalized.spec.ts` (18 tests, no mocks) | 21/21 claims agree (`claims-extlearning-constants.json`); swapping normalized and denormalized lookups is an equivalent mutant, not claimed |
| `safeGetFileName` (URL-parse happy path vs. the `catch` → plain-string-split fallback) | branch | FIXED — see `externalLearningConstantsLocalized.spec.ts` (18 tests, no mocks) | 21/21 claims agree (`claims-extlearning-constants.json`); swapping normalized and denormalized lookups is an equivalent mutant, not claimed |

#### externalLearningDetailUtils — EXEMPLARY
45 tests · flaky 0 · removable 0

_Covered:_ `isNullish` across null/undefined/''/'null'/0/'0'/false/object; `isSafeUrl` for https/http/javascript:/malformed/empty; `safeParseDate`'s valid-ISO/date-only/malformed/empty cases; `getFieldLabel`'s TIMESTAMP-vs-JSON_OBJECT-by-id dispatch and its start-only/end-only/both/neither sub-branches; `renderFieldValue` for TIMESTAMP (empty/both/JSON_OBJECT-alias), score (both-present/nullish-incl-string-"null"), duration (named period/unknown-period-fallback/nullish), DROPDOWN (matched/locale-fallback-to-en_US), and the default raw-value/null-dash cases; `buildInitialFormState`'s full date-type inference matrix (both/start-only/end-only, incl. both new-API-shape-missing-key variants, and malformed-date survival dropping just the bad side); `handleDownload`'s unsafe-URL/non-ok-response/success paths including real `Blob`/`URL.createObjectURL`/`revokeObjectURL` interaction.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `renderFieldValue`'s `type === 'CHECKBOX'` branch (`<Checkbox isReadOnly isSelected={...}>`) | branch | FIXED | new CHECKBOX describe (true/'true' checked; false/'false'/null/'yes'/1 unchecked; read-only; description label); 5/5 mutations killed (`claims-extlearning-detailutils-checkbox.json`) |

#### ExternalLearningBreadcrumb — EXEMPLARY
11 tests · flaky 0 · removable 0

_Covered:_ My Learning button always rendered + click callback; without `onExternalLearningClick` → External Learning renders as a leaf span (not a button), one separator; with it → renders as a button + click callback, still one separator; `currentLabel` adds a second separator and a titled span (incl. long-title `title` attribute matching).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### ExternalLearningFormFields — EXEMPLARY
~90 tests · flaky 0 · removable 0

_Covered:_ FILE_UPLOAD's default/uploading/uploaded/error render states (incl. filename-from-submissionUrl fallback, fileErrors-takes-precedence-over-fieldErrors), drop-zone file-vs-non-file filtering, both FileTrigger call sites' null-selection no-op vs. with-file dispatch; `getUploadedFileIcon`'s pdf/doc/docx/image/generic dispatch; title/description_notes TEXT field incl. record-label via `getLocalizedRecord`; score field's negative-value-accepted / non-numeric-rejected input filtering and its cross-field `validateScore` (exceeded/cleared/negative-vs-positive, incl. the absent-achievedScore `|| ''` branch); date field's 3-way radio (startDate/endDate/both) each with the correct `DatePicker`/`DateRangePicker` swap, `minValue`/`validate` presence exactly on the branches that need it, and the state-clearing behavior on every radio transition; the full min-date/range `validate` matrix (underflow, valid, null, reversed, both-underflow-and-reversed with min-date-error precedence, French-locale min-date formatting); duration field's numeric filtering and period picker; `renderCustomField`'s TEXT/NUMBER/CHECKBOX/DROPDOWN/unknown-type dispatch, incl. record-vs-string label/description and the no-options → renders-nothing case.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "title_mandatory_rendersRequiredIndicator" / "customText_mandatory_rendersField" | test | FIXED — rewritten | now assert the `fieldLabelRequired` class is present when mandatory and absent when not, for both core title and custom TEXT fields; 4/4 mutations killed (`claims-extlearning-formfields-gaps.json`) |
| `getUploadedFileIcon`'s uppercase-extension handling (`.toLowerCase()` before the switch) | branch | FIXED | uppercase / mixed-case extension tests; mutation (drop `.toLowerCase()`) killed |

#### PrimeExternalLearningAddForm — WEAK
5 tests · flaky 0 · removable 0

_Covered:_ `Provider`'s `locale` prop normalization — hyphenated locale forwarded as-is, underscore locale converted to BCP-47, empty/undefined locale falls back to `en-US`, non-English locale forwarded unchanged. That is the **entire** test surface.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `accessDenied` gate (`!!account && !canAddExternalLearning(account)` → `navigateToHomePage()` + render `null`) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |
| `!account` branch (user context still loading) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |
| `handleSubmitConfirm`'s full try/catch/finally (API call, toast-info-then-delayed-navigation on success, toast-negative on error, `isSubmitting` reset in `finally`) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |
| `isLoading` branch and `!isLoading && externalLearningForm` branch (loader vs. form-fields rendering) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |
| `isMobileOrTablet` layout branch (`StickyActionBar` vs. inline header actions, `disabled={isUploading \|\| isSubmitting}` on both submit buttons) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |
| unmount cleanup (`clearTimeout(navTimerRef.current)`, `dismissActiveToast()`) | branch | FIXED — see `PrimeExternalLearningAddFormFlow.spec.tsx` (44 tests) | 63/63 claims agree (`claims-extlearning-addform.json`); `navTimerRef.current = null` is an equivalent mutant, not claimed |

Suggested rewrite direction (Jest + RTL) — the spec needs a second describe block entirely, e.g.:
```tsx
describe('PrimeExternalLearningAddForm – access gate', () => {
  it('redirects home and renders nothing when canAddExternalLearning is false', () => {
    mockCanAddExternalLearning.mockReturnValue(false);
    mockUseUserContext.mockReturnValue({ user: { account: {} } });
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(container.firstChild).toBeNull();
    expect(mockNavigateToHomePage).toHaveBeenCalledTimes(1);
  });
});
```

#### PrimeExternalLearningDetailContainer — STRONG
32 tests · flaky 0 · removable 0

_Covered:_ loading state; title/status rendering, edit button shown only when PENDING + not mobile; attachment actions dispatched by type — image/pdf show View+Download, doc/docx show Download-only, no-attachment shows neither, View click opens the preview dialog; mobile/tablet PDF-view suppression (mobile, tablet, and the desktop non-leak guard, plus image-still-shown-on-mobile); view/edit toggle (edit shows inline form + hides edit button, cancel returns to view); `renderFieldValue`'s null-string-date edge cases integrated end-to-end; `buildInitialFormState` invoked without crashing across 3 date-shape variants; responsive layout structurally verified via DOM position (status-badge placement relative to heading/submitted-line on desktop vs. mobile, sticky bars shown/hidden by status); Provider locale normalization.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `hasLoadError` state (`!isLoading && !submission && (errorCode || !id)`) | branch | FIXED — see `PrimeExternalLearningDetailContainerFlow.spec.tsx` (24 tests) | 43/43 claims agree (`claims-extlearning-detailcontainer.json`); removing `key={editKey}` / the `setEditKey` increment is an equivalent mutant (the edit button is hidden while editing, so the form always unmounts first) |
| reviewer-remarks `reviewedByOn` line (`(reviewerName || submission?.reviewedAt) &&`) | branch | FIXED — see `PrimeExternalLearningDetailContainerFlow.spec.tsx` (24 tests) | 43/43 claims agree (`claims-extlearning-detailcontainer.json`); removing `key={editKey}` / the `setEditKey` increment is an equivalent mutant (the edit button is hidden while editing, so the form always unmounts first) |
| `modifiedAt` falsy branch (submitted-on line hidden) | branch | FIXED — see `PrimeExternalLearningDetailContainerFlow.spec.tsx` (24 tests) | 43/43 claims agree (`claims-extlearning-detailcontainer.json`); removing `key={editKey}` / the `setEditKey` increment is an equivalent mutant (the edit button is hidden while editing, so the form always unmounts first) |
| clicking "Submit" while editing → `setPendingSubmit(true)` → passed to `InlineEditForm` | branch | FIXED — see `PrimeExternalLearningDetailContainerFlow.spec.tsx` (24 tests) | 43/43 claims agree (`claims-extlearning-detailcontainer.json`); removing `key={editKey}` / the `setEditKey` increment is an equivalent mutant (the edit button is hidden while editing, so the form always unmounts first) |
| `InlineEditForm`'s `onSuccess` callback (`() => getALMObject().navigateToExternalLearningPage()`) | branch | FIXED — see `PrimeExternalLearningDetailContainerFlow.spec.tsx` (24 tests) | 43/43 claims agree (`claims-extlearning-detailcontainer.json`); removing `key={editKey}` / the `setEditKey` increment is an equivalent mutant (the edit button is hidden while editing, so the form always unmounts first) |

#### InlineEditForm (no spec file)
0 tests · flaky — · removable —

_Covered:_ nothing. 149 lines, structurally a near-duplicate of `PrimeExternalLearningAddForm`'s inner `AddFormContent`: `pendingSubmit`-triggered `validateForm()` → confirm dialog, `handleSubmitConfirm`'s try/catch/finally around `updateExternalLearning(submissionId, buildPayload())` with the same toast-info-then-delayed-`onSuccess()` on success and toast-negative on error, and the same unmount-cleanup pair (`clearTimeout` + `dismissActiveToast`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| entire component | note | FIXED — new `InlineEditForm.spec.tsx` (26 tests) | `pendingSubmit` → validate → confirm chain, confirm dialog, update call, success/error flows, Yes-button `disabled` states; 50/50 claims agree (`claims-extlearning-inlineedit.json`) |

#### AttachmentPreviewDialog (no spec file)
0 tests · flaky — · removable —

_Covered:_ nothing. 111 lines: `isSupported` (image or pdf) × `safe` (`isSafeUrl`) × `hasLoadError` 3-factor branch matrix deciding between a generic "unsupported/unsafe" error, a load-error message, or the actual `<img>`/`<object>` preview; the `open`/`url`-change effect that resets `isLoading`/`hasLoadError` each time the dialog reopens for a new attachment; the image's own `onLoad`/`onError` handlers.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| entire component | note | FIXED — new `AttachmentPreviewDialog.spec.tsx` (27 tests) | dismiss, image/PDF/unsafe-URL/unsupported-type states, reset on reopen or URL change (the component has no download/close buttons of its own); 38/38 claims agree (`claims-extlearning-attachmentpreview.json`). Equivalent mutants not claimed: `if (open)` guard in the reset effect, `!!url &&`, `safe` in the load-error term, `isSupported` in the media gate, `setIsLoading(false)` in `onError`, initial `useState` values |

---

## almLib/components/Footer

**1/1 spec files audited (AREA COMPLETE) · ~60% protected-branch (estimate) · Verdict: ADEQUATE.** `ALMFooter.spec.tsx` (16 tests) thoroughly covers the two headline UI switches — custom-HTML styling toggle and the `disableLinks` button state — plus link-click url-vs-mailto branching and extension dispatch by `launchType`. Zero flakiness (synchronous `fireEvent`, no timers/async, no shared state). Zero removable tests. Biggest real risk: the component imports `DOMPurify` but never calls `.sanitize()` before `dangerouslySetInnerHTML={{ __html: html }}` — the spec's own `jest.mock('dompurify', ...)` mocks a call that is never made in production code, so the raw-HTML injection path is completely unverified. Secondary gaps: the `getSeparator()` CSS-class ternary and the extension button's `disabled` attribute are never asserted, and an extension click with an unrecognized `launchType` (no matching branch) is untested. `useFooter`'s own internals are fully mocked here and deferred to the `almLib/hooks/footer` group.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMFooter](#almfooter) | ADEQUATE | 16 | 0 | 0 | strong interaction coverage; sanitize-before-inject gap, separator class, extension `disabled` attr, and unmatched `launchType` all unasserted |

### Per-file detail

#### ALMFooter — STRONG
16 tests · flaky 0 · removable 0

_Covered:_ custom-styling-enabled vs. default-footer toggle; link-click url-vs-mailto branching; `disableLinks` true/false button class + disabled attribute; accountJson-derived links taking precedence over prop links; extension `invocationType` match/no-match gating which extension renders; `extensionClickHandler`'s IN_APP/SAME_TAB/NEW_TAB dispatch calls; iframe dialog open/close.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| custom-HTML branch (`dangerouslySetInnerHTML={{ __html: html }}`) never sanitized | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| `extensionClickHandler`'s `NEW_TAB` branch — second statement `setActiveExtension(undefined)` | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| `iframeCloseHandler`'s `setActiveExtension(undefined)` | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| `extensionClickHandler` with an unrecognized/typo'd `launchType` (no `if`/`else if` matches) | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| `getSeparator()` ternary (`props.learnerHelpLinks ? styles.marginOnly : styles.footerSeparator`) | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| extension button's `disabled={props.disableLinks}` | branch | FIXED — see `ALMFooterGaps.spec.tsx` (14 tests) + `ALMFooterSanitize.spec.tsx` (2 tests, REAL `useFooter` + REAL DOMPurify: `<script>`, `onerror`, `javascript:` stripped, links get `target="_blank"`); 21/21 claims agree (`claims-comp-almfooter.json`, which also mutates `useFooter.tsx`: removing the sanitize call and `_blank`→`_self` are both killed). **The suspected XSS hole is NOT real:** `ALMFooter.tsx` imports DOMPurify and never calls `.sanitize()`, but `hooks/footer/useFooter.tsx:121` runs `DOMPurify.sanitize(footerData.html)` before returning the `html` that `ALMFooter` injects — the import in `ALMFooter` is just unused. The `setActiveExtension(undefined)` lines in the NEW_TAB handler and `iframeCloseHandler` cannot be killed (the render-phase loop re-selects the extension immediately); the tests pin the real behaviour instead |
| `useFooter` hook internals (`isFooterStylingEnabled`, `html` derivation) | note | CANNOT-DETERMINE — deferred | fully mocked in this spec (`jest.mock('@hooks/footer', ...)`); its own branches belong to the `almLib/hooks/footer` group (`useFooter.spec.tsx`, still pending) and will be judged there |

---

## almLib/components/GamificationModal

**1/1 spec files audited (AREA COMPLETE) · ~50% protected-branch (estimate) · Verdict: ADEQUATE.** `GamificationModal.spec.tsx` (6 tests) is small but assertion-solid: awarded-points display, congrats/improvement copy, image alt text, the Awesome-button close handler, and the leaderboard-link show/hide toggle (incl. its click → `navigateToLeaderboardPage`) are all meaningfully asserted with real text/attribute checks, not just mock-call counts. Zero flakiness — `userEvent` here is the synchronous v7 API (matches the ledger-wide runner note), no timers, no shared state. Zero removable tests. The low percentage is a small-file artifact rather than a real gap: only 3 of 6 identified branches are protected, and the 3 misses are all peripheral defensive/wiring paths, not core business logic — `DialogContainer`'s native `onDismiss` (ESC key / backdrop click) is never triggered (only the explicit close-button's own `onClick` is, which calls the same callback but bypasses that wiring), and the `themeData?.name` / `widgetConfig?.disableLeaderBoardWidgetLink` optional-chaining fallbacks (both config objects are always populated in the mock) are unexercised.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [GamificationModal](#gamificationmodal) | ADEQUATE | 6 | 0 | 0 | core render/click/toggle paths solid; `onDismiss` wiring and optional-chaining fallbacks unexercised |

### Per-file detail

#### GamificationModal — STRONG
6 tests · flaky 0 · removable 0

_Covered:_ awardedPoints display + congrats message interpolation; improvement message; image alt/src; Awesome-button click → `closeGamificationModal`; leaderboard link shown + aria-label + click → `navigateToLeaderboardPage`; leaderboard link (and its "View" label) hidden when `disableLeaderBoardWidgetLink` is true.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `DialogContainer`'s `onDismiss={closeGamificationModal}` (ESC key / backdrop-click dismissal) | branch | FIXED — see `GamificationModalDismiss.spec.tsx` (5 tests): ESC, backdrop click, theme-name fallback, widget-config fallback; 6/6 claims agree (`claims-comp-gamificationmodal.json`); `isDismissable={false}` needed a backdrop-click test to kill |
| `themeData?.name` passed to `getModalTheme` | branch | FIXED — see `GamificationModalDismiss.spec.tsx` (5 tests): ESC, backdrop click, theme-name fallback, widget-config fallback; 6/6 claims agree (`claims-comp-gamificationmodal.json`); `isDismissable={false}` needed a backdrop-click test to kill |
| `widgetConfig?.disableLeaderBoardWidgetLink` when `widgetConfig` itself is undefined | branch | FIXED — see `GamificationModalDismiss.spec.tsx` (5 tests): ESC, backdrop click, theme-name fallback, widget-config fallback; 6/6 claims agree (`claims-comp-gamificationmodal.json`); `isDismissable={false}` needed a backdrop-click test to kill |
| `getModalTheme` / `GetTranslation` / `GetTranslationReplaced` internals | note | CANNOT-DETERMINE — deferred | all mocked here (`@utils/global`, `@utils/translationService`); their own branches belong to the `almLib/utils` group (still pending) |

---

## almLib/components/Header

**1/1 spec files audited (AREA COMPLETE) · ~75% protected-branch (estimate) · Verdict: STRONG.** `ALMHeader.spec.tsx` (22 tests) is a meticulously written suite: every logo/name styling combination (`LOGO_NAME`/`LOGO`/`NAME`/absent), the alt-text fallback, both search-guard present/absent cases, the clear-button's appear/disappear toggle, the children/nav-section toggle, and the `JSON.parse` throw-on-invalid-input path are all reached and correctly asserted on real DOM/mock outcomes rather than internals. Zero flakiness (`userEvent` v7 sync, no timers, console.error spy correctly restored). Zero genuinely removable tests. Three real gaps: the `useEffect` that's supposed to clear search text only when navigating *away* from the search page never exercises its "stay on search page" branch (`getSearchOrCatalog` is hardcoded to always return `'catalog'`, and no test changes `location.pathname` mid-test, so inverting that `!==` would pass every test here); a `logoStyling` value matching neither `'LOGO'` nor `'NAME'` is untested; and one test's assertion checks the wrong mock entirely (see below) — a test-authoring bug, not a coverage bug, since it happens to still catch a plausible copy-paste mistake by accident.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMHeader](#almheader) | STRONG | 22 | 0 | 0 | thorough logo/search/clear/signup/children coverage; SEARCH-preserving effect branch, styling-neither-LOGO-nor-NAME edge case, and one mislabeled assertion are the gaps |

### Per-file detail

#### ALMHeader — STRONG
22 tests · flaky 0 · removable 0

_Covered:_ `JSON.parse` throw on invalid `accountJson`; useMemo recompute on `accountJson` prop change; logo/name render combos for `LOGO_NAME`/`LOGO`/`NAME`/absent styling, incl. empty-`logoUrl`/empty-`name` suppression; logo alt-text (name vs. translated fallback); logo-click → `navigateToCustomPage` guard (present case); search submit → `navigateToCatalogPage` guard (present + absent); clear-button visibility toggle + clear guard (present + absent); sign-up button always rendered + `handleLogIn` click; children/nav-section toggle.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `useEffect`'s `getSearchOrCatalog() !== SEARCH` branch (clear search text on navigating away vs. preserve it while still on the search page) | branch | FIXED — see `ALMHeaderGaps.spec.tsx` (14 tests) + a strengthened assertion in the existing `ALMHeader.spec.tsx`: SEARCH-page text preservation, neither-LOGO-nor-NAME edge, missing optional-chaining guards. The wrong-mock test (`mockNavigateToCatalogPage` vs `mockNavigateToCustomPage`) is fixed — asserting a mock was not called is vacuous when it is not on the returned object, so the new test captures window errors instead; 15/15 claims agree (`claims-comp-almheader.json`) |
| `logoStyling` value matching neither `'LOGO'` nor `'NAME'` | branch | FIXED — see `ALMHeaderGaps.spec.tsx` (14 tests) + a strengthened assertion in the existing `ALMHeader.spec.tsx`: SEARCH-page text preservation, neither-LOGO-nor-NAME edge, missing optional-chaining guards. The wrong-mock test (`mockNavigateToCatalogPage` vs `mockNavigateToCustomPage`) is fixed — asserting a mock was not called is vacuous when it is not on the returned object, so the new test captures window errors instead; 15/15 claims agree (`claims-comp-almheader.json`) |
| `parsedData.data?.attributes || {}` fallback to `{}` | branch | FIXED — see `ALMHeaderGaps.spec.tsx` (14 tests) + a strengthened assertion in the existing `ALMHeader.spec.tsx`: SEARCH-page text preservation, neither-LOGO-nor-NAME edge, missing optional-chaining guards. The wrong-mock test (`mockNavigateToCatalogPage` vs `mockNavigateToCustomPage`) is fixed — asserting a mock was not called is vacuous when it is not on the returned object, so the new test captures window errors instead; 15/15 claims agree (`claims-comp-almheader.json`) |
| "does not call navigateToCustomPage or any other navigation when it is absent" | test | wrong assertion target → fix | the test name and setup target `handleLogoClick`'s `navigateToCustomPage` guard when absent, but the assertion checks `mockNavigateToCatalogPage` — an unrelated mock — instead of `mockNavigateToCustomPage`; it still incidentally catches a copy-paste bug that fires the wrong navigation call, but never directly verifies that `navigateToCustomPage` itself stays un-called when the guard should block it |
| `GetTranslation` / `getALMObject` / `getSearchOrCatalog` internals | note | CANNOT-DETERMINE — deferred | all mocked in this spec; their own branches belong to `almLib/utils` and related hook groups (still pending) |

Suggested fix (Jest + RTL) for the mislabeled test:
```tsx
it('does not call navigateToCustomPage when it is absent', () => {
  mockGetALMObject.mockReturnValue({ navigateToCatalogPage: mockNavigateToCatalogPage, handleLogIn: mockHandleLogIn } as any);
  const { container } = renderHeader();
  userEvent.click(getLogoButton(container));
  expect(mockNavigateToCustomPage).not.toHaveBeenCalled();
});
```

---

## almLib/components/Instance

**4/4 spec files audited (AREA COMPLETE) · ~70% protected-branch (estimate) · Verdict: STRONG leaf components, WEAK orchestrator.** The three presentational instance renderers (`PrimeInstanceItem`, `PrimeInstanceCardMobile`, `PrimeInstanceCard`) share a near-identical branch shape (seat availability, language, instructors, progress bar, dates, location, price, extension) and are all thoroughly tested — 52 tests between them, real gaps limited to a repeated `showStartDateAndInstructor=false`-with-populated-data edge case and a couple of low-severity mock-hardcoded fallbacks. `PrimeInstanceCard` also has one test that queries a CSS class (`seatsAvailableContainer`) which doesn't exist anywhere in the component, making that assertion vacuously true regardless of whether the real gate works. The real risk is `PrimeInstancePage.tsx` (929 lines): its 24 tests are exclusively about "what renders given this combination of mocked hook return values" — real coverage of the component's OWN logic (list sorting by column click, the native-extension iframe dispatch, the view-toggle buttons, the language-filter dropdown, and price-column gating) is absent because the driving mocks (`isEnrolled`, `containsElement`, `containsSubstr`, `getALMAccount`, `getLoInstanceLocales`, `canShowPrice`) are all hardcoded to values that make those branches structurally unreachable in every test. Zero flakiness across all 4 files (synchronous `fireEvent`, `await wait(...)` used correctly for the async instance-population effect in `PrimeInstancePage`). One removable-leaning test (the vacuous-selector one, flagged not deleted — it should be fixed, not dropped, since the intent is worth keeping).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [PrimeInstanceItem](#primeinstanceitem) | STRONG | 18 | 0 | 0 | seat/language/instructor/progress/date/location/price/extension branches all solid; `showStartDateAndInstructor=false`-with-data and timezone-absent are the only real gaps |
| [PrimeInstanceCardMobile](#primeinstancecardmobile) | STRONG | 16 | 0 | 0 | same render-prop delegation pattern as Item, equally thorough; same `showStartDateAndInstructor`-off-with-data gap, plus `languageText`'s affirmative call-args unasserted |
| [PrimeInstanceCard](#primeinstancecard) | STRONG | 33 | 0 | 0 | enrolled Select click/Enter, seat-info gate, hover-block progress bar, three-dots placement closed; 14 claims agree |
| [PrimeInstancePage](#primeinstancepage) | STRONG | 119 | 0 | 0 | sorting, extension launch, view toggle, language dropdown, price gating, alert clicks, post-enroll navigation, mobile grid, derivations closed; 137 claims agree. Findings (not fixed): `training.skills?.length && (...)` renders a stray "0" for an empty array; first click sorts text columns Z→A but date columns earliest-first (pinned); `areCrVcrModulesOnly([])` is true, so a self-paced course with no resources counts as classroom |

### Per-file detail

#### PrimeInstanceItem — STRONG
18 tests · flaky 0 · removable 0

_Covered:_ selectHandler via name/select-button click; `seatsAvailableText`'s informative branches (positive count, zero+unenrolled, zero+waitlist, hasCrVcModule fallback) and the outer enrolled-non-waiting gate; language present/absent; instructors single/multiple(+N more)/empty; progress bar enrolled/completed/hidden (2-way); enroll-by-date shown/hidden; start-date shown/hidden with timezone; completion-date shown/hidden; location single/multiple/empty; price shown/hidden; extension shown/hidden + click dispatch.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showStartDateAndInstructor=false` with non-empty `instructorsName` | branch | FIXED — see `PrimeInstanceItem.behavior.spec.tsx` (8 tests) | 6/6 claims agree (`claims-instanceitem.json`) |
| `timezoneDisplay` falsy (no timezone span) | branch | FIXED — see `PrimeInstanceItem.behavior.spec.tsx` (8 tests) | 6/6 claims agree (`claims-instanceitem.json`) |
| seatLimit-falsy AND hasCrVcModule-falsy (`seatsAvailableText` → `''`) | branch | FIXED — see `PrimeInstanceItem.behavior.spec.tsx` (8 tests) | 6/6 claims agree (`claims-instanceitem.json`) |

#### PrimeInstanceCardMobile — STRONG
16 tests · flaky 0 · removable 0

_Covered:_ selectHandler click; enroll-by-date shown/hidden; instructors single/multiple/empty; progress enrolled/completed/hidden (2-way); start-date+timezone shown/hidden; completion-date shown/hidden; location shown/multi/empty; price shown/hidden; extension shown/hidden+click; `seatsAvailableText`/`languageText` render-prop gating (called-with-args when shown, not-called when hidden).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showStartDateAndInstructor=false` with non-empty `instructorsName` | branch | FIXED — see `PrimeInstanceCardMobile.behavior.spec.tsx` (8 tests; also the `languageText` call args) | 7/7 claims agree (`claims-instancecardmobile.json`) |
| `timezoneDisplay` falsy | branch | FIXED — see `PrimeInstanceCardMobile.behavior.spec.tsx` (8 tests; also the `languageText` call args) | 7/7 claims agree (`claims-instancecardmobile.json`) |
| `languageText()` called with correct args when `instanceLanguage` IS present | branch | FIXED — see `PrimeInstanceCardMobile.behavior.spec.tsx` (8 tests; also the `languageText` call args) | 7/7 claims agree (`claims-instancecardmobile.json`) |

#### PrimeInstanceCard — STRONG
18 tests · flaky 0 · removable 0

_Covered:_ selectHandler via cardTileView click, unenrolled select-span click, unenrolled select-span Enter-key; completion-date shown/no-deadline text; price shown/hidden; `seatsAvailableText`'s 4 informative branches; progress enrolled (dual-render, asserted via `getAllByText(...).toHaveLength(2)`)/completed/hidden (2-way); skills shown/empty; hover add/remove class; extension shown/hidden+click.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| enrolled-state select button (`.enrolledSelectButton` span, shown when `enrollment` is truthy) — its click and `onKeyDownCapture` Enter handler | branch | FIXED — see `PrimeInstanceCard.behavior.spec.tsx` (15 tests) | 14/14 claims agree (`claims-instancecard.json`): enrolled Select span click + Enter handling |
| "seatsAvailableText_enrolledNonWaiting_seatsInfoNotRendered" asserts `container.querySelector('.seatsAvailableContainer')` | test | FIXED — see `PrimeInstanceCard.behavior.spec.tsx` (15 tests) | 14/14 claims agree (`claims-instancecard.json`): the new "Seat info gate" tests use the real `.instanceLoFormat` selector and kill that gate (the old vacuous `.seatsAvailableContainer` test is left untouched) |
| hoverBlock's `enrollmentHtml`/progress-percent (rendered whenever `enrollment` is truthy, independent of `showProgressBar`) | branch | FIXED — see `PrimeInstanceCard.behavior.spec.tsx` (15 tests) | 14/14 claims agree (`claims-instancecard.json`): hover-block progress bar |
| `extraWrapper`/`extraIconHtml` (shown in place of the progress display when `showProgressBar` is false or there's no enrollment) | branch | FIXED — see `PrimeInstanceCard.behavior.spec.tsx` (15 tests) | 14/14 claims agree (`claims-instancecard.json`): three-dots icon placement |

Suggested fix (Jest + RTL) for the vacuous-selector test:
```tsx
it('seatsAvailableText_enrolledNonWaiting_seatsInfoNotRendered', () => {
  const { container } = renderCard(makeProps({
    seatLimit: 10,
    seatsAvailable: 5,
    enrollment: { state: 'ENROLLED' },
  }));
  expect(container.querySelector('.instanceLoFormat')).not.toBeInTheDocument();
});
```

#### PrimeInstancePage — STRONG
24 tests · flaky 0 · removable 0

_Covered:_ trainingId resolution (prop vs. URL+`getPathParams`); `isLoading` toggle; `hideBackButton` toggle; overview/richText presence toggle; skills presence toggle; `headerLabelId()`'s all 4 label variants; LP-no-active-instance alert vs. normal header; mobile/tablet/desktop divider; breadcrumbs empty/non-empty; desktop-list-view, desktop-grid-view, and mobile-list-view instance rendering (3 of the 4 device×viewType combinations); one classroom sub-case of the structured-geography location derivation.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `extensionClickHandler`/`iframeCloseHandler`/`ALMExtensionIframeDialog` (IN_APP vs. NEW_TAB dispatch, iframe open/close) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `sortList`/`sort`/`comparatorByProgressPercent`/`applySort` (column-sort by name/date/location, ascending↔descending toggle) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| View-toggle buttons (`onClick={() => setTrainingsLayout(LIST_VIEW/TILE_VIEW, setviewType)}`) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `showLanguageDropdown` "show" branch + the `Picker`'s `onSelectionChange` (language filter) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `canShowPrice(training, account)` / `getPrice()` true-branch (price actually shown) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `handleNoInstanceAlertClick`'s `mailLink`/`catalogLink`/neither branches | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) — no-active-instance alert click branches |
| `isEnrolled(training, LEARNING_PROGRAM) && almObject.handleInstanceNavigationAfterEnroll` early-navigate effect | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| mobile + grid-view (`TILE_VIEW`) instance rendering | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `getInstanceLocationAndInstructorsName`'s `roomName`/`roomLocation`/plain-`location`/`VIRTUAL_CLASSROOM`-exclusion sub-branches | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `getSkills()`'s `containsElement` de-duplication guard | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `hasCrVcModule` / `showStartDateAndInstructor` / `isCrVcCourse` derived booleans | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `showColumn(columnName)` (data-driven column-header visibility) | branch | FIXED — see `PrimeInstancePage.behavior.spec.tsx` (95 tests) | the page's pure derivations now run for real (`@utils/instance`, `getEnrollment`, `canShowPrice`, `containsElement`, `containsSubstr`, `getInitialView`); only the Picker, the three row renderers and the iframe dialog are stubbed (echoing props); 137/137 claims agree (`claims-instancepage.json`) |
| `useInstancePage`/`useTrainingPage`/`useTrainingCard` internals | note | CANNOT-DETERMINE — deferred (unchanged) | hook internals belong to the hooks areas, since closed in `hooks/catalog` and `hooks/instance` |

---

## almLib/components/Masthead

**1/1 spec files audited (AREA COMPLETE) · ~15% protected-branch (estimate) · Verdict: WEAK.** `ALMMasthead.spec.tsx` (5 tests) is render-only smoke testing of a genuinely large, stateful carousel component (758 lines: rotate/swipe navigation, per-slide video playback, dot/keyboard navigation, Brightcove script loading, announcement-to-masthead mapping). Every single test supplies exactly one `IMAGE` masthead via `props.mastHeads`, so the component's own defining behaviors — anything that only matters once there's more than one slide, or a video slide, or a real announcement feed — never execute. Two things ARE meaningfully protected: the `altText` fallback (explicit text vs. translated default) and the continue-button visibility toggle (actionUrl present/absent). Zero flakiness (async assertions correctly use `await wait(...)`; `setInterval`/`clearInterval` are stubbed per-test in `beforeEach`). Zero removable tests — each of the 5 asserts something real, just narrowly. The gaps dwarf what's covered: multi-slide heading/description text, dot rendering and click-to-navigate, both arrow buttons' click-to-rotate, keyboard arrow navigation, swipe-gesture wiring, the entire video-masthead branch (player ready/error/timeupdate, `isValidHttpsUrl`), Brightcove script loading, and the real announcement→masthead mapping path (`getMastHeadArray`, only ever exercised via its "0 announcements → push a default masthead" fallback) are all unexercised.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMMasthead](#almmasthead) | STRONG | 94 (+2 skipped) | 0 | 0 | multi-slide navigation, autoplay timers (5s advance, restart on interaction, pause/resume on hover/focus, unmount cleanup), keyboard, swipe, video, announcement mapping closed; 177 claims agree. **2 real production bugs (both `it.skip`):** (1) `getNumElements` uses `(props.mastHeads \|\| mastHeadsArray).length` — an empty `[]` is truthy, so with announcement slides the right arrow never disables on the last slide (claim `numElements-ignores-props` survives as predicted); (2) Brightcove script injected twice — `getMastHeads` re-runs after `mastHeadInitialized` flips, `LoadScript` called twice with no de-dup. Not claimed: dead `setTablistHighlightBox` / `'onblur'` listener, `key-no-clear` (equivalent: focus move already fires `focusin`). Open: rejected `getAnnouncements` is unhandled in the component |

### Per-file detail

#### ALMMasthead — STRONG
5 tests · flaky 0 · removable 0

_Covered:_ carousel's static accessibility attributes (role/aria-labelledby/aria-describedby); `altText` fallback (explicit text vs. translated default) for a props-supplied image masthead; continue-button visibility toggle (`actionUrl` present → visible, absent → hidden).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `mastHeadsArray.length > 1` (multi-slide heading/description text, dots rendered, both arrows enabled, keyboard nav wired up) | branch | FIXED — see `ALMMasthead.behavior.spec.tsx` (89 tests: 87 pass + 2 skipped; spec dir is `tests/components/ALMMasthead/`) | multi-slide heading/description, dots, both arrows, keyboard wiring; 177 claims agree (`claims-masthead.json`): 175 killed + 2 predicted survivors |
| `renderArrowButton`'s `onClick={() => swipe(...)}` for both `ChevronLeft`/`ChevronRight` | branch | FIXED | arrow clicks, wrap-around at both ends, dot/arrow state, focus, continue-button visibility |
| `primeDotsClickHandler`/`displaySelectedDot` (click a dot → parse index → `rotate(index)`) | branch | FIXED | dot click incl. same-dot and non-numeric target (`isNaN` guard) |
| Keyboard navigation (`keyup` listener on `slidesRef`, arrow-key direction dispatch) | branch | FIXED | keys 37/39 only, focus-in-dots guard; swipe left/right, excluded dots/continue button, no swipe wiring for a single slide (swipe detector itself mocked) |
| `getMastHeadVideo` / `videoPlayer` / `pausePlayer` (entire VIDEO masthead branch: player ready/error/timeupdate, `readyState >= 3` vs. `canplay` event) | branch | FIXED | `<source>` filtering, Brightcove attributes, script-load args, player ready (`readyState` 3 vs 2), `canplay`, error path, play rejection, `timeupdate` looping, pause/play on slide change |
| `isValidHttpsUrl` (try/catch URL-protocol validation for video `<source>` elements) | branch | FIXED | https URL validation via the video `<source>` filtering |
| `getMastHeadArray`'s per-announcement mapping (`actionUrl` http-prefixing, localized `contentMetaData`, video/image classification, Brightcove `LoadScript` call) | branch | FIXED | real `JsonApiParse` + `getPreferredLocalizedMetadata`, only `getAnnouncements` mocked: locale pick, alt-text fallback, `http://` prefixing, default masthead, undefined response; `props.mastHeads` precedence forcing IMAGE |
| `mastHeadsArray.length === 1` branch in `animateMastHead` (disables right arrow, hides dots, skips event-listener setup) | branch | FIXED | single-slide path (right arrow disabled, no dots, no listeners) asserted |
| `document.documentElement.style.setProperty('--prime-mh-height', ...)` effect | branch | FIXED | CSS variable read back off `document.documentElement` |
| `widget.attributes!.heading = GetTranslation(...)` (mutates the widget prop for the AEM "skip to masthead" link) | branch | FIXED | `widget.attributes.heading` asserted |
| `getMastHeadDimensions(size)` switch (`small`/`medium`/`moderate`/default) | branch | FIXED | every size and `objectFit` on mobile/tablet |
| `setTablistHighlightBox`'s offset/height math inside `animateMastHead` | note | CANNOT-DETERMINE (testability-limited) | jsdom reports `offsetTop`/`offsetWidth`/`offsetHeight` as `0` for every element, so this layout math is structurally unobservable in a jsdom unit test regardless of what's asserted — a real gap, but one that needs visual/e2e coverage rather than a better RTL test |
| `swipeEvents` wiring (real swipe-gesture detection) | note | CANNOT-DETERMINE — deferred | mocked to `jest.fn()` in this spec; its own branches belong to `almLib/utils` (`swipeDetector.spec.ts`, still pending) |

---

## almLib/components/NavMenu

**1/1 spec files audited (AREA COMPLETE) · ~55% protected-branch (estimate) · Verdict: ADEQUATE.** `ALMNavMenu.spec.tsx` (26 tests) is genuinely excellent on the parts it reaches: `isItemActive`'s full active-state matrix (exact route, pageId-derived path, catalog sub-path, and both submenu-parent-inherits-from-subItem variants) and `navigateToItem`'s 4 dispatch branches are all explicitly, correctly asserted — including a null-`almObject` guard and a non-catalog route-only item that should navigate nowhere. But the component's other headline feature — responsive overflow, where items that don't fit collapse into a "More" dropdown — is **entirely unreachable in this spec**: `visibleCount` only changes inside a `useEffect` that defers via a real (non-fake) `setTimeout(100)` + `requestAnimationFrame`, which no test advances or awaits, so `visibleCount` never leaves its initial `menuItems.length` value and `overflowItems` is always `[]`. That silently makes `renderMoreButton()` — the hover-triggered dropdown, its 3 mouse handlers, and the nested-submenu positioning inside it — 100% dead code for every one of the 26 tests, despite looking, at a glance, like a thoroughly tested file. Separately, the test file's own author left a comment (lines 265–268) documenting a real production bug — a pageId sub-item can never receive its own `dropdownItemSelected`/`isSelected`-icon highlight because the inner `isItemActive(subItem)` call strips `'page'` instead of `'page:'` from the id — but never converted that observation into an assertion that would pin the bug down (or prove it fixed). Zero flakiness (synchronous `fireEvent`/`userEvent`, `ResizeObserver` and the `mousedown` listener are properly cleaned up on unmount per the dedicated cleanup tests). Zero removable tests — every one of the 26 asserts something specific and real, just within the reachable half of the component.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMNavMenu](#almnavmenu) | ADEQUATE | 26 | 0 | 0 | `isItemActive`/`navigateToItem` exemplary; the entire "More" overflow dropdown is dead code because the real-timer visible-count effect never fires in any test |

### Per-file detail

#### ALMNavMenu — STRONG
26 tests · flaky 0 · removable 0

_Covered:_ `navigateToItem`'s 4 branches (null almObject, pageId→custom page, catalog route, route-only no-op); `isItemActive`'s exact-route/no-match/pageId-match/pageId-wrong-format/catalog-sub-path/submenu-parent-via-subItem-route/submenu-parent-via-subItem-pageId branches; hover-triggered submenu show/hide (aria-expanded + sub items appear/disappear); sub-item navigation + submenu auto-close after click; empty-`subItems` guard (no chevron/aria-haspopup); `renderIcon`'s `showIcons`/`iconName` gating; `layout`/`className` CSS composition; `automationId` presence; ResizeObserver disconnect + mousedown-listener registration on cleanup/mount.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| Entire "More" overflow system: `renderMoreButton()`, its 3 hover handlers (`handleButtonMouseEnter`/`Leave`, `handleDropdownMouseLeave`), `moreDropdownOpen` toggle, and nested-submenu positioning (`handleSubmenuEnter`, `nestedSubmenuPosition`) | branch | FIXED — see `ALMNavMenuOverflow.spec.tsx` (49 tests incl. 2 `it.skip`): fake timers for `setTimeout(100)` + `requestAnimationFrame`, mocked `offsetWidth`/`getBoundingClientRect`/`ResizeObserver`; width-fit loop and boundaries, insideHeader window fallback, More-dropdown hover/mousedown, nested-submenu positioning, active icons, sub-item navigation; 74/74 claims agree (`claims-comp-almnavmenu.json`). **Production bug (2 intended `it.skip` + 1 pinning test):** `isItemActive(subItem)` strips `'page'` instead of `'page:'`, so a pageId sub-item never gets its own highlight (visible submenu AND nested More submenu); the fix claim `pageid-subitem-highlight-fix` is killed only by the bug-pin test. Unreachable/untriggerable, not claimed: `handleItemClick` submenu branch (call sites guard `!hasSubmenu &&`), the `handleButtonMouseLeave` related-target guard and `moreDropdownRef.contains` check. Still untested (low): `submenuOpenLeft`, the `renderIcon` `!svgString` fallback |
| `calculateVisibleItems`'s own width-fitting logic (`estimateItemWidth`, the `layout`-based container-width calculation, the `containerWidth < 50`/`< 100` fallbacks, and the item-by-item fit loop) | branch | FIXED — see `ALMNavMenuOverflow.spec.tsx` (49 tests incl. 2 `it.skip`): fake timers for `setTimeout(100)` + `requestAnimationFrame`, mocked `offsetWidth`/`getBoundingClientRect`/`ResizeObserver`; width-fit loop and boundaries, insideHeader window fallback, More-dropdown hover/mousedown, nested-submenu positioning, active icons, sub-item navigation; 74/74 claims agree (`claims-comp-almnavmenu.json`). **Production bug (2 intended `it.skip` + 1 pinning test):** `isItemActive(subItem)` strips `'page'` instead of `'page:'`, so a pageId sub-item never gets its own highlight (visible submenu AND nested More submenu); the fix claim `pageid-subitem-highlight-fix` is killed only by the bug-pin test. Unreachable/untriggerable, not claimed: `handleItemClick` submenu branch (call sites guard `!hasSubmenu &&`), the `handleButtonMouseLeave` related-target guard and `moreDropdownRef.contains` check. Still untested (low): `submenuOpenLeft`, the `renderIcon` `!svgString` fallback |
| pageId sub-item's own `dropdownItemSelected` class / `isSelected` icon argument (`isItemActive(subItem)` called directly, using the top-level `pageId.replace(PAGE, '')` branch instead of the parent's `${PAGE}:`-stripping branch) | branch | FIXED — see `ALMNavMenuOverflow.spec.tsx` (49 tests incl. 2 `it.skip`): fake timers for `setTimeout(100)` + `requestAnimationFrame`, mocked `offsetWidth`/`getBoundingClientRect`/`ResizeObserver`; width-fit loop and boundaries, insideHeader window fallback, More-dropdown hover/mousedown, nested-submenu positioning, active icons, sub-item navigation; 74/74 claims agree (`claims-comp-almnavmenu.json`). **Production bug (2 intended `it.skip` + 1 pinning test):** `isItemActive(subItem)` strips `'page'` instead of `'page:'`, so a pageId sub-item never gets its own highlight (visible submenu AND nested More submenu); the fix claim `pageid-subitem-highlight-fix` is killed only by the bug-pin test. Unreachable/untriggerable, not claimed: `handleItemClick` submenu branch (call sites guard `!hasSubmenu &&`), the `handleButtonMouseLeave` related-target guard and `moreDropdownRef.contains` check. Still untested (low): `submenuOpenLeft`, the `renderIcon` `!svgString` fallback |
| `handleItemClick`'s own `item.isSubmenu && item.subItems?.length` branch (preventDefault + toggle `submenuOpen`) | branch | UNCOVERED — **unreachable/dead code** | both call sites of `handleItemClick` (line 305 top-level, line 447 in the More dropdown) already guard with `!hasSubmenu &&`, so `handleItemClick` is never invoked at all when `hasSubmenu` is true — the branch inside it can never execute regardless of any test |
| `handleClickOutside`'s actual close-on-outside-click behavior (`isOutside` check, closing `moreDropdownOpen`/`submenuOpen`) | branch | FIXED — see `ALMNavMenuOverflow.spec.tsx` (49 tests incl. 2 `it.skip`): fake timers for `setTimeout(100)` + `requestAnimationFrame`, mocked `offsetWidth`/`getBoundingClientRect`/`ResizeObserver`; width-fit loop and boundaries, insideHeader window fallback, More-dropdown hover/mousedown, nested-submenu positioning, active icons, sub-item navigation; 74/74 claims agree (`claims-comp-almnavmenu.json`). **Production bug (2 intended `it.skip` + 1 pinning test):** `isItemActive(subItem)` strips `'page'` instead of `'page:'`, so a pageId sub-item never gets its own highlight (visible submenu AND nested More submenu); the fix claim `pageid-subitem-highlight-fix` is killed only by the bug-pin test. Unreachable/untriggerable, not claimed: `handleItemClick` submenu branch (call sites guard `!hasSubmenu &&`), the `handleButtonMouseLeave` related-target guard and `moreDropdownRef.contains` check. Still untested (low): `submenuOpenLeft`, the `renderIcon` `!svgString` fallback |
| `renderIcon`'s `!svgString` fallback (`getIconByName` returns falsy) | branch | FIXED — see `ALMNavMenuOverflow.spec.tsx` (49 tests incl. 2 `it.skip`): fake timers for `setTimeout(100)` + `requestAnimationFrame`, mocked `offsetWidth`/`getBoundingClientRect`/`ResizeObserver`; width-fit loop and boundaries, insideHeader window fallback, More-dropdown hover/mousedown, nested-submenu positioning, active icons, sub-item navigation; 74/74 claims agree (`claims-comp-almnavmenu.json`). **Production bug (2 intended `it.skip` + 1 pinning test):** `isItemActive(subItem)` strips `'page'` instead of `'page:'`, so a pageId sub-item never gets its own highlight (visible submenu AND nested More submenu); the fix claim `pageid-subitem-highlight-fix` is killed only by the bug-pin test. Unreachable/untriggerable, not claimed: `handleItemClick` submenu branch (call sites guard `!hasSubmenu &&`), the `handleButtonMouseLeave` related-target guard and `moreDropdownRef.contains` check. Still untested (low): `submenuOpenLeft`, the `renderIcon` `!svgString` fallback |
| `submenuOpenLeft` (dropdown flips left when it would overflow the viewport) | note | CANNOT-DETERMINE (testability-limited) | jsdom's `getBoundingClientRect()` always returns zeros, so `rect.left + 200 > window.innerWidth` is always false in this environment — the true branch is structurally unreachable without a real layout engine or an explicit rect mock |

Suggested test to pin the documented sub-item highlight bug (Jest + RTL):
```tsx
it('KNOWN BUG: does not highlight a pageId sub item even when its path matches', () => {
  mockUseLocation.mockReturnValue({ ...mockLocation, pathname: '/page/456' } as any);
  renderNav();
  fireEvent.mouseEnter(screen.getByText('Menu').closest('li')!);
  // Documents current (broken) behavior — flip this assertion once the replace() pattern is fixed
  expect(screen.getByText('Sub Page').closest('button')!.className).not.toContain('dropdownItemSelected');
});
```

---

## almLib/components/NavigationBar

**1/1 spec files audited (AREA COMPLETE) · ~68% protected-branch (estimate) · Verdict: ADEQUATE.** `ALMNavigationBar.spec.tsx` (19 tests) thoroughly covers `showLogo()`/`showOrgName()`'s 3-way logo-styling logic (both substrings present, one absent, styling missing entirely → default-true), all 4 link/button hrefs (home, catalog, sign-up, sign-in) including a custom-URL variant, `getRegistrationsURLs` call-argument correctness, and the full mobile-menu lifecycle (opens on icon click, closes via its own close button, closes via any menu-option click). The real blind spot is `setActiveButtonCss` — the function that actually applies the active-tab border-highlight, invoked from the Home/Catalog links' `onClick` and from the mount/route-change `useEffect` (`setActiveTab`) — which is structurally unobservable in this spec: the `beforeEach` mock replaces `document.getElementById` with a factory that returns a **brand-new, disposable `<div>`** on every call, so even if `setActiveButtonCss` runs and sets `style.borderBottom` correctly, it's mutating an element no test (or the real DOM) ever holds a reference to. Zero flakiness (synchronous `fireEvent`, no timers). Zero removable tests — all 19 assert something concrete.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMNavigationBar](#almnavigationbar) | ADEQUATE | 19 | 0 | 0 | logo/name styling, hrefs, registration URLs, and mobile-menu toggle all solid; the active-tab border-highlight feature is unverifiable by construction (mocked `getElementById` returns throwaway nodes) |

### Per-file detail

#### ALMNavigationBar — STRONG
19 tests · flaky 0 · removable 0

_Covered:_ `showLogo()`/`showOrgName()`'s LOGO_NAME/single-keyword/missing-styling 3-way branches; `companyLogo`/`companyName` empty-string fallbacks; home/catalog/sign-up/sign-in href correctness (incl. custom registration URLs); `getRegistrationsURLs` called with the right `accountConfig`/`almDomain`; mobile-menu open (icon click), close (its own close button), and close (clicking any menu option); component still renders with an empty `attributes` object.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `setActiveButtonCss` (sets `homeButton`/`catalogButton` `style.borderBottom` to highlight the active tab) — invoked from `goToHomePage`/`goToCatalogPage`/`setActiveTab` | branch | FIXED — see `ALMNavigationBarActiveTab.spec.tsx` (12 tests on the real DOM; jsdom discards `var(...)`/`none` for `borderBottom` so each assignment is recorded per element): mount/click/route-change effects, duplicate `#home`/`#catalog` ids when the mobile menu opens, malformed JSON, null `accountData`; 26/26 claims agree (`claims-comp-almnavigationbar.json`); `guard-both-buttons` dropped as equivalent (both buttons always render) |
| `setActiveTab()`'s `window.location.pathname` HOME/CATALOG/neither branches (runs on mount and on every route change via the `useEffect([location])`) | branch | FIXED — see `ALMNavigationBarActiveTab.spec.tsx` (12 tests on the real DOM; jsdom discards `var(...)`/`none` for `borderBottom` so each assignment is recorded per element): mount/click/route-change effects, duplicate `#home`/`#catalog` ids when the mobile menu opens, malformed JSON, null `accountData`; 26/26 claims agree (`claims-comp-almnavigationbar.json`); `guard-both-buttons` dropped as equivalent (both buttons always render) |
| Duplicate `id="home"` / `id="catalog"` elements when the mobile menu is open (`getHomeButton()`/`getCatalogButton()` are reused verbatim inside `.mobileMenu`) | branch | FIXED — see `ALMNavigationBarActiveTab.spec.tsx` (12 tests on the real DOM; jsdom discards `var(...)`/`none` for `borderBottom` so each assignment is recorded per element): mount/click/route-change effects, duplicate `#home`/`#catalog` ids when the mobile menu opens, malformed JSON, null `accountData`; 26/26 claims agree (`claims-comp-almnavigationbar.json`); `guard-both-buttons` dropped as equivalent (both buttons always render) |
| `JSON.parse(accountJson.accountData)` on malformed input | branch | FIXED — see `ALMNavigationBarActiveTab.spec.tsx` (12 tests on the real DOM; jsdom discards `var(...)`/`none` for `borderBottom` so each assignment is recorded per element): mount/click/route-change effects, duplicate `#home`/`#catalog` ids when the mobile menu opens, malformed JSON, null `accountData`; 26/26 claims agree (`claims-comp-almnavigationbar.json`); `guard-both-buttons` dropped as equivalent (both buttons always render) |
| `accountData` falsy fallback to `{}` (`accountData ? ... : {}`) | branch | FIXED — see `ALMNavigationBarActiveTab.spec.tsx` (12 tests on the real DOM; jsdom discards `var(...)`/`none` for `borderBottom` so each assignment is recorded per element): mount/click/route-change effects, duplicate `#home`/`#catalog` ids when the mobile menu opens, malformed JSON, null `accountData`; 26/26 claims agree (`claims-comp-almnavigationbar.json`); `guard-both-buttons` dropped as equivalent (both buttons always render) |

---

## almLib/components/Notifications

**5/5 spec files audited (AREA COMPLETE) · ~65% protected-branch (estimate) · Verdict: mixed — 2 STRONG, 3 ADEQUATE.** `PrimeNotificationList` and `PrimeNotificationContainer` are excellently tested: loading/empty/populated states (incl. the loading-takes-priority-over-empty edge case and a live loading→loaded rerender), the 60-second poll-vs-open-list mutual exclusion (verified with real `jest.advanceTimersByTime` across two ticks), and click-outside-to-close (real document-level clicks, not just handler registration) are all meaningfully asserted. The other three files are ADEQUATE: `PrimeAnnouncementContainer`'s own dialog-dismiss behavior is never exercised (nothing in the suite ever sets `isOpen` to `false`); `PrimeNotificationItem`'s 5-way icon-selection `switch` only has its `'announcement'` case verified — `Alert`/`Star`/`AlertCircleFilled`/`EditCircle` are never individually asserted; and `PrimeNotificationText` — the most intricate file in the group, doing manual placeholder-index arithmetic on two `{{{name0}}}`/`{{{name1}}}` tokens — never exercises the "name1 appears before name0" reversed-order branch (a distinct half of its core algorithm) or the double-brace `{{name0}}`/`{{name1}}` fallback forms. Along the way, two handlers turned out to be genuinely dead code: `PrimeAnnouncementContainer.handleKeyPress` and `PrimeNotificationList.handleKeyPress`/`handleAnyKeyPress` are defined but never wired to any `onKeyDown` in either component's JSX, so they can never fire regardless of what a test does. Zero flakiness across all 5 files (`PrimeNotificationContainer`'s spec is the one file using timers, and does so correctly with `jest.useFakeTimers()`/`advanceTimersByTime` inside `act()`). Zero removable tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [PrimeAnnouncementContainer](#primeannouncementcontainer) | ADEQUATE | 11 | 0 | 0 | content/video-vs-non-video rendering solid; the dialog's own dismiss path is never exercised, and `handleKeyPress` is dead code |
| [PrimeNotificationContainer](#primenotificationcontainer) | STRONG | 14 | 0 | 0 | toggle/badge/click-outside/polling all thoroughly and correctly tested with real fake-timer assertions; `openAnnouncement=true` and the cross-component `redirectToLoPage` flow are the gaps |
| [PrimeNotificationItem](#primenotificationitem) | ADEQUATE | 11 | 0 | 0 | thumbnail-gating and date formatting solid; 4 of the 5 icon-`switch` branches are never distinguished, and the `addPointer` className branch is unasserted |
| [PrimeNotificationList](#primenotificationslist) | STRONG | 12 | 0 | 0 | loading/empty/populated states and `useLoadMore` wiring exemplary; `handleKeyPress`/`handleAnyKeyPress` are dead code (never attached to any element) |
| [PrimeNotificationText](#primenotificationtext) | ADEQUATE | 12 | 0 | 0 | the common single-placeholder and feedback-channel cases are well covered; the "name1-before-name0" reversed-order branch and the double-brace placeholder fallback are entirely untested |

### Per-file detail

#### PrimeAnnouncementContainer — STRONG
11 tests · flaky 0 · removable 0

_Covered:_ description text + "Sent On" date rendering (incl. locale passthrough to `modifyTimeDDMMYY`); VIDEO content type renders an iframe with the correct composed `src` (videoId/assetId/assetType/authKey/almBaseURL) and `allow`/`loading` attributes; IMAGE/TEXT content types render no iframe.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `clickHandler` / `isOpen` false-transition (dialog dismiss, via the Awesome-style close path and via `DialogContainer`'s real `onDismiss`) | branch | FIXED — see `PrimeAnnouncementContainerDismiss.spec.tsx` (4 tests): dismissal via Escape and the dialog's Dismiss button. `handleKeyPress` is dead code (noted only) |
| `handleKeyPress` (would call `clickHandler` on `Enter`) | branch | UNCOVERED — **dead code** | the function is defined but never attached via `onKeyDown` (or any handler) to any element in the component's JSX; it can never execute no matter what a test does |
| `videoHtml`'s `: <ALMLoader />` else-branch | branch | UNCOVERED — **dead code** | the only render site is `{contentType === VIDEO && videoHtml}`, so when `contentType !== VIDEO` the whole expression short-circuits to `false` before `videoHtml` (which would have been `<ALMLoader/>`) is ever inserted into the DOM — the else-branch is computed but structurally unreachable in render |

#### PrimeNotificationContainer — STRONG
14 tests · flaky 0 · removable 0

_Covered:_ bell button render + title; unread-count badge shown/hidden; notification list shown/hidden on toggle + `fetchNotifications`/`markReadNotification` dispatch on the correct transition; list item count passthrough; real click-outside-closes vs click-inside-stays-open (via genuine `document` click events, not just listener registration); 60-second poll firing twice under `advanceTimersByTime`, and poll suppression while the list is open; announcement container absent on initial render.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `openAnnouncement && <PrimeAnnouncementContainer>` true branch | branch | FIXED — see `PrimeNotificationContainerFlows.spec.tsx` (4 tests): announcement open/dismiss flow and mark-read-then-redirect ordering. `PrimeNotificationList.handleKeyPress`/`handleAnyKeyPress` are dead code (noted only) |
| `redirectToLoPage` (`await markReadNotification(); redirectOverviewPage(notif);`) | branch | CANNOT-DETERMINE — cross-component | passed to the mocked `PrimeNotificationList` as a prop but never invoked by it; exercising this requires an integration path through the real `PrimeNotificationList` → `PrimeNotificationItem` → `PrimeNotificationText` click chain, which no spec in this group wires up end-to-end |

#### PrimeNotificationItem — STRONG
11 tests · flaky 0 · removable 0

_Covered:_ renders as `<li>` wrapping `PrimeNotificationText`; announcement-channel icon shown/hidden; thumbnail shown for non-TEXT announcement content, hidden for TEXT content and for non-announcement notifications; thumbnail click calls all 3 setters with correct args; `modifyTime` called with `dateCreated` + current locale.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `IconHtml`'s `CERTIFICATION`+`completionReminder` (`Alert`), `COURSE`+`completed` (`Star`), `COURSE`+`sessionReminder` (`AlertCircleFilled`), `COURSE`+`l1FeedbackPrompt` (`EditCircle`), and the true-default (`AlertCircleFilled`) cases | branch | FIXED — see `PrimeNotificationItemIcons.spec.tsx` (19 tests): one per icon-switch branch plus the cursor-class branch; `i-session-type` dropped as equivalent (the default case also returns `AlertCircleFilled`) |
| `addPointer` (`notification.announcement ? styles.pointer : styles.cursorDefault`) | branch | FIXED — see `PrimeNotificationItemIcons.spec.tsx` (19 tests): one per icon-switch branch plus the cursor-class branch; `i-session-type` dropped as equivalent (the default case also returns `AlertCircleFilled`) |

#### PrimeNotificationList — STRONG
12 tests · flaky 0 · removable 0

_Covered:_ `notifications?.length > 0` for populated/empty/`null`/`undefined`; `isLoading` true/false incl. loading-hides-empty-state-text and a real loading→loaded rerender transition; one `PrimeNotificationItem` per notification; `useLoadMore` called with the right `items`/`callback`/`containerId`/`elementRef`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `handleKeyPress` (Tab/Shift+Tab/ArrowDown/ArrowUp with `currId` boundary clamping) and `handleAnyKeyPress` | branch | UNCOVERED — **dead code** | neither function is attached to any element via `onKeyDown` (or otherwise) anywhere in the returned JSX; all 4 keyboard-navigation branches, including the `currId` clamping at both ends, are unreachable regardless of any test |

#### PrimeNotificationText — STRONG
12 tests · flaky 0 · removable 0

_Covered:_ `ReplaceLoTypeWithAccountTerminology` called for course/program/certification on every render; single-placeholder (`{{{name0}}}`) learningObject-link rendering + click → `redirectOverviewPage`; date-type placeholder → `modifyTimeDDMMYY`; session-reminder-channel placeholder → `modifyTimeForSessionReminderNotif` with `modelIds[1]`; feedback-channel name1-stripping (both `course::l1FeedbackPrompt` and `learningProgram::l1Feedback`); announcement notifications overriding the click handler to open the announcement instead of redirecting.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `name1 > name0` reversed-order branch (else of `name1 > name0 \|\| name1 === -1`, lines 104–112 — swapped `loStr1`/`loStr2` and `str1Type`/`str2Type` assignment) | branch | FIXED — see `PrimeNotificationTextPlaceholders.spec.tsx` (18 tests + 1 `it.skip`): reversed order with a realistic non-identity translation, double-brace and mixed forms, feedback stripping, terminology; claims in `claims-comp-notifications.json` (71/71 agree). **Production bug (`it.skip` + a pinning test):** in reversed layout, with `{{{name1}}}` at index 0, the `name1 > 0` gate drops the name0 link; the `t-second-link-fix-index0` claim is killed only by the bug-pin test |
| Double-brace placeholder forms `{{name0}}`/`{{name1}}` (the fallback when the triple-brace `indexOf` returns `-1`) | branch | FIXED — see `PrimeNotificationTextPlaceholders.spec.tsx` (18 tests + 1 `it.skip`): reversed order with a realistic non-identity translation, double-brace and mixed forms, feedback stripping, terminology; claims in `claims-comp-notifications.json` (71/71 agree). **Production bug (`it.skip` + a pinning test):** in reversed layout, with `{{{name1}}}` at index 0, the `name1 > 0` gate drops the name0 link; the `t-second-link-fix-index0` claim is killed only by the bug-pin test |
| `getLearningObjClass`'s `''` (non-`learningObject`) branch | branch | FIXED — see `PrimeNotificationTextPlaceholders.spec.tsx` (18 tests + 1 `it.skip`): reversed order with a realistic non-identity translation, double-brace and mixed forms, feedback stripping, terminology; claims in `claims-comp-notifications.json` (71/71 agree). **Production bug (`it.skip` + a pinning test):** in reversed layout, with `{{{name1}}}` at index 0, the `name1 > 0` gate drops the name0 link; the `t-second-link-fix-index0` claim is killed only by the bug-pin test |

---

## almLib/components/PrlPreferenceSection

**4/4 spec files audited (AREA COMPLETE) · ~85% protected-branch (estimate) · Verdict: STRONG-to-EXEMPLARY.** This is the best-tested area so far in the audit — 80 tests across 4 files, with a house style of asserting *exact* computed values (which specific radio is `checked`, the exact object passed to `onSelectionChange`, the exact `saveUserRecommedations` payload) rather than mere presence checks. `PrlPreference.tsx` and `PrlPreferenceSection.tsx` in particular exercise nearly every meaningful conditional: the mobile/desktop × edit/view × levels-enabled interaction matrix (chips-screen vs. levels-screen, Next/Back transitions, levels-screen reset on exiting edit mode), `isSaveEnabled()`'s products/roles combinations, and the full `handleSave` success/error/loading/missing-id lifecycle (incl. the dialog-close-on-mobile-success path and the console-logged error path). Zero flakiness (synchronous `fireEvent`, async work correctly awaited via `act(async () => {})`). Zero removable tests. The real gaps are narrow: `PrlLevelSelector`'s `getLevelString` switch runs on every render but its actual label text (Beginner/Intermediate/Advanced) is never asserted, so swapping two cases would slip through; `PrlChips`'s `isEmptyJson(props.options)` gate is only ever exercised with `null`/`[]` inputs that already produce "no chips" via `.map`, never with a literal `{}` that would make the gate itself the reason nothing renders; and `PrlPreferenceSection`'s window-`resize` listener is only ever validated by pre-setting `window.innerWidth` before render, never by firing an actual `resize` event after mount.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [PrlChips](#prlchips) | STRONG | 12 | 0 | 0 | Map/Array selection state and toggle dispatch both exemplary; the `isEmptyJson` true-branch is never actually the reason nothing renders |
| [PrlLevelSelector](#prllevelselector) | STRONG | 14 | 0 | 0 | pre-selection, level-source variants, and the non-function `onChangeHandler` guard all covered; `getLevelString`'s label text itself is never asserted |
| [PrlPreference](#prlpreference) | EXEMPLARY | 24 | 0 | 0 | view/edit modes, both `useEffect`s, mobile chips↔levels screen transitions, and add/remove/update-level all precisely asserted — no material gaps found |
| [PrlPreferenceSection](#prlpreferencesection) | EXEMPLARY | 30 | 0 | 0 | rendering gates, `getData`'s 3 conditional API calls, save enable/disable, and the full save lifecycle (success/error/loading/mobile-dialog-close) all precisely asserted; only the `resize` listener itself is unexercised |

### Per-file detail

#### PrlChips — STRONG
12 tests · flaky 0 · removable 0

_Covered:_ one chip per option; radiogroup role + aria-label from prop; selection state for both `Array` and `Map`-shaped `selectedOptions` (selected/unselected/empty-map); toggle click dispatches `onAdd` XOR `onRemove` with the correct item.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `!isEmptyJson(props.options)` gate, specifically its `true`-input case (`options` literally `{}`) | branch | FIXED | `rendering_emptyObjectOptions_rendersNoChipsAndDoesNotThrow` (real `{}` input — `.map` on `{}` would throw without the gate); mutations (remove / invert gate) validated killed (`claims-prl-chips.json`) |
| `props.radioGroupAriaLabel \|\| FIXED | `rendering_noRadioGroupAriaLabel_fallsBackToEmptyAriaLabel`; mutation (drop `|| ''`) validated killed | UNCOVERED (low severity) | every test supplies a `radioGroupAriaLabel`; the omitted-prop default is never exercised |

#### PrlLevelSelector — STRONG
14 tests · flaky 0 · removable 0

_Covered:_ one radiogroup + h3 per criterion, correct radio count for both `levels.names`-shaped and plain-array `levels`; header shown/hidden; pre-selected radio matches `item.levels[0]`, defaulting to `ADVANCED` for empty/undefined `levels`; `onChangeHandler` called with the correct updated item + level, and the `typeof props.onChangeHandler === 'function'` guard verified not to throw when the prop is omitted; `aria-labelledby`/`name` grouping.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getLevelString`'s beginner/`INTERMEDIATE`/`ADVANCED` `switch` — the actual rendered label text | branch | FIXED | new 'Level label text' describe: each level's own message id via an IntlProvider with distinct messages, unrecognized level → Beginner, English defaults with no translations; 8/8 mutations (ids, default messages, missing `break`, removed case) killed (`claims-prl-levelselector.json`) |

#### PrlPreference — EXEMPLARY
24 tests · flaky 0 · removable 0

_Covered:_ view-mode heading + comma-joined criteria names (incl. `null`/`empty` criteria); both `useEffect`s (`selectedCriteria` prop sync via rerender, `isLevelsScreen` reset on exiting edit mode); edit-mode chips-only vs. chips+levels vs. levels-disabled; `addSelected`/`removeSelected`/`updateLevel` incl. the `!item?.id` → `console.error` guard; levels-enabled → new item gets `[ADVANCED]`, levels-disabled → `undefined`; full mobile chips↔levels-screen Next/Back transition matrix incl. the Next button's `disabled` state and the desktop no-navigation case.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

#### PrlPreferenceSection — EXEMPLARY
30 tests · flaky 0 · removable 0

_Covered:_ `isRecommendationEnabled` gating (disabled/null-account/wrong-item-type); `getData`'s 3 conditional API calls across all enabled/disabled combinations; `handleEdit`/`handleCancel` incl. mobile dialog open/close and selection reset on cancel; `isSaveEnabled`'s products/roles combinations; full `handleSave` lifecycle — missing-id no-op, in-progress loader+disabled button, success (view-mode return + mobile dialog close), and rejection (stays in edit mode + exact console.log error message).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `window.addEventListener('resize', handleResize)` effect | branch | FIXED | 4 new tests (desktop→mobile and mobile→desktop via a real `resize` event, exactly-768 boundary, listener removed on unmount with the same reference); 5 mutations killed (`claims-prl-preferencesection.json`) |
| `isSaveEnabled()`/`getHeading()`'s final fallback (`productsEnabled` and `rolesEnabled` both false) | branch | FIXED | new 'neither products nor roles enabled' describe: empty heading, Save stays disabled; mutations (`return true` / non-empty heading) killed |

---

## almLib/components/PrlWizard

**1/1 spec files audited (AREA COMPLETE) · ~45% protected-branch (estimate) · Verdict: WEAK.** `PrlWizard.spec.tsx` (13 tests) is a 545-line multi-step wizard covered by exactly one interaction path: start → Products step → Next → Roles step (= last step, since the mocked `getProductsData`/`getRolesData` each contribute one step and `getLevelsData` contributes none) → Finish. That path's surrounding lifecycle is genuinely well tested — `init()`'s enabled/disabled branches, `getData()`'s show/cannot-show/network-error 3-way, the `ALM_RELOAD_PRL_FRAME` re-init event and its cleanup on unmount, and the happy-path save payload are all correctly asserted. But because `account.prlCriteria` always has both `products` and `roles` enabled (and `getIsProductsEnabled`/`getIsRolesEnabled` are hardcoded `true`), and the wizard never actually reaches a LEVELS step, a large fraction of the component's own branching is dark: the entire LEVELS step (and the header-text swap in `getLevelSelectorHtml` depending on which step precedes it), the back button (both its render-gate and its click behavior), all 4 chip add/remove handlers (the mock even exposes `chip-add`/`chip-remove` test buttons that no test ever clicks), `updateLevel` end-to-end, the products-only/roles-only step-indicator and arrow-hidden variants, and the submit-in-progress loader are all unexercised. Zero flakiness (`waitFor`/`act` used correctly around the async init chain and the reload event). Zero removable tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [PrlWizard](#prlwizard) | STRONG | 67 (+2 skipped) | 0 | 0 | LEVELS step, back, chips, `updateLevel`, indicator variants, submit closed; 131 claims agree; 2 real production bugs (second LEVELS step `findIndex`, `#`-prefixed focus id) |

### Per-file detail

#### PrlWizard — STRONG
13 tests · flaky 0 · removable 0

_Covered:_ `init()`'s `prlCriteria.enabled` true/false; `getData()`'s `checkIfWeCanShowPRLWizard` true/false and `getUserRecommendationPreferences` rejection, each correctly transitioning view + `SendMessageToParent` event; `ALM_RELOAD_PRL_FRAME` re-triggering `init` and the listener being removed on unmount; `startWizard` transitioning to the wizard view; the Products→Roles→Finish forward navigation with `isNextButtonEnable` disabling the Next button; the happy-path `submitRecommendations` payload and its rejection → error view.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| Entire LEVELS wizard step (`getLevelSelectorHtml`'s header-text swap based on the preceding step, `getLeftContainerStepHtml`'s LEVELS branch, `isChooseProductEnabled`/`isChooseRoleEnabled`'s LEVELS-aware conditions) | branch | FIXED — see `PrlWizard.behavior.spec.tsx` (55 tests, real `prlWizardUtils`; only PrlChips/PrlLevelSelector and the data hook stubbed) | LEVELS step header swap, left-container LEVELS branch, `isChooseProductEnabled`/`isChooseRoleEnabled` LEVELS-aware conditions; 131 claims agree (`claims-prlwizard.json`). **BLOCKED sub-row (production bug, `it.skip`):** with both products and roles levels enabled the steps are `[PRODUCTS, LEVELS, ROLES, LEVELS]` but step lookups use `findIndex(currentStep)`, which always finds the FIRST LEVELS — so the second levels step lists products again, `updateLevel` only ever targets products, and Back from the second levels step jumps to PRODUCTS |
| `proceedBack` and the back button's render gate (`currentStepIndex > 0 && numberOfSteps > 1`) | branch | FIXED | back button gate and `proceedBack` driven |
| `addSelectedProducts`/`removeSelectedProducts`/`addSelectedRoles`/`removeSelectedRoles` | branch | FIXED | the 4 chip add/remove handlers via the stub's test buttons |
| `updateLevel` (the `!item?.id` guard, and the products-vs-roles-levels-enabled dispatch) | branch | FIXED | `updateLevel`: products branch, roles branch, unknown id, missing id/detail. Four provably-equivalent mutants not claimed (the two `index > -1` guards, roles-branch `levelsEnabled` and `enabled` checks) |
| Products-only / roles-only step-indicator and `arrowHtml` variants | branch | FIXED | products-only / roles-only indicator and arrow variants and each criteria combination |
| `isSubmitInProgress` loader span during `submitRecommendations` | branch | FIXED | loader state, payload, save error and no-stored-items submit |
| `startWizard`'s `focusOnWizardStep(`#${currentStep}`)` call | branch | NOT TESTED — **production bug confirmed** | `focusOnWizardStep('#…')` passes a `#`-prefixed string to `getElementById`, so it never matches and focus never moves; `startWizard` also passes the stale empty `currentStep`. Noted in the claims file, not tested |
| `selectAtLeatOneHTML` warning message content | branch | FIXED | hint text asserted |

---

## almLib/components/SessionConflict

**1/1 spec files audited (AREA COMPLETE) · ~95% protected-branch (estimate) · Verdict: CLEAN.** `SessionConflictDialog` is not really a rendered component — it's an `async` function called directly (`await SessionConflictDialog(props)`) that builds JSX and hands it to an injected `confirmationDialog` callback. Its only real logic is the `.map` over `conflictingSessionsList` (tested with 1 and 2 sessions) and a `setTimeout(handleEnrollment, delay)` (tested at the exact boundary — 499ms not yet fired, 500ms fired, plus a separate 100ms case). The click-to-navigate span and both translation messages are also directly asserted. Zero flakiness (`jest.useFakeTimers()`/`advanceTimersByTime` used correctly). Zero removable tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [SessionConflictDialog](#sessionconflictdialog) | CLEAN | 6 | 0 | 0 | list rendering, click-navigate, and delay timing (incl. exact boundary) all precisely asserted; no real gaps |

### Per-file detail

#### SessionConflictDialog — CLEAN
6 tests · flaky 0 · removable 0

_Covered:_ `confirmationDialog` called with title/message-JSX/button-labels/callback; session list content (course name, resource name) for 1 and 2 conflicting sessions; click on a session navigates with the correct `trainingId`/`instanceId`; the enrollment callback's `setTimeout` delay, verified at the exact boundary (499ms not yet, 500ms/100ms fired).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

## almLib/components/Sidebar

**1/1 spec files audited (AREA COMPLETE) · ~78% protected-branch (estimate) · Verdict: STRONG.** `ALMSidebar.spec.tsx` (20 tests) thoroughly covers `navigateToItem`'s guard chain (null `almObject`, missing `navigateToCustomPage`, custom-page vs. catalog vs. neither) for both top-level and submenu items, active-state detection (exact route match, partial-path non-match, empty/root pathname), and the full hover-driven submenu lifecycle (show on parent enter, stay open when hovering the submenu itself, hide on leaving either, hide after clicking an item, `aria-expanded` toggling). Zero flakiness (`waitFor` used appropriately around state-driven DOM changes). Zero removable tests. The real gaps: `isItemActive`'s `item.subItems.some(...)` branch — which should make a submenu *parent's own* `menuLinkSelected` CSS class reflect an active child route — is never asserted via the parent's `className` (only the *child's* own, separately-computed `aria-current` is checked, via a different code path in `renderSubmenu`); `handleSubmenuMouseEnter`'s positioning (`submenuTop`, the `style.top`/`maxHeight` it drives) and its `scrollTop = 0` reset are never asserted; and `showIcons={false}` is never tested at the component level (only implied by fixtures that happen to omit `iconName`).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMSidebar](#almsidebar) | STRONG | 20 | 0 | 0 | navigation guards, active-state, and submenu hover lifecycle all thoroughly tested; parent-active-via-child-route CSS class, submenu positioning, and `showIcons=false` are the gaps |

### Per-file detail

#### ALMSidebar — STRONG
20 tests · flaky 0 · removable 0

_Covered:_ `navigateToItem` guard chain (null almObject, missing method, pageId→custom page, catalog route, neither) for top-level and submenu items; `isItemActive`'s exact-route match/non-match/partial-path/empty/root-pathname cases; submenu show-on-hover, stay-open-on-submenu-hover, hide-on-leave (parent and submenu), hide-after-item-click, `aria-expanded` toggling; empty-`subItems` suppresses the submenu entirely.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `isItemActive`'s `item.subItems.some(...)` branch, specifically its effect on the *parent's own* `menuLinkSelected` class | branch | FIXED — see `ALMSidebarGaps.spec.tsx` (18 tests): parent `menuLinkSelected` when a child route matches asserted via className, submenu positioning/scroll-reset, `showIcons={false}`; 19/19 claims agree (`claims-comp-almsidebar.json`, 17 killed + 2 documented survivors). Two `renderIcon` guards are unreachable (callers already check `showIcons && iconName`): `icons-showIcons-ignored-render`, `icons-noiconname-guard` |
| `handleSubmenuMouseEnter`'s `setSubmenuTop(...)` (positioning) and `document.getElementById(...).scrollTop = 0` (scroll reset) | branch | FIXED — see `ALMSidebarGaps.spec.tsx` (18 tests): parent `menuLinkSelected` when a child route matches asserted via className, submenu positioning/scroll-reset, `showIcons={false}`; 19/19 claims agree (`claims-comp-almsidebar.json`, 17 killed + 2 documented survivors). Two `renderIcon` guards are unreachable (callers already check `showIcons && iconName`): `icons-showIcons-ignored-render`, `icons-noiconname-guard` |
| `renderIcon`'s `!showIcons` branch and `!svgString` fallback | branch | FIXED — see `ALMSidebarGaps.spec.tsx` (18 tests): parent `menuLinkSelected` when a child route matches asserted via className, submenu positioning/scroll-reset, `showIcons={false}`; 19/19 claims agree (`claims-comp-almsidebar.json`, 17 killed + 2 documented survivors). Two `renderIcon` guards are unreachable (callers already check `showIcons && iconName`): `icons-showIcons-ignored-render`, `icons-noiconname-guard` |

## almLib/components/Social

**3/3 spec files audited (AREA COMPLETE) · ~65% protected-branch (estimate) · Verdict: mixed, and the whole area is dead code.** Every one of the 6 production files under `Social/` — the 3 with specs (`LeftSideBar`, `RightSideBar`, `SectionLine`) and 3 without (`Social.tsx`, `ShareToSocial.tsx`, `SideSections.tsx`) — opens with `/** Please Do not use this Component. */`, and none of them is imported anywhere in `almLib` outside their own directory (confirmed by search) — an orphaned legacy sub-tree, similar to `Badgr.tsx` found earlier in the `Badges` area. Within that scope, `SectionLine` (12 tests) is EXEMPLARY: its thumbnail-selection `switch`, the `type !== SKILLS && src` override rule, and the count/`0`-vs-absent metadata branches are all precisely covered, including the subtle "SKILLS type ignores `src`" and "`count={0}` renders nothing" edge cases. `RightSideBar` (10 tests) covers its 3 section-visibility gates well, but a real bug slipped through: the `followData`/`leaderBoard` `<Section>` calls never pass a `data` prop at all (only the `skillsData` one does), so those two sections' item lists are silently always empty no matter what `followData`/`leaderBoard` contain — the tests only check header-text visibility for those two, unlike the skills section where item *count* is explicitly asserted. `LeftSideBar` (7 tests) covers the board-toggle callback and favorites list well, but has a dead `keyPressHandle` (defined, never wired to `onKeyDown`) and never asserts the `gridElement1`/`gridElement2` hover-class DOM toggle that `loadMyBoardsPage` performs. Zero flakiness. Zero removable tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [LeftSideBar](#leftsidebar) | STRONG | 12 | 0 | 0 | hover-class toggle asserted; dead `keyPressHandle` documented via skip |
| [RightSideBar](#rightsidebar) | ADEQUATE | 12 (+2 skipped) | 0 | 0 | skills section asserted; follow/leaderboard `data` bug blocked (skips) |
| [SectionLine](#sectionline) | EXEMPLARY | 12 | 0 | 0 | thumbnail-selection switch, src-override rule, and count/zero/absent metadata branches all precisely covered; no material gaps |

### Per-file detail

#### LeftSideBar — ADEQUATE
7 tests · flaky 0 · removable 0

_Covered:_ `loadMyBoardsPage(true)` called on mount; clicking "My Boards"/"all Boards" calls `loadMyBoards` with the correct boolean; favorites list renders one navigable item per `favBoards` entry (incl. correct id per click, and zero items for an empty array).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `keyPressHandle` (Enter key → `loadMyBoardsPage`) | branch | BLOCKED / dead code | `it.skip` with the intended Enter-key behaviour (`LeftSideBar.behavior.spec.tsx`); two known-survivor claims. `keyPressHandle` is still never wired to `onKeyDown` |
| `loadMyBoardsPage`'s `gridElement1`/`gridElement2` hover-class toggle (`classList.add`/`remove(styles.hovered)`) | branch | FIXED — see `LeftSideBar.behavior.spec.tsx` (5 tests) | asserts which grid gets `hovered` on mount, after each label click and each icon click, plus the icon click args |

#### RightSideBar — ADEQUATE
10 tests · flaky 0 · removable 0

_Covered:_ skills/follow/leaderboard section header shown exactly when the corresponding prop is provided (incl. all-three and none-provided combinations); skills section renders one `SectionLine` per `skillsData` entry (incl. zero for an empty array).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `followData`/`leaderBoard` `<Section>` calls never pass a `data` prop | branch | BLOCKED on a production bug | follow/leaderboard `<Section>` still never receive `data`; 2 intended-behaviour `it.skip` tests (`RightSideBar.behavior.spec.tsx`) + 3 known-survivor claims; 2 passing tests added on the skills section (names/type/src, `<h1>`). `claims-social.json`: 23 claims, 19 killed + 4 documented survivors. **Grep confirms nothing outside `Social/` imports these components** (only `SocialLearningPage` is exported from `Social/index.tsx`, unconsumed) — owners may prefer deleting the whole tree over fixing the bug |

#### SectionLine — EXEMPLARY
12 tests · flaky 0 · removable 0

_Covered:_ thumbnail `switch` on `type` (FAVOURITES→Archive, SKILLS→Send, unrecognized→none); the `type !== SKILLS && src` override (image wins for FAVOURITES+src and unrecognized+src, but SKILLS explicitly ignores `src` and keeps the Send icon); `count` truthy/`0`/absent metadata rendering with the LEADERBOARD-vs-other "Points"/"Posts" label swap; title rendering with `tabIndex`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | all meaningful branches protected; no removable tests |

## almLib/components/StarRatingSubmitDialog

**1/1 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: EXEMPLARY.** 13 tests precisely cover the submit button's enabled/disabled gating on `rating === ratingGiven`, the full success flow (`updateRating` resolves → success message + live-region announcement → exact 5-second auto-hide via `advanceTimersByTime` → rating form rerenders with the *newly submitted* rating, not the original), the error flow (rejection → success message never shown), and the `ratingGiven` prop-sync effect via `rerender`. Zero flakiness (fake timers used correctly, `act(async () => { await Promise.resolve(); })` to flush the submit promise). Zero removable tests. Two minor gaps: `rating` being falsy (`0`) never reaches the `if (rating)` guard in any test, and `errorOnSubmit` is set to `true` on a failed submit but is never read anywhere in the render output — dead state, so the only way the error path is verified is negatively (success message absent), not by any positive error UI.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [StarRatingSubmitDialog](#starratingsubmitdialog) | EXEMPLARY | 13 | 0 | 0 | disabled-gating, full success lifecycle (incl. exact 5s auto-hide), and error path all precisely tested; `rating=0` edge case and dead `errorOnSubmit` state are the only gaps |

### Per-file detail

#### StarRatingSubmitDialog — EXEMPLARY
13 tests · flaky 0 · removable 0

_Covered:_ submit button disabled when `rating === ratingGiven`, enabled after a star change; star click updates displayed rating; `ratingGiven` prop change resyncs internal `rating` via rerender; submit calls `updateRating` with the new rating + `trainingInstance.id` only when rating changed; submit success shows the success message (incl. via the `aria-live` region) and hides the rating form; success message auto-hides after exactly 5000ms and the form then shows the *submitted* rating; submit rejection never shows the success message; the live region's `aria-live`/`aria-atomic`/`aria-relevant` attributes.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `if (rating)` guard when `rating` is falsy (e.g. `0`) | branch | FIXED | `submit_ratingClearedToZero_doesNotCallUpdateRatingNorShowSuccess`; 2/2 mutations killed (`claims-starrating-zero.json`) |
| `errorOnSubmit` state | note | dead state | set to `true` in the `catch` block but never read anywhere in the component's render output — there is no positive error-UI branch for any test to protect, only the indirect "success message didn't appear" inference |

---

## almLib/components/UserProfile

**1/1 spec files audited (AREA COMPLETE) · ~68% protected-branch (estimate) · Verdict: STRONG.** A single ~130-line component whose logic is entirely in functions-inside-the-component (5 handlers + `isEditImageState` + 5 render conditionals). The suite (13 tests) is behavior-focused and drives real user actions — every state transition it asserts is checked on rendered output (button text appearing/disappearing) or on a boundary callback (`updateProfileImage`/`deleteProfileImage`/`cancelUploadFile` args), never on internal state. **Flakiness: confirmed absent** — ran the spec 6× with `--runInBand` (13/13 passing each time), which matters here because the file combines `jest.useFakeTimers()`, `waitFor`, and un-awaited React-Spectrum `onPress` clicks (user-event v7 synchronous); no order dependence or timer race surfaced. Zero removable tests (the two upload tests hit different loop branches; the paired delete/cancel tests split the call-assertion from the UI-reset assertion — all four distinct). Three real gaps, all on the upload path: (1) the *successful*-upload reset is executed-only, (2) the progress-polling interval is never advanced or asserted, (3) the no-image-file selection crashes on `file.name` and is untested.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMUserProfile](#almuserprofile) | STRONG | 13 | 0 | 0 | every asserted state transition is on observable output; upload success-reset, progress-polling, and the no-image crash path are the gaps |

### Per-file detail

#### ALMUserProfile — STRONG
13 tests · flaky 0 (confirmed by 6× run) · removable 0

_Covered:_ file input `accept="image/*"`; name/email/avatar-src/alt render; initial state shows only "Change image"; `changeImageClickHandler` → Edit + Delete shown & Change hidden; `deleteImage` calls `deleteProfileImage` **and** exits edit state; `imageUploaded` image-file filter (single image → `updateProfileImage('photo.jpg', file)`; mixed text+image → skips text, uploads the image); uploading state shows "Uploading..." & hides "Change image"; `cancelClickHandler` calls `cancelUploadFile('test.jpg')` from store **and** resets to normal; `startFileUpload` (edit-icon press) triggers the hidden input's `.click()`; empty `avatarUrl` renders `<img src="">`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `imageUploaded` post-success reset (`setIsUploading(false)` / `setChangeImage(false)` after `await updateProfileImage` resolves) | branch | FIXED | 'upload completion' describe (resolved upload returns to Change image; leaves edit state); mutations (drop `setIsUploading(false)` / `setChangeImage(false)`) killed (`claims-userprofile-gaps.json`) |
| `imageUploaded` progress polling (`setInterval(updateFileUpdateProgress, 500)` → `setFileUploadProgress(store…uploadProgress)` → `<ProgressBar value>`) | branch | FIXED | 'upload progress' describe: reset to 0 on start, 499ms vs 500ms, both bars updated, interval cleared after resolve; 5 mutations killed |
| `imageUploaded` no-image-file path (`file` stays `undefined` → `file.name` throws) | branch | BLOCKED on a production bug | test written and confirmed failing on real code (`TypeError … reading 'name'`); kept as `it.skip` in ALMUserProfile.spec. Fix: return early when no `image/*` file is found, then unskip |
| `isEditImageState()` className ternary (`detailsContainerWithBottomPadding` vs `detailsContainer`) | branch | FIXED | 'details container padding' describe (normal / edit / uploading-in-edit); swap mutation killed |
| Mobile progress area `{isUploading && <div progressAreaMobile>}` (label-less ProgressBar + duplicate cancel button) | branch | FIXED | asserts both progress areas + both cancel buttons, and that the mobile cancel works; mutation (remove mobile block) killed |
| `imageUploaded` "first image file" break semantics | note | partial | `imageUpload_mixedFileTypes` places the image **last** (`[textFile, imageFile]`), so removing the `break` yields the same `file` and the test still passes; the "first image wins" behavior implied by the test name is not actually protected. Reorder to `[imageFile1, imageFile2]` and assert the first to truly protect the `break`. |

---

## almLib/components/Widgets

**10/10 spec files audited (AREA COMPLETE) · ~55% protected-branch (estimate) · Verdict: split — small components EXEMPLARY, large orchestrators + both helpers under-protected.** 193 tests, all pass; **0 confirmed flaky** (ran ALMPrimeRecommendations 5× and ALMCompliance 5×, both deterministic, despite real-timer/`new Date()`/module-mutable-state smells noted below). The area's protection is bimodal: the two small presentational widgets (`ALMBrowseCatalog`, `ALMCustomContentBox`) have essentially every branch both-sided, and the four mid orchestrators (`ALMSimpleRowLayoutEngine`, `ALMLeaderboard`, `ALMSocialLearning`, `ALMPrimeRecommendations.tsx`, `ALMPrimeStrip.tsx`) are STRONG on their *rendered* states. But three structural holes drag the area down: (1) **`recommendations.helper.ts` (202L) is mocked in its only consumer's spec and has no spec of its own → 100% unprotected** (`getSeeAllLink` query-string assembly, the 5-case `makeStripsConfig` switch + `{}` default); (2) **`ALMPrimeStrip.helper.ts` tests only 3 of ~21 exported functions** — `sendSkipLinksEvent` (nested reco special-casing), `getEmptyActionCardDetails`, `showActionElement`, `showRating`, `showEffectivenessIndex`, `updateLOBookmark`, `shuffleResults`, `getPageLimitForWidget` etc. are all untested (and mocked out of `ALMPrimeStrip.spec`, so not covered there either); (3) **`ALMCompliance.tsx` (1190L)** leaves its defining logic dark — `addDonutSvgPath` (~140L of SVG geometry) is executed-only (never asserted), `renderComplianceDonut` never actually renders (every fixture has `hasEmptyEnrollmentList=true`), and the whole `keydown` keyboard-nav subsystem is untested. `ALMPrimeWidgets.tsx`'s entire event runtime (`loadMoreStrips`/`hideExtraStrips`/`doForceLayout`/resize/window-`message`) is unexercised. Several **real bugs the suite would not catch**: `getStripMetaInfo`'s dead `numRows = 2` (overwritten by `numRows = 1` two lines later), `ALMPrimeWidgets`'s `FORCE_RELAYOUT` listener added but omitted from the cleanup (leak), `ALMSocialLearning`'s `handleMentionClick` dead code, and a stray `console.log(widget, …)` in `ALMPrimeRecommendations`. No removable tests found — the coverage that exists is behavior-focused (roles, `data-automationid`, callback args). `resetMocks: true` is set repo-wide (confirmed by the mock-restoration `beforeEach` blocks and the module-level `jest.fn()` handles every spec here uses).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [ALMBrowseCatalog](#almbrowsecatalog) | EXEMPLARY | 6 | 0 | 0 | bg-image vs tile-color, hasImage class, tile-color-by-index, click-nav all both-sided |
| [ALMCustomContentBox](#almcustomcontentbox) | EXEMPLARY | 25 | 0 | 0 | title/desc/action/gradient/alignment/inspect/disableLinks — every conditional both-sided |
| [ALMSimpleRowLayoutEngine](#almsimplerowlayoutengine) | STRONG | 19 | 0 | 0 | 13-case widget dispatcher + layout widths covered; event-driven skip-links + `PERSONALIZED_PATH_STRIP` untested |
| [ALMLeaderboard](#almleaderboard) | STRONG | 21 | 0 | 0 | level/competitor/explore state machine covered; progress-math values, 5-competitor pop, 2 link-disable sub-conditions unprotected |
| [ALMSocialLearning](#almsociallearning) | STRONG | 28 | 0 | 0 | posts/mentions/avatar/time/explore all covered; `handleMentionClick` dead; widget-attr + `disableSocialWidgetLink` terms untested |
| [ALMPrimeRecommendations](#almprimerecommendations) | STRONG | 15 | 0 | 0 | filtering/load-more/skill-links covered; **`recommendations.helper` mocked → 202L 100% dark**; module-mutable `MAX_STRIPS` smell |
| [ALMPrimeStrip](#almprimestrip) | STRONG | 33 | 0 | 0 | rendering/heading/nav-arrows/AOI-footer/visibility covered; `onScroll` + all card callbacks dark; `getStripMetaInfo` dead-branch bug |
| [ALMPrimeStrip.helper](#almprimestriphelper) | STRONG | 113 | 0 | 0 | all 21 exports covered (was 11 tests / 3 fns, WEAK); 109 claims agree |
| [ALMPrimeWidgets](#almprimewidgets) | STRONG | 53 (+2 skipped) | 0 | 0 | event runtime closed; 84 claims agree; **listener leaks** (FORCE_RELAYOUT, keydown, resize) logged as production bugs |
| [ALMCompliance](#almcompliance) | STRONG | 65 | 0 | 0 | donut geometry, SVG render, keyboard nav, sorting closed; 162 claims agree; stale-geometry-after-reload bug logged |

### Per-file detail

#### ALMBrowseCatalog — EXEMPLARY
6 tests · flaky 0 · removable 0
_Covered:_ `getBackgroundStyle` both sides (`imageUrl` present → `backgroundImage`; absent → `backgroundColor: tileColor`); `hasImage` class add/remove; `GetTileColorFromIndex(index)` init; `cardClickHandler` → `navigateToCatalogPage({selectedListableCatalogIds})`; `aria-label`/`data-automationid` = name.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "click_noNavigation_whenNotClicked" | test | FIXED — the redundant `click_noNavigation_whenNotClicked` test was deleted from `ALMBrowseCatalog.spec.tsx` (6 → 5 tests), suite still green |
| — | — | CLEAN | otherwise every meaningful branch is both-sided and asserted on observable output |

#### ALMCustomContentBox — EXEMPLARY
25 tests · flaky 0 · removable 0
_Covered:_ section id/height/bgColor; `hasImage` class + `<img>` src/alt both sides; `showGradient` both sides; `title`/`description` present-vs-empty incl. `aria-labelledby`/`aria-describedby` cleared to `EMPTY_STRING`; `titleColor`/`descriptionColor` default-to-white; action link href/target/rel + `disableLinks` (class/`aria-disabled`/`tabIndex`) both sides; alignment left/center/right; inspect-mode all 3 combos of `isInspectMode && isHovered`; `onMouseEnter`/`onMouseLeave` → `changeHoverState`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `GetTranslation(backgroundAltText) \|\| ''` empty fallback | branch | FIXED | `altTranslationIs_%s_rendersExplicitEmptyAltAttribute` (undefined/null/'' → `alt=""`, not an omitted attribute); 2/2 mutations killed (`claims-customcontentbox-alt.json`) |
| — | — | CLEAN | every user-visible conditional is both-sided; the file is a model for the area |

#### ALMSimpleRowLayoutEngine — STRONG
19 tests · flaky 0 · removable 0
_Covered:_ `getComponentTemplate` dispatch to Masthead/PrimeStrip(via MYLEARNING)/Calendar/Leaderboard/Social/Compliance/Recommendations/Footer-placeholder/CatalogBrowser(visible+hidden)/default-console.error; section + inner-div width (single = parentContainerWidth, multi = layoutAttributes.width); empty config → no sections; multiple rows; mount `sendSkipLinksEvent(config.widgets, [])`; `addEventListener`/`removeEventListener` for `WIDGETS_TO_RENDER`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `sendSkipLinksData` event-detail path (`event?.detail?.recommendationsStripList`) | branch | FIXED — see `ALMSimpleRowLayoutEngine.residual.spec.tsx` (23 tests): event detail extraction, the 5000 ms debounce under fake timers, unmount cleanup, all 9 aliased strip cases + `PERSONALIZED_PATH_STRIP` + `CATALOG_BROWSER`, refresh-key remount, compliance/leaderboard prop passthrough; 27/27 claims agree (`claims-widgets2-simplerowlayout.json`) |
| `handleWidgetsToRender` debounced dispatch | branch | FIXED — see `ALMSimpleRowLayoutEngine.residual.spec.tsx` (23 tests): event detail extraction, the 5000 ms debounce under fake timers, unmount cleanup, all 9 aliased strip cases + `PERSONALIZED_PATH_STRIP` + `CATALOG_BROWSER`, refresh-key remount, compliance/leaderboard prop passthrough; 27/27 claims agree (`claims-widgets2-simplerowlayout.json`) |
| `case PERSONALIZED_PATH_STRIP` | branch | FIXED — see `ALMSimpleRowLayoutEngine.residual.spec.tsx` (23 tests): event detail extraction, the 5000 ms debounce under fake timers, unmount cleanup, all 9 aliased strip cases + `PERSONALIZED_PATH_STRIP` + `CATALOG_BROWSER`, refresh-key remount, compliance/leaderboard prop passthrough; 27/27 claims agree (`claims-widgets2-simplerowlayout.json`) |
| 8 aliased strip case-labels (RECOMMENDATIONS_STRIP/ADMIN_RECO/BOOKMARKS/…) | branch | FIXED — see `ALMSimpleRowLayoutEngine.residual.spec.tsx` (23 tests): event detail extraction, the 5000 ms debounce under fake timers, unmount cleanup, all 9 aliased strip cases + `PERSONALIZED_PATH_STRIP` + `CATALOG_BROWSER`, refresh-key remount, compliance/leaderboard prop passthrough; 27/27 claims agree (`claims-widgets2-simplerowlayout.json`) |
| COMPLIANCE prop passthrough (`isComplianceLabelEnabled`/`complianceLabelDefaultValueId`) | branch | FIXED — see `ALMSimpleRowLayoutEngine.residual.spec.tsx` (23 tests): event detail extraction, the 5000 ms debounce under fake timers, unmount cleanup, all 9 aliased strip cases + `PERSONALIZED_PATH_STRIP` + `CATALOG_BROWSER`, refresh-key remount, compliance/leaderboard prop passthrough; 27/27 claims agree (`claims-widgets2-simplerowlayout.json`) |

#### ALMLeaderboard — STRONG
21 tests · flaky 0 · removable 0
_Covered:_ `!gamificationEnabled` guard (custom → NoAccess, non-custom → null); loading vs content; custom vs non-custom header; inspect overlay (2 combos); `computeProgress` level switch (first-time 0-pts & below-bronze, bronze/silver/gold badges, all-levels-achieved incl. confetti); competitors table vs all-zero empty state; current-user-append; explore button visibility (mobile / widgetConfig-disableLinks / normal) + click gating (`disableLinks` prop → no nav).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `computeCompetitorsList`: `numCompetitors === MAX_NUM_COMPETITORS` pop | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |
| `computeProgress`: `progressPercent`/`pointsAwayFromNextLevel` math | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |
| `isLeaderboardLinkDisabled`: `widget.attributes.disableLinks` early-return | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |
| `isLeaderboardLinkDisabled`: `\|\| config?.disableLeaderBoardWidgetLink` | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |
| current-user `(lb.you)` suffix + `boldText` row styling | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |
| `useEffect(renderLeaderboard, [pointsEarned, doRefresh])` | note | dead effect | calls a pure render fn and discards the JSX — a genuine no-op; unremovable-by-test since it has no observable effect |
| `onMouseEnter`/`onMouseLeave` → `changeHoverState` | branch | FIXED — see `ALMLeaderboard.residual.spec.tsx` (22 tests): pop-at-5 competitors, progress percent and points-away values, widget-level and config `disableLinks` terms, the "(you)" suffix and bold row, hover; 38/38 claims agree (`claims-widgets2-leaderboard.json`). The `useEffect(renderLeaderboard)` is a dead no-op (noted only) |

#### ALMSocialLearning — STRONG
28 tests · flaky 0 · removable 0
_Covered:_ `!enableSocialLearning` + null-context guards; loading/empty/posts content states; footer/empty-card/explore-box explore-button visibility across `isSocialLinkDisabled` (config-disable, mobile) and `hideExploreButton`; post-click & explore-click nav gating (`disableLinks` prop); `getTimeAgoString` both sides (>7 days → week-ago key, else `GetFormattedDate`); avatar (ALMImage vs default-svg vs deleted-user); `processMentions` active (link) vs inactive (anonymous); null-text → `sharedAFile`; custom vs non-custom header; inspect overlay (3 combos).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `handleMentionClick` | note | DEAD CODE | defined but never wired — the mention `<a onClick>` calls `handlePostClick`, not this; any change to it is unobservable |
| `isSocialLinkDisabled`: `widget.attributes.disableLinks` early-return | branch | FIXED — see `ALMSocialLearning.residual.spec.tsx` (21 tests): widget-attribute and config `disableSocialWidgetLink` terms, default-avatar URL, header width and `headerCenter` class, explore-click gate; 25/25 claims agree (`claims-widgets2-sociallearning.json`). `handleMentionClick` is dead code — a test pins that a mention click goes through `handlePostClick` and never calls `SendLinkEvent` |
| `isSocialLinkDisabled`: `\|\| config?.disableSocialWidgetLink` | branch | FIXED — see `ALMSocialLearning.residual.spec.tsx` (21 tests): widget-attribute and config `disableSocialWidgetLink` terms, default-avatar URL, header width and `headerCenter` class, explore-click gate; 25/25 claims agree (`claims-widgets2-sociallearning.json`). `handleMentionClick` is dead code — a test pins that a mention click goes through `handlePostClick` and never calls `SendLinkEvent` |
| `showDefaultImg`: `avatarUrl.includes('default_user_avatar.svg')` | branch | FIXED — see `ALMSocialLearning.residual.spec.tsx` (21 tests): widget-attribute and config `disableSocialWidgetLink` terms, default-avatar URL, header width and `headerCenter` class, explore-click gate; 25/25 claims agree (`claims-widgets2-sociallearning.json`). `handleMentionClick` is dead code — a test pins that a mention click goes through `handlePostClick` and never calls `SendLinkEvent` |
| `getTimeAgoString` uses real `new Date()` | note | FIXED — see `ALMSocialLearning.residual.spec.tsx` (21 tests): widget-attribute and config `disableSocialWidgetLink` terms, default-avatar URL, header width and `headerCenter` class, explore-click gate; 25/25 claims agree (`claims-widgets2-sociallearning.json`). `handleMentionClick` is dead code — a test pins that a mention click goes through `handlePostClick` and never calls `SendLinkEvent` |
| header width numerics (`getHeaderWidth`) / `emptyView` header-center class | branch | FIXED — see `ALMSocialLearning.residual.spec.tsx` (21 tests): widget-attribute and config `disableSocialWidgetLink` terms, default-avatar URL, header width and `headerCenter` class, explore-click gate; 25/25 claims agree (`claims-widgets2-sociallearning.json`). `handleMentionClick` is dead code — a test pins that a mention click goes through `handlePostClick` and never calls `SendLinkEvent` |

#### ALMPrimeRecommendations — STRONG
15 tests · flaky 0 · removable 0
_Covered:_ mount `getALMUser`; API URL construction; user-without-id → no fetch; CPENEW individual (filters DISCOVERY+SUPER_RELEVANT) vs consolidated (keeps only SUPER_RELEVANT) vs non-CPENEW (no type filter); load-more button show/hide + click adds strips; skill-interest view/update links (all-conditions / consolidated / mobile / hideSkillInterestViewUpdate) + click → `navigateToSkillsPage(view|update)`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `recommendations.helper.ts` (whole file) | note | FIXED — see `recommendations.helper.spec.ts` (18 tests; in `Widgets/ALMPrimeRecommendations/`) | `getSeeAllLink` query-building, all 5 `makeStripsConfig` types, unknown-type `{}`, null/empty list, base config + layout merge, URI encoding, level de-duplication, quoting/separators; 47/47 claims agree (`claims-widgets-recommendationshelper.json`) |
| `MAX_STRIPS_TO_SHOW` / `STRIPS_TO_LOAD_COUNT` module `let`s | note | FIXED — see `ALMPrimeRecommendations.residual.spec.tsx` (10 tests): `doRefresh` effect, load-more splice counts (CPENEW 3 vs page size 4), page-size defaults, skip-link dispatch; 22/22 claims agree (`claims-widgets2-primerecommendations.json`). The leftover `console.log` is noted only (silenced in the spec). Module-level `let MAX_STRIPS_TO_SHOW` / `STRIPS_TO_LOAD_COUNT` are lowered for CPENEW and never reset — the spec orders its tests to cope and says so. `splice(0,4)` for CPENEW is an equivalent mutant |
| `useEffect([doRefresh])` strip `layoutAttributes` mutation loop | branch | FIXED — see `ALMPrimeRecommendations.residual.spec.tsx` (10 tests): `doRefresh` effect, load-more splice counts (CPENEW 3 vs page size 4), page-size defaults, skip-link dispatch; 22/22 claims agree (`claims-widgets2-primerecommendations.json`). The leftover `console.log` is noted only (silenced in the spec). Module-level `let MAX_STRIPS_TO_SHOW` / `STRIPS_TO_LOAD_COUNT` are lowered for CPENEW and never reset — the spec orders its tests to cope and says so. `splice(0,4)` for CPENEW is an equivalent mutant |
| `handleLoadMore` splice-count (3 for CPENEW vs `STRIPS_TO_LOAD_COUNT`) | branch | FIXED — see `ALMPrimeRecommendations.residual.spec.tsx` (10 tests): `doRefresh` effect, load-more splice counts (CPENEW 3 vs page size 4), page-size defaults, skip-link dispatch; 22/22 claims agree (`claims-widgets2-primerecommendations.json`). The leftover `console.log` is noted only (silenced in the spec). Module-level `let MAX_STRIPS_TO_SHOW` / `STRIPS_TO_LOAD_COUNT` are lowered for CPENEW and never reset — the spec orders its tests to cope and says so. `splice(0,4)` for CPENEW is an equivalent mutant |
| `console.log(widget, recommendationCriteriaStripList)` (line 64) | note | debug leak | pollutes test output; should be removed |

#### ALMPrimeStrip — STRONG
33 tests · flaky 0 · removable 0
_Covered:_ item template dispatch (BrowseCatalog vs empty-action-card vs TrainingCard); loading cards; feedback wrapper show/hide; strip visibility (`hideList` for hideable+empty vs non-hideable vs not-first-fetch); `isStripHidden`/`numberOfCardsLoaded` widget mutations; heading (name/icon/newTag/description/seeAll present-absent/disableLinks-clears-links/a11y-no-role) + name click → `handleLinkClick(link)`; header AOI skill-links (non-individual shown / individual hidden); nav arrows (both-disabled → null, many-items → left-disabled/right-enabled, right-click → left-enabled); AOI footer (stripNum2+max>2 viewMore shown / max≤2 hidden / click dispatches LOAD_EXTRA_STRIPS / stripNum>2 footer skill-links); `usePrimeStrip(widget, account)` wiring + `getHeading` skillName.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `onScroll` (entire handler) | branch | FIXED — see `ALMPrimeStrip.residual.spec.tsx` (41 tests): `onScroll` fetch threshold, 500 ms settle debounce, left/right arrow state, half-card snap incl. pages beyond the first; all card-callback handlers captured from the mocked card's props; MYLEARNING resize dispatch, compact loading cards, `numStrips=2` rows; 66/66 claims agree (`claims-widgets2-primestrip.json`). `getStripMetaInfo`'s dead `numRows=2` (overwritten by `numRows = 1`) is noted only, the buggy behaviour is not pinned; `firstVisibleItemPosition = 0` is an equivalent mutant |
| card-callback handlers (`handleAddBookmark`/`handleRemoveBookmark`/`handleBlock…`/`handleLoEnrollment`/`handleLoNameClick`/`handleActionClick`) | branch | FIXED — see `ALMPrimeStrip.residual.spec.tsx` (41 tests): `onScroll` fetch threshold, 500 ms settle debounce, left/right arrow state, half-card snap incl. pages beyond the first; all card-callback handlers captured from the mocked card's props; MYLEARNING resize dispatch, compact loading cards, `numStrips=2` rows; 66/66 claims agree (`claims-widgets2-primestrip.json`). `getStripMetaInfo`'s dead `numRows=2` (overwritten by `numRows = 1`) is noted only, the buggy behaviour is not pinned; `firstVisibleItemPosition = 0` is an equivalent mutant |
| `getStripMetaInfo`: `if (TRENDING\|\|DISCOVERY) numRows=2` | branch | FIXED — see `ALMPrimeStrip.residual.spec.tsx` (41 tests): `onScroll` fetch threshold, 500 ms settle debounce, left/right arrow state, half-card snap incl. pages beyond the first; all card-callback handlers captured from the mocked card's props; MYLEARNING resize dispatch, compact loading cards, `numStrips=2` rows; 66/66 claims agree (`claims-widgets2-primestrip.json`). `getStripMetaInfo`'s dead `numRows=2` (overwritten by `numRows = 1`) is noted only, the buggy behaviour is not pinned; `firstVisibleItemPosition = 0` is an equivalent mutant |
| MYLEARNING `fetchedAll` resize-dispatch effect block | branch | FIXED — see `ALMPrimeStrip.residual.spec.tsx` (41 tests): `onScroll` fetch threshold, 500 ms settle debounce, left/right arrow state, half-card snap incl. pages beyond the first; all card-callback handlers captured from the mocked card's props; MYLEARNING resize dispatch, compact loading cards, `numStrips=2` rows; 66/66 claims agree (`claims-widgets2-primestrip.json`). `getStripMetaInfo`'s dead `numRows=2` (overwritten by `numRows = 1`) is noted only, the buggy behaviour is not pinned; `firstVisibleItemPosition = 0` is an equivalent mutant |
| `getLoadingCards` COMPACT_CARD_LAYOUT branch | branch | FIXED — see `ALMPrimeStrip.residual.spec.tsx` (41 tests): `onScroll` fetch threshold, 500 ms settle debounce, left/right arrow state, half-card snap incl. pages beyond the first; all card-callback handlers captured from the mocked card's props; MYLEARNING resize dispatch, compact loading cards, `numStrips=2` rows; 66/66 claims agree (`claims-widgets2-primestrip.json`). `getStripMetaInfo`'s dead `numRows=2` (overwritten by `numRows = 1`) is noted only, the buggy behaviour is not pinned; `firstVisibleItemPosition = 0` is an equivalent mutant |
| `HTMLElement.prototype.scrollTo = jest.fn()` never restored | note | hygiene (low) | global patch set in `beforeEach`, not torn down; reassigned each run so harmless in practice |
| the 12 `show*`/`getEmptyActionCardDetails` helper calls | note | CANNOT-DETERMINE here | helper is mocked; judged in ALMPrimeStrip.helper (mostly UNCOVERED there) |

#### ALMPrimeStrip.helper — STRONG
11 tests · flaky 0 · removable 0
_Covered:_ `showNavIcons` (VC+mobile → false; VC+desktop/undefined → true; non-VC → true) — thorough; `showAddToMyLearning` (VC → false, others → true); `showSkills` type-based (PERSONALIZED_PATH/DISCOVERY/AOI/TRENDING/MYLEARNING → true, CATALOG_BROWSER → false).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `sendSkipLinksEvent` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `getEmptyActionCardDetails` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `showActionElement` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `showRating`/`showEffectivenessIndex`/`showRecommendedReason`/`showAuthorInfo`/`showProgressBar`/`showDontRecommend`/`showPRLInfo`/`isAnnouncementRecoUGWLinkEnable` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `updateLOBookmark`/`getItemIndexFromList` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `shouldShuffleResults`/`isAOIOrTrending_lxpv`/`shuffleResults` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `getMaxItemsToFetchForWidget`/`getPageLimitForWidget` | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |
| `showSkills` widgetRef-based check | branch | FIXED — see `ALMPrimeStrip.helper.functions.spec.ts` (102 tests) | all 21 exports and their branches incl. the `shuffleResults` golden output under a fixed system time; 109/109 claims agree (`claims-widgets-primestriphelper.json`) |

#### ALMPrimeWidgets — STRONG
16 tests · flaky 0 · removable 0
_Covered:_ body-class add-on-mount/remove-on-unmount; `addVirtualCoachWidget_lxpv` (enableAiCoach+notGuest+masthead → inserted; each negative → not); `addBookmarkswidget_lxpv` (already-present / no-mylearning / social-row-present / no-social-row); `addPersonalizedPathWidget_lxpv` (enabled/false/undefined); `keydownShortcuts_lxpv` (alt+in-range → SendMessageToParent, out-of-range / no-alt → none).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `loadMoreStrips_lxpv` (whole handler) | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |
| `hideExtraStrips_lxpv` / `doForceLayout` / `updateLayoutConfig` | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |
| window `message` handler (`ALM_CHAT_PERSONALIZED_PATH_CREATED`) | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |
| resize handler (`getWindowObject().addEventListener('resize', …)`) | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |
| `FORCE_RELAYOUT` listener cleanup | note | BLOCKED on a production bug (2 `it.skip`: `unmount_removesForceRelayoutListener`, `unmount_removesKeydownShortcutListener`; both confirmed failing when un-skipped) | the `FORCE_RELAYOUT` AND the `keydown` shortcut listeners are added to `document` and never removed on unmount. Also: the window `resize` listener is never removed and uses an anonymous debounced function (no test, no claim), and the resize handler leaves a `console.log('resize called')` |
| `keydownShortcuts_lxpv` lower boundary `key > 48` | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |
| `addPersonalizedPathWidget_lxpv` `alreadyPresent` / no-mylearning fallback | branch | FIXED — see `ALMPrimeWidgets.events.spec.tsx` (37 tests incl. 2 skipped) | `loadMoreStrips` / `hideExtraStrips` with the cap at 5, anchor matching, `FORCE_RELAYOUT`, resize with its 100ms debounce and delay, window `message` handler, shortcut keys, init/config; 84 claims (`claims-widgets-primewidgets.json`): 82 killed + 2 documented known survivors |

#### ALMCompliance — STRONG
19 tests · flaky 0 · removable 0
_Covered:_ loading vs card; single (role=application) vs double (role=complementary + vertical divider) view; custom vs non-custom header; inspect overlay (3 combos); `isEnrollmentsOverLimit` 3-way ('' → empty, 'true' → more-enrollments, else → donut+buttons); dropdown show/hide by `isComplianceLabelEnabled`; `useCompliance(labelEnabled, defaultId)` + `useWidgetLayout` wiring; ALL-button → sessions-list view switch; enrollment click → `navigateFromComplianceWidget` (enabled) vs no-nav (`disableLinks`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `addDonutSvgPath` (~140L geometry) | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`): exact path strings, large-arc and 180° boundaries, full donut, annotation angle/length boundaries (30/150/180/210/330), both overlap branches, the exactly-30 / 31 gap, recompute and reload policy, donut-width variants |
| `renderComplianceDonut` (the SVG itself) | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`): `renderComplianceDonut` rendered with real enrollments. **Production bug:** `renderedSVG` (the `useMemo` that builds the donut) is computed BEFORE `addDonutSvgPath` runs inside `renderComplianceView`, so after a reload the geometry shows one render late (asserted via the fixture styles plus a second click); `addDonutSvgPath` also mutates `complianceData` in place |
| `keydown` keyboard nav (whole handler) | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`): Enter, Escape (single and double view), Shift+Tab wrap with preventDefault + stopPropagation, listener cleanup |
| `sortOverdueList` | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`): overdue-first sort |
| `handleSessionsListBack` / `loadMyLearningPage` | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`): sessions-back and view-all navigation, empty-detail message |
| `handleClickOnSessions` custom-page + else branches | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`) |
| `generateDetailView` empty-list / `!learningObject` / `!imageUrl` default-image | branch | FIXED — see `ALMCompliance.donut.spec.tsx` (46 tests) | 162/162 claims agree (`claims-widgets-compliance.json`) |
| `showDetailView` `setInterval(0)`+`setTimeout(100)` focus loop | note | NOT CLAIMED | `setInterval(fn, 0)` in `showDetailView` makes `jest.advanceTimersByTime` loop forever; the spec wraps `setInterval` to use 1ms (documented test-only workaround) |
| `handleComplianceSliceClick` / `expandedSlice` non-null path | note | DEAD CODE | slice-expand body is fully commented out and `expandedSlice` is only set in that dead code → the `!donutClicked` expandedSlice branch is unreachable |

---

## almLib/utils (COMPLETE — 32/32)

**32/32 spec files audited · ~72% protected-branch (estimate) · Verdict: STRONG overall, wide variance.** The largest area, and the most uneven. **EXEMPLARY:** `restAdapter` (mock-XHR every callback), `swipeDetector` (real TouchEvent dispatch), `native-extensibility`, `translationService` (all 15 fns), `widgetHelperALM`, `locationCompound`, `price`, `almvc-recording-utils`. **STRONG:** `catalog`, `global`, `hooks`, `filters`, `gradebookUtils`, `overview` (complex training-locking), `playback-utils`, `uploadUtils`, `urlConv`, `widgets/utils`. **ADEQUATE:** `instance`, `prlWizardUtils`, `externalLearning`, `lo-utils`, `sort`, `timezoneUtils`, `dates`. **WEAK (highest-value gaps):** **`fontLoading`** (tests an inline re-implementation, never imports the module → 0% protection, 7 removable), **`jsonAPIAdapter`** (core relationship-flattening proxy + enrollment-merge + `parseESResponse` untested — everything depends on it), **`downloadUtils`** (~40 link-builder fns untested), **`EventHandlingBase`** (1 test; `SendLinkEvent` 10-branch nav dispatcher untested), `breadcrumbUtils`, `dateTime`. Recurring waste: `lo-utils` type-only/wrong-signature tests (esp. `shouldShowContinueButton`), `timezoneUtils` `isSameDayInTimezone` all-typeof + OVER-MOCKED Intl.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [locationCompound](#locationcompound) | EXEMPLARY | 15 | 0 | 0 | every geography-format branch (both fns) with exact strings |
| [price](#price) | EXEMPLARY | 3 | 0 | 0 | integer-vs-decimal format + commerce/ecommerce fork, exact values |
| [instance](#instance-util) | ADEQUATE | 7 | 0 | 0 | 1 test/fn happy path; getInstanceIdsForOfflineDownload untested, multi-branch fns partial |
| [prlWizardUtils](#prlwizardutils) | ADEQUATE | 8 | 0 | 0 | 1 test/fn; isNextButtonEnable/checkIfWeCanShowPRLWizard/get*Data multi-branch partial |
| [social-utils](#social-utils) | — | 1 | 0 | 0 | branchless 3-translation object; nothing to protect |
| [breadcrumbUtils](#breadcrumbutils) | STRONG | 26 | 0 | 0 | real JSON-backed storage; payloads, prefix-match, equal-id no-write, clear/restore round trip; 39 claims agree. Dead `if (previous)` guard in `restorePreviousBreadcrumbPath` (documented, not fixed) |
| [dateTime](#datetime) | STRONG | 89 (+1 skipped) | 0 | 0 | formatters, boundaries, CJK locales, three time zones; 85 claims agree; 1 production bug (`timeSince` sub-minute) |
| [almvc-recording-utils](#almvc-recording-utils) | EXEMPLARY | 18 | 0 | 0 | every branch exact-value: connector-match, URL/regex fallback, trailing-slash strip |
| [catalog](#catalog-util) | STRONG | ~120 | 0 | 0 | ~33 fns with real output assertions; ES-PRL path + URL-param fallback untested |
| [externalLearning](#externallearning) | ADEQUATE | 14 | 0 | 0 | branchless delegation; args-forward + passthrough + error all asserted |
| [filters](#filters-util) | STRONG | ~55 | 0(1 risk) | 0 | real assertions; `getESSearchFilterList` untested + singleton order-dependence risk |
| [fontLoading](#fontloading) | STRONG | 12 | 0 | 0 | real module now tested; 7 fake tests deleted; 23 claims agree |
| [global](#global-util) | STRONG | ~110 | 0 | 0 | real module, exact-value branch coverage; `updateURLParams`/`getComputedDisplayType`/account+nav helpers untested |
| [gradebookUtils](#gradebookutils-util) | STRONG→EXEMPLARY | ~90 | 0 | 0 | exhaustive boundary/rounding + it.each content-type matrices; only `getModuleStatusPill`/`getModuleFormatLabel` untested |
| [hooks](#hooks-util) | STRONG | ~80 | 0 | 0 | every exported hook+helper branch-asserted (RTL-v9 renderHook); minor card-bg else-style exec-only |
| [jsonAPIAdapter](#jsonapiadapter-util) | STRONG | 92 | 0 | ~0 | relationship flattening, enrollment-merge, `parseESResponse`, setters, searchResult all driven; 99 claims agree (was 13 tests, WEAK) |
| [lo-utils](#lo-utils-util) | ADEQUATE | ~95 | 0 | ~18 | strong on predicates/messages; **`shouldShowContinueButton` wrong-signature + type-only asserts + dup blocks**; continue-button/locked-display/flexLP-launch unprotected |
| [downloadUtils](#downloadutils-util) | STRONG | 183 | 0 | 0 | gates, link builders and all nine offline-sync functions closed; 293 claims agree; only the unreachable `ENABLE_BASIC_OFFLINE` cache logic remains |
| [native-extensibility](#native-extensibility-util) | EXEMPLARY | 24 | 0 | 0 | every fn + branch exact-value asserted (getParsedJwt/getExtension override-fallback/isExtensionAllowedForLO all 7) |
| [overview](#overview-util) | STRONG | ~40 | 0 | 0 | complex training-locking logic thoroughly value-asserted; mandatory-prereq-constraint + alt-completion branches untested |
| [playback-utils](#playback-utils-util) | STRONG | 22 | 0 | 0 | `GetPlayerURl` every param branch asserted; `LaunchPlayer` overlay/offline/close covered; requiredAuth + autoplay handler branches untested |
| [restAdapter](#restadapter-util) | EXEMPLARY | ~45 | 0 | 0 | mock-XHR drives every callback; auth/offline-prepend/cancel-token/401/2xx-304-reject all value-asserted |
| [sort](#sort-util) | ADEQUATE | 8 | 0 | ~1 | defaultOption resolution value-asserted; **availableSortOptions list content (shouldKeep filter) never asserted**; guest config untested |
| [swipeDetector](#swipedetector-util) | EXEMPLARY | 14 | 0 | 0 | real TouchEvent dispatch; every branch (direction/threshold/vertical/3-level-ancestor-boundary/func-guard) behaviorally asserted |
| [timezoneUtils](#timezoneutils-util) | ADEQUATE | ~40 | 0 | ~6 | `getUserTimezoneInfo` priority strong; **`isSameDayInTimezone` all typeof-only + OVER-MOCKED Intl (timezone conversion never verified)** |
| [translationService](#translationservice-util) | EXEMPLARY | ~85 | 0 | 0 | all 15 fns exact-value across branches (interpolation/terminology/localized-metadata/custom-page priority); `isTranslated` /g-statefulness latent |
| [uploadUtils](#uploadutils-util) | STRONG | 8 | 0 | 0 | auth-header fork + filename sanitize + upload/cancel success+error asserted; progress-dispatch + non-us region untested |
| [urlConv](#urlconv-util) | STRONG | ~50 | 0 | 0 | bidirectional param conversion — exact sort/search/static-map mappings + round-trip; object-arg branch + search re-encode value untested |
| [widgetHelperALM](#widgethelperalm-util) | EXEMPLARY | 11 | 0 | 0 | singleton init-guard + getALMUser(strip relationships) + getALMAccount(included/empty/null) all value-asserted |
| [EventHandlingBase](#eventhandlingbase-util) | STRONG | 69 | 0 | 0 | `SendLinkEvent`, `SendMessageToParent`, dimensions/dispatch/log, every link registration closed; 101 claims agree (was 1 test, WEAK) |
| [dates](#dates-widget-util) | ADEQUATE | 6 | 0 | 0 | constants/msTo*/isAfter/diff('d') value-asserted; **`add` result unverified (toBeInstanceOf only)** + exec-only trailing calls |
| [widgets/utils](#widgets-utils-util) | STRONG | ~130 | 0 | 0 | ~50 fns value-asserted (getHeading×8, pagination, isExtensionAllowed, 9 locale date fmts, extractText recursive); layout-generation trio + 7/8 nav routes untested |

### Per-file detail

#### locationCompound — EXEMPLARY
15 tests · flaky 0 · removable 0
_Covered:_ `formatLocationCompound` (all-present join, missing/null state, trim+drop-empty, null-row→''); `formatStructuredGeography` (null-room→null, flag-off→city-or-null, flag-on join country>state>city, collapsed-city as-is, region-only, trim, nothing→null).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | every branch of both formatters asserted with exact output |

#### price — EXEMPLARY
3 tests · flaky 0 · removable 0
_Covered:_ `getFormattedPrice` (100→`$100` fraction, 99.99→`$99.99` formatter, 0→`$0`); `isCommerceEnabled` (commerce→true, other→false); `canShowPriceFilter` (commerce→true, ecommerce→true, both-false→false).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | both format branches + both OR-terms of the price-filter gate asserted |

#### social-utils — CLEAN (trivial)
1 test · flaky 0 · removable 0
_Covered:_ `getAlmConfirmationBadwordParams` returns the `{title, body, actionlabel}` translation object.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | branchless; the single test asserts the returned shape |

#### breadcrumbUtils — STRONG
5 tests · flaky 0 · removable 0
_Covered (weakly):_ one test per exported function, each asserting `mockStorage.setItem` was called (plus `getBreadcrumbPath` asserts the null-default return).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `popFromBreadcrumbPath` while-loop + `item.startsWith(loId)` match | branch | FIXED — see `breadcrumbUtilsState.spec.ts` (21 tests) | real in-memory JSON-backed storage: asserts stored payloads, prefix-match semantics, the equal-id no-write path and the clear-then-restore round trip; 39/39 claims agree (`claims-breadcrumbutils.json`); `if (previousBreadcrumbPathObj)` → `if (true)` is an equivalent mutant, not claimed. Dead code (documented, not fixed): the `if (previous)` guard in `restorePreviousBreadcrumbPath`, because `getBreadcrumbPath` never returns a falsy value, so with nothing saved a restore overwrites the current trail with the empty default |
| `clearBreadcrumbPathDetails` `currentTrainingId && !== newTrainingId` gate | branch | FIXED — see `breadcrumbUtilsState.spec.ts` (21 tests) | real in-memory JSON-backed storage: asserts stored payloads, prefix-match semantics, the equal-id no-write path and the clear-then-restore round trip; 39/39 claims agree (`claims-breadcrumbutils.json`); `if (previousBreadcrumbPathObj)` → `if (true)` is an equivalent mutant, not claimed. Dead code (documented, not fixed): the `if (previous)` guard in `restorePreviousBreadcrumbPath`, because `getBreadcrumbPath` never returns a falsy value, so with nothing saved a restore overwrites the current trail with the empty default |
| `pushToBreadcrumbPath` pushed path/id | branch | FIXED — see `breadcrumbUtilsState.spec.ts` (21 tests) | real in-memory JSON-backed storage: asserts stored payloads, prefix-match semantics, the equal-id no-write path and the clear-then-restore round trip; 39/39 claims agree (`claims-breadcrumbutils.json`); `if (previousBreadcrumbPathObj)` → `if (true)` is an equivalent mutant, not claimed. Dead code (documented, not fixed): the `if (previous)` guard in `restorePreviousBreadcrumbPath`, because `getBreadcrumbPath` never returns a falsy value, so with nothing saved a restore overwrites the current trail with the empty default |
| `restorePreviousBreadcrumbPath` `removeItem` + previous-exists guard | branch | FIXED — see `breadcrumbUtilsState.spec.ts` (21 tests) | real in-memory JSON-backed storage: asserts stored payloads, prefix-match semantics, the equal-id no-write path and the clear-then-restore round trip; 39/39 claims agree (`claims-breadcrumbutils.json`); `if (previousBreadcrumbPathObj)` → `if (true)` is an equivalent mutant, not claimed. Dead code (documented, not fixed): the `if (previous)` guard in `restorePreviousBreadcrumbPath`, because `getBreadcrumbPath` never returns a falsy value, so with nothing saved a restore overwrites the current trail with the empty default |

#### instance (util) — STRONG
7 tests · flaky 0 · removable 0
_Covered:_ one test each for the 3 deadline checks (`checkIfEnrollment/Completion/UnenrollmentDeadline...`), `getResourceBasedOnLocale`, `filterInstanceList`, `getLoInstanceLocales`, `getLanguageDropdownObject`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getInstanceIdsForOfflineDownload` (whole function) | branch | FIXED — stale row | covered by `instance.branches.spec.ts`; `claims-utils-instance.json` 71/71 agree |
| `getResourceBasedOnLocale` locale-match / en-US-fallback / first-resource fork | branch | FIXED — see `instance.branches.spec.ts` (56 tests): `getInstanceIdsForOfflineDownload`, `getResourceBasedOnLocale` fallbacks, the three deadline checks on both sides of the boundary, the locale dropdown (`getInstancesByLocale`), team-activity helpers; 71/71 claims agree (`claims-utils-instance.json`). The `deadlineStr &&` guards in the enrollment/completion deadline checks are equivalent mutants |
| deadline-check date-comparison (passed vs not-passed) | branch | FIXED — see `instance.branches.spec.ts` (56 tests): `getInstanceIdsForOfflineDownload`, `getResourceBasedOnLocale` fallbacks, the three deadline checks on both sides of the boundary, the locale dropdown (`getInstancesByLocale`), team-activity helpers; 71/71 claims agree (`claims-utils-instance.json`). The `deadlineStr &&` guards in the enrollment/completion deadline checks are equivalent mutants |
| `getInstancesByLocale` `all`/`notAssigned`/match branches | branch | FIXED — see `instance.branches.spec.ts` (56 tests): `getInstanceIdsForOfflineDownload`, `getResourceBasedOnLocale` fallbacks, the three deadline checks on both sides of the boundary, the locale dropdown (`getInstancesByLocale`), team-activity helpers; 71/71 claims agree (`claims-utils-instance.json`). The `deadlineStr &&` guards in the enrollment/completion deadline checks are equivalent mutants |

#### prlWizardUtils — STRONG
8 tests · flaky 0 · removable 0
_Covered:_ enums; one test each for `isNextButtonEnable`, `getIsRolesEnabled`, `getIsProductsEnabled`, `checkIfWeCanShowPRLWizard`, `getProductsData`, `getRolesData`, `getLevelsData`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `isNextButtonEnable` PRODUCTS/ROLES/default fork | branch | FIXED — see `prlWizardUtilsBranches.spec.ts` (25 tests); 37/37 claims agree (`claims-utils-prlwizardutils.json`) |
| `checkIfWeCanShowPRLWizard` `(rolesEnabled && empty) \|\| (productsEnabled && empty)` | branch | FIXED — see `prlWizardUtilsBranches.spec.ts` (25 tests); 37/37 claims agree (`claims-utils-prlwizardutils.json`) |
| `getProductsData`/`getRolesData` `levelsEnabled` step-list fork | branch | FIXED — see `prlWizardUtilsBranches.spec.ts` (25 tests); 37/37 claims agree (`claims-utils-prlwizardutils.json`) |
| `focusOnWizardStep` (setTimeout + element-present guard) | branch | FIXED — stale row | already covered by `prlWizardUtilsBranches.spec.ts` (focus after the timer not before; missing element no-op); 3/3 mutations killed (`claims-prl-focusonwizardstep.json`) |

#### dateTime — STRONG
4 tests · flaky 0 · removable 0
_Covered (loosely):_ `convertSecondsToHourAndMinsText` (0/60/3600/3661), `modifyTime` (valid→truthy/invalid→''), `GetFormattedDate` (valid→truthy/invalid→''), `calculateSecondsToTime` (0/3661).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `timeSince` (whole function) | branch | FIXED — see `dateTimeFormatters.spec.ts` (89 tests: 88 pass + 1 skipped) | `timeSince`, the five date-format functions, `getDateString`, `convertSeconds…`/`calculateSecondsToTime` boundaries, exact zh-CN/ja-JP output; routed through UTC, Asia/Kolkata and America/Los_Angeles; 85 claims agree (`claims-datetime.json`). **Production bug (`it.skip timeSince_underAMinute_returnsActualSeconds`, claim `ts-subminute-bug-intended-fix` predicted survivor):** the sub-minute fallback formats `Math.floor(interval)` which is seconds/60, so 30s renders "0 seconds". Existing `dateTime.spec.ts` 'GetFormattedDateDayFirst' is TZ-fragile (fails in America/Los_Angeles: `'2024-01-15'` parses as UTC midnight) — untouched |
| `modifyTimeDDMMYY` / `modifyTimeForSessionReminderNotif` / `modifyTimeFor24hourCycle` / `formatTime` / `getDateString` | branch | FIXED — see `dateTimeFormatters.spec.ts` (89 tests: 88 pass + 1 skipped) | `timeSince`, the five date-format functions, `getDateString`, `convertSeconds…`/`calculateSecondsToTime` boundaries, exact zh-CN/ja-JP output; routed through UTC, Asia/Kolkata and America/Los_Angeles; 85 claims agree (`claims-datetime.json`). **Production bug (`it.skip timeSince_underAMinute_returnsActualSeconds`, claim `ts-subminute-bug-intended-fix` predicted survivor):** the sub-minute fallback formats `Math.floor(interval)` which is seconds/60, so 30s renders "0 seconds". Existing `dateTime.spec.ts` 'GetFormattedDateDayFirst' is TZ-fragile (fails in America/Los_Angeles: `'2024-01-15'` parses as UTC midnight) — untouched |
| `convertSecondsToHourAndMinsText` boundaries (1→1sec, 2-59→secs, <3600 even vs odd mins+secs, hours-path mins===1) | branch | FIXED — see `dateTimeFormatters.spec.ts` (89 tests: 88 pass + 1 skipped) | `timeSince`, the five date-format functions, `getDateString`, `convertSeconds…`/`calculateSecondsToTime` boundaries, exact zh-CN/ja-JP output; routed through UTC, Asia/Kolkata and America/Los_Angeles; 85 claims agree (`claims-datetime.json`). **Production bug (`it.skip timeSince_underAMinute_returnsActualSeconds`, claim `ts-subminute-bug-intended-fix` predicted survivor):** the sub-minute fallback formats `Math.floor(interval)` which is seconds/60, so 30s renders "0 seconds". Existing `dateTime.spec.ts` 'GetFormattedDateDayFirst' is TZ-fragile (fails in America/Los_Angeles: `'2024-01-15'` parses as UTC midnight) — untouched |
| `GetFormattedDate` `zh-CN`/`ja-JP` locale formats | branch | FIXED — see `dateTimeFormatters.spec.ts` (89 tests: 88 pass + 1 skipped) | `timeSince`, the five date-format functions, `getDateString`, `convertSeconds…`/`calculateSecondsToTime` boundaries, exact zh-CN/ja-JP output; routed through UTC, Asia/Kolkata and America/Los_Angeles; 85 claims agree (`claims-datetime.json`). **Production bug (`it.skip timeSince_underAMinute_returnsActualSeconds`, claim `ts-subminute-bug-intended-fix` predicted survivor):** the sub-minute fallback formats `Math.floor(interval)` which is seconds/60, so 30s renders "0 seconds". Existing `dateTime.spec.ts` 'GetFormattedDateDayFirst' is TZ-fragile (fails in America/Los_Angeles: `'2024-01-15'` parses as UTC midnight) — untouched |
| `modifyTime`/`GetFormattedDate` valid-output assertions | test | FIXED — see `dateTimeFormatters.spec.ts` (89 tests: 88 pass + 1 skipped) | `timeSince`, the five date-format functions, `getDateString`, `convertSeconds…`/`calculateSecondsToTime` boundaries, exact zh-CN/ja-JP output; routed through UTC, Asia/Kolkata and America/Los_Angeles; 85 claims agree (`claims-datetime.json`). **Production bug (`it.skip timeSince_underAMinute_returnsActualSeconds`, claim `ts-subminute-bug-intended-fix` predicted survivor):** the sub-minute fallback formats `Math.floor(interval)` which is seconds/60, so 30s renders "0 seconds". Existing `dateTime.spec.ts` 'GetFormattedDateDayFirst' is TZ-fragile (fails in America/Los_Angeles: `'2024-01-15'` parses as UTC midnight) — untouched |

#### almvc-recording-utils — EXEMPLARY
18 tests · flaky 0 · removable 0
_Covered:_ `isALMVC` (match/no-match/numeric-coercion/empty); `getVcProviderFromLocation` (URL-parse extract, absent→undefined, empty/null guard, unparseable→regex-catch fallback, percent-decode); `resolveVcConnectorId` (both guard branches + fallback); `buildRecordingLaunchUrl` (exact URL, trailing-slash strip, encode special chars, empty/null passthrough).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getVcProviderFromLocation` catch-branch `match ? … : undefined` false path | branch | FIXED — see `almvcRecordingUtilsEdge.spec.ts` (4 tests); 4/4 claims agree (`claims-utils-almvc.json`) |

#### catalog (util) — STRONG
~120 tests · flaky 0 · removable 0
_Covered:_ ~33 of 37 exported fns with exact-output assertions — `isJobaid`/`isAttributeEnabled`/`hasKeys`/`splitStringIntoArray`/`sortList`/`getInitialView`; object transforms (`getTruePropertiesAsString`/`filterObjectByTruthyValues`/`convertStringToObject`); `getStructuredLocationList` (map/JSON-string-parse/drop-empty-id/absent-row); `getCatalogList`/`getAnnouncedGroupsList`/`getFilterNames`; `isJobaidContentTypeUrl`/`getJobaidUrl` (incl. throw paths); **`getActiveInstances`** (active+deadline/enrollment/passed-deadline/no-instances/mixed); `getDefaultIntsance`; `getPRLFilters`; `getFiltersObjectForESApi` (durations/tags/catalog+city/empty); `getRequestObjectForESApi` (query/locale/default-EN); **`getIndividualFiltersForCommerce`** (string + boolean-map skillName/tagName + empty-map + all-false — real regression test for the `.split`-on-object bug); **`getParamsForCatalogApi`** (showFilters gate, myLearning, skillName/tagName/price/price-both/cities structured on+off, PRL products+roles, sortLanguage, bookmarks, loFormat/catalogs/duration/skillLevel/announcedGroups, virtualCoach×3, learnerState altCompletion combos); `getLocalesForCatalogApi`/`getLocalesForSearch`; `getSnippetTypes` (all PRL forks); `debounce` (fake-timers: delay/cancel/args/context/default); `getOrUpdateCatalogFilters` (cache/fetch/error/empty); `fetchRecommendationData`/`fetchFilterData`/`getSettledValue`; `isMyLearningPage`/`getSearchOrCatalog` (query + ALM-method-override); `getAlternateCompletionLOParams` (all 4 modes + empty).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getPRLFiltersForESApi` (whole fn) + `getFiltersObjectForESApi`/`getRequestObjectForESApi` `prlCriteria` arg | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |
| `getParamsForCatalogApi` Learner-Desktop URL-param fallback (`selectedListableCatalogIds`/`selectedRecommendationProducts`/`selectedRecommendationRoles`/`selectedPrlLevels` + `parseLearnerDesktopParam` bracket/quote strip) | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |
| `getRequestObjectForESApi` sort ordering (`-` descending prefix, `name`→`name_<locale>`, `_score`→desc) | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |
| `getParamsForCatalogApi` `priceRange` filter + `isAccAltCompletionEnabled`-false-with-alternate | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |
| `getStructuredLocationList` invalid-JSON-string catch→null + `row.value` non-array | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |
| `getCatalogParamsForAPI` (internal, unexported) | branch | FIXED — see `catalog.branches.spec.ts` (72 tests): ES PRL filters and `prlCriteria` forwarding, Learner Desktop URL fallbacks, ES sort ordering, `priceRange`, alternate-completion gating, `getStructuredLocationList` with malformed input; 127/127 claims agree (`claims-utils-catalog.json`). **One row BLOCKED:** `getCatalogParamsForAPI` is unexported and nothing calls it — dead code, unreachable without a production change. Equivalent mutants: the `!param` early return in `parseLearnerDesktopParam`, `.trim()` in the blank guard of `splitStringOrNull`, `!row ||` in `getStructuredLocationList` |

#### externalLearning — ADEQUATE
14 tests · flaky 0 · removable 0
_Covered:_ all 5 wrappers (`fetchExternalLearningSettings`/`fetchExternalLearnings`/`fetchExternalLearningsByUrl`/`fetchExternalLearningById`/`updateExternalLearning`) — each asserts the exact args forwarded to `APIServiceInstance`, the return value passed through (`toBe`), and error propagation (`rejects.toThrow`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | branchless delegation; the complete contract (arg-forward + passthrough + error) is asserted, so dropping an arg or swallowing the result would fail. The real REST/JSON:API logic lives in `ALMCustomHooks` (its own audit) |

#### filters (util) — STRONG
~55 tests · flaky 0 (1 order-dependence risk) · removable 0
_Covered:_ `filtersDefaultState` structure (values/lengths/dynamic+searchable flags/unchecked); `updateFilterList` (single/multi-match, undefined+null list→[], no-URL, empty, non-matching); `updatePriceRangeFilterList` (update/no-URL/undefined-throws/empty/single); `getDefaultFiltersState` (no-params, aiCoach±guest virtualCoach add, URL apply for loTypes/learnerState/loFormat/skillLevel/duration/priceRange, malformed); **`getFilterLabel`** (static/dynamic/price-range-raw/catalog-raw/no-match-empty/canSearch/numeric/undefined-list — all branches); **`canShowLevelsForProducts`/`canShowLevelsForRoles`** (full compound gate incl. undefined guards); **`canResetLevelsFilter`** (products/roles/both); `searchFilterValue` (exact params + all 3 `getCancelFilterType` tokens + error); `getMySkills`/`userSkillsList`; **`buildListItem`** (catalog/string/object/default-checked); `getSearchFilterList` (results/no-response→[]/undefined-list).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getDefaultFiltersState` mutates the shared `filtersDefaultState` module singleton | test | FIXED — see `filters.branches.spec.ts` (40 tests): `updateFilterList` label-match term and Learner Desktop fallback, `completedViaAlternate` URL cleanup with the exact `updateURLParams` arguments, `getESSearchFilterList`; each test loads a fresh copy with `jest.isolateModules`, removing the singleton order dependence (passes under `--randomize`); 73/73 claims agree (`claims-utils-filters.json`). Equivalent mutants: the `learnerDesktopParam &&` and `&& filtersFromUrl[param]` guards, the `!param` early return in `parseLearnerDesktopFormat`, `!account ||` in `getDefaultFiltersState` |
| `getESSearchFilterList` (whole fn) | branch | FIXED — see `filters.branches.spec.ts` (40 tests): `updateFilterList` label-match term and Learner Desktop fallback, `completedViaAlternate` URL cleanup with the exact `updateURLParams` arguments, `getESSearchFilterList`; each test loads a fresh copy with `jest.isolateModules`, removing the singleton order dependence (passes under `--randomize`); 73/73 claims agree (`claims-utils-filters.json`). Equivalent mutants: the `learnerDesktopParam &&` and `&& filtersFromUrl[param]` guards, the `!param` early return in `parseLearnerDesktopFormat`, `!account ||` in `getDefaultFiltersState` |
| `updateFilterList` Learner-Desktop path (`parseLearnerDesktopFormat` + `LEARNER_DESKTOP_PARAM_MAP` when React-format empty) | branch | FIXED — see `filters.branches.spec.ts` (40 tests): `updateFilterList` label-match term and Learner Desktop fallback, `completedViaAlternate` URL cleanup with the exact `updateURLParams` arguments, `getESSearchFilterList`; each test loads a fresh copy with `jest.isolateModules`, removing the singleton order dependence (passes under `--randomize`); 73/73 claims agree (`claims-utils-filters.json`). Equivalent mutants: the `learnerDesktopParam &&` and `&& filtersFromUrl[param]` guards, the `!param` early return in `parseLearnerDesktopFormat`, `!account ||` in `getDefaultFiltersState` |
| `updateFilterList` label-match term (`includes(item.label)`) | branch | FIXED — see `filters.branches.spec.ts` (40 tests): `updateFilterList` label-match term and Learner Desktop fallback, `completedViaAlternate` URL cleanup with the exact `updateURLParams` arguments, `getESSearchFilterList`; each test loads a fresh copy with `jest.isolateModules`, removing the singleton order dependence (passes under `--randomize`); 73/73 claims agree (`claims-utils-filters.json`). Equivalent mutants: the `learnerDesktopParam &&` and `&& filtersFromUrl[param]` guards, the `!param` early return in `parseLearnerDesktopFormat`, `!account ||` in `getDefaultFiltersState` |
| `getDefaultFiltersState` completedViaAlternate URL-cleanup + `updateURLParams` | branch | FIXED — see `filters.branches.spec.ts` (40 tests): `updateFilterList` label-match term and Learner Desktop fallback, `completedViaAlternate` URL cleanup with the exact `updateURLParams` arguments, `getESSearchFilterList`; each test loads a fresh copy with `jest.isolateModules`, removing the singleton order dependence (passes under `--randomize`); 73/73 claims agree (`claims-utils-filters.json`). Equivalent mutants: the `learnerDesktopParam &&` and `&& filtersFromUrl[param]` guards, the `!param` early return in `parseLearnerDesktopFormat`, `!account ||` in `getDefaultFiltersState` |

#### fontLoading — STRONG
7 tests · flaky 0 · removable 7
_Covered:_ **nothing in the production module.** `fontLoading.ts` is a side-effecting IIFE (`export {}`, no exported fns) that runs at import. The spec **never imports `@utils/fontLoading`** — each test defines a local `fn` that re-implements a copy of the IIFE's logic and asserts against that copy.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| all 7 tests (`should not inject…`, `should inject…`, `wf-loading`, `wf-inactive timeout`, `onload`, `onreadystatechange`, `not twice`, `error gracefully`) | test | FIXED — see `fontLoadingModule.spec.ts` (12 tests; loads the real module via `jest.requireActual` in `isolateModules` because `setupTests.ts` globally mocks it to `{}`) | 23/23 claims agree (`claims-fontloading.json`); the old `fontLoading.spec.ts` (inline re-implementation, 7 tests, 0% real protection) was deleted |
| production IIFE branches (already-present-return, timeout→wf-inactive, onload guard `f \|\| a!=='complete'&&a!=='loaded'`, `Typekit.load` try/catch, `insertBefore`) | branch | FIXED — see `fontLoadingModule.spec.ts` (12 tests; loads the real module via `jest.requireActual` in `isolateModules` because `setupTests.ts` globally mocks it to `{}`) | 23/23 claims agree (`claims-fontloading.json`); the old `fontLoading.spec.ts` (inline re-implementation, 7 tests, 0% real protection) was deleted |
| _rewrite sketch_ | note | how to fix | wrap the IIFE logic in an exported `initTypekit(d, win)` and test *that*: `initTypekit(mockDoc, {Typekit})` then assert `mockDoc.createElement` called, `scriptEl.src==='//use.typekit.net/mfr7zpj.js'`, timeout swaps classes via `jest.advanceTimersByTime(3000)`, and re-entrancy via `f` — importing the real symbol so a constant change is caught |

#### global (util) — STRONG
~110 tests · flaky 0 · removable 0
_Covered:_ imports the real `@utils/global` (`jest.unmock`). Exact-value + all-branch coverage for `getTokenForNativeExtensions`/`getAuthKey` (token forks), `getWidgetConfig` (present/empty), **`getPathParams`** (pathname/hash/not-found/missing-param/mobile-app), `getQueryParamsFromUrl` (extract/empty/decode), `isBookmarksEnabled`, `redirectToLoginAndAbort` (all 3), **`getRegistrationsURLs`** (ipId/epId/default/localhost), `isUrl` (http/https/invalid/ftp/empty), `isScreenBelowDesktop` (992 boundary), **`isExtensionAllowed`** (allowed/null/fn-absent), **`getModalBackgroundColor`** (all switch cases), `getModalTheme`/`isDarkThemeApplied`/`getModalColorScheme`, **`addHttpsToHref`** (no-proto/http/https/multi), `checkIfLinkedInLearningCourse`, `sendEvent`, emit-links getters, `isEmptyJson`/`isEmptyObject`, `getTrimmedText`, `contains*`, `needsLearnerDesktopUrlChange`, `getSkuId`/`isEnrolled`/`isStringAnArray`, `getSelectedOptionsForMobile` (catalogs CSV/unknown/absent), `customEncode`, storage/token/config getters.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `updateURLParams` (whole fn) | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `getComputedDisplayType` (whole fn) | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `getALMAccount` / `getALMAccountInternal` | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `launchContentUrlInNewWindow` `linkedInUrl` guard + `window.open` | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `canShowExternalLearning` / `canAddExternalLearning` | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `navigateToLogin` / `navigateToLoggedInLO` / `navigateToLo` / `getPageAttributes` / `setCartData` / `getEBNLRegistrationURLs` | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `getSelectedOptionsForMobile` SKILL_NAME/TAG_NAME truthy paths | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |
| `sendEvent` `window.parent[0]` false guard | branch | FIXED — see `global.branches.spec.ts` (59 tests): `updateURLParams` (search and filter paths, `.html` pathname handling, `autoCorrectMode`, `replaceState` and `postMessage` payloads, a round trip through `getQueryParamsFromUrl`), `getComputedDisplayType`, `getALMAccount`, `init`, `launchContentUrlInNewWindow`, `sendEvent`, external-learning/navigation/page-attribute/cart/EBNL helpers; 124/124 claims agree (`claims-utils-global.json`). `account && themeData` in `init()` is an equivalent mutant. Behaviour pinned: `updateURLParams` double-encodes `%` via `encodeURI` on top of `URLSearchParams` and `decodeURI` in the readers undoes it (round-trip test) |

#### gradebookUtils (util) — STRONG→EXEMPLARY
~90 tests · flaky 0 · removable 0
_Covered:_ **`getGradebookPassingCriteriaText`** (all 8 forks: hasOptional→all/some-required/unavailable; completionCount ===/</> table size — asserts the *right* `GetTranslation`/`GetTranslationsReplaced` key+count and the wrong one is NOT called, via real `spyOn`); **`getGradebookVisibleModules`** (empty, allModules!==false, prework/testout exclusion, passingScore>0 mandatory+weighted vs =0/missing mandatory-only, all-required, order-preserving); **`getGradebookSummaryState`** (PASSED/FAILED short-circuits, NOT_STARTED, IN_PROGRESS via dateStarted/completed, optional+mandatory paths); `getGradebookProgressMetrics` (completionCount path + completed-but-failed exclusion + mandatory-only + zero-total); **`getModuleScorePercent`** (undefined/max0/missing/compute + HIGHEST/LATEST/default + [0,100] clamp + repeating-decimal rounding); **`getModuleGradebookWeight`** (12 non-gradeable + 9 gradeable Elearning sub-types via `it.each`, multi-resource, session types, weight-unset, prework/testout, unknown/undefined resourceType); `getGradebookPassingScoreForDisplay` (enabled×score `it.each`); `isGradebookVisibleToLearner` (all gates); `roundCalculatedPercent`/`toGradebookPercentDisplay`/`getWeightedContributionPercent`/`formatAggregateScore`/`formatGradebookPercent` (rounding half-up, clamp, NaN, 0, 0.5-preservation); `getGradeFormLoResource` (substring literal); `getMandatoryModuleCount`; `isResourceGradeCompleted`/`isResourceGradePassed`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getModuleStatusPill` (whole fn) | branch | FIXED — see `gradebookModuleLabels.spec.ts` (17 tests); 22/23 claims (`claims-utils-gradebook-residual.json`; the one survivor was an equivalent mutant and was dropped) |
| `getModuleFormatLabel` (whole fn) + `capitalizeFirstChar` | branch | FIXED — see `gradebookModuleLabels.spec.ts` (17 tests); 22/23 claims (`claims-utils-gradebook-residual.json`; the one survivor was an equivalent mutant and was dropped) |

#### hooks (util) — STRONG
~80 tests · flaky 0 · removable 0
_Covered:_ all exported hooks + helpers via RTL-v9 `renderHook` (ReactDOM.render, synchronous memo — no act/async race). `useCardIcon` (training/null/enableCardIcons/banner/custom-size), `useTrainingSkills` (skills + subLO recursion + empty), `useBadge`, `useLocalizedMetaData`, **`filterTrainingInstance`** (single-active/by-id/enrolled/default/empty→{}), `filterLoReourcesBasedOnResourceType`/`filterChecklistResources`, `filteredResource`/`useResource` (locale/fallback/empty/null), `getLocale` (elearning collect/skip-current/skip-non-elearning), `getLocalizedData`, `useCanShowRating` (course/LP/disabled/jobAid), **`useRatingsTemplate`** (null-rating→null, plural vs singular message args), `getLoId`/`getLoName`, **`hasSingleActiveInstance`** (single/one-active-among-many/multiple-active→false/enrolled), `getEnrolledInstancesCount`, `getEnrollment` (course→instance vs non-course→training), `isEnrolledInAutoInstance`/`isEnrolledInstanceAutoInstance`, `getTrainingUrl` (strip/keep×2), `setHttp`, `getDuration` (author-vs-desired precedence), **`getCoursesInsideFlexLP`**/`hasFlexibleChildLP` (flex expand + guards), `getCourseInstanceMapping`, `checkIfEntityIsValid`/`isValidSubLoForFlexLpToLaunch` (valid/-1-id/null), `getConflictingSessions`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getCardBackgroundStyle` no-`imageUrl` else branch (`backgroundImage: url(icon)`, list-vs-tile `backgroundSize` calc) | branch | FIXED — see `hooksCardIcon.spec.tsx` (5 tests); 19/19 claims agree (`claims-utils-hooks.json`) |
| `getActiveInstances` real logic | note | CANNOT-DETERMINE here | mocked (`@utils/catalog`) in this spec; its branch map is protected in `catalog.spec.ts` |

#### jsonAPIAdapter (util) — STRONG
13 tests · flaky 0 · removable ~2
_Covered:_ `Store` (put/get/not-found); `JsonApiParse` basic single-object, string-parse, array→List (length 2), searchResult-missing-`included`→[]+links guard; `ObjectWrapper.get` id/type/plain-attributes; `parseCommerceResponse` (`toStringArray` comma/scalar/missing/trailing-drop for author+tags, non-matching filter→skillNames []). This is a **shared parser read for many groups** (mocked elsewhere); its own branch map lives here.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `ObjectWrapper.get` relationships flattening (array-rel loop wrapping + single-rel `GetWrapper` + Proxy) | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `JsonApiParse` learningObject enrollment instance-merge (`instanceExistsInData` / `instancesData.push`) | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `JsonApiParse` searchResult→learningObject `filterResponse` (+ snippets map) and `post` fallback | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `parseESResponse` (whole fn) | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `parseCommerceResponse` skill/loFormat/loType label resolution (matching path) + `getIntRating` value + `price_range` | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `ObjectWrapper.set` + `JsonApiRelationshipUpdate` | branch | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |
| `JsonApiParse` "should parse simple/string response" | test | FIXED — see `jsonAPIAdapter.core.spec.ts` (77 tests; old spec untouched) | covers `GetStore`/`Store`, `ObjectWrapper.get` (identity fields, attribute/relationship precedence, null vs undefined, `snippets`, missing data object, `_transient`, array/single/null relationships, polymorphic same-id types, circular refs), `.set` + proxy, `JsonApiRelationshipUpdate`, `JsonApiParse` (array vs object data, links/meta passthrough, included resolution, the enrollment-merge cases, searchResult LO filter + snippets, post fallback), `parseESResponse`, `parseCommerceResponse`; 99/99 claims agree (`claims-jsonapiadapter.json`). Oddities (not fixed): `ObjectWrapper.get('_transient')` throws a TypeError when the data object is undefined (the lookup runs before the undefined guard); a single `searchResult` object produces no typed key and puts an array into `Store.put` |

#### lo-utils (util) — STRONG
~95 tests · flaky 0 · removable ~18
_Covered (well):_ `enrollTraining`/`getTraining` (delegation args); `fetchJobAidResource` (not-jobaid→'', OTHER→location + markJobAidCompleted, downloadUrl, error→''); `getInstanceSummary`; `extractTrainingIdNum`; `getSectionLOsOrder` (real ordering); **`doesLPHaveActiveInstance`** (enrollment/active-future/inactive-past, real dates); `isRevisitAllowed` (no-grade/not-started/player-close); **`shouldShowCreditDuration`** (flag off/undefined/on+>0/on+0-valid/on+unset); `isSuccessfullyCompleted`; `remainingAttempts`/`areAllAttemptsDone`; **`isAdminReset`** (>max/≤max/undefined/infinite); `isLockTimeOver` (no-time/over/not-over); `getAllCoursesOfTraining`; **`determineLoType`** (all 5 + unknown); **`getTrainingTypeLabel`** (all + falsy→''); `isTrainingCompleted`/`isTrainingIncomplete`; `getInstanceIdToLaunch`/`getInstanceDetails`; `getModuleIdToLaunch`; `getAllPreviewableModules` (filter previewEnabled+resources); `getCourseIdAndInstanceIdFromResourceId`; `getTrainingLink`; `disableStart` (no-resources→true, past-date→false); `subLoHasResources`; `hideBody`/`showBody`; `doesFirstTrainingHavePrerequisites` (not-met/no-subLOs/cert); **`getCertificationStatusMessage`** (all switch states + validity fork); `fetchCourseInstanceMapping` (map/error/null); **`getTrainingFromOfflineCache`** (online/no-offline/not-found/course/non-course); `canAddSnippet` (real block).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `shouldShowContinueButton` — all 3 tests call it with the **wrong signature** (`(training, instance, account, false, false)` vs real `(isEnrolled, isCourse, training, isFlexLP…)`) and assert only `typeof===boolean` | test | IMPLEMENTATION-COUPLED / wrong-args → rewrite | the entire continue-button engine (`isAnyModuleOfCourseLaunched`, flex-LP first-course launch, `allCourses.some(...) && state!==COMPLETED`) is **unprotected and falsely shows as covered** — any behavior change passes |
| `remainingTime` (2nd block) + `isLockTimeOver` "check" — objects passed where `(number, string)` expected, `typeof===number/boolean` only | test | wrong-args → delete (real versions exist in 1st blocks) | compute garbage but assert only the return type; net-negative (mislead) |
| `isReattemptAllowed` — 5 of 7 tests assert only `typeof===boolean` | test | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| type-only assertions across `shouldResetAttempt`/`getAllCoreContentModulesOfTraining`/`getErrorMessage`/`remainingAttempts "no grade"` | test | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| duplicate describe blocks (`isRevisitAllowed`, `isAdminReset`, `remainingAttempts`, `areAllAttemptsDone`, `canAddSnippet`, `fetchJobAidResource`, `isSuccessfullyCompleted`) | test | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| `checkIsLockedForDisplay` (whole fn) | branch | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| `getCourseToLaunchForFlexLP` / `findSubLoToLaunchForFlexLp` / `getSubLoDetails` | branch | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| `courseIsNotCrVcOrTimingEnabled` false path (all-CR/VC future) + `areAllMandatoryCoursesCompleted` count logic | branch | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |
| `displayPendingRequirements` message selection | branch | FIXED — see `lo-utils.behavior.spec.ts` (132 tests): `shouldShowContinueButton` now called with the real `(isEnrolled, isCourse, training, isFlex)` signature (plain, flex-LP and nested paths), `isReattemptAllowed`, `remainingAttempts`, `isAdminReset`, `remainingTime`/`isLockTimeOver` with time pinned, `displayPendingRequirements`, `checkIsLockedForDisplay`, the flex-LP launch functions, `areAllMandatoryCoursesCompleted`, `courseIsNotCrVcOrTimingEnabled`, `getErrorMessage`; 148/148 claims agree (`claims-utils-lo-utils.json`). The old spec's ~18 type-only/duplicate tests are untouched (the new spec covers the same behaviour with value assertions). Equivalent mutants: dropping `currentAttemptNum &&` in `isAdminReset`, `!trainingInstance.enrollment ||` in `isTrainingIncomplete` |

#### downloadUtils (mobileAppUtils) — STRONG
13 tests · flaky 0 · removable 0
_Covered:_ `showDownloadButton` content-type gating only — instance-level QUIZ/LTI/AI_COACH → false (it.each), LP + certification sub-LO gating (it.each), LP sub-LO prerequisites → false, LP-no-gated-content → true, and the standalone-course-not-sub-LO-gated scoping (a real regression test). All meaningful; nothing removable/flaky.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `showDownloadButton` ~10 other gate conditions | branch | FIXED (partly) — see `downloadUtilsLinks.spec.ts` (105 tests) | `showDownloadButton` gates incl. the `!loInstance` fallback; `populateOtherUrls`, image-link, `generateResourceLinkForVideo`, resource-link, `generateDownloadLinks`, prerequisite/supplementary builders, course/LP recursion, native-event senders, `getDownloadStringsForNativeApp`, `downloadResource`; 148/148 claims agree (`claims-downloadutils.json`), 5 equivalent mutants documented. **Still open:** `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`, `mergeOfflineLinks`, `deleteDownloadedContentForTraining` (need RestAdapter/store/recursion mocking). Dead code (not fixed): `generateResourceLinksForLP` discards the result of `resourceLinks.filter(...)`, so its dedupe does nothing | | **Still open (closed this round):** all nine offline functions — `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`/`mergeOfflineLinks` (via `getDownloadLinks`), `deleteDownloadedContentForTraining` — now FIXED, see `mobileAppUtils/downloadUtilsOffline.spec.ts` (65 tests), 145 claims agree (`claims-downloadutils-offline.json`, 138/150 first run, survivors strengthened). Still open: `getCachedData`/`setCachedData` — `ENABLE_BASIC_OFFLINE` is the constant `false`, so the real cache logic cannot be reached without a source change. Equivalent mutants not claimed: `??` vs `||` on an array, the sub-LO enrollment id in `generatePlayerLinksForLP`, overview-link first-vs-last on merge, the empty-instance-ids guard |
| `showDownloadButton` `!loInstance` default | branch | FIXED (partly) — see `downloadUtilsLinks.spec.ts` (105 tests) | `showDownloadButton` gates incl. the `!loInstance` fallback; `populateOtherUrls`, image-link, `generateResourceLinkForVideo`, resource-link, `generateDownloadLinks`, prerequisite/supplementary builders, course/LP recursion, native-event senders, `getDownloadStringsForNativeApp`, `downloadResource`; 148/148 claims agree (`claims-downloadutils.json`), 5 equivalent mutants documented. **Still open:** `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`, `mergeOfflineLinks`, `deleteDownloadedContentForTraining` (need RestAdapter/store/recursion mocking). Dead code (not fixed): `generateResourceLinksForLP` discards the result of `resourceLinks.filter(...)`, so its dedupe does nothing | | **Still open (closed this round):** all nine offline functions — `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`/`mergeOfflineLinks` (via `getDownloadLinks`), `deleteDownloadedContentForTraining` — now FIXED, see `mobileAppUtils/downloadUtilsOffline.spec.ts` (65 tests), 145 claims agree (`claims-downloadutils-offline.json`, 138/150 first run, survivors strengthened). Still open: `getCachedData`/`setCachedData` — `ENABLE_BASIC_OFFLINE` is the constant `false`, so the real cache logic cannot be reached without a source change. Equivalent mutants not claimed: `??` vs `||` on an array, the sub-LO enrollment id in `generatePlayerLinksForLP`, overview-link first-vs-last on merge, the empty-instance-ids guard |
| ~40 link-builder fns (`generateImageLinks*`/`generateDownloadLinks*`/`generateResourceLinks*`/`generatePlayerLinks*`/`getDownloadLinks`/`mergeOfflineLinks`/`buildOfflineLinkPayload`/`validateUrls`/`getOfflineSyncUrls`/`generateAllOverviewLinksForLO`/`generateLinksForPrerequisites`/`generateLinksForSupplementaryLO`/`fetchLoWithSubLos`/`populateOtherUrls`/event senders/`downloadResource`/`getDownloadStringsForNativeApp`) | branch | FIXED (partly) — see `downloadUtilsLinks.spec.ts` (105 tests) | `showDownloadButton` gates incl. the `!loInstance` fallback; `populateOtherUrls`, image-link, `generateResourceLinkForVideo`, resource-link, `generateDownloadLinks`, prerequisite/supplementary builders, course/LP recursion, native-event senders, `getDownloadStringsForNativeApp`, `downloadResource`; 148/148 claims agree (`claims-downloadutils.json`), 5 equivalent mutants documented. **Still open:** `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`, `mergeOfflineLinks`, `deleteDownloadedContentForTraining` (need RestAdapter/store/recursion mocking). Dead code (not fixed): `generateResourceLinksForLP` discards the result of `resourceLinks.filter(...)`, so its dedupe does nothing | | **Still open (closed this round):** all nine offline functions — `getDownloadLinks`, `validateUrls`, `getOfflineSyncUrls`, `generateAllOverviewLinksForLO`, `generatePlayerLinksForCourse`/`LP`, `fetchLoWithSubLos`, `buildOfflineLinkPayload`/`mergeOfflineLinks` (via `getDownloadLinks`), `deleteDownloadedContentForTraining` — now FIXED, see `mobileAppUtils/downloadUtilsOffline.spec.ts` (65 tests), 145 claims agree (`claims-downloadutils-offline.json`, 138/150 first run, survivors strengthened). Still open: `getCachedData`/`setCachedData` — `ENABLE_BASIC_OFFLINE` is the constant `false`, so the real cache logic cannot be reached without a source change. Equivalent mutants not claimed: `??` vs `||` on an array, the sub-LO enrollment id in `generatePlayerLinksForLP`, overview-link first-vs-last on merge, the empty-instance-ids guard |

#### native-extensibility (util) — EXEMPLARY
24 tests · flaky 0 · removable 0
_Covered:_ `openLink`/`openExtensionInNewTab`/`openExtensionInSameTab` (exact URL + `_blank`/`_top` target, with/without params); `getExtensionAppUrl` (param append + none); `removeExtraQPFromExtension` (extToken removed + others preserved / no-token unchanged); **`getParsedJwt`** (valid decode, no-periods, invalid-base64 → try/catch); `getExtensionWithinvocationType`/`getExtensionWithId` (match/empty/no-match); **`getExtension`** (empty, no-override→default, enabled-override→match, disabled→undefined, different-id→fallback-to-default); **`isExtensionAllowedForLO`** (course±self-enroll, cert±validity, LP±self-enroll, jobAid — all 7 branches).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | every exported function and branch is asserted on observable output |

#### overview (util) — STRONG
~40 tests · flaky 0 · removable 0
_Covered:_ `checkIsEnrolled` (enrolled/completed→true; pending-approval/acceptance/waiting/null/undefined→false); `storeActionInNonLoggedMode` (logged-in gate); `arePrerequisitesEnforcedAndCompleted` (no-prereqs/not-enforced/all-completed/not-enrolled/not-completed/pass-status±/mixed); `isNonBlockingChecklistModule`; **`checkLoResourceForModuleLocking`** (prework/testout→false, no-loResources→true, first-content→false, after-prework→false, prev-not-completed→true, all-prev-completed→false, checklist-pending→true, non-blocking-checklist→false, partial-grades→true); **`checkIsTrainingLocked`** — basic (completed/order-not-enforced/non-first-subLO/first-subLO/parent-prereq/progress), sections (first-mandatory/optional/notAllRequired/prev-not-completed/2nd-section-prev-completed/prev-section-not-completed), pass-status, cert-no-sections, edge cases (optional-later/notAll-later/no-enrollment-later); `notifyParentToCleanModuleParams` (query + path-segment regex + no-change guard).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getMandatoryPrerequisiteLoIds` mandatory-constraint filtering | branch | FIXED — see `overviewLocking.spec.ts` (44 tests); 48 claims agree (`claims-utils-overview.json`; the one first-run survivor was fixed and re-run alone). The section-0 optional and first-LO checks are redundant with `notAllTrainingsRequired` (equivalent mutants) |
| alternate-completion branches (`isAccAltCompletionEnabled && isAlternateComplete`) across `arePrerequisitesEnforcedAndCompleted`/`checkIsTrainingLocked`/`isCurrentOrPreviousTrainingsCompleted`/`areMandatoryLOsCompletedInsideSection` | branch | FIXED — see `overviewLocking.spec.ts` (44 tests); 48 claims agree (`claims-utils-overview.json`; the one first-run survivor was fixed and re-run alone). The section-0 optional and first-LO checks are redundant with `notAllTrainingsRequired` (equivalent mutants) |
| "should call checkIsTrainingLockedForSubLOs when no sections" | test | FIXED — see `overviewLocking.spec.ts` (44 tests); 48 claims agree (`claims-utils-overview.json`; the one first-run survivor was fixed and re-run alone). The section-0 optional and first-LO checks are redundant with `notAllTrainingsRequired` (equivalent mutants) |

#### playback-utils (util) — STRONG
22 tests · flaky 0 · removable 0
_Covered:_ **`GetPlayerURl`** — all query-param branches with real `toContain` asserts (lo_id/trapfocus/is_native, module_id, instance_id, is_multienrolled±, note_id+note_position, locale±, isInsideApp±, sendAuthInHeaders vs authKey, http-base→hostname parse, reset_attempt); **`LaunchPlayer`** — redirect-abort→no-overlay, sendEvent, overlay+iframe creation (src=lo_id), message-listener registration, offline-mode→launchOfflinePlayer + no-overlay, `status:close`→cleanUp+callback+removeEventListener (handler captured and invoked).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `playerEventsHandler` `status:requiredAuth` branch | branch | FIXED — see `playbackUtilsHandlers.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-playback.json`; full file not re-run after the last test strengthening) |
| `playerEventsHandler` `MODULE_LOADED`+`VIDEO`+`isAutoPlay` branch | branch | FIXED — see `playbackUtilsHandlers.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-playback.json`; full file not re-run after the last test strengthening) |
| `GetPlayerURl` non-http base fallback (`!startsWith('http')` → `parsedHostName = hostName`) | branch | FIXED — see `playbackUtilsHandlers.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-playback.json`; full file not re-run after the last test strengthening) |

#### restAdapter (util) — EXEMPLARY
~45 tests · flaky 0 · removable 0
_Covered:_ mock `XMLHttpRequest` with manual `onload`/`onerror`/`onreadystatechange` triggering. `get/post/patch/put/delete` (method+open); **`getUrl`** param append (numeric/boolean/array/empty) + offline `prependDomain` routing (prepend/not-offline/no-domain/already-local-origin skip); **auth** (oauth header, csrf param with+without existing query, mobileApp/`aem-es`/`aem-commerce`-guest regression/`aem-sites`-not-opened); `withCredentials` default+explicit; **response** (200/201/304 resolve, 404/500/onerror reject with exact `{status,statusText,responseText}`); **401** `onreadystatechange` (DONE+401→redirect, non-401, not-DONE); **cancel-token** (abort-previous, store, reset on complete/error/401); `resetPreviousRequest` (token/no-token/non-existent); `send(body|null)`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | the entire XHR adapter (auth, offline interception, cancel-token lifecycle, status handling) is protected on observable output; the array-param test asserts only `ids=` prefix (minor) |

#### sort (util) — STRONG
8 tests · flaky 0 · removable ~1
_Covered:_ `getAvailableSortOptions` **defaultOption** resolution with real values — default catalog→`-date`, myLearning→`dueDate`, most-recommended (prl-enabled catalog)→`-recommendationScore`, search→`relevance`, and URL-sort context validation (catalog-only sort ignored in search→relevance, search-only ignored in catalog→`-date`, valid sort honored).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `availableSortOptions` list content + `shouldKeep` filter | branch | FIXED — see `sortOptions.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-sort.json`); `sortConfigs.default` is never read (equivalent) |
| guest path (`isGuest` → `guestSortConfigs[searchOrCatalog]`) | branch | FIXED — see `sortOptions.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-sort.json`); `sortConfigs.default` is never read (equivalent) |
| `isMostRecommendedDefault` `isCPENew && immersiveLayout` sub-branch | branch | FIXED — see `sortOptions.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-sort.json`); `sortConfigs.default` is never read (equivalent) |
| "allSortOptions" | test | FIXED — see `sortOptions.spec.ts` (21 tests); 38/38 claims agree (`claims-utils-sort.json`); `sortConfigs.default` is never read (equivalent) |

#### swipeDetector (util) — EXEMPLARY
14 tests · flaky 0 · removable 0
_Covered:_ `swipeEvents` via real `TouchEvent` dispatch through jsdom listeners — right/left direction, sub-`deltaMin` distance rejection, custom deltaMin, vertical-swipe rejection (`|deltaX/deltaY|>1`), `deltaY===0` horizontal, diagonal (horizontal-dominant→fires, vertical-dominant→rejected), excluded element (direct/child/grandchild via `checkIfAncestorsInExcludedElement`), the `levels<3` ancestor boundary (level-4 correctly fires), multiple excluded elements, `typeof func==='function'` guard.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | every branch of the touch handler behaviorally asserted on the callback; the 3-level ancestor limit is boundary-tested |

#### timezoneUtils (util) — STRONG
~40 tests · flaky 0 (loose assertions absorb un-mocked machine TZ) · removable ~6
_Covered:_ **`getUserTimezoneInfo`** priority resolution value-asserted (user-tz found, account fallback, browser fallback, user>account priority, null, missing-timeZones-array); `formatDateWithTimezone` (invalid/empty→'', zh-CN vs ja-JP distinguished by `' 年 '` spacing, en-US format regex, both tz + browser-fallback paths); `getDatePartsInTimezone` month-1-based + no-tz `getFullYear/getMonth+1/getDate`; `getBrowserTimezoneFallback` structure + Intl-throw→null. Mocks `global.Intl.DateTimeFormat` + `Date.now` for determinism.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `isSameDayInTimezone` — all 6 tests | test | FIXED — see `timezoneUtilsReal.spec.ts` (47 tests + 1 skipped; real Intl, New York vs Tokyo); 73 claims agree (`claims-utils-timezoneutils.json`). **Production bug (`it.skip`, claim `fb-negative-half-hour-offset-BUG` predicted survivor):** `getBrowserTimezoneFallback` gives wrong negative half-hour offsets — `Math.floor(-3.5)` makes Newfoundland UTC-3:30 come out as 'UTC-4:30'. `formatOffset` is dead code (equivalent mutants not claimed) |
| `Intl.DateTimeFormat` mock ignores `timeZone` (`formatToParts` returns fixed `1/15/2024 EST`) | note | OVER-MOCKED | the timezone-conversion path of `formatDateWithTimezone`/`getDatePartsInTimezone` never verifies real conversion — pass the wrong `zoneId` and output is identical; only the string-assembly around a fixed date is tested |
| `formatTimeRangeWithTimezone` / `formatSingleTimeWithTimezone` time strings | test | FIXED — see `timezoneUtilsReal.spec.ts` (47 tests + 1 skipped; real Intl, New York vs Tokyo); 73 claims agree (`claims-utils-timezoneutils.json`). **Production bug (`it.skip`, claim `fb-negative-half-hour-offset-BUG` predicted survivor):** `getBrowserTimezoneFallback` gives wrong negative half-hour offsets — `Math.floor(-3.5)` makes Newfoundland UTC-3:30 come out as 'UTC-4:30'. `formatOffset` is dead code (equivalent mutants not claimed) |
| `getTimezoneAbbreviation` catch-branch map + `formatTimeZoneDisplay` Cases 1/3/4 + `formatOffset` multi-part | branch | FIXED — see `timezoneUtilsReal.spec.ts` (47 tests + 1 skipped; real Intl, New York vs Tokyo); 73 claims agree (`claims-utils-timezoneutils.json`). **Production bug (`it.skip`, claim `fb-negative-half-hour-offset-BUG` predicted survivor):** `getBrowserTimezoneFallback` gives wrong negative half-hour offsets — `Math.floor(-3.5)` makes Newfoundland UTC-3:30 come out as 'UTC-4:30'. `formatOffset` is dead code (equivalent mutants not claimed) |
| `getBrowserTimezoneFallback` offset math | branch | FIXED — see `timezoneUtilsReal.spec.ts` (47 tests + 1 skipped; real Intl, New York vs Tokyo); 73 claims agree (`claims-utils-timezoneutils.json`). **Production bug (`it.skip`, claim `fb-negative-half-hour-offset-BUG` predicted survivor):** `getBrowserTimezoneFallback` gives wrong negative half-hour offsets — `Math.floor(-3.5)` makes Newfoundland UTC-3:30 come out as 'UTC-4:30'. `formatOffset` is dead code (equivalent mutants not claimed) |

#### translationService (util) — EXEMPLARY
~85 tests · flaky 0 · removable 0
_Covered:_ all 15 exports with exact-value assertions — `getLocale` (2-letter/longer/unsupported/empty/all-langs); `getPreferredLocalizedMetadata` (exact underscore+hyphen match, EN fallback, first fallback, null→{}, empty→throws, `\n`→`<br>` + HTML-skip); `GetTranslation`/`GetTranslationReplaced` (`{{}}` replace, first-only, terminology flag); `GetTranslationForStrings`/`interpolateTemplateAndMap`/`GetTranslationsReplaced` (`new Function` `${}` interpolation, string/number/boolean/missing→''/special/nested); **`ReplaceAccountTerminology`** (singular/plural/mixed/unknown→'undefined'/null/undefined/no-map); `getBrowserLocale` (mapped/first-supported/EN-fallback/empty/2-letter/log); `SetupAccountTerminologies` (setup/multiple/default/override/empty); **`ReplaceLoTypeWithAccountTerminology`** (all ternary arms + not-set fallback); **`setupCustomPageTranslations`** (widget setup, merge, config>browser>page-default priority, hyphen-normalize, empty-string preservation); langMap consistency; malformed-JSON/unicode/long-string edges.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `isTranslated` uses module-level `/g` regexes with `.test()` (stateful `lastIndex`) | note | latent production bug not guarded | the 5 tests each use a fresh string, so the `lastIndex` statefulness never surfaces; a real call sequence (same string twice / specific ordering) could return a wrong result and no test would catch it — a regression test calling `isTranslated` on the same `||`-string repeatedly would expose it |

#### uploadUtils (util) — STRONG
8 tests · flaky 0 · removable 0
_Covered:_ `getUploadInfo` (fetch uploadInfo + `Evaporate.create` once, csrf→`X-CSRF-TOKEN` vs access→`authorization: oauth` header fork); `uploadFile` (filename sanitize `test file`→`testfile`, `my file (1)`→`myfile1`, success→URL, failure→`RESET_UPLOAD`+''); `cancelUploadFile` (success→`{type:RESET_UPLOAD}`, error→logs+undefined). `jest.resetModules()` per test isolates the `evaporateInstance` singleton.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `uploadFile` progress callback (`state.fileUpload.uploadProgress !== progressValue` → `SET_UPLOAD_PROGRESS` with `Math.ceil(v*100)`) | branch | FIXED — see `uploadUtilsDetails.spec.ts` (15 tests); 48/48 claims agree (`claims-utils-uploadutils.json`; full file not re-run after the last test strengthening) |
| `getEvaporateConfig` non-us `awsRegionUrl` branch | branch | FIXED — see `uploadUtilsDetails.spec.ts` (15 tests); 48/48 claims agree (`claims-utils-uploadutils.json`; full file not re-run after the last test strengthening) |
| `SET_UPLOAD_NAME` dispatch in `uploadFile` | branch | FIXED — see `uploadUtilsDetails.spec.ts` (15 tests); 48/48 claims agree (`claims-utils-uploadutils.json`; full file not re-run after the last test strengthening) |

#### urlConv (util) — STRONG
~50 tests · flaky 0 · removable 0
_Covered:_ **`convertToLearnerDesktopParams`** (empty→'', searchText→searchString, sort `name`→`selectedSortOption=alpha`, tag/skill/catalog/cities value mapping, skillLevel/learnerState/loTypes/price/duration nested-map → `*Selected=true`, LEARNER_DESKTOP_PARAMS mode/myLearning/bookmarks/jobAidId, URL-encoded + hash); **`convertJsonToUri`** (exact `search=test&`, empty/numeric/boolean/array/ends-`&`); **`convertToReactParams`** (dynamic filters, `searchString`→`searchText='test'`, `selectedSortOption alpha`→`sort='name'`, mandatory mode/myLearning, static `findKeysByValue` nested resolution beginner→skillLevel/course→loTypes/enrolled→learnerState, snippetType/jobAidId/bookmarks, undefined-filter, unknown→ignored); round-trip consistency. Uses real `containsElement/containsSubstr` + real URL.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `convertToLearnerDesktopParams` object-argument branch (`if (params)` → build from object not `window.location`) | branch | FIXED — see `urlConvDetails.spec.tsx` (16 tests + 2 skipped); 26 claims (`claims-utils-urlconv.json`). **3 production bugs (`it.skip` + predicted-survivor claims):** (1) `convertToLearnerDesktopParams` with an object argument reads the search text from `window.location` instead of the passed params, so `{searchText:'a b'}` gives an empty `searchString` (claim `search-value-from-location-BUG`); (2) in the same function a static param is dropped when its name is a substring of the query built so far, so `tagName=model` swallows `mode=view` (claim `static-param-guard`). Not claimed or tested: a double-encoded `&` in `searchText` (`a%2526b`) leaves a raw `&` and splits the query |
| `encodeSearchParam` `+`/reserved-char re-encode value | branch | FIXED — see `urlConvDetails.spec.tsx` (16 tests + 2 skipped); 26 claims (`claims-utils-urlconv.json`). **3 production bugs (`it.skip` + predicted-survivor claims):** (1) `convertToLearnerDesktopParams` with an object argument reads the search text from `window.location` instead of the passed params, so `{searchText:'a b'}` gives an empty `searchString` (claim `search-value-from-location-BUG`); (2) in the same function a static param is dropped when its name is a substring of the query built so far, so `tagName=model` swallows `mode=view` (claim `static-param-guard`). Not claimed or tested: a double-encoded `&` in `searchText` (`a%2526b`) leaves a raw `&` and splits the query |

#### widgetHelperALM (util) — EXEMPLARY
11 tests · flaky 0 · removable 0
_Covered:_ singleton identity (import twice → same); `init` (first-call attaches to `window.widgetHelperALM` + sets `_initialized`; second-call early-return guard verified via `getWindowObject` not re-called; `isInitialized` before→false); `getALMUser` (valid→strips `relationships`, null→null); `getALMAccount` (included→first item, empty-included→null, null→null); `initWidgetHelperALM` delegation. Resets `_initialized` per test.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | every branch value-asserted; only the `typeof window === 'undefined'` false-path in `init` is unreachable in jsdom |

#### EventHandlingBase (util) — STRONG
1 test · flaky 0 · removable 0
_Covered:_ `GetSavedByMePageLink` returns `'primelink:savedByMePageLink'` (one link registration → `addToPrimeLinksMap` not-existing branch). Nothing else in the 443-line module.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| **`SendLinkEvent`** (whole fn) | branch | FIXED — see `EventHandlingBase.branches.spec.ts` (68 tests) | every `Get*PageLink`, `SendLinkEvent` routing (catalog/skills/leaderboard/badges/social/overview/instance/preview/home), value stripping/encoding/array params, iframe and message routing, sync and async dispatch, logger try/catch; real `@utils/global` helpers used; 101/101 claims agree (`claims-eventhandlingbase.json`). Oddity (not fixed): `SendLinkEvent` throws when `getALMUser` resolves `{}` because of `userResponse?.user.id` (missing `?.` after `user`). Unreachable/equivalent, not claimed: `addToPrimeLinksMap` early return, the `if (instanceId)` else in the preview route, the profile branch (`profilePageLink` is never registered), `onLinkClick` (`SetUpLinkHooks` is commented out) |
| `SendMessageToParent` (iframe detection + `KEYBOARD_SHORTCUTS`→parent vs self routing) | branch | FIXED — see `EventHandlingBase.branches.spec.ts` (68 tests) | every `Get*PageLink`, `SendLinkEvent` routing (catalog/skills/leaderboard/badges/social/overview/instance/preview/home), value stripping/encoding/array params, iframe and message routing, sync and async dispatch, logger try/catch; real `@utils/global` helpers used; 101/101 claims agree (`claims-eventhandlingbase.json`). Oddity (not fixed): `SendLinkEvent` throws when `getALMUser` resolves `{}` because of `userResponse?.user.id` (missing `?.` after `user`). Unreachable/equivalent, not claimed: `addToPrimeLinksMap` early return, the `if (instanceId)` else in the preview route, the profile branch (`profilePageLink` is never registered), `onLinkClick` (`SetUpLinkHooks` is commented out) |
| `SendDimensionsToParent` (`!dimensions` guard + `scrollHeight` fallback) / `PrimeDispatchEvent` (sync vs `setTimeout` async) / `PrimeLogEvent` (lepclientlog try/catch) / `onLinkClick` (composedPath A-node data-reflink) | branch | FIXED — see `EventHandlingBase.branches.spec.ts` (68 tests) | every `Get*PageLink`, `SendLinkEvent` routing (catalog/skills/leaderboard/badges/social/overview/instance/preview/home), value stripping/encoding/array params, iframe and message routing, sync and async dispatch, logger try/catch; real `@utils/global` helpers used; 101/101 claims agree (`claims-eventhandlingbase.json`). Oddity (not fixed): `SendLinkEvent` throws when `getALMUser` resolves `{}` because of `userResponse?.user.id` (missing `?.` after `user`). Unreachable/equivalent, not claimed: `addToPrimeLinksMap` early return, the `if (instanceId)` else in the preview route, the profile branch (`profilePageLink` is never registered), `onLinkClick` (`SetUpLinkHooks` is commented out) |
| `addToPrimeLinksMap` existing-return branch + other ~24 `Get*PageLink` fns | branch | FIXED — see `EventHandlingBase.branches.spec.ts` (68 tests) | every `Get*PageLink`, `SendLinkEvent` routing (catalog/skills/leaderboard/badges/social/overview/instance/preview/home), value stripping/encoding/array params, iframe and message routing, sync and async dispatch, logger try/catch; real `@utils/global` helpers used; 101/101 claims agree (`claims-eventhandlingbase.json`). Oddity (not fixed): `SendLinkEvent` throws when `getALMUser` resolves `{}` because of `userResponse?.user.id` (missing `?.` after `user`). Unreachable/equivalent, not claimed: `addToPrimeLinksMap` early return, the `if (instanceId)` else in the preview route, the profile branch (`profilePageLink` is never registered), `onLinkClick` (`SetUpLinkHooks` is commented out) |

#### dates (widget util) — STRONG
6 tests · flaky 0 · removable 0
_Covered:_ constants (`ONE_SEC/MIN/HOUR/DAY` exact); `msToDays`/`msToHours` (1, 0); `isAfter` (after→true, before→false); `diffBetweenDates('d')`→5 (exact day-diff, TZ-independent).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `add` result | test | FIXED — see `widgets/datesValues.spec.ts` (14 tests); 20/20 claims agree (`claims-utils-dates.json`) |
| `diffBetweenDates` default (ms) + `'h'` branches | branch | FIXED — see `widgets/datesValues.spec.ts` (14 tests); 20/20 claims agree (`claims-utils-dates.json`) |
| trailing un-asserted calls (`msToDays(172800000)`, `msToHours(7200000)`, `isAfter(new Date(),new Date())`, `add(...,3600000)`) | test | no-value lines | executed for coverage but assert nothing |

#### widgets/utils (util) — STRONG
~130 tests · flaky 0 · removable 0
_Covered:_ ~50 fns value-asserted — template (`interpolateTemplate*`/`getTemplateVariables`), array/set (`AreSetsEqual`/`ShuffleArray` seeded-deterministic/`Splice`/`Join`/`ShallowClone`/`AddToArrIfDefined`), string/number (`ensureSlashAtEnd`/`TransformToUpperCase`/`GetTrimmedValues`/`isBitSet`/`forceNumberIfDefined`), date (`GetFormattedDate`×3, `ForCompliance`×3, **`GetFormattedSessionTimeForCalendar`×9 locales** each asserting its unique token), async (`SleepPromise`/`GetEmptyPromise` resolve/reject/chain), URL/HTML (`IsAnyUrl`/`GetQueryParam`/`GetWinLocation`/`addHtmlStrAttributeIfNotEmpty`), `LoadScript` (onload/onerror), `isExtensionAllowed` (all 4), `getMaxCards` (all cases), **`getHeading`** (8 widget types — name/automationid/link/showAOIExploreLinks), layout (`getCurrentWindowWidth`/`setWidgetAttributes*`/`getMyLearningCardsCount`), `ApplyInjectables` (merge/error/customization), `handleKeyDownEvent` (Enter/Space/Spacebar/Tab), `getDonutDimensions`/`downloadFile`/`injectCss`, **`extractTextFromReactNode`** (recursive), **`calculatePaginationState`** (cursor/offset/no-next/maxItem/empty/invalid-URL), `setupHTMLWidgetNavigationListener` (SAVED_BY_ME + invalid-widget).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `generateWidgetsForLayout` / `configureWidgetsForLayout` / `updateWidgetsForLayout` | branch | FIXED — see `widgets/widgetsUtilsLayout.spec.ts` (64 tests); 4 of 5 rows closed, 1 left; 122 claims (`claims-utils-widgets-utils.json`, 119/121 first run, survivors fixed by strengthening tests) |
| `navigateToPageHandler` 7 of 8 routes | branch | FIXED — see `widgets/widgetsUtilsLayout.spec.ts` (64 tests); 4 of 5 rows closed, 1 left; 122 claims (`claims-utils-widgets-utils.json`, 119/121 first run, survivors fixed by strengthening tests) |
| `getHeading` DISCOVERY_RECO/CATALOG_BROWSER/PERSONALIZED_PATH_STRIP + RECOMMENDATIONS_STRIP CPENEW branch + AOI_RECO disableLinks + CATALOG sort='progress' | branch | FIXED — see `widgets/widgetsUtilsLayout.spec.ts` (64 tests); 4 of 5 rows closed, 1 left; 122 claims (`claims-utils-widgets-utils.json`, 119/121 first run, survivors fixed by strengthening tests) |
| `setupALMConfigEventListener` / `dispatchALMConfigEvent` | branch | FIXED — see `widgets/widgetsUtilsLayout.spec.ts` (64 tests); 4 of 5 rows closed, 1 left; 122 claims (`claims-utils-widgets-utils.json`, 119/121 first run, survivors fixed by strengthening tests) |
| `getCachedData`/`setCachedData` `ENABLE_BASIC_OFFLINE=true` path | branch | FIXED — see `widgets/widgetsUtilsLayout.spec.ts` (64 tests); 4 of 5 rows closed, 1 left; 122 claims (`claims-utils-widgets-utils.json`, 119/121 first run, survivors fixed by strengthening tests) |

---

## almLib/store/reducers

**6/6 spec files audited (AREA COMPLETE) · ~88% protected-branch (estimate) · Verdict: STRONG-to-EXEMPLARY.** 304 tests, all passing, no flakiness. Pure reducers are the highest-leverage thing to test and these specs cover them thoroughly — every action `case`, the `default`, and the non-trivial merge/dedupe/update-by-id branches. Read discipline: all 19 reducer production files (across the 6 spec targets) were opened.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [social](#social-reducer) | STRONG | 83 | 0 | 0 | board/post/comment/reply CRUD-by-id + merge + findIndex guards + previewData all covered |
| [small-reducers](#small-reducers) | STRONG | 73 | 0 | 0 | 10 reducers (account/appState/auth/badge/comment/fileUpload/recommendation/reply/search/skill) each case + default |
| [catalog](#catalog-reducer) | STRONG | 53 | 0 | 0 | filters + offline-dedupe + autoCorrect `'false'` + snippet concat all covered |
| [post](#post-reducer) | STRONG | 39 | 0 | 0 | all create-post slices (board/search/content/text/preview) |
| [notification](#notification-reducer) | STRONG | 23 | 0 | 0 | isUpdate merge + calculate-unread fallback + UPDATE rebuild |
| [channels](#channels-reducer) | STRONG | 11 | 0 | 0 | all 8 cases incl. subscription map + MAX_VIEWED_CACHE trim |

### Per-file detail

Reducers are pure `switch`-on-`action.type` functions; the branch map is "each case + default." All six specs cover that plus the merge/dedupe/update-by-id edges, so a single consolidated table suffices.

#### social / small-reducers / catalog / post / notification / channels — STRONG
_(counts in group summary)_
_Covered:_ **social** — `LOAD/PAGINATE/UPDATE/DELETE` for boards/posts/comments/replies (update-by-`findIndex`, `<0`-not-found guard, `LOAD_COMMENTS`/`LOAD_REPLIES` keep-other+merge-current, previewData, favorite toggle, board/post/comment/reply-options open/id). **catalog** — every filter slice (`UPDATE_X`/`ON_LOAD`/`ALL_FILTERS`/`CLEAR_ALL`), `trainings` LOAD/PAGINATE/UPDATE, `offlineTrainings` (parse try-catch, dedupe index, DELETE), `autoCorrectMode` `'false'`-string, `snippetType` payload-concat-vs-discussion, `selectedCatalogs` merge, `next` reset-on-filter. **notification** — `notifications` (isUpdate map-merge vs replace), `unreadCount` (provided vs computed-from-`!read`), `UPDATE_NOTIFICATION` field-rebuild, paginate. **post** — board/search/content/text/preview slices. **channels** — 8 cases + subscription `.map` + viewed-posts 500-entry trim. **small-reducers** — badge/fileUpload/search/appState/skill/recommendation/account/auth/comment/reply each case + default.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `social` favorite-toggle slices mutate `state` in place (`state[index].isFavorite = true; return state`) | note | code smell (not a test gap) | reducers should be pure; the tests still assert the flag flips, but the in-place mutation could mask a missing new-reference bug a stricter test would catch |
| — | — | CLEAN | every action case + default is protected across all 19 reducers, including the merge/dedupe/update-by-id and cache-trim edges |

---

## almLib/hooks/widgets

**9/9 spec files audited (AREA COMPLETE) · ~85% protected-branch (estimate) · Verdict: STRONG.** 196 tests, all passing, no flakiness. Crucially, the data logic behind the strip widgets — which the `components/Widgets` audit found *un*protected at the component level (the component mocked `usePrimeStrip`) — **is** protected here at the hook level. The area's only weakness is redundancy in the tiny hooks.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [usePrimeStrip](#useprimestrip) | EXEMPLARY | 49 | 0 | 0 | every widget-type + RECO POST/CPENEW + pagination + shuffle branch asserted |
| [useSocialLearning](#usesociallearning-hook) | STRONG | 42 | 0 | ~4 | userId-guard/empty→emptyView/≤2→showExploreBox covered |
| [useLeaderboard](#useleaderboard-hook) | STRONG | 32 | 0 | ~18 | getCompetitors get/parse/catch/finally covered; heavily over-tested |
| [useCalendar](#usecalendar) | STRONG | 31 | 0 | ~8 | calendar-data (catalogIds/year-month/finally) + getCities covered |
| [useMasthead](#usemasthead) | STRONG | 24 | 0 | ~16 | getAnnouncements + imageMap; over-tested for a trivial hook |
| [useWidgetLayout](#usewidgetlayout) | ADEQUATE | 9 | 0 | 0 | widgetId fallback + custom/non-custom + multiCard covered; responsive resize thin |
| [useScriptExecution](#usescriptexecution) | STRONG | 4 | 0 | 0 | no-js-warn / exec / inner+outer error catch |
| [useStyleInjection](#usestyleinjection) | STRONG | 4 | 0 | 0 | no-css-warn / inject / cleanup-remove |
| [useALMPrimeWidgets](#usealmprimewidgets) | — | 1 | 0 | 0 | stub hook returns `{}`; nothing to protect |

### Per-file detail

#### usePrimeStrip — EXEMPLARY
49 tests · flaky 0 · removable 0
_Covered:_ `getApiOptions` every widget-type case (BOOKMARKS/MYLEARNING/ADMIN_RECO/TRENDING_RECO/CATALOG via `setCatalogParams`/AOI_RECO consolidated+multi_skill_interest/CATALOG_BROWSER/SEARCH with-query+without-query/DISCOVERY+RECOMMENDATIONS_STRIP POST with products/roles/skills config + CPENEW-vs-prlCriteria fork/VIRTUAL_COACH/PERSONALIZED_PATH_STRIP); `fetchMore` (guard, POST vs GET, then/catch→callFailed+dummy); `parseResponse` (nextLink/maxItemToFetch→fetchedAll, cursor vs offset, shuffle, action-element push); bookmark add/remove, removeItem, block/unblock recommendation, `updateLearningObject` (LO vs recommendation-relationship branch), `enrollmentHandler`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | this hook spec protects the strip data engine the ALMPrimeStrip component spec left dark; the recommendation/CPENEW/pagination branches are all asserted |

#### useSocialLearning (hook) / useLeaderboard (hook) / useCalendar / useMasthead / useWidgetLayout / useScriptExecution / useStyleInjection / useALMPrimeWidgets — STRONG
_(counts in group summary)_
_Covered:_ `useSocialLearning`: mount fetch, `getUserId` guard, `postList||[]`, empty→`emptyView`, `≤2`→`showExploreBox`, catch. `useLeaderboard`: `getCompetitors` get/parse/catch-throw/`finally setFetchingData(false)`. `useCalendar`: `getCPrimeCalendarData` (catalogIds filter, year&&month, JSON.parse, finally) + `getCities` (`||[]`). `useMasthead`: `getAnnouncements` + `mastheadImageMap`. `useWidgetLayout`: `widgetId` id/layoutId/'homepage' fallback, custom-page responsive vs non-custom card-width, multiCard `noOfCards` return. `useScriptExecution`/`useStyleInjection`: no-code `console.warn`, exec/inject, error catch, cleanup remove.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `useLeaderboard` (32 tests), `useMasthead` (24) | test | REDUNDANT → trim | near-trivial hooks (one fetch fn each) tested with ~3× the needed cases; ~34 removable combined with no protection loss |
| `useWidgetLayout` custom-page `resize` listener recompute + `singleCardWidth` 2-card division | branch | FIXED | 7 new custom-page tests (real resize events, 599/600 boundary, halving, non-multi-card, listener removal, mount measure); 8/9 mutations killed + 1 documented EQUIVALENT (`claims-hooks-usewidgetlayout.json`) |
| `useALMPrimeWidgets` | note | stub | returns `{}`; the 1 test is correct — there is nothing to protect |

---

## almLib/hooks/useJobAids

**1/1 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: STRONG.** 21 tests, all passing, no flakiness (fake timers used for the `nameClickHandler` setTimeout). Every meaningful branch — including all three unenroll catch forks and the launchJobAid try/catch/finally — is protected with real assertions.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useJobAids](#usejobaids) | STRONG | 21 | 0 | 0 | init/click/unenroll(3 forks)/enroll/nameClick(3-way)/launch all covered |

### Per-file detail

#### useJobAids — STRONG
21 tests · flaky 0 · removable 0
_Covered:_ `isEnrolled` init (enrollment ternary), `showAlert` init; `handleJobAidClick` (contentTypeUrl→new-tab, player→LaunchPlayer, mobile→100%); `unenroll` (success→false, generic-error→true+alert, `UPDATE_LO_ERROR`→`removeTrainingFromListById`); `enroll` (success, no-handler early-return, throws→rethrow); `enrollJobAid`/`unenrollJobAid` handler wiring; `nameClickHandler` (url→launch / enrolled→launch / not-enrolled→showAlert+setTimeout); `launchJobAid` (enrolled→fetch+open, unenrolled→error alert, api-error→alert, finally→clear `JOB_AID_ID`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `handleJobAidClick` desktop-70% / tablet dimension default | branch | FIXED — see `useJobAids.gaps.spec.tsx`: the 70% / tablet / mobile / explicit-option player dimension and the `!enrollmentId` guard; claims in `claims-hooks-usejobaids.json` |
| `handleUnenrollment` `!enrollmentId` guard (`setIsEnrolled(true)`) | branch | FIXED — see `useJobAids.gaps.spec.tsx`: the 70% / tablet / mobile / explicit-option player dimension and the `!enrollmentId` guard; claims in `claims-hooks-usejobaids.json` |

---

## almLib/hooks/useFocusTrap

**1/1 spec files audited (AREA COMPLETE) · ~78% protected-branch (estimate) · Verdict: STRONG.** 15 tests, all passing, no flakiness. The scroll-lock lifecycle and keyboard behaviors (Escape, Tab cycling, arrow delegation, onKeyDown short-circuit) are protected with real DOM assertions; the focusable-element filtering and initial-focus logic are the gaps.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useFocusTrap](#usefocustrap) | STRONG | 15 | 0 | 0 | scroll-lock + Escape + Tab cycling + arrow/onKeyDown covered; focusable filter + initial focus untested |

### Per-file detail

#### useFocusTrap — STRONG
15 tests · flaky 0 · removable 0
_Covered:_ scroll-lock (isOpen→overflow hidden / false→no-lock / preventScroll=false→no-modify / true→false→restore / unmount→clear); Escape→`onClose` + isOpen-false→no-onClose; Tab-on-last→first + Shift+Tab-on-first→last; ArrowDown/Up→`onArrowNavigation`; custom `onKeyDown` called-before-default + `preventDefault`→skips default; keydown listener `removeEventListener` on unmount.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getFocusableElements` visibility/disabled filter (`display:none`/`visibility:hidden`/`opacity:'0'`/`el.disabled`) | branch | FIXED — see `useFocusTrap.gaps.spec.tsx`: the four visibility filters (disabled, `display:none`, `visibility:hidden`, `opacity:0`) at leading and trailing positions, default and custom focusable selectors, initial focus incl. the `initialFocusIndex` clamp, `restoreFocus` off / one-shot / after reopening / latest prop value, Tab/Shift+Tab/Escape/arrow details; claims in `claims-hooks-usefocustrap.json`. The length guard `> 0` → `>= 0` is an equivalent mutant (`?.focus()` is a no-op on undefined) |
| initial-focus-on-open + `initialFocusIndex` `Math.min` clamp | branch | FIXED — see `useFocusTrap.gaps.spec.tsx`: the four visibility filters (disabled, `display:none`, `visibility:hidden`, `opacity:0`) at leading and trailing positions, default and custom focusable selectors, initial focus incl. the `initialFocusIndex` clamp, `restoreFocus` off / one-shot / after reopening / latest prop value, Tab/Shift+Tab/Escape/arrow details; claims in `claims-hooks-usefocustrap.json`. The length guard `> 0` → `>= 0` is an equivalent mutant (`?.focus()` is a no-op on undefined) |
| `restoreFocus` → `previousFocusRef.current.focus()` on close | branch | FIXED — see `useFocusTrap.gaps.spec.tsx`: the four visibility filters (disabled, `display:none`, `visibility:hidden`, `opacity:0`) at leading and trailing positions, default and custom focusable selectors, initial focus incl. the `initialFocusIndex` clamp, `restoreFocus` off / one-shot / after reopening / latest prop value, Tab/Shift+Tab/Escape/arrow details; claims in `claims-hooks-usefocustrap.json`. The length guard `> 0` → `>= 0` is an equivalent mutant (`?.focus()` is a no-op on undefined) |

---

## almLib/hooks/training

**2/2 spec files audited (AREA COMPLETE) · ~91% protected-branch (estimate) · Verdict: STRONG-to-EXEMPLARY.** 37 tests, all passing, no flakiness. Both hooks are thin memo compositions over `gradebookUtils`; the derived-metrics spec notably runs against the *real* utils, so it protects the whole gradebook derivation (the utils get their own dedicated audit in `almLib/utils`).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [usePrimeGradebookDerivedMetrics](#useprimegradebookderivedmetrics) | EXEMPLARY | 23 | 0 | 0 | real-utils integration; summary states, aggregate boundaries, per-instance isolation, reattempt all covered |
| [useCourseGradebook](#usecoursegradebook) | STRONG | 14 | 0 | ~2 | ordered-resources + showGradebook short-circuit + disabled states covered |

### Per-file detail

#### usePrimeGradebookDerivedMetrics — EXEMPLARY
23 tests · flaky 0 · removable 0
_Covered:_ `isCoursePassed`; `aggregateFormatted` (no-enrollment→scoreDash key, formatted percent, decimal→2dp, **score 0 → "0%" not dash**, multi-module); `summaryState` (NOT_STARTED/IN_PROGRESS/PASSED/FAILED); `progressMetrics` (zero-total, mandatory count + completed increments); `passingCriteriaText` (all-modules key, required-modules key, unavailable fallback, `loResourceCompletionCount` set / equals-module-count); `enrollment` forwarding + per-instance isolation (no grade bleed between two instances on the same training); reattempt (aggregate/isCoursePassed/summaryState FAILED→PASSED).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | integration-tests the real `gradebookUtils`; the `score 0 vs NaN → dash` boundary and reattempt transitions are precisely asserted |

#### useCourseGradebook — STRONG
14 tests · flaky 0 · removable ~2
_Covered:_ `gradebookOrderedResources` (empty→[] without calling util, non-empty→`getGradebookVisibleModules` with training+resources, recompute on training change); `showGradebook` (`isEnrolled && isGradebookVisibleToLearner` — true, false-when-not-visible, false-when-not-enrolled, **short-circuit no-util-call when not enrolled**, undefined/null account); disabled-state graciousness.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| ~2 recompute/memo tests | test | REDUNDANT (low) | overlap the delegate-args test |
| `getGradebookVisibleModules`/`isGradebookVisibleToLearner` internals | note | CANNOT-DETERMINE here | mocked in this spec; their branch maps belong to `almLib/utils/gradebookUtils` |

---

## almLib/hooks/social

**1/1 spec files audited (AREA COMPLETE) · ~88% protected-branch (estimate) · Verdict: STRONG.** 25 tests, all passing, no flakiness. Both fetch functions' branches are protected; the surplus is implementation-coupled tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useSocial](#usesocial) | STRONG | 25 | 0 | ~10 | both fetch fns + error/empty/loading branches covered; ~10 impl-coupled/trivial tests |

### Per-file detail

#### useSocial — STRONG
25 tests · flaky 0 · removable ~10
_Covered:_ `fetchFollowers` (getALMUser, URL, JsonApiParse, API-error catch, getALMUser-null); `fetchFavouriteBoards` (`filter.boardType`, isLoading true→false, dispatch `loadFavouriteBoards`, empty boardList, undefined→`[]`, API-error catch); `setIsLoading` toggle.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "should be memoized with correct dependencies" (×2), "Redux Integration" (×3), "Configuration" (×2) | test | IMPLEMENTATION-COUPLED/REDUNDANT → delete | assert `useCallback`/`useSelector`/`getALMConfig` wiring, not behavior — break on harmless refactors, catch no bug |
| production `console.log` debug lines (×2) | note | debug leak | should be removed |

---

## almLib/hooks/profile

**1/1 spec files audited (AREA COMPLETE) · ~82% protected-branch (estimate) · Verdict: STRONG.** 34 tests, all passing, no flakiness. A single spec exercises four hooks; each function's happy path and most error/fork branches are protected with real dispatch/API assertions.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [hooks-profile](#hooks-profile) | STRONG | 34 | 0 | ~2 | all 4 profile hooks covered; image/preferences/recommendations forks incl. 204-fallback protected |

### Per-file detail

#### hooks-profile — STRONG
34 tests · flaky 0 · removable ~2
_Covered:_ **useProfile** — setup (Promise.all + error), `updateProfileImage` success + upload-error, `deleteProfileImage` success, `updateAccountActiveFields` success + error-alert, `updateProfileSettings`, `updateBio`, `updateUserPreferences`, `hasUserPreferencesChanged` (changed/no-change/null). **useRecommendations** — `getUserRecommendationPreferences` + error, `getRecommendationsForType` products vs roles (`isProducts` both), `getRecommendationLevels`, `saveUserRecommedations` (POST-response refresh / 204→re-fetch / throw). **useSkills** — fetch/search/loadMore/no-next-guard/error. **useUserSkillInterest** — fetch-on-mount/save/remove/loadMore/error/hasMore.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `deleteProfileImage` catch → `setErrorCode` | branch | FIXED — see `hooks-profile.gaps.spec.tsx`: `deleteProfileImage` success/error/reset, the `updateProfileSettings` `enrollOnClick` fork + URL + event, `getRecommendationsForType` catch for products vs roles, `getRecommendationLevels` catch, malformed-response fallbacks; claims in `claims-hooks-hooks-profile-useprofile.json` and `...-userecommendations.json` |
| `getRecommendationsForType`/`getRecommendationLevels` catch (dispatch empty) | branch | FIXED — see `hooks-profile.gaps.spec.tsx`: `deleteProfileImage` success/error/reset, the `updateProfileSettings` `enrollOnClick` fork + URL + event, `getRecommendationsForType` catch for products vs roles, `getRecommendationLevels` catch, malformed-response fallbacks; claims in `claims-hooks-hooks-profile-useprofile.json` and `...-userecommendations.json` |
| `updateProfileSettings` `shouldEnrollOnClick \|\| user.enrollOnClick` fork | branch | FIXED — see `hooks-profile.gaps.spec.tsx`: `deleteProfileImage` success/error/reset, the `updateProfileSettings` `enrollOnClick` fork + URL + event, `getRecommendationsForType` catch for products vs roles, `getRecommendationLevels` catch, malformed-response fallbacks; claims in `claims-hooks-hooks-profile-useprofile.json` and `...-userecommendations.json` |

---

## almLib/hooks/notifications

**1/1 spec files audited (AREA COMPLETE) · ~85% protected-branch (estimate) · Verdict: STRONG.** 40 tests, all passing, no flakiness. A well-tested complex hook — the error, rollback, and retry branches that are the usual blind spots are all exercised.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useNotifications](#usenotifications) | STRONG | 40 | 0 | ~3 | optimistic-rollback + retry-recursion + jobaid + mobile-channels + every guard/error covered |

### Per-file detail

#### useNotifications — STRONG
40 tests · flaky 0 · removable ~3
_Covered:_ `fetchNotifications` (not-logged-in guard, mobile channels, unread-count filter, API error→empty dispatch); `pollUnreadNotificationCount` (guard + error); `loadMoreNotifications` (next-guard + error); `markReadNotification`; `markReadSingleNotification` (optimistic dispatch, revert-on-error, not-found throw, id/user guards); `redirectOverviewPage` (jobaid→`LaunchPlayer`, else navigate); `fetchAnnouncements` (id/user guards, invalid-response, parse-fail, error→null dispatch); `updateNotification` (retry on failure, fail-after-2-retries, id guard, body-has-data shape); `getUserNotification` (guards, invalid response, error→null).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `markReadNotification` `data?.length ? data : notifications` source fork | branch | FIXED — PROVEN already protected: the `data?.length ? data : notifications` fork and the no-metadata `''` fallback were killed by existing tests when mutated (the audit's EXEC-ONLY call was too pessimistic); claims in `claims-hooks-usenotifications-residual.json` |
| `redirectOverviewPage` `notif.metadata ? metadata[0].id : ''` ternary | branch | FIXED — PROVEN already protected: the `data?.length ? data : notifications` fork and the no-metadata `''` fallback were killed by existing tests when mutated (the audit's EXEC-ONLY call was too pessimistic); claims in `claims-hooks-usenotifications-residual.json` |
| — | — | note | the hard branches (rollback, retry recursion, jobaid) are all protected |

---

## almLib/hooks/lpLeaderBoard

**1/1 spec files audited (AREA COMPLETE) · ~88% protected-branch (estimate) · Verdict: STRONG.** 25 tests, all passing, no flakiness. Every branch of the two chained effects and the four fetch helpers is protected.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useLeaderBoard](#useleaderboard) | STRONG | 25 | 0 | ~8 | gamification check + enabled-fork + fetch trio + getResponse all covered |

### Per-file detail

#### useLeaderBoard — STRONG
25 tests · flaky 0 · removable ~8
_Covered:_ init state; mount effect check-gamificationEnabled (true/false) + instance endpoint; enabled effect → fetch leaderboard+rules+currentUser, disabled → no fetch, and each setter; `getResponse` (get/headers/JsonApiParse/query-params); `fetchLeaderBoardResults` (page-limit 5 + endpoint); `fetchCurrentUserRank` (myRank endpoint + setCurrentUser); `fetchLoRules` (gamificationSettings endpoint + setRules).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `import { get } from 'http'` | note | dead import | unused Node `http` import — accidental, should be removed |
| ~8 init/constant/endpoint tests | test | REDUNDANT → merge | endpoint URLs are re-asserted by the fetch tests; init/constants are trivial |

---

## almLib/hooks/loadMore

**1/1 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: STRONG.** 24 tests, all passing, no flakiness (IntersectionObserver is mocked; callbacks driven synchronously). Every branch of the observer lifecycle is protected.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useLoadMore](#useloadmore) | STRONG | 24 | 0 | ~6 | observer creation/config/intersection/cleanup/re-creation all covered |

### Per-file detail

#### useLoadMore — STRONG
24 tests · flaky 0 · removable ~6
_Covered:_ returns `[elementRef]`; observer created when `elementRef.current` exists (skipped when null/undefined); default + merged custom options; `containerId`→`root` (present, non-existent→null, custom preserved); `observe`; callback invoked when intersecting / not when not / instanceof-Function guard / multiple; cleanup `unobserve` (unmount, no-observer no-op, dep-change); re-create on callback/items/containerId/options change.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| 4 "re-create on X change" + empty/large-items tests | test | REDUNDANT → merge | all re-prove the same effect-dependency behavior with cosmetically different inputs |
| — | — | note | branch protection complete |

---

## almLib/hooks/instance

**1/1 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: STRONG.** 35 tests, all passing, no flakiness. The data-fetch, memoized `activeInstances` filter, and the render-helper functions (including the deeply nested `seatsAvailableText`) are all protected with real assertions.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useInstancePage](#useinstancepage) | STRONG | 35 | 0 | ~3 | fetch + activeInstances filter + all render-helper branches (incl. seatsAvailableText) covered |

### Per-file detail

#### useInstancePage — STRONG
35 tests · flaky 0 · removable ~3
_Covered:_ fetch (loading/success/custom-include/API-error/refetch-on-trainingId/empty); localized-metadata (extract/no-training→empty/user-locale); `activeInstances` (filter active+deadline, include enrolled, no-instances→[], undefined→[], filter-out-passed-deadline); `useCardIcon` size arg; `selectInstanceHandler` nav; `getSummary` fetch + catch; `extensionLocalizedMetadata` undefined→{}; `loFormat` translated/empty; `instanceName` link; `languageText` present/absent; `seatsAvailableText` all 5 nested outcomes; edge cases (malformed/timeout/concurrent).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| ~3 edge-case tests (malformed/timeout/concurrent) | test | REDUNDANT (low) | overlap the error + refetch paths already covered |
| — | — | note | branch protection complete incl. the nested `seatsAvailableText` ternaries |

---

## almLib/hooks/footer

**1/1 spec files audited (AREA COMPLETE) · ~88% protected-branch (estimate) · Verdict: STRONG.** 31 tests, all passing, no flakiness. Every meaningful branch of the footer-setup effect, CSS injection, DOMPurify sanitization hooks, and error handling is protected with real DOM/mock assertions.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useFooter](#usefooter) | STRONG | 31 | 0 | ~5 | props/account paths + CSS inject/dedup + DOMPurify hooks + error paths all covered |

### Per-file detail

#### useFooter — STRONG
31 tests · flaky 0 · removable ~5
_Covered:_ init; props-based (html/css inject/cssUrl/empty-undefined/not-twice); account-based (`templatesConfig` parse, CSS+HTML fetch, `returnOrigin=true` param, footerStyling-false, missing footerContent, empty config); CSS injection (append to head, remove-existing, not-twice); `DOMPurify.sanitize` + `useMemo` + the 3 `afterSanitizeAttributes` branches (target=_blank, xlink:show for xlink:href/href); errors (JSON-parse, CSS-fetch, HTML-fetch, continue-after-CSS-error).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| ~5 init/props-edge tests | test | REDUNDANT (low) → merge | init-empty and undefined-html/css cases overlap |
| — | — | note | branch protection is complete incl. the DOMPurify link-target hooks and all error paths |

---

## almLib/hooks/feedback

**1/1 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: STRONG.** 37 tests, all passing, no flakiness. Every meaningful branch of the L1-feedback hook is protected with real assertions; the only issue is redundancy from testing each field of a multi-field state update in its own test.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useFeedback](#usefeedback) | STRONG | 37 | 0 | ~12 | all branches protected; per-field init/reset tests are redundant |

### Per-file detail

#### useFeedback — STRONG
37 tests · flaky 0 · removable ~12
_Covered:_ init state; `handleL1FeedbackLaunch` (all fields + notificationId provided/not); `getNotificationsForUser` fetch + `!userId` guard + endpoint; `getFilteredNotificationForFeedback` parse; `fetchCurrentLo` (includes params, `catch` 400→`closeFeedbackPopUp`, non-400→no-op, success→parsed LO); `submitL1Feedback` success/throw/content-type/stringify/undefined-enrollment; `closeFeedbackWrapper` reset.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| 6 per-field init-state tests + 6 per-field `closeFeedbackWrapper` reset tests + individual `handleL1FeedbackLaunch` setters | test | REDUNDANT → merge | each asserts one field of a single multi-field `setState`; collapse to one "all values" test apiece (the "update all together"/"reset all together" tests already exist) |
| `console.log('closeFeedbackWrapper inside hook')` | note | debug leak | production console.log should be removed |
| — | — | note | branch protection is complete; the only issue is test economy |

---

## almLib/hooks/externalLearning

**5/5 spec files audited (AREA COMPLETE) · ~90% protected-branch (estimate) · Verdict: STRONG-to-EXEMPLARY.** 96 tests, all passing, no flakiness. This is the model for how the rest of the codebase's hooks should be tested: every spec drives the real hook through `act(async)`, mocks only the API/util boundary, and asserts specific observable outputs (state values, payload shapes, error codes, dispatched calls) rather than "a mock was called." Redundancy is low and there are no WEAK-ASSERTION or typeof-only tests.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useExternalLearningForm](#useexternallearningform) | EXEMPLARY | 58 | 0 | 0 | every file-upload / buildPayload / validateForm branch asserted with specific values |
| [useExternalLearning](#useexternallearning) | STRONG | 12 | 0 | 0 | initial load + loadMore chaining + isLoadingMore + error paths all covered |
| [useExternalLearningDetail](#useexternallearningdetail) | STRONG | 12 | 0 | ~1 | reviewer/enrichment/localization/error branches covered |
| [useExternalLearningAddForm](#useexternallearningaddform) | STRONG | 7 | 0 | 0 | fetch + submit success/error covered |
| [useExternalLearningSettings](#useexternallearningsettings) | STRONG | 7 | 0 | 0 | fetch success/null/undefined/error covered |

### Per-file detail

#### useExternalLearningForm — EXEMPLARY
58 tests · flaky 0 · removable 0
_Covered:_ init (empty vs prefilled from options); `setFieldValue` (update + clear-existing-error + no-mutate-when-no-error); `handleFiles` (empty/multiple→onlyOne/invalid-mime/too-large/valid→upload-success→submissionUrl/upload-null→error/upload-throws→error+reset); `buildPayload` (text, empty-text→null, date startDate/endDate-only/both/both-missing-end/no-selection→null, score achieved+max/empty→null, duration timeSpan+period/weeks/uppercase/default-minutes/empty→null, custom dropdown option_id, custom checkbox true/unchecked→false, disabled core/custom + attachments excluded, submissionUrl included, JSON:API top-level shape, null-settings→empty); `validateForm` (all core mandatory types + `checkTimestamp` start/end/both, FILE_UPLOAD→submissionUrl, custom TEXT/NUMBER/CHECKBOX/DROPDOWN/TIMESTAMP, optional-skip, disabled-skip, null-settings→true).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | every meaningful branch of a complex form hook is protected with specific-value assertions; a model spec |

#### useExternalLearning / useExternalLearningDetail / useExternalLearningAddForm / useExternalLearningSettings — STRONG
_(counts in group summary)_
_Covered:_ `useExternalLearning`: initial load (success/pagination-params/nextLink/empty/error-status/error-generic), `loadMore` (append / no-next guard / chained pages / api-error console / isLoadingMore transition). `useExternalLearningDetail`: no-id guard, submission + enriched fields, label-from-settings vs field-id fallback, localized-record (custom `default:false`) vs `GetTranslation` (core `default:true`), reviewer present→name / absent→'' / no-name→'', null-fields→[], error-status/generic. `addForm`/`settings`: fetch success + `?? null` fallback (null/undefined data) + error-status/generic; `addForm` also submit success/throws.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `useExternalLearningDetail` reviewer-fetch rejection (`.catch(() => '')`) | branch | FIXED | `fetchSuccess_reviewerApiRejects_pageStillLoadsWithEmptyReviewerName`; 2/2 mutations killed |
| — | — | CLEAN | otherwise all meaningful branches protected with real assertions |

---

## almLib/hooks/customPages

**5/5 spec files audited (AREA COMPLETE) · ~72% protected-branch (estimate) · Verdict: STRONG.** 178 tests, all passing, no flakiness (fake timers used correctly in `useStripScroll`). The strongest hooks area audited — real behavior is asserted (state transitions, API args, dispatched events, navigation params), not just mock invocation. The tiny hooks are over-tested but fully protected; the notable gap is the recommendation branch of `useALMCoursePathWidget`.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useStripScroll](#usestripscroll) | STRONG | 33 | 0 | ~3 | scroll mechanics (onScroll/rollAPage/disable-icons/debounce) fully covered with fake timers |
| [useALMCategoryWidget](#usealmcategorywidget) | STRONG | 39 | 0 | ~8 | paginated fetch + parse + guards + errors covered |
| [useCategoryCard](#usecategorycard) | STRONG | 32 | 0 | ~8 | catalog/non-catalog + nav-source + pageId branches covered; over-tested |
| [useWidgetInspectMode](#usewidgetinspectmode) | EXEMPLARY | 21 | 0 | ~12 | 1-branch hook, every path protected, ~12 redundant dimension/toggle tests |
| [useALMCoursePathWidget](#usealmcoursepathwidget) | ADEQUATE | 53 | 0 | ~4 | training path + bookmark + enroll covered; **recommendation-type switch UNCOVERED** |

### Per-file detail

#### useStripScroll — STRONG
33 tests · flaky 0 · removable ~3
_Covered:_ init state; `updateItemsPerPage`; `isLeftNavIconDisabled`/`isRightNavIconDisabled` (all branches); `rollAPage` right/left/not-below-0/fetchMore-near-end/not-when-fetching; `onScroll` fetchingData-guard, fetchMore-near-end, `disableLeft` at scrollLeft=0, `disableRight` at end, position update, `clearTimeout`, searchString passthrough (all via `jest.advanceTimersByTime`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getFirstVisibleItemAfterSwipe`/`getItemOffsetLeft` exact math | branch | FIXED — see `useStripScroll.gaps.spec.tsx`: exact first-visible-item math (with `cardWidth` 80 so the hardcoded value cannot hide a mutant), `scrollTo` offsets with its guard, right/left step sizes; claims in `claims-hooks-usestripscroll.json` |
| ~3 edge-case tests (very-small-cardWidth, very-large-array) | test | REDUNDANT (low) | re-hit `isRightNavIconDisabled` / init with cosmetically different inputs |

#### useALMCategoryWidget — STRONG
39 tests · flaky 0 · removable ~8
_Covered:_ full init state; `fetchMore` guards (fetching/fetchedAll/sourceIds-limit), success, filter args, pagination args, sourceIds slicing, API error → callFailed + dummy parse, null response, query param; `parseResponseFromAPI` (populate, empty+isSelectedSourceIds→fetchedAll, append, firstFetchDone, callNumber++, numberOfResults from meta, `calculatePaginationState`); `hasMoreResults`; `updateState`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| ~14 init-state tests (one per field) | test | REDUNDANT → merge | one render asserting the whole initial object would replace them |
| `sourceIds.length < optionNumberLimit * callNumber` early-return | branch | covered | "should not fetch if sourceIds limit reached" exercises it |

#### useCategoryCard — STRONG
32 tests · flaky 0 · removable ~8
_Covered:_ id/name; `imageHeight` hideImage true/false/default; `imageUrl` catalog-contentImageUrl vs non-catalog-imageUrl + missing; `description` catalog-localized vs non-catalog-direct; `color` via `GetTileColor(id)`; `navigateToCatalog` CATALOGS/ROLES/PRODUCTS/unknown source params; `navigateToCustomPage` pageId-present→navigate / missing-null-empty→no-navigate; `type` undefined → non-catalog; null item → throws.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `navigateToCustomPage` else-branch (`navigateToCatalog()` fallback) | branch | FIXED — see `useCategoryCard.gaps.spec.tsx`: the `navigateToCustomPage` fallback to the catalog page with correct params per source and the `typeof alm.navigateToCustomPage !== 'function'` case; claims in `claims-hooks-usecategorycard.json`; removing the `return` after `navigateToCustomPage` is an equivalent mutant |
| `typeof alm.navigateToCustomPage !== 'function'` path | branch | FIXED — see `useCategoryCard.gaps.spec.tsx`: the `navigateToCustomPage` fallback to the catalog page with correct params per source and the `typeof alm.navigateToCustomPage !== 'function'` case; claims in `claims-hooks-usecategorycard.json`; removing the `return` after `navigateToCustomPage` is an equivalent mutant |
| ~8 edge/differentiation tests (different-name, different-pageId, minimal-item, undefined-props) | test | FIXED — see `useCategoryCard.gaps.spec.tsx`: the `navigateToCustomPage` fallback to the catalog page with correct params per source and the `typeof alm.navigateToCustomPage !== 'function'` case; claims in `claims-hooks-usecategorycard.json`; removing the `return` after `navigateToCustomPage` is an equivalent mutant |

#### useWidgetInspectMode — EXEMPLARY
21 tests · flaky 0 · removable ~12
_Covered:_ `isHovered` init + toggle (false→true→false, N times); dimensions from `sectionRef.current` (present/null/undefined/zero/fractional/large/different-element-type/without-props → `|| {}` fallback).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| dimension tests (small/large/zero/fractional/very-large/different-element/without-props) | test | REDUNDANT → delete | ~7 tests exercise the identical `sectionRef.current || {}` read with different numbers; one present + one null case suffices |
| toggle tests (multiple/10×/doesn't-affect-dims/state-persistence) | test | REDUNDANT → delete | ~5 re-prove the single `setIsHovered(!isHovered)` toggle |

#### useALMCoursePathWidget — STRONG
53 tests · flaky 0 · removable ~4
_Covered:_ init state; `fetchMore` **training path** (catalog/MYLEARNING/SKILLS → `getCoursePathWidgetTrainings` filters + pagination + loIds slicing + guards + errors + null); `parseResponseFromAPI` (append, firstFetchDone, callNumber++, `calculatePaginationState`, empty→fetchedAll+hideList); `hasMoreResults`; `addBookmarkHandler`/`removeBookmarkHandler` (success, skip-for-BOOKMARKS, error, state update); the 4 bookmark-changed-event branches (BOOKMARKS reset / non-BOOKMARKS update-in-place / ignore-not-in-items / nested-learningObject match); `updateLearningObject` throw; `enrollmentHandler` (enrollTraining call + translated error); `updateState`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `fetchMore` recommendation branch (ADMIN_RECO/TRENDING_RECO/AOI_RECO → `getCoursePathWidgetRecommendations` + `recommendationType` map, AOI consolidated vs `multi_skill_interest`+strip) | branch | FIXED — see `useALMCoursePathWidget.recommendations.spec.tsx`: ADMIN/TRENDING/AOI switch, AOI consolidated vs `multi_skill_interest` incl. the `strip` number and default, `recommendationConfig` products/roles/skills (extra props dropped, guards), CPENEW vs `prlCriteria` fork, `hideList` per widget type and with items loaded, `updateLearningObject` + `enrollmentHandler` success; claims in `claims-hooks-usecoursepathwidget-reco.json`. Dead code (not fixed): `recommendationTypeMap[AOI_RECO]` is never read because the AOI case sets `recommendationType` itself |
| DISCOVERY/RECOMMENDATIONS_STRIP `recommendationConfig` (products/roles/skills mapping) + CPENEW-vs-`prlCriteria` filter branch | branch | FIXED — see `useALMCoursePathWidget.recommendations.spec.tsx`: ADMIN/TRENDING/AOI switch, AOI consolidated vs `multi_skill_interest` incl. the `strip` number and default, `recommendationConfig` products/roles/skills (extra props dropped, guards), CPENEW vs `prlCriteria` fork, `hideList` per widget type and with items loaded, `updateLearningObject` + `enrollmentHandler` success; claims in `claims-hooks-usecoursepathwidget-reco.json`. Dead code (not fixed): `recommendationTypeMap[AOI_RECO]` is never read because the AOI case sets `recommendationType` itself |
| `updateLearningObject` success path | branch | FIXED — see `useALMCoursePathWidget.recommendations.spec.tsx`: ADMIN/TRENDING/AOI switch, AOI consolidated vs `multi_skill_interest` incl. the `strip` number and default, `recommendationConfig` products/roles/skills (extra props dropped, guards), CPENEW vs `prlCriteria` fork, `hideList` per widget type and with items loaded, `updateLearningObject` + `enrollmentHandler` success; claims in `claims-hooks-usecoursepathwidget-reco.json`. Dead code (not fixed): `recommendationTypeMap[AOI_RECO]` is never read because the AOI case sets `recommendationType` itself |

---

## almLib/hooks/compliance

**1/1 spec files audited (AREA COMPLETE) · ~20% protected-branch (estimate) · Verdict: WEAK.** 28 tests, all passing. The pure, easily-testable functions are covered exemplarily; the complex orchestration that justifies the hook's 656 lines is not, and the spec header openly says so ("Comprehensive integration testing is recommended for the full useEffect chains"). Because the mocked `/enrollments` response is always empty, every data-transformation branch short-circuits, so the categorization, pagination, batch-fetch, alt-completion filtering, and compliance-label filtering — the hook's actual job — ship unprotected.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useCompliance](#usecompliance) | STRONG | 67 (+1 skipped) | 0 | 0 | data engine now driven with real responses; 129 claims agree; 1 real production bug (200-threshold string-truthiness) |

### Per-file detail

#### useCompliance — STRONG
28 tests · flaky 0 · removable ~6
_Covered:_ `getDeadlineCategory` (past→OVERDUE, ≤30d→UPCOMING incl. today + exactly-30d boundary, >30d→ONTRACK); `getSelectedCategoryData` (OVERDUE/UPCOMING/ONTRACK/default); init state (fetchingData→false, isLoading map, refs, constants, `allEnrollmentsData` shape); `getCPrimeComplianceData` API URL + params; `handleComplianceLabelValueChange` ref updates + same-key no-op.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getCPrimeComplianceData` enrollment processing (categorize forEach, counts, OVERDUE reverse, pagination `nextLink`, >200 threshold) | branch | FIXED — see `useCompliance.data.spec.tsx` | fixed clock with boundaries at -1ms/0/+30d/+30d+1ms, counts, OVERDUE reverse, `nextLink` cursor + page merge, 199/200 threshold. **1 row BLOCKED on a production bug:** `setCPrimeComplianceDataBySelectedLabel` computes `areEnrollmentsAboveThreshold && count >= THRESHOLD_LIMIT`, but `areEnrollmentsAboveThreshold` holds the *string* `'true'`/`'false'` (both truthy), so exactly 200 enrollments with no further page is still reported as over the limit; intended-behavior test is `it.skip` |
| `fetchBatchEnrollments` / `fetchEnrollments` / `updateEnrollmentsData` (batch-of-10, alt-completion filter, index tracking) | branch | FIXED | batches of 10, index tracking, list accumulation, alt-completion filter on/off |
| `setCPrimeComplianceDataBySelectedLabel` / `getComplianceCategoryData` / `setComplianceCategoryData` (label filtering, chunked LO-preview fetch, catalogLabel parsing) | branch | FIXED | 100-id chunks, COMPLIANCE-only labels, merged `loIds`; `handleComplianceLabelValueChange` filter/clear/same-key/unknown-key |
| `handleScroll` threshold + fetch trigger | branch | FIXED | exact 100px boundary, which category is fetched, no second fetch while loading |
| the 5 chained `useEffect` orchestration steps | branch | FIXED | driven by realistic multi-page responses. Two provably-equivalent mutants (`eff5-length-guard`, `help-count-guard`) are not claimed |
| "fetchBatchEnrollments"/"handleScroll" typeof tests + 2 "accept parameter" tests | test | FIXED — 5 deleted (28 → 23 in old spec) | replaced by behavior tests in the new spec; 129 claims agree (`claims-compliance.json`). Open: `fetchBatchEnrollmentsHelper` wraps `fetchBatchEnrollments` in try/catch without awaiting, so a failing batch becomes an unhandled rejection and the `almAlert(...)` in the effects is effectively unreachable (untested) |

---

## almLib/hooks/community

**11/11 spec files audited (AREA COMPLETE) · ~85% protected-branch (estimate) · Verdict: STRONG (over-tested).** 429 tests, all passing, no flakiness. Every hook is a thin JSON:API RestAdapter wrapper, and the suite exhaustively protects each one's small branch surface — the real conditionals (poll construction, resource-modified, profanity `BAD_WORD` throws, skill selection, search-type params, pagination guards, error→empty-dispatch) are all covered with meaningful URL/method/dispatch assertions. The area's issue is **not** protection but economy: roughly a third of the tests assert `useCallback` stability / memoization (implementation-coupled, would break on harmless refactors while catching no bug), re-test the same URL with "different IDs," or check `getALMConfig` call counts. **Assessment method:** all 11 production hooks read in full; `useReply.spec` read line-by-line as the representative pattern; the remaining specs verified for meaningful-branch coverage via `describe/it` enumeration + keyword search (POLL/BAD_WORD/isResourceModified/skill/search-type/error), not full line-by-line — noted here for transparency.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useReply](#usereply) | STRONG | 11 | 0 | ~7 | branchless vote/deleteVote fully covered; 7 redundant (stable-ref, URL variants, config-count) |
| [useComment](#usecomment) | STRONG | 42 | 0 | ~28 | same branchless vote/deleteVote shape as useReply, ~3.8× the tests |
| [useBoard](#useboard) | STRONG | 31 | 0 | ~12 | fetchBoard success + catch→empty + effect covered; memoize/edge dups |
| [useBoardOptions](#useboardoptions) | STRONG | 39 | 0 | ~16 | fav/unfav/delete/report each POST/DELETE + dispatch covered; heavy dup |
| [useBoards](#useboards) | STRONG | 47 | 0 | ~18 | getSelectedSkill/setSkillValues/myBoards/error/pagination all covered |
| [usePosts](#useposts) | STRONG | 38 | 0 | ~14 | search BOARD/SKILL/empty-skill types + moderators + pagination covered |
| [usePost](#usepost) | STRONG | 50 | 0 | ~18 | POLL/isResourceModified/BAD_WORD across addPost/patchPost/addComment covered |
| [useComments](#usecomments) | STRONG | 49 | 0 | ~20 | fetch/patch(BAD_WORD)/markRightAnswer/pagination covered; dup-heavy |
| [useReplies](#usereplies) | STRONG | 35 | 0 | ~14 | fetch/patch/addReply(BAD_WORD)/pagination covered; dup-heavy |
| [useCommunityObjectOptions](#usecommunityobjectoptions) | STRONG | 58 | 0 | ~26 | 6 delete/report fns each covered; the most bloated file in the area |
| [hooks-community](#hooks-community) | STRONG | 29 | 0 | ? | aggregate/index spec; judged at group level |

### Per-file detail

Because all 11 files share one shape (thin wrapper, exhaustive spec, every branch protected, ~⅓ redundant), the findings are summarized per file rather than repeated branch-by-branch. The **removable** column above is the actionable output: deleting the flagged redundant tests in each file would remove ~180 tests group-wide with zero loss of protection.

#### useReply — STRONG
11 tests · flaky 0 · removable ~7
_Covered:_ `voteReply` POST + `deleteReplyVote` DELETE to the exact `/replies/{id}/vote?action=` URL; error propagation on both. The hook has **no branches**, so protection is trivially complete.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "maintain stable function references", "call getALMConfig for each operation", "use same URL format as voteReply", "handle URL without trailing slash", 2× "handle different reply IDs" | test | REDUNDANT/IMPLEMENTATION-COUPLED → delete | all re-exercise the same two branchless `RestAdapter.ajax` calls or assert `useCallback`/config-call internals; no additional branch is protected |

#### useComment / useBoard / useBoardOptions / useBoards / usePosts / usePost / useComments / useReplies / useCommunityObjectOptions / hooks-community — STRONG
_(counts in the group summary)_
_Covered (verified via branch search):_ every hook's real branches — `usePost`: `isResourceModified` true/false, `postingType === POLL` → `getPollPostObject` (empty-option filter + sequential IDs), `BAD_WORD` throw vs other-error-no-throw across addPost/patchPost/addComment; `useBoards`: `getSelectedSkill` empty→first / not-in-list→first, `myBoards` on/off, `catch`→dispatch-empty, `currentSkill` validation; `usePosts`: `searchPostResult` BOARD vs SKILL vs empty-skill param, boardId-effect on/off, pagination; `useComments`/`useReplies`: fetch catch→empty, `patch` BAD_WORD throw, `markCommentAsRightAnswer`/`addReply`, `!next` pagination guard; `useCommunityObjectOptions`/`useBoardOptions`: each delete/report/favorite POST/DELETE URL + dispatch.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `*.memoize with useCallback` / `stable function references` tests (present in most files) | test | IMPLEMENTATION-COUPLED → delete | assert `fn === fn` across rerenders — break on a harmless dependency-array refactor, catch no behavioral bug |
| parameterized "different IDs / actions", "URL without trailing slash", "calls getALMConfig N times" | test | REDUNDANT → delete/merge | re-hit an already-covered branchless call with cosmetically different inputs |
| — | note | CLEAN (protection) | no unprotected meaningful branch found in any file; the only issue is ~⅓ removable redundancy |

---

## almLib/hooks/channels

**4/4 spec files audited (AREA COMPLETE) · ~35% protected-branch (estimate) · Verdict: WEAK-to-ADEQUATE.** 37 tests, all passing, no flakiness. The data-fetch/transform layer is well protected, but the three hooks that own the interactive learner experience (like a recording, comment on it, track a view) carry almost no protection — and one has no spec. Biggest risk: `useRecordingSocial`'s optimistic-like-with-rollback (the defining behavior of the ❤ button) could break in any direction and no test would notice.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useChannelsApi](#usechannelsapi) | STRONG | 22 | 0 | 0 | activityType bucketing, PSEUDO skip, malformed viewed posts closed |
| [useChannels](#usechannels) | STRONG | 32 (7 + 25) | 0 | 0 | displayChannels, buildLikedChannel, toggleSubscription, counts closed |
| [useRecordingComments](#userecordingcomments) | STRONG | 24 | 0 | 0 | fetch-map, submit, error paths closed |
| [useRecordingSocial](#userecordingsocial) | STRONG | 49 | 0 | 0 | optimistic like + rollback + cache closed (+ new `useRecordingView.spec`, 8 tests) |

### Per-file detail

#### useChannelsApi — STRONG
14 tests · flaky 0 · removable 0
_Covered:_ `fetchChannels` non-Prime guard + Prime GET + JSON:API→view-model parse + admin-hex-color backfill (recording `color`/`titleBg`/`thumbUrl`) + blank-color palette fallback; `fetchLikedPostIds`/`fetchViewedPosts` non-Prime/success/error; `toggleSubscription` non-Prime/POST/DELETE.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `buildChannelViewModel` activityType bucketing (`DELETED`/`NEW`/`RECENTLY_ADDED` skip) | branch | FIXED | bucketing asserted per activityType (14 → 22 tests); 173 claims agree (`claims-channels.json`) |
| `PSEUDO` channel skip | branch | FIXED | fixture with a PSEUDO channel |
| `fetchViewedPosts` malformed-item guard | branch | FIXED | malformed items skipped |

#### useChannels — STRONG
12 tests · flaky 0 · removable ~5
_Covered:_ initial redux state; `getDeepLinkedTab` (valid search `?tab=`, hash-query fallback, invalid→null) + first-load auto-select (subscribed→SUBSCRIBED, none→ALL, deep-link wins).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `displayChannels` memo (search filter + SUBSCRIBED/NEW/LIKED/default tabs) | branch | FIXED — see `useChannels.behavior.spec.tsx` (25 tests) | search filter and every tab asserted |
| `buildLikedChannel` non-empty path (dedup by postId, `sortByDateDesc`, pseudo-channel shape) | branch | FIXED | non-empty liked set driven |
| `toggleSubscription` action + `refreshChannels` catch | branch | FIXED | subscribe→dispatch flow and the error→`setChannelsError` path |
| `subscribedCount`/`newCount` memos | branch | FIXED | counts asserted |
| 4 init-state tests + 1 "exposes functions" typeof test | test | FIXED — deleted (12 → 7 in old spec) | the deep-link tab tests stay |

#### useRecordingComments — STRONG
6 tests · flaky 0 · removable ~5
_Covered:_ mount; the `!boardId || !postId` no-fetch guard; initial `comments`/`commentText`/`isPosting`.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `fetchComments` (map response, abort-check, `catch → setCommentError`, finally) | branch | FIXED — `useRecordingComments.spec.tsx` rewritten (6 → 24) | fetch + mapping, stale/abort, error path |
| `submitComment` (trim/isPosting guard, POST, clear text, refetch, post-error) | branch | FIXED | success, failure, guards, error clear during in-flight submit |
| 4 init/typeof tests | test | FIXED — deleted | replaced by behavior tests |

#### useRecordingSocial — STRONG
5 tests · flaky 0 · removable ~4
_Covered:_ mount; no-boardId → no fetch + stats null; initial `isLiking`; `canLike` false with no stats; `toggleLike` exposed.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `toggleLike` optimistic update + POST/DELETE + rollback-on-error | branch | FIXED — `useRecordingSocial.spec.tsx` rewritten (5 → 49) | optimistic like/unlike, zero-count floor, rollback on failure (state AND cache), double-click guard, POST vs DELETE by `wasLiked` |
| `loadStats` effect (fetch, preserve cached optimistic `isLiked`, server counts) | branch | FIXED | cache hits, cache-key rotation, first-render cache seed, `refetchStats` with/without prior load, `canLike`. `useRecordingView` (no spec before) now has `useRecordingView.spec.tsx` (8 tests). Not claimed: six equivalent/unobservable mutants (isMountedRef guards only suppress a React warning, redundant board/post guards, `ch.recordings \|\| []` already normalised by `reshapeChannels`, the `typeof updater === 'function'` branch no caller uses) |
| `refetchStats` + module `statsCache` rotation on cacheKey change | branch | FIXED — stale row | covered by the 49-test `useRecordingSocial.spec.tsx`; 6/6 verification mutations killed (`claims-hooks-userecordingsocial-verify.json`) |
| `canLike` true case | branch | FIXED — stale row | same spec ('canLike_*' describe); mutations killed |

**Note:** `useRecordingView.ts` (48 lines — `trackView` guard/POST/`refetchStats`/`onViewTracked`/catch-reset) has **no spec anywhere**; view-tracking is 100% unprotected.

---

## almLib/hooks/catalog

**6/6 spec files audited (AREA COMPLETE) · ~33% protected-branch (estimate) · Verdict: WEAK-to-ADEQUATE — critical hooks under-tested, trivial helper over-tested.** 109 tests, all passing, no confirmed flakiness. The area's central problem is allocation, not correctness: the tests that exist mostly verify real behavior, but they cluster on the easy files. `useTrainingPage` (the training-detail engine behind every LO page) and `useFilter` (the entire catalog filtering system) — together ~1840 lines and the two highest-value hooks here — carry the thinnest protection, while a 21-line recursive helper carries the most. Biggest regression risk: a bug in any of `useTrainingPage`'s ~30 handlers (enroll, unenroll, notes CRUD, ratings, cert-proof, flex-LP, related-LOs, player-state) or in `useFilter`'s toggle/merge logic would sail through.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useTrainingPageHelper](#usetrainingpagehelper) | EXEMPLARY | 22 | 0 | 0 | 7 redundant tests deleted; all 11 branch claims still killed |
| [useSearch](#usesearch) | STRONG | 34 | 0 | ~0 | resize/mobile logic + dispatch payload now really asserted; 13 claims agree |
| [useCatalog](#usecatalog) | STRONG | 35 | 0 | ~0 | updateSnippet, job-aid finally, dispatch payloads closed; 22 claims agree |
| [useTrainingCard](#usetrainingcard) | STRONG | 42 | 0 | 0 | `cardClickHandler` (22 tests), `computedLOFormat`, LP skills ordering closed; 40 claims agree |
| [useFilter](#usefilter) | STRONG | 65 | 0 | ~0 | toggle/merge, mySkills, clearFilterSearch, getFilters internals, computedFilters all asserted; 99/99 claims agree (was 14 tests, WEAK) |
| [useTrainingPage](#usetrainingpage) | STRONG | 253 (across 6 suites incl. 3 handler specs + load spec) | 0 | 0 | was 3 tests / ~4%; loading, effects, memos and all ~30 handlers closed; 422 claims agree (141 load + 281 handlers) |

### Per-file detail

#### useTrainingPageHelper — EXEMPLARY
29 tests · flaky 0 · removable ~10
_Covered:_ every branch of `findPrimaryEnrolledInstance` — no-subLOs guard (undefined/null/empty), course-id match → `enrollment.loInstance.id`, no-match continue, non-course recursion (nested LP/cert/multi-level), first-match-wins, mixed content, and the null/undefined-`enrollment` crash paths (asserted via `.toThrow()`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "Return Value Validation" block (always-string / never-undefined / never-null / string-or-id) | test | FIXED — deleted (4 tests) | suite green; 11 mutation claims on every branch of `findPrimaryEnrolledInstance` still killed (29 → 22 tests) |
| "Performance and Complexity" (large-flat / deep-nesting / stop-after-first) | test | FIXED — deleted (3 tests) | redundant with the match-branch tests; protection unchanged (claims above) |
| — | — | note | every meaningful branch is protected; the waste is ~10 duplicate tests, not a coverage gap |

#### useSearch — STRONG
30 tests · flaky 0 · removable ~4
_Covered:_ `computedQuery` URL-priority vs redux vs empty; `handleSearch` empty/whitespace guard, bookmarks-clear (enabled/disabled), trim, autoCorrectMode default/explicit; `resetSearch` URL + dispatch; suggestion pipeline (cached vs API user-history, term filtering, dedup, screen-size limit, error→[], missing-attributes skip).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "detect mobile/desktop screen on mount", "update mobile state on resize", "handle window resize correctly" | test | FIXED — rewritten (5 tests) | verified through `getSearchSuggestions` limits (mobile 5+3=8, desktop 7+3=10); mount at 414 vs 415, resize both ways, listener removal. The old tests also used 500px as "mobile" but the real threshold is `MOBILE_SCREEN_WIDTH = 414` |
| `handleSearch` `dispatch(updateSearchText)` | branch | FIXED | exact `{type: UPDATE_SEARCH_TEXT, payload:{query, autoCorrectMode}}`, default autoCorrectMode true, no dispatch for blank input. Observation: the URL gets the trimmed text but Redux gets the untrimmed `query: text` |
| `else if (trimmedText.length === 0) dispatch(resetSearchText)` | branch | dead code | unreachable — length 0 already returned at the top of `handleSearch` |

#### useCatalog — STRONG
20 tests · flaky 0 · removable ~1
_Covered:_ debounced mount fetch (fake timers) + success/error; `loadMoreTraining` next-guard/success/error; `updateLearningObject` success+throw; `enrollmentHandler` success+throw; `removeTrainingFromListById`; add/removeBookmark success+throw; `hydrateSelectedCatalogs` no-selection guard + getCatalogsByIds call; `hasMoreItems` both.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| "updateSnippet_checkItem_buildsPayloadFromCheckedItems" | test | FIXED — replaced by 4 tests | checked toggle, CSV in list order, unchecking, unknown label; each asserts `dispatch({type:'UPDATE_SNIPPET_TYPE', payload})` |
| `finally { if params[JOB_AID_ID] PrimeDispatchEvent }` | branch | FIXED | 3 tests: event on success, on error, and absent without the param |
| dispatch payloads (updateTrainings after bookmark, UPDATE_SELECTED_CATALOGS in hydrate) | branch | FIXED | exact `updateLOBookmark` args + `UPDATE_TRAININGS` list; failure dispatches nothing; hydrate map keyed by id + 3 guard cases; 22 claims agree |

#### useTrainingCard — STRONG
13 tests · flaky 0 · removable 0
_Covered:_ `computedSkillsName` (skillNames-join / build-from-skills / LP ordering / dedup / empty / undefined); `getPreferredLocalizedMetadata` locale + ENGLISH fallback; passthrough of rating/tags/enrollment/training.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `cardClickHandler` (entire function) | branch | FIXED — 22 tests | one per branch with exact nav/launch args: not-logged-in (none/one/many active), LP with/without active instance, jobaid url vs player (+already enrolled, +enrol failure → nothing launched), enrolled multi-instance vs single/auto/LP, not-enrolled one/default/missing-default/SendMessageToParent/missing list, `clearBreadcrumbPathDetails(id)`. Mocks reduced to `useCardIcon` + `getALMObject`; real `utils/catalog`/`constants`/`lo-utils` used |
| `computedLOFormat` (JOBAID+AI_COACH → AI_COACH) | branch | FIXED | 4 tests on `result.current.format` incl. case-insensitive subtype override |
| LP skills ordering (`lpSkills.concat(courseSkills)`) | branch | FIXED | exact `'LP Skill, Course Skill'`; course-listed-first, no LP-level skills, and non-LP-not-reordered cases |

#### useFilter — STRONG
14 tests · flaky 0 · removable ~6
_Covered (surface only):_ `getFilters` mount call + `areFiltersLoading` true→false; `isResetFilters` skip; that `updateFilters`/`updatePriceRangeFilter`/`resetFilters`/`resetFilterList` call `updateURLParams`; `searchFilters` <3-char guard / valid-query API call / empty→clear.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `updateFilters` toggle/merge logic | branch | FIXED — see 'updateFilters' describe | exact `updateURLParams` args and dispatched actions asserted per branch (item-checked toggle, catalog `UPDATE_SELECTED_CATALOGS`, `canSearch` merge, desktop/mobile split); part of 99/99 claims (`claims-hookscatalog-usefilter.json`) |
| `selectUserSkills` (mySkills branch) | branch | FIXED — see 'selectUserSkills (mySkills label)' | user-skills payload path asserted |
| `clearFilterSearch` (guest/window-cache/API, catalogs vs data endpoint, buildListItem) | branch | FIXED — see 'clearFilterSearch' | output asserted via `searchFilters('')` and direct calls |
| `getFilters` internals (userSkills fetch, `dispatch(loadUserSkills)`, `updateFiltersOnLoad` + skillName/tagName conversion) | branch | FIXED — see 'getFilters on mount' | fetch, dispatch and conversion asserted |
| `computedFilters` memo (learner-desktop conversion, skill/tag string→object, merge) | branch | FIXED — see 'filters (computedFilters)' | `filters` return value asserted |
| "resetFilters_called_dispatchesClearAllFilters" | test | FIXED — rewritten | now really asserts the `clearAllFilters` dispatch |

#### useTrainingPage — STRONG
3 tests · flaky 0 · removable 0
_Covered:_ the `getTrainingInstance` catch block only — PERSONALIZED_PATH failure → `almAlert` + `navigateToHomePage` after `setTimeout(3000)` (fake timers); non-PERSONALIZED_PATH failure → `navigateToCatalogPage({timeOut:300})`; empty `getErrorMessage` → no alert, no navigation.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getTrainingInstance` success path | branch | FIXED — see `useTrainingPage.load.spec.tsx` (30 tests) | offline-cache hit, PERSONALIZED_PATH success, `ADMIN_ENROLL && !enrollment` early-nav, `filterTrainingInstance`, `fetchCourseInstanceMapping`, preview/flexLP flags; 141 phase-1 claims agree (`claims-useTrainingPage-load.json`) |
| ~30 handler functions (enroll/flexLpEnroll/unEnroll/updateEnroll, notes CRUD, discussions, ratings, cert-proof, bookmark, register-interest, related-LOs, player-state, cart) | branch | FIXED — see `useTrainingPage.handlers.spec.tsx` (34), `.handlers.notes.spec.tsx` (30), `.handlers.other.spec.tsx` (40) | every handler has success + error/guard tests with exact URLs/methods/bodies/headers; `enrollmentHandler` errorId throw, `unEnrollmentHandler` isFlexLp map reset, `updateCertificationProofUrl` upload-error branch, `getPlayerLoState` recursion, `refreshTraining` re-load all asserted; 281/281 claims agree (`claims-useTrainingPage-handlers.json`). Not claimed: the `getNotes` catch (unreachable — `getAllNotes` swallows its own errors). Oddity left alone: in `updateCertificationProofUrl`, a non-JSON `error.responseText` makes `JSON.parse` throw a `SyntaxError` out of the catch instead of the intended generic `Error` |
| `getPlayerLoState` effect, summary effect, breadcrumb effect, `getIfCourseIsEnrollable` effect | branch | FIXED | 14 + 4 + 10 + 5 tests (+2 retired-training interest effect); player-state recursion and waitlist branch covered. The `shouldSkipLOCalls` gate on the summary effect is unreachable through the hook (a skipped load never produces an instance) |
| memos (`shouldFetchSourceAlternateLOs`, `shouldShowAlternateCompletionBanner`, `alternateLo`, `alternateLoName`, `alternateLanguages`) | branch | FIXED | 19 alternate-completion + 7 `alternateLanguages` tests; plus 8 derived-value tests (name/description/overview/richText, cardIconUrl/color/bannerUrl/cardBgStyle, skills, instanceBadge, flags, trainingOverviewAttributes, isRegisterInterestEnabled) |

---

## almLib/hooks/badges

**1/1 spec files audited (AREA COMPLETE) · ~80% protected-branch (estimate) · Verdict: STRONG.** 18 tests over a 178-line hook whose hardest logic — the PDF-generation job then `setInterval(2000)` poll until COMPLETED — is genuinely well tested: fake timers advance the poll, and the completion path asserts the created `<a>`'s `href`, `target`, `download` attribute, `.click()`, and body append/remove (real DOM effects, mocked at `document.createElement`). Login/no-userId guards, all three `console.error` error paths (badges fetch, PDF, image), and image blob→objectURL→download are covered. **Flakiness confirmed absent by 3× run (18/18)** — notable because timers + `waitFor` + real promises interleave; the spec defuses the interval-leak risk by advancing to completion so the hook clears its own interval. Main gaps are dispatch-payload fallbacks asserted only as "API called" and the never-COMPLETED poll branch.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useBadges](#usebadges) | STRONG | 18 | 0 | ~1 | PDF poll-until-complete + downloads well tested; fallback dispatch payloads exec-only |

### Per-file detail

#### useBadges — STRONG
18 tests · flaky 0 (confirmed 3× run) · removable ~1
_Covered:_ mount fetch with exact `queryParams` + `isLoading` true→false; not-logged-in and null-userId guards (no fetch); fetch error → `console.error` + `isLoading` false; `loadMoreBadge` next-empty guard / success `loadMore(next)`; `handleDownloadPdfClick` (POST job body, poll, COMPLETED → download link `href`/attributes/`.click()`) + error `console.error`; `handleDownloadImgClick` fetch→blob→`createObjectURL`→append/click/remove + error.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `getDownloadLink`: `status.code === COMPLETED_IC` false (keep polling) | branch | FIXED — see `useBadges.gaps.spec.tsx`: the keep-polling non-COMPLETED branch (incl. clearing the interval after completion), dispatch payload fallbacks for fetch and loadMore, the `loadMoreBadge` guard when `next` is empty; claims in `claims-hooks-usebadges.json`. The redundant 'append and remove link' test was not deleted |
| dispatch payload fallbacks `badgeList/userBadgeList \|\| []`, `links?.next \|\| ''` | branch | FIXED — see `useBadges.gaps.spec.tsx`: the keep-polling non-COMPLETED branch (incl. clearing the interval after completion), dispatch payload fallbacks for fetch and loadMore, the `loadMoreBadge` guard when `next` is empty; claims in `claims-hooks-usebadges.json`. The redundant 'append and remove link' test was not deleted |
| "should append and remove link from document body" | test | FIXED — see `useBadges.gaps.spec.tsx`: the keep-polling non-COMPLETED branch (incl. clearing the interval after completion), dispatch payload fallbacks for fetch and loadMore, the `loadMoreBadge` guard when `next` is empty; claims in `claims-hooks-usebadges.json`. The redundant 'append and remove link' test was not deleted |

---

## almLib/hooks/author

**1/1 spec files audited (AREA COMPLETE) · ~72% protected-branch (estimate) · Verdict: STRONG.** 20 tests over a 204-line Redux hook, mostly well-paired (success + error for fetch, loadMore, both bookmark handlers) with the boundary mocks (`APIService`, `RestAdapter`, `react-redux`, action creators) driven and their dispatch/args asserted — real behavior verification. The suite's blind spot is **success paths reached only through other functions**: `updateLearningObject` and `enrollmentHandler` are each tested only for their throw path, so the list-splice + `updateTrainingsAuthor` dispatch (the actual enroll/update effect) is never asserted. Minor waste: 3 separate init-state tests. No flakiness (RTL-v9 `renderHook` + `act(async)`, ordered `mockResolvedValueOnce`/`mockRejectedValueOnce`, no timers).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useAuthor](#useauthor) | STRONG | 20 | 0 | ~2 | success/error well-paired for fetch+bookmark; updateLearningObject/enrollmentHandler success paths untested |

### Per-file detail

#### useAuthor — STRONG
20 tests · flaky 0 · removable ~2
_Covered:_ init state; mount fetch for external + internal (`getUserDetails` URL) + external-skips-details; `fetchTrainings` success (dispatch `loadTrainings`, `totalTrainings` from meta) + error (404/500 → errorCode, empty-array dispatch); `loadMoreTraining` next-empty guard / success API-call-with-`next` / error errorCode; `addBookmarkHandler`+`removeBookmarkHandler` success (POST/DELETE URL + `updateTrainingsAuthor`) + failure throw; `enrollmentHandler` failure → translated throw; `updateLearningObject` failure throw; `hasMoreItems` both.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `updateLearningObject` success path | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `enrollmentHandler` success path | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `getUserDetails` success → `setAuthorDetails` | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `getUserDetails` `catch → throw 'Failed to get user details'` | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `index === -1` in add/removeBookmarkHandler | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `response?.trainings/next/meta \|\| fallback` defaults | branch | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| 3 init-state tests (isLoading/errorCode/totalTrainings) | test | FIXED — see `useAuthor.gaps.spec.tsx`: `updateLearningObject` success (dispatch, splice, return value, store not mutated), `enrollmentHandler` success + default `{}` headers, `getUserDetails` success + URL, bookmark `index === -1` add/remove, `response?.x || fallback` defaults; claims in `claims-hooks-useauthor.json`. **One sub-row BLOCKED (`it.skip`, claim `predictSurvives: true`):** `getUserDetails` catch → `throw 'Failed to get user details'` — the effect never awaits it, so the throw is an unhandled rejection that Jest reports as an uncaught error. Also (not pinned): `enrollmentHandler` returns `updateLearningObject(loId)` without `await`, so a refresh failure bypasses the translated-error catch. The stray `import { Light } from 'three'` and the 3 redundant init-state tests are untouched |
| `import { Light } from 'three'` | note | dead import | unused, pulls in three.js — accidental dependency bloat |

---

## almLib/hooks/account

**1/1 spec files audited (AREA COMPLETE) · ~80% protected-branch (estimate) · Verdict: STRONG branches, wasteful suite.** The hook only fetches an account on mount and stores it verbatim (no transformation), so its real branch surface is tiny: init-empty, success `setAccount`, `AbortError`-silent-catch, unmount cleanup `setAccount({})`, and effect-runs-once — all protected. But **~9 of 15 tests are removable**: because there's no logic between the resolved value and state, the seven "success with shape X" tests all exercise the identical `setAccount(accountInfo)` line, and three lifecycle tests re-prove "called once." The one genuine gap is the `else { throw error }` rethrow path (non-Abort errors), and the file also documents a real dead-code smell (`AbortController` never wired to the fetch). No flakiness (fake timers used correctly in the slow-response test; the custom RTL-v9 `renderHook` uses `ReactDOM.render` + `act`).

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [useAccount](#useaccount) | STRONG | 15 | 0 | ~9 | branches protected but ~9 redundant value-passthrough/lifecycle tests; rethrow path uncovered |

### Per-file detail

#### useAccount — STRONG
15 tests · flaky 0 · removable ~9
_Covered:_ initial `{}`; `getALMAccount` resolves → `account` set to the resolved value; `AbortError` caught silently (account stays `{}`); unmount cleanup sets `account` back to `{}` before a slow response arrives; effect runs once (rerender doesn't refetch).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `catch { else throw error }` (non-Abort rethrow) | branch | FIXED — see `useAccount.gaps.spec.tsx`; 10 redundant tests deleted from `useAccount.spec.tsx` (minimal/all/null/undefined/empty/extra-properties, 'create AbortController', 'call on mount', 'empty dependency array', 'clear account state on unmount') after claims showed the remaining tests kill every live branch; claims in `claims-hooks-useaccount.json`. **BLOCKED sub-row (`it.skip`):** the non-AbortError rethrow is an unawaited promise rejection (same problem as `useAuthor`). Dead code (not fixed): the `AbortController` is created but its signal is never passed; the cleanup `setAccount({})` runs during unmount so it is unobservable (equivalent mutant) |
| "minimal properties", "all properties", "empty account object", "extra properties", "null response", "undefined response" | test | FIXED — see `useAccount.gaps.spec.tsx`; 10 redundant tests deleted from `useAccount.spec.tsx` (minimal/all/null/undefined/empty/extra-properties, 'create AbortController', 'call on mount', 'empty dependency array', 'clear account state on unmount') after claims showed the remaining tests kill every live branch; claims in `claims-hooks-useaccount.json`. **BLOCKED sub-row (`it.skip`):** the non-AbortError rethrow is an unawaited promise rejection (same problem as `useAuthor`). Dead code (not fixed): the `AbortController` is created but its signal is never passed; the cleanup `setAccount({})` runs during unmount so it is unobservable (equivalent mutant) |
| "should create AbortController on mount" | test | FIXED — see `useAccount.gaps.spec.tsx`; 10 redundant tests deleted from `useAccount.spec.tsx` (minimal/all/null/undefined/empty/extra-properties, 'create AbortController', 'call on mount', 'empty dependency array', 'clear account state on unmount') after claims showed the remaining tests kill every live branch; claims in `claims-hooks-useaccount.json`. **BLOCKED sub-row (`it.skip`):** the non-AbortError rethrow is an unawaited promise rejection (same problem as `useAuthor`). Dead code (not fixed): the `AbortController` is created but its signal is never passed; the cleanup `setAccount({})` runs during unmount so it is unobservable (equivalent mutant) |
| "should only call getALMAccount once on mount" / "should have empty dependency array for useEffect" | test | FIXED — see `useAccount.gaps.spec.tsx`; 10 redundant tests deleted from `useAccount.spec.tsx` (minimal/all/null/undefined/empty/extra-properties, 'create AbortController', 'call on mount', 'empty dependency array', 'clear account state on unmount') after claims showed the remaining tests kill every live branch; claims in `claims-hooks-useaccount.json`. **BLOCKED sub-row (`it.skip`):** the non-AbortError rethrow is an unawaited promise rejection (same problem as `useAuthor`). Dead code (not fixed): the `AbortController` is created but its signal is never passed; the cleanup `setAccount({})` runs during unmount so it is unobservable (equivalent mutant) |
| "should clear account state on unmount" | test | FIXED — see `useAccount.gaps.spec.tsx`; 10 redundant tests deleted from `useAccount.spec.tsx` (minimal/all/null/undefined/empty/extra-properties, 'create AbortController', 'call on mount', 'empty dependency array', 'clear account state on unmount') after claims showed the remaining tests kill every live branch; claims in `claims-hooks-useaccount.json`. **BLOCKED sub-row (`it.skip`):** the non-AbortError rethrow is an unawaited promise rejection (same problem as `useAuthor`). Dead code (not fixed): the `AbortController` is created but its signal is never passed; the cleanup `setAccount({})` runs during unmount so it is unobservable (equivalent mutant) |
| `AbortController` `.signal` never passed to `getALMAccount` | note | dead code | the controller is created and `.abort()`ed on cleanup but never wired to the fetch, so it can't cancel anything; the `AbortError` catch is only reachable if `getALMAccount` throws it for unrelated reasons |

---

## almLib/contextProviders/CommerceContextProviders

**1/1 spec files audited (AREA COMPLETE) · ~100% protected-branch (estimate) · Verdict: EXEMPLARY (CLEAN).** A 28-line conditional wrapper. Both meaningful branches are asserted on observable output: non-`aem-commerce` renders children directly (and the mocked Apollo provider is asserted *absent*), while `aem-commerce` mounts the `React.lazy(CommerceApolloProvider)` inside `Suspense` — resolved and asserted via `await screen.findByTestId`. No flakiness (the only async is the lazy import, correctly awaited), no removable tests, no uncovered branches. The spec also correctly `jest.unmock`s the module (which `setupTests.ts` globally mocks) to target the real implementation.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [CommerceContextProviders](#commercecontextproviders) | EXEMPLARY | 2 | 0 | 0 | both usageType branches asserted incl. the awaited lazy-provider resolution |

### Per-file detail

#### CommerceContextProviders — EXEMPLARY
2 tests · flaky 0 · removable 0
_Covered:_ `usageType !== 'aem-commerce'` → children only (Apollo provider asserted absent); `usageType === 'aem-commerce'` → `React.lazy` provider resolves inside `Suspense` (awaited via `findByTestId`) with children passed through.

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| — | — | CLEAN | both branches protected; the `Suspense fallback={children}` is only momentarily shown (same children), not separately observable — negligible |

---

## almLib/contextProviders/CommerceApolloProvider

**1/1 spec files audited (AREA COMPLETE) · ~85% protected-branch (estimate) · Verdict: STRONG (near-EXEMPLARY).** A 62-line module whose real logic lives in two Apollo-link closures (the `setContext` auth callback and the `onError` handler) plus a module-load `uri` fallback. The spec is unusually disciplined for this shape: it **captures the two closures right after import** (before `resetMocks` clears `mock.calls`) and invokes them directly with crafted arguments, asserting the returned headers and the `handleLogOut`/`redirectToLoginAndAbort`/`console.log` side-effects — real behavior verification, not "a mock was called." **0 flaky (confirmed 3× run, 8/8 each), 0 removable.** Two small gaps: the `uri = graphqlProxyPath || commerceURL` *primary* branch is executed-only (only the `commerceURL` fallback is asserted, via a correct `doMock`+`resetModules` re-import), and the `extensions?.` optional-chain guard is never exercised with a missing `extensions`. Note: `apolloClient` and all `@apollo/client` internals are mocked at the boundary (appropriate — external SDK); the ApolloProvider render is a thin pass-through.

### Group summary

| Spec | Verdict | Tests | Flaky | Rm | Headline |
|------|---------|------:|:-----:|:--:|----------|
| [CommerceApolloProvider](#commerceapolloprovider) | STRONG | 8 | 0 | 0 | auth-header + error-handler closures directly invoked and asserted; only the `uri` proxy-preference branch is exec-only |

### Per-file detail

#### CommerceApolloProvider — STRONG
8 tests · flaky 0 (confirmed 3× run) · removable 0
_Covered:_ `ApolloProvider` renders children; `authLink` callback — Bearer-token + resolved store + preserved existing headers, and the empty-token → `''` / empty-store → `'default'` fallbacks; `onError` callback — `graphql-authorization` category → `handleLogOut()` + `redirectToLoginAndAbort(true)`, non-auth category ignored, `networkError` → `console.log(' [Network error]:', err)`, and neither-error → no throw; `uri` **fallback** to `commerceURL` when `graphqlProxyPath` is undefined (via `doMock`+`resetModules`).

| Item | Kind | Finding | Why / change a bug could slip through |
|------|------|---------|----------------------------------------|
| `uri = getALMConfig().graphqlProxyPath \|\| getALMConfig().commerceURL` primary branch | branch | FIXED | `uses graphqlProxyPath as the http link uri…`; 2 mutations killed (`claims-commerce-apolloprovider-gaps.json`) |
| `onError`: `extensions?.category` optional-chain (missing `extensions`) | branch | FIXED | two new tests (no `extensions`; mixed error shapes); 2 mutations killed |

---

## Resume checklist (all areas)

_Compact status only. Resume = first unchecked box. Findings for completed areas are in the Findings
section above._

### almLib/common · done (7 specs)

- [x] ALMCustomHooks.spec.tsx
- [x] AkamaiCustomHooks.spec.tsx
- [x] AlertDialog.spec.tsx
- [x] useAlert.spec.tsx
- [x] useConfirmationAlert.spec.tsx
- [x] CommerceCustomHooks.spec.tsx
- [x] ESCustomHooks.spec.tsx

### almLib/components/ALMDialog · done (1 spec)

- [x] ALMDialog.spec.tsx

### almLib/components/ALMFeedback · done (3 specs)

- [x] FeedbackUtil.spec.ts
- [x] PrimeFeedbackDialog.spec.tsx
- [x] PrimeFeedbackForm.spec.tsx

### almLib/components/ALMFeedbackV2 · done (6 specs)

- [x] FormRenderer.spec.tsx
- [x] ALMCourseEffectivenessQuestion.spec.tsx
- [x] ALMLikertQuestion.spec.tsx
- [x] ALMNPSQuestion.spec.tsx
- [x] ALMQuestionRenderer.spec.tsx
- [x] ALMTextQuestion.spec.tsx

### almLib/components/ALMGoToTop · done

- [x] ALMGoToTop.spec.tsx

### almLib/components/ALMLpLeaderBoard · done (2 specs)

- [x] ALMLpLeaderBoard.spec.tsx
- [x] ALMLpLeaderBoardItem.spec.tsx

### almLib/components/ALMPopup · done

- [x] ALMPopup.spec.tsx

### almLib/components/ALMRatings · done

- [x] ALMStarRating.spec.tsx

### almLib/components/ALMSkills · done (3 specs)

- [x] ALMSkillComponent.spec.tsx
- [x] ALMSkillComponent.utils.spec.ts
- [x] ExternalSkillGraphComponent.spec.tsx

### almLib/components/ActiveFields · done

- [x] ActiveFieldsContainter.spec.tsx

### almLib/components/Author · done

- [x] PrimeAuthorPage.spec.tsx

### almLib/components/Badges · done (3 specs)

- [x] BadgeElement.spec.tsx
- [x] BadgeList.spec.tsx
- [x] Badges.spec.tsx

### almLib/components/CalendarWidget · done

- [x] CalendarWidget.spec.tsx

### almLib/components/Catalog · done (13 specs)

- [x] PrimeCheckBox.spec.tsx
- [x] PrimeSelectedFiltersList.spec.tsx
- [x] PrimeTrainingCardV2.spec.tsx
- [x] PrimeCatalogContainer.spec.tsx
- [x] PrimeCatalogFilterListItem.spec.tsx
- [x] PrimeCatalogFilters.spec.tsx
- [x] PrimeCatalogFiltersMobile.spec.tsx
- [x] PrimeCheckBox.spec.tsx
- [x] PrimeSelectedFiltersList.spec.tsx
- [x] PrimeCatalogSearch.spec.tsx
- [x] PrimeTrainingCard.spec.tsx
- [x] PrimeTrainingList.spec.tsx
- [x] PrimeTrainingsContainer.spec.tsx

### almLib/components/CategoryBrowser · done

- [x] ALMCategoryBrowser.spec.tsx

### almLib/components/Channels · done

- [x] RecordingDetailView.spec.tsx

### almLib/components/Common · done (8 specs)

- [x] ALMBackButton.spec.tsx
- [x] ALMEffectivenessDialog.spec.tsx
- [x] ALMErrorBoundary.spec.tsx
- [x] ALMImage.spec.tsx
- [x] ALMLoader.spec.tsx
- [x] ALMTooltip.spec.tsx
- [x] ALMCustomPicker.spec.tsx
- [x] AlmModalDialog.spec.tsx

### almLib/components/Community  ·  done (29 specs)
- [x] PrimeAlertDialog.spec.tsx
- [x] PrimeCommunityAddPost.spec.tsx
- [x] PrimeCommunityAddPostButton.spec.tsx
- [x] PrimeCommunityAddPostDialogTrigger.spec.tsx
- [x] PrimeCommunityBoard.spec.tsx
- [x] PrimeCommunityBoardFilters.spec.tsx
- [x] PrimeCommunityBoardList.spec.tsx
- [x] PrimeCommunityBoardOptions.spec.tsx
- [x] PrimeCommunityBoardPage.spec.tsx
- [x] PrimeCommunityBoardsContainer.spec.tsx
- [x] PrimeCommunityComment.spec.tsx
- [x] PrimeCommunityComments.spec.tsx
- [x] PrimeCommunityLinkPreview.spec.tsx
- [x] PrimeCommunityMobileBackBanner.spec.tsx
- [x] PrimeCommunityMobileScrollToTop.spec.tsx
- [x] PrimeCommunityObjectActions.spec.tsx
- [x] PrimeCommunityObjectBody.spec.tsx
- [x] PrimeCommunityObjectHeader.spec.tsx
- [x] PrimeCommunityObjectInput.spec.tsx
- [x] PrimeCommunityObjectOptions.spec.tsx
- [x] PrimeCommunityPoll.spec.tsx
- [x] PrimeCommunityPost.spec.tsx
- [x] PrimeCommunityPostFilters.spec.tsx
- [x] PrimeCommunityPosts.spec.tsx
- [x] PrimeCommunityPostsContainer.spec.tsx
- [x] PrimeCommunityReplies.spec.tsx
- [x] PrimeCommunityReply.spec.tsx
- [x] PrimeCommunitySearch.spec.tsx
- [x] PrimeDropdown.spec.tsx

### almLib/components/CustomPages  ·  done (8 specs)
- [x] ALMCategoryCard.spec.tsx
- [x] ALMCategoryWidget.spec.tsx
- [x] ALMCoursePathWidget.spec.tsx
- [x] ALMCustomPage.spec.tsx
- [x] ALMIframeWidget.spec.tsx
- [x] ALMStripWidgetHeader.spec.tsx
- [x] ALMWidgetEmptyState.spec.tsx
- [x] widgetRegistry.spec.ts

### almLib/components/ExternalLearning  ·  done (6 specs)
- [x] ExternalLearningBreadcrumb.spec.tsx
- [x] ExternalLearningFormFields.spec.tsx
- [x] PrimeExternalLearningAddForm.spec.tsx
- [x] PrimeExternalLearningDetailContainer.spec.tsx
- [x] externalLearningConstants.spec.ts
- [x] externalLearningDetailUtils.spec.tsx

### almLib/components/Footer  ·  done (1 spec)
- [x] ALMFooter.spec.tsx

### almLib/components/GamificationModal  ·  done (1 spec)
- [x] GamificationModal.spec.tsx

### almLib/components/Header  ·  done (1 spec)
- [x] ALMHeader.spec.tsx

### almLib/components/Instance  ·  done (4 specs)
- [x] PrimeInstancePage.spec.tsx
- [x] PrimeInstanceCard.spec.tsx
- [x] PrimeInstanceCardMobile.spec.tsx
- [x] PrimeInstanceItem.spec.tsx

### almLib/components/Masthead  ·  done (1 spec)
- [x] ALMMasthead.spec.tsx

### almLib/components/NavMenu  ·  done (1 spec)
- [x] ALMNavMenu.spec.tsx

### almLib/components/NavigationBar  ·  done (1 spec)
- [x] ALMNavigationBar.spec.tsx

### almLib/components/Notifications  ·  done (5 specs)
- [x] PrimeAnnouncementContainer.spec.tsx
- [x] PrimeNotificationContainer.spec.tsx
- [x] PrimeNotificationItem.spec.tsx
- [x] PrimeNotificationList.spec.tsx
- [x] PrimeNotificationText.spec.tsx

### almLib/components/PrlPreferenceSection  ·  done (4 specs)
- [x] PrlChips.spec.tsx
- [x] PrlLevelSelector.spec.tsx
- [x] PrlPreference.spec.tsx
- [x] PrlPreferenceSection.spec.tsx

### almLib/components/PrlWizard  ·  done (1 spec)
- [x] PrlWizard.spec.tsx

### almLib/components/SessionConflict  ·  done (1 spec)
- [x] SessionConflictDialog.spec.tsx

### almLib/components/Sidebar  ·  done (1 spec)
- [x] ALMSidebar.spec.tsx

### almLib/components/Social  ·  done (3 specs)
- [x] LeftSideBar.spec.tsx
- [x] RightSideBar.spec.tsx
- [x] SectionLine.spec.tsx

### almLib/components/StarRatingSubmitDialog  ·  done (1 spec)
- [x] StarRatingSubmitDialog.spec.tsx

### almLib/components/TrainingOverview · done (21 specs)

- [x] PrimeCourseItemContainer.spec.tsx
- [x] PrimeCourseOverview.spec.tsx
- [x] PrimeDiscussionItem.spec.tsx
- [x] PrimeDiscussionList.spec.tsx
- [x] PrimeGradebook.spec.tsx
- [x] PrimeGradebookModuleTable.spec.tsx
- [x] PrimeLPItemContainer.spec.tsx
- [x] PrimeModuleItem.spec.tsx
- [x] PrimeModuleList.spec.tsx
- [x] PrimeNoteItem.spec.tsx
- [x] PrimeNoteList.spec.tsx
- [x] PrimeTrainingGradebookBanner.spec.tsx
- [x] PrimeTrainingGradebookSummary.spec.tsx
- [x] PrimeTrainingItemContainerHeader.spec.tsx
- [x] PrimeTrainingOverview.spec.tsx
- [x] PrimeTrainingOverviewHeader.spec.tsx
- [x] PrimeTrainingPage.spec.tsx
- [x] PrimeTrainingPageExtraDetailsJobAids.spec.tsx
- [x] PrimeTrainingPageMetadata.spec.tsx
- [x] PrimeTrainingRelatedLO.spec.tsx
- [x] PrimeTrainingRelatedLoList.spec.tsx

### almLib/components/UserProfile  ·  done (1 spec)
- [x] ALMUserProfile.spec.tsx

### almLib/components/Widgets  ·  done (10 specs)
- [x] ALMBrowseCatalog.spec.tsx
- [x] ALMCompliance.spec.tsx
- [x] ALMCustomContentBox.spec.tsx
- [x] ALMLeaderboard.spec.tsx
- [x] ALMPrimeRecommendations.spec.tsx
- [x] ALMPrimeStrip.helper.spec.ts
- [x] ALMPrimeStrip.spec.tsx
- [x] ALMPrimeWidgets.spec.tsx
- [x] ALMSimpleRowLayoutEngine.spec.tsx
- [x] ALMSocialLearning.spec.tsx

### almLib/contextProviders/CommerceApolloProvider  ·  done (1 spec)
- [x] CommerceApolloProvider.spec.tsx

### almLib/contextProviders/CommerceContextProviders  ·  done (1 spec)
- [x] CommerceContextProviders.spec.tsx

### almLib/hooks/account  ·  done (1 spec)
- [x] useAccount.spec.tsx

### almLib/hooks/author  ·  done (1 spec)
- [x] useAuthor.spec.tsx

### almLib/hooks/badges  ·  done (1 spec)
- [x] useBadges.spec.tsx

### almLib/hooks/catalog  ·  done (6 specs)
- [x] useCatalog.spec.tsx
- [x] useFilter.spec.tsx
- [x] useSearch.spec.tsx
- [x] useTrainingCard.spec.tsx
- [x] useTrainingPage.spec.tsx
- [x] useTrainingPageHelper.spec.ts

### almLib/hooks/channels  ·  done (4 specs)
- [x] useChannels.spec.tsx
- [x] useChannelsApi.spec.ts
- [x] useRecordingComments.spec.tsx
- [x] useRecordingSocial.spec.tsx

### almLib/hooks/community  ·  done (11 specs)
- [x] hooks-community.spec.tsx
- [x] useBoard.spec.tsx
- [x] useBoardOptions.spec.tsx
- [x] useBoards.spec.tsx
- [x] useComment.spec.tsx
- [x] useComments.spec.tsx
- [x] useCommunityObjectOptions.spec.tsx
- [x] usePost.spec.tsx
- [x] usePosts.spec.tsx
- [x] useReplies.spec.tsx
- [x] useReply.spec.tsx

### almLib/hooks/compliance  ·  done (1 spec)
- [x] useCompliance.spec.tsx

### almLib/hooks/customPages  ·  done (5 specs)
- [x] useALMCategoryWidget.spec.ts
- [x] useALMCoursePathWidget.spec.ts
- [x] useALMInspectMode.spec.ts
- [x] useCategoryCard.spec.tsx
- [x] useStripScroll.spec.ts

### almLib/hooks/externalLearning  ·  done (5 specs)
- [x] useExternalLearning.spec.tsx
- [x] useExternalLearningAddForm.spec.tsx
- [x] useExternalLearningDetail.spec.tsx
- [x] useExternalLearningForm.spec.tsx
- [x] useExternalLearningSettings.spec.tsx

### almLib/hooks/feedback  ·  done (1 spec)
- [x] useFeedback.spec.tsx

### almLib/hooks/footer  ·  done (1 spec)
- [x] useFooter.spec.tsx

### almLib/hooks/instance  ·  done (1 spec)
- [x] useInstancePage.spec.tsx

### almLib/hooks/loadMore  ·  done (1 spec)
- [x] useLoadMore.spec.tsx

### almLib/hooks/lpLeaderBoard  ·  done (1 spec)
- [x] useLeaderBoard.spec.tsx

### almLib/hooks/notifications  ·  done (1 spec)
- [x] useNotifications.spec.tsx

### almLib/hooks/profile  ·  done (1 spec)
- [x] hooks-profile.spec.tsx

### almLib/hooks/social  ·  done (1 spec)
- [x] useSocial.spec.tsx

### almLib/hooks/training  ·  done (2 specs)
- [x] useCourseGradebook.spec.ts
- [x] usePrimeGradebookDerivedMetrics.spec.ts

### almLib/hooks/useFocusTrap  ·  done (1 spec)
- [x] useFocusTrap.spec.tsx

### almLib/hooks/useJobAids  ·  done (1 spec)
- [x] useJobAids.spec.tsx

### almLib/hooks/widgets  ·  done (9 specs)
- [x] useCalendar.spec.tsx
- [x] useLeaderboard.spec.tsx
- [x] useMasthead.spec.tsx
- [x] useSocialLearning.spec.tsx
- [x] useALMPrimeWidgets.spec.tsx
- [x] usePrimeStrip.spec.tsx
- [x] useScriptExecution.spec.ts
- [x] useStyleInjection.spec.ts
- [x] useWidgetLayout.spec.ts

### almLib/store/reducers  ·  done (6 specs)
- [x] catalog.spec.ts
- [x] channels.spec.ts
- [x] notification.spec.ts
- [x] post.spec.ts
- [x] small-reducers.spec.ts
- [x] social.spec.ts

### almLib/utils  ·  done 32/32 (32 specs)
- [x] almvc-recording-utils.spec.ts
- [x] breadcrumbUtils.spec.ts
- [x] catalog.spec.ts
- [x] dateTime.spec.ts
- [x] externalLearning.spec.ts
- [x] filters.spec.ts
- [x] fontLoading.spec.ts
- [x] global.spec.ts
- [x] gradebookUtils.spec.ts
- [x] hooks.spec.tsx
- [x] instance.spec.ts
- [x] jsonAPIAdapter.spec.ts
- [x] lo-utils.spec.ts
- [x] locationCompound.spec.ts
- [x] downloadUtils.spec.ts
- [x] native-extensibility.spec.ts
- [x] overview.spec.ts
- [x] playback-utils.spec.ts
- [x] price.spec.ts
- [x] prlWizardUtils.spec.ts
- [x] restAdapter.spec.ts
- [x] social-utils.spec.ts
- [x] sort.spec.ts
- [x] swipeDetector.spec.ts
- [x] timezoneUtils.spec.ts
- [x] translationService.spec.ts
- [x] uploadUtils.spec.ts
- [x] urlConv.spec.tsx
- [x] widgetHelperALM.spec.ts
- [x] EventHandlingBase.spec.ts
- [x] dates.spec.ts
- [x] utils.spec.ts

