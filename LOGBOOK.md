# AssignmentTracker update logbook

Updated December 6, 2026 (America/Chicago).

## Numbering and coverage

The numbered history covers 870 commits through `43385a8`. Existing update numbers are preserved. Updates identify recorded changes. Dates and subjects come from Git history. Unmerged branches and working-tree changes are outside this count.

The earlier entries retain their detailed file lists. Later entries record the original subject, date and commit, with implementation notes for selected changes. Use the commit to inspect its full file list.

## Verification and setup

No tests, builds, linters, live API probes or browser QA were run while preparing this logbook. Recent implementation notes describe source changes, not verified runtime outcomes. Older subjects are preserved as historical records and do not independently establish test results.

Backend routes/models require a backend restart; Vite proxy changes require a frontend restart. Gemini features require a saved API key and enabled AI scopes. Native phone browsing requires the optional desktop host. Website access and exact PDF font matching retain the limitations documented below.

## Current feature breakdown

Recent changes appear first. Earlier workflows and their update references follow.

| Area | Current behavior | Reference | Setup or boundary |
| --- | --- | --- | --- |
| PDF snippets | Copy a page region and save it as a PNG or one-page PDF. | [Update 870](#update-870) | More tools → Copy region, then More tools → Save snippet. |
| PDF selection and reference inserts | Click outside to dismiss handles. Unit-circle labels use staggered placement. | [Update 867](#update-867) | Reinsert old unit-circle images to apply the new layout. |
| Guest workspace | Browser-local documents and other guest data expire together after 24 hours. | [Update 868](#update-868) | Export guest data or download files before the displayed deadline. |
| Guest limits | Five PDFs including Trash, 40 pages and 10 MB per PDF, plus caps for annotations, lists, notes and the Detective Wall. | [Update 869](#update-869) | See the handbook for all caps. |
| Study guide from outline | Generate and review a draft from a topic list, then create a PDF. | [Update 865](#update-865) | Documents with configured Gemini access. |
| Tasks & progress | Targets, daily amounts, history, totals and manual task status. | [Update 374](#update-374) | Account → Tasks; restart backend for progress routes. |
| Daily Events data | Fresh TXST collection, progress and preservation of the previous complete export. | [Update 363](#update-363) | node daily-events/server.js; static hosts only reload exports. |
| Personal events | Add/delete personal events, hide/restore campus entries, and use My events calendars. | [Update 368](#update-368) | Saved per browser/site, not to the main account. |
| Event discovery | Expand day, happening-now banner, full-title toggle and calendar-adjacent navigation. | [Update 379](#update-379) | Loaded data and current filters determine displayed events. |
| Event summaries | Five counts/planning cards including all stored events and today's lineup. | [Update 383](#update-383) | Today uses America/Chicago. |
| Event appearance | Forest/Ocean/Plum/Sandstone with separate light/dark mode. | [Update 375](#update-375) | Preference stays in this browser. |
| Wi-Fi access | Open Daily Events on a phone using the printed LAN address. | [Update 384](#update-384) | node daily-events/server.js --lan; network access is required. |
| Interview coach | Adaptive questions, answer evaluation and resume cross-checks. | [Update 385](#update-385) | Prep → Interview coach; Gemini key and allowed AI scopes. |
| Cold emails | Editable outreach subject/body with copy/download and optional resume. | [Update 389](#update-389) | Prep → Cold emails; drafts are not sent automatically. |
| Personal writing voice | Use authored samples and preferences for voice; keep factual sources distinct. | [Update 390](#update-390) | Optional selected documents require their AI category permission. |
| GitHub connection | Encrypted per-user token and permitted repository/file browsing. | [Update 387](#update-387) | Account → Connected accounts; no GitHub app credentials on server. |
| LinkedIn connection | Manual OAuth token links basic profile fields; token is discarded. | [Update 388](#update-388) | Token issuance still requires a LinkedIn app and scopes. |
| Policy availability | Only confirmed outstanding acceptance triggers policy review. | [Update 386](#update-386) | Database failures do not record consent; other operations may still fail. |
| Current policies | Terms 1.11; Privacy 1.12; current change summary. | [Update 392](#update-392) | Draft deployment/operator details still need finalization. |
| Mobile & tablet UI | Stacked boards/windows, swipeable Prep tools and adapted forms. | [Update 393](#update-393) | Reload frontend; no new dependencies. |
| Account appearance | Light, Dark and Match device with account persistence. | [Update 397](#update-397) | Account → Appearance; backend restart after preference changes. |
| Checkbox design | Theme-aware checked/mixed/focus/disabled states and touch sizes. | [Update 398](#update-398) | Reload frontend; existing switches keep their own styling. |
| Earlier platform tools | Documents/PDF editing, Canvas, study tools, recovery, search, analytics and workspace tools. | See numbered history below. | Historical subjects and file inventories are preserved. |

## Recent update index

| Update | Date | Change | Commit |
| --- | --- | --- | --- |
| [Update 870](#update-870) | 2026-12-06 | Implemented a snippet to save system | `43385a8` |
| [Update 869](#update-869) | 2026-12-06 | Added a hard limit for guest accounts | `3a7e022` |
| [Update 868](#update-868) | 2026-12-06 | Guest documents and data expire after one day | `af58a3d` |
| [Update 867](#update-867) | 2026-12-06 | Clicking outside a box now removes handles | `2933861` |
| [Update 866](#update-866) | 2026-12-06 | Fixed the unit circle insert to fix overlap | `8278d8a` |
| [Update 865](#update-865) | 2026-12-05 | Added a create outline button | `5ffae5f` |
| [Update 864](#update-864) | 2026-12-05 | Keep document action menus scrollable within the viewport | `6395bfe` |
| [Update 863](#update-863) | 2026-12-05 | Keep rapid theme toggles in sync during animations | `190a060` |
| [Update 862](#update-862) | 2026-12-05 | Let supported mobile Back gestures dismiss the command menu | `a9b2861` |
| [Update 861](#update-861) | 2026-12-05 | Apply balanced wrapping to the brochure intro | `1ea7e56` |
| [Update 860](#update-860) | 2026-12-05 | Warm the brochure route on navigation intent | `f3f4b6e` |
| [Update 859](#update-859) | 2026-12-05 | Offer undo after starring or unstarring documents | `1079ee9` |
| [Update 858](#update-858) | 2026-12-05 | Update document names optimistically with rollback | `9e26835` |
| [Update 857](#update-857) | 2026-12-05 | Support swiping down to close the tab color sheet | `1d81091` |
| [Update 856](#update-856) | 2026-12-05 | Reuse task creation keys when retrying a save | `275f87a` |
| [Update 855](#update-855) | 2026-12-05 | Make theme animations interruptible | `3d220ed` |
| [Update 854](#update-854) | 2026-12-05 | Animate public theme changes with browser view transitions | `6789df7` |
| [Update 853](#update-853) | 2026-12-05 | Revalidate referral counts when returning to the tab | `61f4a9a` |
| [Update 852](#update-852) | 2026-12-05 | Show the command menu keyboard shortcut | `a515f9d` |
| [Update 851](#update-851) | 2026-12-05 | Add quick navigation to the command menu | `e229b3a` |
| [Update 850](#update-850) | 2026-12-05 | Respect safe area insets on public entry pages | `1f550c1` |
| [Update 849](#update-849) | 2026-12-05 | Add skeletons while guest and shared routes load | `7d16099` |
| [Update 848](#update-848) | 2026-12-05 | Use continuous corners where supported | `6cf305a` |
| [Update 847](#update-847) | 2026-12-05 | Increase touch targets for compact navigation controls | `8dcaba0` |
| [Update 846](#update-846) | 2026-12-05 | Balance wrapping in prominent headlines | `6d74192` |

## Update 870

**Date:** 2026-12-06. **Commit:** `43385a86da7a655ee799799ed19c4973b7c6c0ae`.

**Change:** Implemented a snippet to save system

Use More tools → Copy region and choose Save snippet as PNG or Save snippet as PDF. The result is a separate download containing the selected area and its visible annotations.

## Update 869

**Date:** 2026-12-06. **Commit:** `3a7e0223abd6f7a921c99bab6d59f32dcb72280b`.

**Change:** Added a hard limit for guest accounts

Guest mode limits PDF count, pages, individual file and annotation size, workspace lists, notes and wall storage. The local PDF editor is isolated from signed-in sharing and annotation-kit credentials.

## Update 868

**Date:** 2026-12-06. **Commit:** `af58a3d31398ca3323427832ad4ebe758740c76d`.

**Change:** Guest documents and data expire after one day

The browser-local guest workspace and its documents share a 24-hour expiry. The workspace shows the deadline and offers an export before cleanup.

## Update 867

**Date:** 2026-12-06. **Commit:** `29338618dfc32f7212a415c63252e2f136ac449c`.

**Change:** Clicking outside a box now removes handles

Click outside a selected insert, text box or sticky note to dismiss its outline and handles.

## Update 866

**Date:** 2026-12-06. **Commit:** `8278d8a8c5c12f2d91257bc77bd8c4a3e819ce06`.

**Change:** Fixed the unit circle insert to fix overlap

The unit-circle insert staggers degree and radian labels and adjusts guide lines. Reinsert an existing diagram to use the updated layout.

## Update 865

**Date:** 2026-12-05. **Commit:** `5ffae5f69ee9aed7e24f0f1959b010f4948b1728`.

**Change:** Added a create outline button

Documents can generate a study guide from a topic outline with configured Gemini access. Review the draft before creating the PDF.

## Update 864

**Date:** 2026-12-05. **Commit:** `6395bfe03ef2d4d231512e43edf0e6b84abae614`.

**Change:** Keep document action menus scrollable within the viewport

## Update 863

**Date:** 2026-12-05. **Commit:** `190a060968dbebe495ba28274889b5d573ede313`.

**Change:** Keep rapid theme toggles in sync during animations

## Update 862

**Date:** 2026-12-05. **Commit:** `a9b2861a331b8b6ca74668e51d71b0c1850d4083`.

**Change:** Let supported mobile Back gestures dismiss the command menu

## Update 861

**Date:** 2026-12-05. **Commit:** `1ea7e56aeb89f7b4c6e4dee65cc3d90ad9a2e108`.

**Change:** Apply balanced wrapping to the brochure intro

## Update 860

**Date:** 2026-12-05. **Commit:** `f3f4b6e3043e3c2c1f4093b9054fd8c745fcf5da`.

**Change:** Warm the brochure route on navigation intent

## Update 859

**Date:** 2026-12-05. **Commit:** `1079ee9ad7c24df0261e8ac4eef5e594f87825f2`.

**Change:** Offer undo after starring or unstarring documents

## Update 858

**Date:** 2026-12-05. **Commit:** `9e268353c794e7b33ff3384894a1e42e01421c7d`.

**Change:** Update document names optimistically with rollback

## Update 857

**Date:** 2026-12-05. **Commit:** `1d810919ef7974efb68e1cf81e3db7ccfff0b3a7`.

**Change:** Support swiping down to close the tab color sheet

## Update 856

**Date:** 2026-12-05. **Commit:** `275f87ad3b54b9b0b552acaf6435c6e584553cdf`.

**Change:** Reuse task creation keys when retrying a save

## Update 855

**Date:** 2026-12-05. **Commit:** `3d220ed7910be07dbe03978102d80665108bb1b8`.

**Change:** Make theme animations interruptible

## Update 854

**Date:** 2026-12-05. **Commit:** `6789df789049ff5e4b2b486e73294923d638bffc`.

**Change:** Animate public theme changes with browser view transitions

## Update 853

**Date:** 2026-12-05. **Commit:** `61f4a9aa591625348d67a661976faa42baca4336`.

**Change:** Revalidate referral counts when returning to the tab

## Update 852

**Date:** 2026-12-05. **Commit:** `a515f9dd6886b23d21bdb2914ebc66002f953c07`.

**Change:** Show the command menu keyboard shortcut

## Update 851

**Date:** 2026-12-05. **Commit:** `e229b3ad2f41b934353dea57c5c6d3543202fe99`.

**Change:** Add quick navigation to the command menu

## Update 850

**Date:** 2026-12-05. **Commit:** `1f550c1ac45b90a31374ca11c4650ba07dd986ca`.

**Change:** Respect safe area insets on public entry pages

## Update 849

**Date:** 2026-12-05. **Commit:** `7d16099b1816510e4e02ce050479c3dfd34dc15c`.

**Change:** Add skeletons while guest and shared routes load

## Update 848

**Date:** 2026-12-05. **Commit:** `6cf305a3406fa1220c09ef7893cf403d5b853394`.

**Change:** Use continuous corners where supported

## Update 847

**Date:** 2026-12-05. **Commit:** `8dcaba06de06957f25f3c50eb62d622040da114f`.

**Change:** Increase touch targets for compact navigation controls

## Update 846

**Date:** 2026-12-05. **Commit:** `6d741926c55c7909ace7a96c59bb3f393e9e9255`.

**Change:** Balance wrapping in prominent headlines

## Update 845

**Date:** 2026-12-05. **Commit:** `eb73e87ef9c673770540957f4c2c3b9ba61a1402`.

**Change:** Align numeric displays with tabular figures

## Update 844

**Date:** 2026-12-05. **Commit:** `64f17754bdffd424ae973d58ab69222cf00b63cf`.

**Change:** Completed iterative bug testing for platform

## Update 843

**Date:** 2026-12-05. **Commit:** `f0459e855ad8a46fc5eb935547aa374358e8e217`.

**Change:** Implemented signup referral features

## Update 842

**Date:** 2026-12-05. **Commit:** `3dc9bec79a793121776e412656584ab7ed53ac26`.

**Change:** Study phone now requires a user sign in

## Update 841

**Date:** 2026-12-05. **Commit:** `450b2f16c1fa6d0d2037b7d5c039629cc3a698ea`.

**Change:** Added a highlighted guest workspace button

## Update 840

**Date:** 2026-12-05. **Commit:** `5d6f62e1b2913d66fa86655777b6f5000e0b2647`.

**Change:** Guest pages now explain what signing in unlocks

## Update 839

**Date:** 2026-12-05. **Commit:** `e14c7653666d92d3807c02d7e4d6a5de8cf95212`.

**Change:** Added more features to the guest workspace

## Update 838

**Date:** 2026-12-05. **Commit:** `b7b49d34783a266f650db5c484476be856cc79e9`.

**Change:** Improved guest mode to properly reflect

## Update 837

**Date:** 2026-12-05. **Commit:** `7a02de134ad41b89506807ea9f6ea8cc704ebdb2`.

**Change:** Implemented a free version of the platform

## Update 836

**Date:** 2026-12-05. **Commit:** `7313096ca5d9dbbe4ba91da6eeae73bd1fdd031f`.

**Change:** Redesigned the signup and login pages

## Update 835

**Date:** 2026-12-05. **Commit:** `52abdd55acd3b850c5082c3db1465ccb9caa2fd1`.

**Change:** Updated the brochure to replace the hero graphic

## Update 834

**Date:** 2026-12-05. **Commit:** `d4c43b14639ff06022d6c23c0599c740df577483`.

**Change:** Improved the full brochure page to follow blue

## Update 833

**Date:** 2026-12-05. **Commit:** `776cbe83a2dc00a2275fde4801c7208ac6fc84e9`.

**Change:** Added a link to the full brochure from landing pg

## Update 832

**Date:** 2026-12-05. **Commit:** `ba912ff35cd1233f0bc30b0e603054aa53a012b4`.

**Change:** Added a try the detective wall button

## Update 831

**Date:** 2026-12-05. **Commit:** `6626246d127bcafda8d5406042e839923ed923b3`.

**Change:** Updated landing page from the outline

## Update 830

**Date:** 2026-12-05. **Commit:** `0ebd4eab17784c682ed60192f9cf4ba9f4c0e4a9`.

**Change:** Improved landing page from prior version

## Update 829

**Date:** 2026-12-05. **Commit:** `10db2aeece9cb7185b95ca2ef7da714db0753c17`.

**Change:** Redesigned landing page around real students

## Update 828

**Date:** 2026-12-05. **Commit:** `7008a5e38805714087dc45e83dbeb98ddf628e43`.

**Change:** Added a landing page for signed in users

## Update 827

**Date:** 2026-12-04. **Commit:** `447372caf304e1c7bfe15c6058c7f0bf66cf3171`.

**Change:** Landing page PDF demo now opens the actual edition

## Update 826

**Date:** 2026-12-04. **Commit:** `45cd7c848060feb9fd0c2ad4447c104e79f832ef`.

**Change:** Landing page now toggle changes the modals

## Update 825

**Date:** 2026-12-04. **Commit:** `33726cf46c6742f5fce13eac8472c3cf0b7f804b`.

**Change:** Landing page pdf now opens to a blank page

## Update 824

**Date:** 2026-12-04. **Commit:** `e39fcf9712aa7f4715c4222d8d1e1bc098676f9c`.

**Change:** Added a light and dark mode toggle

## Update 823

**Date:** 2026-12-04. **Commit:** `948027e858912f6a0023c1a19874972f0c982c2f`.

**Change:** Updated landing page to include pdf editor

## Update 822

**Date:** 2026-12-04. **Commit:** `4aed84bdaeda1fbd501fb4f8db010e47637a3b07`.

**Change:** Randomizes the subject for landing page

## Update 821

**Date:** 2026-12-04. **Commit:** `1ecb0b764c47cac502c276b0fd2cfe9b47a7dedd`.

**Change:** Pivoted around your lab report

## Update 820

**Date:** 2026-12-04. **Commit:** `524719219f3b479535421b2363e964e3375c7254`.

**Change:** Added task status changes for app

## Update 819

**Date:** 2026-12-04. **Commit:** `8beae59d549f7d0cb2e5ef868d6b946df18631bd`.

**Change:** Added lightweight skeleton loaders

## Update 818

**Date:** 2026-12-04. **Commit:** `f873cbcf3f4fdc85dba6678d8ddd0aec15751a2e`.

**Change:** Implemented copy buttons where necessary

## Update 817

**Date:** 2026-12-04. **Commit:** `e69eb38b50445bc451636642f043e11e3165d898`.

**Change:** IMplemented loading animations where possible

## Update 816

**Date:** 2026-12-04. **Commit:** `ae7682e41f406e9d949e80a36ba469f30ccfab72`.

**Change:** Improved the authentication for site

## Update 815

**Date:** 2026-12-03. **Commit:** `8aed1007cb78d20c3f0c0af654cb0b52a6496380`.

**Change:** Improved landing page for customers

## Update 814

**Date:** 2026-12-03. **Commit:** `327b603662eebecd9ed3289a91d6ecbead9382b5`.

**Change:** Improved the looks of the feature brochure

## Update 813

**Date:** 2026-12-03. **Commit:** `3fa6a6659f7a557479171413ae7bcebf4f38d2c7`.

**Change:** Created a public feature brochure with features

## Update 812

**Date:** 2026-12-03. **Commit:** `cc03ec7437a346f42ce0db4db309d5c25c0084b9`.

**Change:** Removed tab color icon from landing page

## Update 811

**Date:** 2026-12-03. **Commit:** `0764be4fcd6218544c419b233d6aeb2d5a952731`.

**Change:** Created a futuristic public landing page

## Update 810

**Date:** 2026-12-03. **Commit:** `5ade48e0e7bb254d9eba82f7f91dd520a69584e9`.

**Change:** Added the ability to change the icon color of docs

## Update 809

**Date:** 2026-12-03. **Commit:** `1f5432516c05a07256e5bc3d0a742030739c6bd4`.

**Change:** Implemented an open in new tab button

## Update 808

**Date:** 2026-12-03. **Commit:** `d36958048ec4b1124a699d5941e3f35f5237e34b`.

**Change:** Added the ability to open calendar grid in new tab

## Update 807

**Date:** 2026-12-03. **Commit:** `1faed6a5e0df93e68df3eebd1c0ebfafefc452eb`.

**Change:** Added ability to drag docs into the trash

## Update 806

**Date:** 2026-12-03. **Commit:** `209c3f16a2374f571c09539a287d6e33e42925d3`.

**Change:** Improved the UI of the main document library

## Update 805

**Date:** 2026-12-03. **Commit:** `88c4ec07e781b2993e6478a1b7c75d12b7aed810`.

**Change:** Added option to toggle tab icon page by page

## Update 804

**Date:** 2026-12-03. **Commit:** `bc59be60522ee3dced4eed86da9f73f1a126403a`.

**Change:** Added the tab icon button to every page

## Update 803

**Date:** 2026-12-03. **Commit:** `6053523d826795d408a36b3a542360c0870786eb`.

**Change:** Deleted unnecessary file for unis

## Update 802

**Date:** 2026-12-03. **Commit:** `e7839f0fee9d442bf7f7b3cdfb2ff2bf827303e4`.

**Change:** Added more universities for calendar options

## Update 801

**Date:** 2026-12-03. **Commit:** `d0cd6d23a068658e3a3711b7a10635696270125f`.

**Change:** Implemented a file converter to docs

## Update 800

**Date:** 2026-12-02. **Commit:** `0fc8d39b8ce5d4e3418fd680d5b1fee619e81937`.

**Change:** Improved getting events for other unis

## Update 799

**Date:** 2026-12-02. **Commit:** `fe2053fa635a5a9eafadf123ab0680d82009a18a`.

**Change:** Updated possible unis for the doc

## Update 798

**Date:** 2026-12-02. **Commit:** `243427b9cfe9ba31a2eeb40518fc8b14fb8e7b3d`.

**Change:** Updated university events picker for more unis

## Update 797

**Date:** 2026-12-02. **Commit:** `716c3456ef87d968c8f8d5b11a09a8943f26134d`.

**Change:** Researched a list of possible unis for future

## Update 796

**Date:** 2026-12-02. **Commit:** `3c553369e6c49aa5161d65bbd6bf08402993e6a8`.

**Change:** Restored stronger styling for different types

## Update 795

**Date:** 2026-12-02. **Commit:** `79d58df0d786b7fa1cbf02d93a84b66125164b77`.

**Change:** Fixed the random sizing bug in slides restyler

## Update 794

**Date:** 2026-12-02. **Commit:** `ac813d3ee166ea73ace6b991b46dd9edb3cc0aeb`.

**Change:** Added a study checklist on the study page

## Update 793

**Date:** 2026-12-02. **Commit:** `ded1390fc8a5e521fa57a02b35d0b5265b2b59fc`.

**Change:** Added an easy rename toggle by clicking title

## Update 792

**Date:** 2026-12-02. **Commit:** `4541f7ebf67f67814fb4dae6f3186c417144247f`.

**Change:** Fixed the see what has changed flash

## Update 791

**Date:** 2026-12-02. **Commit:** `3d85b26c8bbdd1620e0766ed29b42a0afcfbfa00`.

**Change:** Optimized PDF loading from library

## Update 790

**Date:** 2026-12-02. **Commit:** `bb8c4f6c4e33b132373fd34c7ed7c789c269d2e5`.

**Change:** Improved document load times further

## Update 789

**Date:** 2026-12-02. **Commit:** `93d0f6c958aff8f3ae8cb3d817ace812c34aa95c`.

**Change:** Improved document load times for editor

## Update 788

**Date:** 2026-12-02. **Commit:** `7e1cbf759fef276cbaa8bd60d35c497b66b41e3f`.

**Change:** Added option to either copy or move into a new doc

## Update 787

**Date:** 2026-12-02. **Commit:** `41c597d598de952f7d3670e6989a98be5e8989ab`.

**Change:** Added pagination for all necessary

## Update 786

**Date:** 2026-12-02. **Commit:** `c01d650df97a3f48fd740b8e9a09a339821b468c`.

**Change:** Implemented a separate pages feature

## Update 785

**Date:** 2026-12-02. **Commit:** `5709d1a574f8eaaf7e726b1ece0669ac52fc30a5`.

**Change:** Fixing error in server.js for waiting for db

## Update 784

**Date:** 2026-12-02. **Commit:** `5019cea8f6eb39a9630204896b43cd1d37dee8a4`.

**Change:** Fixed the issue with PDF upload button

## Update 783

**Date:** 2026-12-01. **Commit:** `f91527d4af36029ebfb0196a5ae8b933444d3049`.

**Change:** Fixed overstringent AI harm recalls

## Update 782

**Date:** 2026-12-01. **Commit:** `2f6fa7c464135a325e26bd3aad2cc5e1ca229142`.

**Change:** Fixed minor bug with the ask assistant button

## Update 781

**Date:** 2026-12-01. **Commit:** `fc966bd261fd08e2078b4fa1076d39351c3b6bb4`.

**Change:** Tried to improve lag when loading pages

## Update 780

**Date:** 2026-12-01. **Commit:** `93587cc471f40d4902d431d38277902f504bc3fd`.

**Change:** Completed all suggestions from security audit

## Update 779

**Date:** 2026-12-01. **Commit:** `d90cafadd0a17c0885c7e5bc1ac54f4eaf96a22e`.

**Change:** Harden audit 16 outbound provider requests and response limits

## Update 778

**Date:** 2026-12-01. **Commit:** `7451583fcc36486c3a2e1ee8baa7b412d8a8c5a2`.

**Change:** Harden audit 22 require explicit opt-in to sensitive AI scopes

## Update 777

**Date:** 2026-12-01. **Commit:** `3d5e1883762aa753698720cfe3da21fec1a5f870`.

**Change:** Harden audit 21 coordinate workspace reset and writes across replicas

## Update 776

**Date:** 2026-12-01. **Commit:** `9702097821e1e0edfa17b8c900f92326cf1a8d76`.

**Change:** Harden audit 20 align document collaboration with account policy

## Update 775

**Date:** 2026-12-01. **Commit:** `e8fa42b1a149969500f0698d1168817edcdcce80`.

**Change:** Harden audit 19 expire and paginate public task-folder links

## Update 774

**Date:** 2026-12-01. **Commit:** `c79cc3aab1fa060cfc7c5f8ffa032b22d44dfad6`.

**Change:** Harden audit 18 redact inaccessible shared-file activity

## Update 773

**Date:** 2026-12-01. **Commit:** `737a266e6720f204dc120dd382f127c8de033b2f`.

**Change:** Harden audit 17 OneNote rendering and Word XML parsing

## Update 772

**Date:** 2026-12-01. **Commit:** `2933fb9782f19b2dd6443cf99d0ef1f27a3138b3`.

**Change:** Improved positioning of the main search bar

## Update 771

**Date:** 2026-12-01. **Commit:** `e2cfaebe961871f64b89ae22322ea2b2c3477299`.

**Change:** Added a large search bar to home screen

## Update 770

**Date:** 2026-11-30. **Commit:** `d3b9b5793883c75b4bb45606339e9b1a5bfd9926`.

**Change:** Ran a comprehensive bug fixing test and fixed

## Update 769

**Date:** 2026-11-30. **Commit:** `b6025fdef34ac82b6cb013a87a5121b00e11181f`.

**Change:** Updated handbook to be more exhaustive

## Update 768

**Date:** 2026-11-30. **Commit:** `499469699beefe9c73f018a1d1b45bfea893d597`.

**Change:** Added more features to the lookup and tutorial

## Update 767

**Date:** 2026-11-30. **Commit:** `a55d97669569745c3074f494112f2cfbb024f3cd`.

**Change:** Removed manual approval for accounts

## Update 766

**Date:** 2026-11-30. **Commit:** `95877c06c4a66b13c914a50ae95d01862a6ef58e`.

**Change:** Implemented tappable math keys for functions

## Update 765

**Date:** 2026-11-30. **Commit:** `a7f1fa01af2feb8082b2d82afd58b4c2f27c460f`.

**Change:** Confirmed that fullscreen does not interfere

## Update 764

**Date:** 2026-11-30. **Commit:** `fa28be9624b7f1f74f1a0c486ee2fe6e817e3d9e`.

**Change:** Made sure that the side panels do not interfere

## Update 763

**Date:** 2026-11-30. **Commit:** `dff084343079ee68da9580e54778b1595fd2b6ad`.

**Change:** Made the default toolbar one line for pdf editor

## Update 762

**Date:** 2026-11-30. **Commit:** `d75981886d233e94ca1f5e3c56bbf430cbaf12b7`.

**Change:** Implemented the NFL for calendar updates

## Update 761

**Date:** 2026-11-30. **Commit:** `fb2ca6e77a3d494b75689bcdcbf2a7e3e3f95627`.

**Change:** Added more ideas for sports to add

## Update 760

**Date:** 2026-11-30. **Commit:** `3eeb9570fffd8787f0c2b1a0255867621dce8376`.

**Change:** Added NBA alongside F1 for sports seasons

## Update 759

**Date:** 2026-11-30. **Commit:** `f52efbf649f8daf804b7c328c6304d1961da2753`.

**Change:** Complete redesigm of personalization button

## Update 758

**Date:** 2026-11-30. **Commit:** `756b074875f2e46727e992adcf61f587adb755af`.

**Change:** Increased the size of the preview for customs

## Update 757

**Date:** 2026-11-30. **Commit:** `1737482942b8c2d81faed482de4fbf2e9b9e9fec`.

**Change:** Added a toggle for slide numbers and for headings

## Update 756

**Date:** 2026-11-30. **Commit:** `845c082e01152b2800266ae8f4b3ff14de84e29a`.

**Change:** Added a get slides transcript feature

## Update 755

**Date:** 2026-11-30. **Commit:** `8bc85c43dad61d831031315b4fd7ab4f628d3010`.

**Change:** Implemented a customize for AI feature

## Update 754

**Date:** 2026-11-30. **Commit:** `9b1ae2a9afd2c871e162c3df346a2b93bee565a0`.

**Change:** Added a fallback for MongoDB startup

## Update 753

**Date:** 2026-11-30. **Commit:** `bc23f2dd8fdcc1aebf70986df984af7685c2e4f2`.

**Change:** Implemented free zoom instead of lock

## Update 752

**Date:** 2026-11-30. **Commit:** `e931daecdc1142f29edadb08c827fccffbbb49ba`.

**Change:** Fixed error which caused random undos

## Update 751

**Date:** 2026-11-30. **Commit:** `38aa892dcfbad627e74dae23498d1a7f0db66ed6`.

**Change:** Fixed error which prevented pdf loading

## Update 750

**Date:** 2026-11-30. **Commit:** `42bb96124c58d6ee7ba66f4a9cb2a2f6a7c6fc7e`.

**Change:** Fixing issue with loading pdfs

## Update 749

**Date:** 2026-11-29. **Commit:** `c126d34bed6de73cfb2a2c2ba9b0c42dbaaf23c6`.

**Change:** Reworked slide restyler so each slide is worked

## Update 748

**Date:** 2026-11-29. **Commit:** `56a93a651ac9182eb9b33356287a910c68e1c6d7`.

**Change:** Improved style restyler to be more filling

## Update 747

**Date:** 2026-11-29. **Commit:** `9b00e9caa25ebca6bc1c68e2eb164ce7729b559b`.

**Change:** Added more exciting options for theme

## Update 746

**Date:** 2026-11-29. **Commit:** `81e0a32a93ef95ab717933e72ab36028394bab45`.

**Change:** Improved the slide restyler to properly format

## Update 745

**Date:** 2026-11-29. **Commit:** `df495f9dad79c28521562bd57afee48046d770eb`.

**Change:** Improved the connection of real themes

## Update 744

**Date:** 2026-11-29. **Commit:** `4eeb79438ec08d3a7cf5f43bdeae0ef6e5d01a13`.

**Change:** Added a single make it creative button

## Update 743

**Date:** 2026-11-29. **Commit:** `5b0079e8096cf1c946d584ea0dcefd4f088b66bd`.

**Change:** Improved the level of customization

## Update 742

**Date:** 2026-11-29. **Commit:** `fe121145fd30a8dc49c018a2b2b9c40fc322ca65`.

**Change:** Added a proper preview for restyling presentations

## Update 741

**Date:** 2026-11-29. **Commit:** `755cf73852638653a223e7983c9eb639069cb502`.

**Change:** Fixing the format for the downloads of the pptx

## Update 740

**Date:** 2026-11-29. **Commit:** `c8d0cb790a6b4cc04ab47b8ad4edd27402c4ccc3`.

**Change:** Developing a slide restyler for an assignment

## Update 739

**Date:** 2026-11-29. **Commit:** `15f314735c08beb35972cde01509df3bba8578fa`.

**Change:** Finished first 15 audits from security logs

## Update 738

**Date:** 2026-11-29. **Commit:** `29ad0855ead6bac3a406764d6e1910992e5a630e`.

**Change:** Harden audit 16 public network destination checks and DNS deadlines

## Update 737

**Date:** 2026-11-29. **Commit:** `d2eef174bef170f70a8bc44c356da68722d84dc5`.

**Change:** Fix audit 15 redact server errors and correlate request failures

## Update 736

**Date:** 2026-11-29. **Commit:** `5709bfa27c3a9d2f898b520aceac4275cc073b77`.

**Change:** Harden audit 14 administrator account controls

## Update 735

**Date:** 2026-11-29. **Commit:** `eb764ee29935c9ae7b4b18e3e3169ce343814d57`.

**Change:** Fix audit 13 constrain every OneNote subprocess and archive entry

## Update 734

**Date:** 2026-11-29. **Commit:** `dff13521db17c390cb2fc36d2005853d3e286c2a`.

**Change:** Fix audit 12 require review and expiry for public editing

## Update 733

**Date:** 2026-11-29. **Commit:** `9e09a52c569fa331c5b9a697a7b8cecd9e5f81a8`.

**Change:** Fix audit 11 encrypt and purge offline workspace data

## Update 732

**Date:** 2026-11-29. **Commit:** `ebc720b7fd89521495bcf14cc3b111e45a2623c9`.

**Change:** Fix audit 10 fail closed when policy acceptance is unknown

## Update 731

**Date:** 2026-11-29. **Commit:** `ff590d6bd48cb73b295805d59539694cf4cf8e79`.

**Change:** Fix audit 09 separate encryption keys for AI and sharing

## Update 730

**Date:** 2026-11-29. **Commit:** `63b1b208bd5a3e9937e71c5220a74c5095afa1a5`.

**Change:** Fix audit 08 isolate and pin desktop browsing

## Update 729

**Date:** 2026-11-29. **Commit:** `e6e7f378397a69eccfc2df9cf2552a1c2fa9e1ef`.

**Change:** Fix audit 07 centralized response protection

## Update 728

**Date:** 2026-11-29. **Commit:** `166e367ca61813f79a70008d4da13a29ed01d3b3`.

**Change:** Fix audit 06 npm dependency advisories

## Update 727

**Date:** 2026-11-29. **Commit:** `65a53f41398e698c4fa3ded5785a5d64d454ab7d`.

**Change:** Centralized AI safety checks across chat

## Update 726

**Date:** 2026-11-29. **Commit:** `82539ee1bee9cb03c1b60797b178c44bc1ffcc86`.

**Change:** Implemented rate limits for sign in and api routes

## Update 725

**Date:** 2026-11-29. **Commit:** `6e4553762d26ff43c53106fe304d13cf69daa382`.

**Change:** Canvas tokens are now stored with an encryption

## Update 724

**Date:** 2026-11-29. **Commit:** `b176d81449050f532d4449ce7741eb018255b7e1`.

**Change:** Improved security with better session security

## Update 723

**Date:** 2026-11-29. **Commit:** `f71aecb4b6a45b40984117232c996e28037812ea`.

**Change:** Fixed error for saving error of customization

## Update 722

**Date:** 2026-11-29. **Commit:** `1335333f9b8202852636a50ecdf611e7838bfa28`.

**Change:** Fixed PDF vulnerability

## Update 721

**Date:** 2026-11-29. **Commit:** `373ef3de3373ff64e7a9abfeb1e8bf22e3d60506`.

**Change:** Patching exposed template loader

## Update 720

**Date:** 2026-11-28. **Commit:** `1ee4070b88d8f6aafe77ecdde8241754e5c8cbfd`.

**Change:** Expanded the depth of security audit

## Update 719

**Date:** 2026-11-28. **Commit:** `a7b638bf40e8d6ad1bbb4491129ec130f2652fef`.

**Change:** First iteration of a security check

## Update 718

**Date:** 2026-11-28. **Commit:** `88d07704a8f6d2cece24df531423babafafec549`.

**Change:** Fixed Vite error for prior update

## Update 717

**Date:** 2026-11-28. **Commit:** `d2dc0b18d74af80a9071719c2723c1eba330bba1`.

**Change:** Added a proper personalization update for platform

## Update 716

**Date:** 2026-11-28. **Commit:** `c522ad84996b356f261e90d442b4a0c9bb3bdba5`.

**Change:** Updated notes with close to final iteration

## Update 715

**Date:** 2026-11-28. **Commit:** `d976ea55d8e64a295c763498c3ba9f722136820e`.

**Change:** Calendar appointments can now have notes or desc

## Update 714

**Date:** 2026-11-28. **Commit:** `c87b3b6d82b276b80ee91f6eabff24cbddfb93a2`.

**Change:** Added AI practice for proper question bank

## Update 713

**Date:** 2026-11-28. **Commit:** `4c6924b0b4a414eafcc817353632584671a90aa1`.

**Change:** Proper implementation of simplify with AI

## Update 712

**Date:** 2026-11-28. **Commit:** `c9de1aca59f92828d08fdaf6b2ca7c8de4b15494`.

**Change:** First iteration of upload and analyze

## Update 711

**Date:** 2026-11-28. **Commit:** `75dbbb550369e243fba2ef9221a6a1f7de6011e6`.

**Change:** Implemented all feature ideas

## Update 710

**Date:** 2026-11-28. **Commit:** `c18062d6810c895fc1acfe562ed7669a01e3ea30`.

**Change:** Added add source for questions

## Update 709

**Date:** 2026-11-28. **Commit:** `232248c0b376ab2c08015ab7c496088c0b5c2064`.

**Change:** Added a review queue for question bank

## Update 708

**Date:** 2026-11-28. **Commit:** `5f59c7ee42e85e444308b84e459ecfcb88d8b899`.

**Change:** Implemented reusable search filters

## Update 707

**Date:** 2026-11-28. **Commit:** `26704a5a83525373c5a9ddae182a399c17c68522`.

**Change:** Implemented multiple workspace profiles

## Update 706

**Date:** 2026-11-28. **Commit:** `dfd974974a434fb2d3912522625d7334d775305c`.

**Change:** Allow user to compare event updates

## Update 705

**Date:** 2026-11-28. **Commit:** `1d717969c62b9e2ace69aa1fd80d6a7db9473c0f`.

**Change:** Added audience links for each group

## Update 704

**Date:** 2026-11-28. **Commit:** `b57107423203c714272324cad69b5af876a5dd34`.

**Change:** Implemented checkpoints in the PDF editor

## Update 703

**Date:** 2026-11-28. **Commit:** `171013b660bf2d87e44bb1bf10b31e27a2681e9c`.

**Change:** Implemented board presentation steps

## Update 702

**Date:** 2026-11-28. **Commit:** `bb092ecd82e8c58a71c3dbbd1fa6e5c2275f5893`.

**Change:** Added ability to create task from detective wall

## Update 701

**Date:** 2026-11-28. **Commit:** `b9e84eb72bfd42d865bb24fa454e48fe5ab86bf8`.

**Change:** Implemented annotation kits for favorite tools

## Update 700

**Date:** 2026-11-28. **Commit:** `975923104dc835522bca228a2f8d83a542d1079b`.

**Change:** Added history for comparing revisions for docs

## Update 699

**Date:** 2026-11-28. **Commit:** `ab60d01bdb4198a937cd4fbac73859313bb8804b`.

**Change:** Added manage stages to have up to 12 columns

## Update 698

**Date:** 2026-11-28. **Commit:** `194521ec6eec6f648f2e54bfff2a8cca3daf53d6`.

**Change:** Added a shared file activity inbox

## Update 697

**Date:** 2026-11-28. **Commit:** `48fc64ada3cda391cbe62a088838bc2eeebbbe29`.

**Change:** Implemented a handoff feature for documents

## Update 696

**Date:** 2026-11-28. **Commit:** `574c40d54a1839c8d44b1c978763376dba3b6ac6`.

**Change:** Bookmarks and folders now sync to profile

## Update 695

**Date:** 2026-11-28. **Commit:** `ab1e5a1cf5f04c51fb5fd1e2ceb7db15f0042431`.

**Change:** Created an AI list of features

## Update 694

**Date:** 2026-11-28. **Commit:** `024806b85233e5f76a2246afac2c33bff15e7a72`.

**Change:** Added messages when inviting someone to a doc

## Update 693

**Date:** 2026-11-28. **Commit:** `a8d675a748f1642547cb3791f1a1fe907030ce2f`.

**Change:** Added messages to invite by link

## Update 692

**Date:** 2026-11-28. **Commit:** `ff279d51d1711823ce65434d4f5fd502c75457b6`.

**Change:** Implemented a message feature for friend requests

## Update 691

**Date:** 2026-11-28. **Commit:** `f34a21e2adc0e3dffbe5c6b1ad24aedba1c311ca`.

**Change:** Added a create link for friendship system

## Update 690

**Date:** 2026-11-28. **Commit:** `b9c57d64649f755f4d1ac818ee9901f07bf10361`.

**Change:** Added an add by username feature instead of email

## Update 689

**Date:** 2026-11-28. **Commit:** `99845af2726239dbde30e6c35f2f3c9e072be0ec`.

**Change:** Updated the nav bar to be better UI designed

## Update 688

**Date:** 2026-11-28. **Commit:** `405049f48af4a2ad59ff207eee08d620bfc560d8`.

**Change:** Updated customization for nav menus

## Update 687

**Date:** 2026-11-28. **Commit:** `ce7deb44b4d0b87c1105c203b899f14025407ade`.

**Change:** Added a welcome banner which shows tutorial

## Update 686

**Date:** 2026-11-28. **Commit:** `fbb6d8c08eafaa8476cdb572e0761e04b14222f8`.

**Change:** Added ability to rename the folders for tasks

## Update 685

**Date:** 2026-11-27. **Commit:** `e63bf6e9386ea9669ad8a585ff7c1bb8bbf35ee0`.

**Change:** Fixing React bug where tutorial stays

## Update 684

**Date:** 2026-11-27. **Commit:** `ae68b6971da73acb7cc0f4b004429c6599642c54`.

**Change:** Updated normal setting for open in new tab header

## Update 683

**Date:** 2026-11-27. **Commit:** `dee001a5a4c7475d0b5267d706f1f943cbffa10c`.

**Change:** Added open in new tab button outside of nav bar

## Update 682

**Date:** 2026-11-27. **Commit:** `4302c6dcac09367ec41c0cfc444be5a990f53d8b`.

**Change:** Added a toggle for open in new tab buttons

## Update 681

**Date:** 2026-11-27. **Commit:** `9782a51eb5e576519da0da5e35cb4fde445d60d4`.

**Change:** Updated workspace to include new sections

## Update 680

**Date:** 2026-11-27. **Commit:** `4f92089dc36531de7509fc9e8d43d4708bb1bea4`.

**Change:** Fixed placement of all sections

## Update 679

**Date:** 2026-11-27. **Commit:** `12d36e790013549be36ddc5eb47d436bedd37013`.

**Change:** Implemented second phase of bookmark folders

## Update 678

**Date:** 2026-11-27. **Commit:** `6dc59f9452d390719a82f1885bcfa9e915a6582c`.

**Change:** Added bookmark folders

## Update 677

**Date:** 2026-11-27. **Commit:** `437d9bb2ba7099e8fefed0e2859364e2a27f8836`.

**Change:** Added ability to turn off sections of the platform

## Update 676

**Date:** 2026-11-27. **Commit:** `b83322691b47e37437f669f30e9cd1c01bf98d80`.

**Change:** Added ability for the user to share calendar event

## Update 675

**Date:** 2026-11-27. **Commit:** `f55e9b83cbd8b13713e1da5d16c4ac7377fea014`.

**Change:** Updated bookmarks section to have suggested links

## Update 674

**Date:** 2026-11-27. **Commit:** `86aee7c8abfdf3fc5555752ffb797192d8e38a46`.

**Change:** Added a separate bookmarks section

## Update 673

**Date:** 2026-11-27. **Commit:** `f3dc4aebd1f2042bd10fc82c032b00ed734658cd`.

**Change:** Tutorial now stays in tutorial page properly

## Update 672

**Date:** 2026-11-27. **Commit:** `33732f764a4135ab6288e92ede94a8367809dec4`.

**Change:** Sorted events features for notes

## Update 671

**Date:** 2026-11-27. **Commit:** `96b425b1973551aa8be20d1cf6d46eb2eba0e641`.

**Change:** Implemented assignment time estimates

## Update 670

**Date:** 2026-11-27. **Commit:** `d79984b705d658cdaa5fe3a11dd62884bc1de86c`.

**Change:** Updated tutorial to be more in depth

## Update 669

**Date:** 2026-11-26. **Commit:** `22a6a01e8b6d2b2a9e05f785125ada7cc8d191e4`.

**Change:** Added a shared safety clause for every AI prompt

## Update 668

**Date:** 2026-11-26. **Commit:** `d55eeb878e5079f1df92afa80291b506776c2fee`.

**Change:** Updating ideas with completed ideas

## Update 667

**Date:** 2026-11-26. **Commit:** `eff577e426b0479a59322a02ff24ea5fd33407e9`.

**Change:** Added tab icon color to the tools menu with button

## Update 666

**Date:** 2026-11-26. **Commit:** `9fdd0621f5f8282db2cc4b242c9d59e4654e8c5d`.

**Change:** Implemented a hidden feature to change the color

## Update 665

**Date:** 2026-11-26. **Commit:** `06e99b7ba9306a2fdb82660b41ffdb507ac88329`.

**Change:** Added a setting to turn off descriptive favicon

## Update 664

**Date:** 2026-11-26. **Commit:** `35426c36ab1155473f07011e074d08ad291439d1`.

**Change:** Every page now has a fitting favicon

## Update 663

**Date:** 2026-11-26. **Commit:** `ad4a7b9ce61252292720b7452ce64777d8f3d45c`.

**Change:** Added the option to do research for cold emails

## Update 662

**Date:** 2026-11-26. **Commit:** `57ee60b3aca501db1ebc2dbd9367c6c8e5900a43`.

**Change:** Separated original and famous mysteries

## Update 661

**Date:** 2026-11-26. **Commit:** `5b1756f517c267742b75d1df33fd9a764c057212`.

**Change:** Updated ideas and got rid of implemented ideas

## Update 660

**Date:** 2026-11-26. **Commit:** `05d2e4d8293b7b6d5814122ab1f2c122c87db4fc`.

**Change:** Added more iconic detective cases to app

## Update 659

**Date:** 2026-11-26. **Commit:** `4b70f572f3bd02e779718eae402bddba10ff8bba`.

**Change:** Added four more original detective wall mysteries

## Update 658

**Date:** 2026-11-26. **Commit:** `0f00160a3216ca3da14bdce92c7c7d4cbae20f57`.

**Change:** Added shareable task folders for platform

## Update 657

**Date:** 2026-11-26. **Commit:** `7a60656f684e71e71203dd8fef68cb1618b3721c`.

**Change:** Added a friends feature for the main platform

## Update 656

**Date:** 2026-11-26. **Commit:** `d27c07d072e61c8a8a7f058efff12c9ac468d469`.

**Change:** Added recent recipients for sharing docs

## Update 655

**Date:** 2026-11-26. **Commit:** `7309ff13245fa875564774389545429fd0c16abc`.

**Change:** Removed implemented idea from before

## Update 654

**Date:** 2026-11-25. **Commit:** `fc439fdb3728ad71242408a89c20007e334eb737`.

**Change:** Implemented a lock fullscreen for detective wall

## Update 653

**Date:** 2026-11-25. **Commit:** `618df8582bdea0643ce582497c0518c29ad025c7`.

**Change:** Implemented resize handles for board

## Update 652

**Date:** 2026-11-25. **Commit:** `13ba6a938b5f9b8640e50971ada2716d3ed0f105`.

**Change:** Added proper flexibillty for color for board

## Update 651

**Date:** 2026-11-25. **Commit:** `58bb7ff2735420b044243fbf861901f3f11c08ac`.

**Change:** Added proper credits for fictional scenario

## Update 650

**Date:** 2026-11-25. **Commit:** `8144d3f49dff34b6be39a48837a424238cb715d8`.

**Change:** Updated ToS for fictional scenarios

## Update 649

**Date:** 2026-11-25. **Commit:** `b2876362b5f10774fe86d54af6f054932f5ef217`.

**Change:** Added a wood frame for detective wall

## Update 648

**Date:** 2026-11-25. **Commit:** `f25fe650359945646f3aeb0c02ada3aed1a37753`.

**Change:** Added a full screen button under tools

## Update 647

**Date:** 2026-11-25. **Commit:** `0344562c80f6fee38ab853b392c1ef0d24ce6dd5`.

**Change:** Implemented a fullscreen toggle for platform

## Update 646

**Date:** 2026-11-25. **Commit:** `78b79bbd18479de0ccdaefb28d14595f9849eddf`.

**Change:** Completed entire idea paragraph

## Update 645

**Date:** 2026-11-25. **Commit:** `0e89135fbfbbd675b6139426eb2e42e481118d96`.

**Change:** Added ability to change the appearance of wall

## Update 644

**Date:** 2026-11-25. **Commit:** `720ef6ecb9dffaa89edc53635ec3c4c0e55c78a6`.

**Change:** Updated customizability for board background

## Update 643

**Date:** 2026-11-25. **Commit:** `d041efc8af4f3907e1e526be1788123b758b086d`.

**Change:** Added a complexity picker for detective wall

## Update 642

**Date:** 2026-11-25. **Commit:** `3e1c13867f40b535b1d1b325b878bf278ca6963b`.

**Change:** Minor tweak to UI for creating tasks

## Update 641

**Date:** 2026-11-25. **Commit:** `7094af45bd74884043b1903ae4d22c06a9824e34`.

**Change:** Updated so fake wall extend properly

## Update 640

**Date:** 2026-11-24. **Commit:** `02e399b39be4e2191fbcb7ee1c98e0eb200ee976`.

**Change:** Added mover handles for objects

## Update 639

**Date:** 2026-11-24. **Commit:** `27c95006632111ac1a054d50ae1ea23972b7bcb8`.

**Change:** Added a pivot slider for whiteboards and editors

## Update 638

**Date:** 2026-11-24. **Commit:** `cdb080d3a6066a420851797d454b6256563013e0`.

**Change:** Added handwritten sticky notes to pdf editor

## Update 637

**Date:** 2026-11-24. **Commit:** `6ad0000559012cf0820b7df985566f512cc36320`.

**Change:** Added ability to have handwritten sticky notes

## Update 636

**Date:** 2026-11-24. **Commit:** `406bc54caf5de685aef5464dfc4855b65474990a`.

**Change:** Updated so one finger scroll was the standard

## Update 635

**Date:** 2026-11-24. **Commit:** `2927934478e28b62d825fefbf9affe943933bc31`.

**Change:** Added a one finger draw or scroll toggle for users

## Update 634

**Date:** 2026-11-24. **Commit:** `6c82f6469b969c6a8bfd6a6b6fd4378d6321b0de`.

**Change:** Fixed performance issues for pdf editor

## Update 633

**Date:** 2026-11-24. **Commit:** `bc4f46d9822f942de2d051027d81cb9c7517a159`.

**Change:** Added a trig reference for special triangles

## Update 632

**Date:** 2026-11-24. **Commit:** `c45b3143dcb77091056065eb5ec8ed832d5e480c`.

**Change:** Added the ability to insert the unit circle

## Update 631

**Date:** 2026-11-24. **Commit:** `3bafda36f2cbdb185519646d14f9dd275e9f6fed`.

**Change:** Added a quick actions menu with N for new task

## Update 630

**Date:** 2026-11-24. **Commit:** `e547a3a677b7d3c4aec73ef03682420f35bcebe8`.

**Change:** Added a keybind for creating a calendar event

## Update 629

**Date:** 2026-11-24. **Commit:** `3b5ff0cdb4cbd78234dca7dc145b475da71f214e`.

**Change:** Fixed text size increases to increase text size

## Update 628

**Date:** 2026-11-24. **Commit:** `318740e7fa4ba88624ba71ac2b08e503716bd47d`.

**Change:** Fixed lag while zooming for detective wall

## Update 627

**Date:** 2026-11-24. **Commit:** `f9a06c099a36ba3f59ee7b87663e1b23e85d651f`.

**Change:** Updated ideas with more useful ideas

## Update 626

**Date:** 2026-11-23. **Commit:** `b7540f1b2b048c780e776b8ffdb33c1a0223d08a`.

**Change:** Added more ideas for detective board in future

## Update 625

**Date:** 2026-11-23. **Commit:** `6df916b0ccb23753304849de76d642af7032e5ad`.

**Change:** Removed Ask Assistant button for zen mode

## Update 624

**Date:** 2026-11-23. **Commit:** `df3e555879b738d978b60a4477276345c6d168db`.

**Change:** Created a zen mode for detective wall

## Update 623

**Date:** 2026-11-23. **Commit:** `2d80570fa85d4e49870682a1d6cf7ed33245dd3b`.

**Change:** Added pack closer and spread apart buttons

## Update 622

**Date:** 2026-11-23. **Commit:** `79e55d1309088ad874a947a6f3f7011cdd2b8d2e`.

**Change:** Enlarging can now allow for natural spacing

## Update 621

**Date:** 2026-11-23. **Commit:** `7ee069e01135a9fb347296a6f93519bcefd521f3`.

**Change:** Added a proper fullscreen for the detective wall

## Update 620

**Date:** 2026-11-23. **Commit:** `732a3335130ad7c84177da4333224cba425e5ddc`.

**Change:** Text changes can affect notes diagonally

## Update 619

**Date:** 2026-11-23. **Commit:** `f1b4dadea83b13226e13d728d96e05b44c5fd34a`.

**Change:** Updated sizing limits for text in detective

## Update 618

**Date:** 2026-11-23. **Commit:** `0330bc2cda1edb28708327c405b913a742565c47`.

**Change:** Improved sizing for notes and images

## Update 617

**Date:** 2026-11-23. **Commit:** `500ff28bf906de4c4634d77114567cbb0d14c9cb`.

**Change:** Added fictional famous scenarios to detective

## Update 616

**Date:** 2026-11-23. **Commit:** `078aa0b360fa17c3d6a0012375b11b2326db4a79`.

**Change:** Fake generated clusters are more intricate

## Update 615

**Date:** 2026-11-23. **Commit:** `3b82de0f70808544683000d7e53ed850d84d9d62`.

**Change:** Added a keybind to make a fully fictional case

## Update 614

**Date:** 2026-11-23. **Commit:** `3a3ba8df25cc9cdf55026fb6ae5e1e410b524e43`.

**Change:** Updated handles for resizing for detective wall

## Update 613

**Date:** 2026-11-23. **Commit:** `a13e6a859d7b651f37d5493e729f7e31463c3b93`.

**Change:** Added a drag for rectangle around notes feature

## Update 612

**Date:** 2026-11-23. **Commit:** `e6d1b82b98436e86a37db7f997ffe1f1ba14b572`.

**Change:** Notes and image captions now expand vertically

## Update 611

**Date:** 2026-11-23. **Commit:** `c97fc7d8ab4bbc56e4620051c47438c14e829fc4`.

**Change:** Fixed the error with Vite and the detective board

## Update 610

**Date:** 2026-11-23. **Commit:** `4d95a655287ac2a7a5e8730e8bcdf73ad2a48467`.

**Change:** Panning is the standard for detective board

## Update 609

**Date:** 2026-11-23. **Commit:** `cb9028c38319a60eff8eba8b9b4b84725f5e895b`.

**Change:** Updated mouse to be dragging for empty board

## Update 608

**Date:** 2026-11-23. **Commit:** `b7c6977c78b4685d01b06f49b4eb24ad8be866ff`.

**Change:** Updated so zooms are scroll and sliders are height

## Update 607

**Date:** 2026-11-22. **Commit:** `853cd96a8566564467fafc93814f2603d2859ab4`.

**Change:** Improved zoom controls for detective board

## Update 606

**Date:** 2026-11-22. **Commit:** `e7d2887fca29df3e4c1ca866bda6b13928f31c45`.

**Change:** Updated string to be more intuitive and usable

## Update 605

**Date:** 2026-11-22. **Commit:** `3fdcfab1afecfd7e1c36b4abcbcc9cbc040a38e6`.

**Change:** Added thickness sliders for string

## Update 604

**Date:** 2026-11-22. **Commit:** `a6f71a6028208d1e6a92030204e0d926ca9509e6`.

**Change:** Doubled string thickness for detective wall

## Update 603

**Date:** 2026-11-22. **Commit:** `ed0c36099765e34675ad8c7cc21e0e2d6cdf7d8a`.

**Change:** Fixed issue with detective walls

## Update 602

**Date:** 2026-11-22. **Commit:** `fce375e2dcbfc33281610639ae7ff1a080ec0703`.

**Change:** Added a detective wall feature

## Update 601

**Date:** 2026-11-22. **Commit:** `7783e27c6150a2d7333312cf055ea22261205d3e`.

**Change:** Fixed whiteboard thumbnails

## Update 600

**Date:** 2026-11-22. **Commit:** `e283992d20d7f3ae314b17dddf552086d718f285`.

**Change:** Added an extend whiteboard feature

## Update 599

**Date:** 2026-11-22. **Commit:** `6e6df0de2839b8ef227fb63aa74d7111e3f3dba6`.

**Change:** Developed a team whiteboards feature

## Update 598

**Date:** 2026-11-22. **Commit:** `61d29699261313bd6b533c107f26425acd54449c`.

**Change:** Implemented a copied from note for docs

## Update 597

**Date:** 2026-11-22. **Commit:** `4b12e72b56b9b23e1eb711454e5355d926b7b003`.

**Change:** Added settings to choose to remove banner

## Update 596

**Date:** 2026-11-22. **Commit:** `57e91ba9afbd6e22736fb5801e541b59a8005ce0`.

**Change:** Added a setup banner at the top with setup tips

## Update 595

**Date:** 2026-11-22. **Commit:** `ad5d5bffd535b9da58ca9bc4c6d916ac0e2136ae`.

**Change:** Updating ideas for the future

## Update 594

**Date:** 2026-11-22. **Commit:** `29c979669e92b3e86899ce78958bd552d4c01237`.

**Change:** Added a hide when only user option

## Update 593

**Date:** 2026-11-21. **Commit:** `bdf9c0196c04100f64a7b1ee79a8a05852318167`.

**Change:** Removed the floating editor layout button

## Update 592

**Date:** 2026-11-21. **Commit:** `51d797d50eab713b1363af1cd513c48de1c01d66`.

**Change:** Added a proper zen mode to get rid of everything

## Update 591

**Date:** 2026-11-21. **Commit:** `22867a0067976c26ab8b98240f1c77d778fc9e24`.

**Change:** Updated editor layout to have various hidden

## Update 590

**Date:** 2026-11-21. **Commit:** `c4fd6529678241ca7061d68afde6ca32ecec1f62`.

**Change:** ADded ability to download with and without annots

## Update 589

**Date:** 2026-11-21. **Commit:** `d371c80b706a0cad6b9926d0c2fa4ff6b4f75f28`.

**Change:** Added an expiry date to links for sharing

## Update 588

**Date:** 2026-11-21. **Commit:** `2d0569a74de9239773bea03b6f993cccb7376ee2`.

**Change:** Sharing links nmnow does not expire

## Update 587

**Date:** 2026-11-21. **Commit:** `ff92743c120c8f772dd6ba7b70aa52037210d2be`.

**Change:** Added a shared with me doc option

## Update 586

**Date:** 2026-11-21. **Commit:** `1b71d5d636f28591a8c6fbd168f56bfb1e1568bb`.

**Change:** Fixed location of the what changed button

## Update 585

**Date:** 2026-11-21. **Commit:** `e067e10b3734960521c787ccfeb0759e259d9756`.

**Change:** Added more descriptive edit history

## Update 584

**Date:** 2026-11-21. **Commit:** `21065d631aba621b79c346bfc4c45874a321f8ea`.

**Change:** Implemented edit history for docs

## Update 583

**Date:** 2026-11-21. **Commit:** `0e42237f4d29b6bcd7b34919bf7fd5963f887db6`.

**Change:** Updated ideas with more ideas for the future

## Update 582

**Date:** 2026-11-21. **Commit:** `9c7d84b1310046f1b1be5807c8a5c52334d63d78`.

**Change:** Added a you do not have access widget

## Update 581

**Date:** 2026-11-21. **Commit:** `72c2f4886578ce7e0c8f69c3ed4c1c43aa61032b`.

**Change:** Added a proper admin system for docs

## Update 580

**Date:** 2026-11-21. **Commit:** `a8306ba1089d5327b8de6fc5a5db6a0a971b618d`.

**Change:** Added revoke controls under who is online

## Update 579

**Date:** 2026-11-20. **Commit:** `1d0629e91cdada291a24a591f9b550725d56c032`.

**Change:** Implemented proper cursor tracking

## Update 578

**Date:** 2026-11-20. **Commit:** `69d80d468b4b33fe771c57a518a1a0540045895d`.

**Change:** Fixed who is on feature to work properly

## Update 577

**Date:** 2026-11-20. **Commit:** `88954b4f5cb7bec579b3f07bdcb3db747f145b1a`.

**Change:** Added a feature to see who is on a doc

## Update 576

**Date:** 2026-11-20. **Commit:** `08f037a3e26c550a52cbb6c209a6edab4f74034a`.

**Change:** Updated notes with more ideas for the future

## Update 575

**Date:** 2026-11-20. **Commit:** `581c430fe99b692aad843d0117135b8cd217d3a7`.

**Change:** Updated tools with live tracking

## Update 574

**Date:** 2026-11-20. **Commit:** `8a8fdc4f67db7eb6986864e7b477bb3c4ea8e501`.

**Change:** Extending live sync to all tools

## Update 573

**Date:** 2026-11-20. **Commit:** `88d7c100aea3b7b2981405456703533b456bd3d0`.

**Change:** Fixed real time editing for strokes

## Update 572

**Date:** 2026-11-20. **Commit:** `779f4713dd061278d4ee3a470fad72326d42b2eb`.

**Change:** Implemented livetime editing syncs

## Update 571

**Date:** 2026-11-20. **Commit:** `01e279c2e24264c18d0db1883d17df8fd205ba0e`.

**Change:** Fixed shared document open view

## Update 570

**Date:** 2026-11-20. **Commit:** `e1d45dc3e74776816578c15294bd6ca666fcc1d0`.

**Change:** Implemented editing support for all file types

## Update 569

**Date:** 2026-11-20. **Commit:** `eb8e79819d70df321aa50bb5479ec9eb4a5c2fba`.

**Change:** Added a share button to the header of pdf editor

## Update 568

**Date:** 2026-11-20. **Commit:** `74fc1d7e58d4815721316d471f691d14df92d12c`.

**Change:** Fixed UI for mobile screens

## Update 567

**Date:** 2026-11-19. **Commit:** `b8eeaae2c87717e1c52e39be3aac160bedadcc36`.

**Change:** Updated ideas with completed ideas

## Update 566

**Date:** 2026-11-19. **Commit:** `67366882698d3c9b65dfbc9e70dd9ab30815a8be`.

**Change:** Removed repeating intros for tutorial

## Update 565

**Date:** 2026-11-19. **Commit:** `0383cb58d1eeb3e1a6a9817c9da8a086266f9296`.

**Change:** Added an open in new tab for calendar

## Update 564

**Date:** 2026-11-19. **Commit:** `5ba6e8251f77e32724050b5854203a974a397aef`.

**Change:** Tutorial is only highlighted for 72 hours

## Update 563

**Date:** 2026-11-19. **Commit:** `e5ee25f01474203871559e0c710842388f6a937b`.

**Change:** Updated tutorial to be centerfold

## Update 562

**Date:** 2026-11-19. **Commit:** `057b38b849b543cb3c30bb748c0f9299befec297`.

**Change:** Developed a tutorial for the platform

## Update 561

**Date:** 2026-11-19. **Commit:** `fc6bd9f2931eccb506615293e4d6d09ca2adbd89`.

**Change:** Accounts require admin approval to log in

## Update 560

**Date:** 2026-11-19. **Commit:** `66d0b33487ae9003e0f4f4cd4b110eda61a44db5`.

**Change:** Added a change password function to account

## Update 559

**Date:** 2026-11-18. **Commit:** `b7b752258ec0319e399244250580f39270297439`.

**Change:** Updated book view to use dark mode if toggled

## Update 558

**Date:** 2026-11-18. **Commit:** `3151d06b8d4f495dbcd3d12930a507da6de4994f`.

**Change:** Implemented a proper book view for files

## Update 557

**Date:** 2026-11-18. **Commit:** `b670c85e82861b84fc9f3ebd8f19bdc83f1dd0f4`.

**Change:** Fixed convoluted UI for documents page

## Update 556

**Date:** 2026-11-18. **Commit:** `801d384ec92b142c84db892554ad46993088a878`.

**Change:** Updated so Ctrl+F opens the find tab

## Update 555

**Date:** 2026-11-18. **Commit:** `860169166c4adcb9e9eb45c04d3baa45750fb95e`.

**Change:** Added filters for find in pdf editor

## Update 554

**Date:** 2026-11-18. **Commit:** `34fd60939394ac7c943825e91efe2d3ce6eb2f94`.

**Change:** Updated find to search for tools as well

## Update 553

**Date:** 2026-11-18. **Commit:** `9ee1872e155780248f74aab100ce87f10d0ca6d5`.

**Change:** Fixed UI of side aligned toolbars

## Update 552

**Date:** 2026-11-18. **Commit:** `110f78e0c6b716b0c5b5446fdfcee50b6836600c`.

**Change:** Position dropbar shows up after expand

## Update 551

**Date:** 2026-11-18. **Commit:** `45a0e001d91d0bc73de7a01ac790415d702a5591`.

**Change:** Made move toolbar more visible

## Update 550

**Date:** 2026-11-18. **Commit:** `2cdd042b5c4f9bf152691cc701c203d2cd9c2be5`.

**Change:** Fixed UI to show lock page button

## Update 549

**Date:** 2026-11-18. **Commit:** `c0fb56617147fb9271e9aeed8318f08857fa3d9f`.

**Change:** Added a lock page button in pdf editor

## Update 548

**Date:** 2026-11-18. **Commit:** `fd079e7d65cd67ce41be42b98f435ebbb5f38bee`.

**Change:** Added a tutorial feature next to find for pdfs

## Update 547

**Date:** 2026-11-18. **Commit:** `e1563155bc1e9515e742ea832edebf593663956d`.

**Change:** Added a search functionality to the pdf editor

## Update 546

**Date:** 2026-11-18. **Commit:** `cfab9caacce8089d81dfc384f9d8b524459b7746`.

**Change:** Changed name to sticky notes

## Update 545

**Date:** 2026-11-18. **Commit:** `1ac958c33e0b1a52332d66ec3523931d4dd1a793`.

**Change:** Updated sizing mechanics for sticky notes

## Update 544

**Date:** 2026-11-18. **Commit:** `08601acd4f84958081401eab63fcfb16efd8655f`.

**Change:** Updated sticky notes to be any color

## Update 543

**Date:** 2026-11-17. **Commit:** `55501f299a013be24b2358816c7db10b90726c10`.

**Change:** Improved UI for insert post it note

## Update 542

**Date:** 2026-11-17. **Commit:** `358b78f4d0ec80cddfd2e5f51770129a52946333`.

**Change:** Added the ability to add post-it notes

## Update 541

**Date:** 2026-11-17. **Commit:** `41e4cbb84c2b7c9c384cf9987b636bc3349f3958`.

**Change:** Added ability to deactivate accounts by admin

## Update 540

**Date:** 2026-11-17. **Commit:** `de53ce34b43257071bfcc956d8895499683cdde2`.

**Change:** Updated the privacy policy for deletion clause

## Update 539

**Date:** 2026-11-17. **Commit:** `976c00499ee0ff7f09145b0b2c9f59a4a273f9db`.

**Change:** Updated TOS to also contain deletion clause

## Update 538

**Date:** 2026-11-17. **Commit:** `b27a1102ceea9720989b43f5e981f863d3ca9287`.

**Change:** Added a clause allowing for account suspension

## Update 537

**Date:** 2026-11-17. **Commit:** `ca8267bb0801a761bb76c5150df06801e6d44c44`.

**Change:** Updated default to not include TXST events

## Update 536

**Date:** 2026-11-16. **Commit:** `e1e530f83b965bf604d89ffa7b255847cdb28103`.

**Change:** Improved checking for admin

## Update 535

**Date:** 2026-11-16. **Commit:** `4ac070c80f7641f18e4646f1d6d9e37026df1d85`.

**Change:** Created a list all admins script

## Update 534

**Date:** 2026-11-16. **Commit:** `a81247fad36b807bc2e2cabc64e2052045e038cf`.

**Change:** Implemented a view perks feature

## Update 533

**Date:** 2026-11-16. **Commit:** `66c99860a37282ac20e62bcad11e81b14ef701d3`.

**Change:** Display an admin ticker for admin accounts

## Update 532

**Date:** 2026-11-16. **Commit:** `738c7b8c1252f38595d15db6e93fac5e76a1a91a`.

**Change:** Added an offline mode for assignment tracker

## Update 531

**Date:** 2026-11-16. **Commit:** `d3dc8a83de6ca7dba7e4e734afe00884f67183a3`.

**Change:** Updated to make sure that continuous scrolling

## Update 530

**Date:** 2026-11-16. **Commit:** `7aa4d904c9b916cd823624437ee05c4c4a075063`.

**Change:** Updated Gemini to use user key instead of server

## Update 529

**Date:** 2026-11-16. **Commit:** `98f956b283c32e0e9a585119116f3b63ad70302b`.

**Change:** Added a merge existing pdfs feature

## Update 528

**Date:** 2026-11-16. **Commit:** `70fda3797ec10fcb73ef1f84494fc8f0236d6a67`.

**Change:** Developed an add admin script

## Update 527

**Date:** 2026-11-16. **Commit:** `95ec228f3333b61dbaef9ab81ca5867a709a0722`.

**Change:** Added an account approval toggle

## Update 526

**Date:** 2026-11-16. **Commit:** `a734171af6798fe612152ab7fb2d0aba6419c81b`.

**Change:** Implemented a search for duplicate fields

## Update 525

**Date:** 2026-11-16. **Commit:** `50791203a4636e0389b317a153ee078edf2dc117`.

**Change:** Added a show password toggle for auth pages

## Update 524

**Date:** 2026-11-16. **Commit:** `7915d90f23c0f98b19aea9612de9418ade3c3b79`.

**Change:** Updated backend entirely to match username

## Update 523

**Date:** 2026-11-16. **Commit:** `c02b9991347aa4dae102cac38b299992eb198b70`.

**Change:** First iteration of using username instead of email

## Update 522

**Date:** 2026-11-16. **Commit:** `2169b57c4be8bfc45b877002f9488238e63d626e`.

**Change:** Prepping code for deployment to Render

## Update 521

**Date:** 2026-11-16. **Commit:** `8e80bb1a83bf9f07083949ea90f7e0d336230698`.

**Change:** Added handbook to gitignore but can be redone

## Update 520

**Date:** 2026-11-16. **Commit:** `4c411eb87c57da72161129c959651bb04ef08f91`.

**Change:** Deleted handbook for space constraints

## Update 519

**Date:** 2026-11-16. **Commit:** `b2eacfda8967de91ca5ae46f171dc8791d9cb4b4`.

**Change:** User can edit whether view only or editable

## Update 518

**Date:** 2026-11-16. **Commit:** `455737933e53e8eb4fca0118ba317b59dab7ff31`.

**Change:** Added a share via link feature

## Update 517

**Date:** 2026-11-16. **Commit:** `7b5d71587a595e498db9f7d0e4f876a15c070a12`.

**Change:** Updated tab titles to match doc titles

## Update 516

**Date:** 2026-11-15. **Commit:** `9419672363d0552e94c33ed61417b72b87ad7a71`.

**Change:** Added create a quiz functionality

## Update 515

**Date:** 2026-11-15. **Commit:** `4f4939109ff48b7c7bc3f2f22f49aabf62961e04`.

**Change:** Fixing UI for share functionality

## Update 514

**Date:** 2026-11-15. **Commit:** `a8930cfe86325b9c1b093741afdf272707e10454`.

**Change:** Hid the find on page button for better UI

## Update 513

**Date:** 2026-11-15. **Commit:** `0f1191478b5d5f86334eecac3b3a024d8b9033ac`.

**Change:** Improved UI by hiding the lock this section button

## Update 512

**Date:** 2026-11-15. **Commit:** `e83385aa1acb5ae106970c8ad50bb33e9ed56781`.

**Change:** Folder owners can now assign viewers and editors

## Update 511

**Date:** 2026-11-15. **Commit:** `de53c8fdeda651f5174b4a0136fef97d7903d1f1`.

**Change:** Added live editing for shared files

## Update 510

**Date:** 2026-11-15. **Commit:** `e455802e557d3a9d79b7db09d135fb1244a09e5b`.

**Change:** Added read-only files for collaboration

## Update 509

**Date:** 2026-11-15. **Commit:** `5bf5926033d476aed894741ece7a09b9eaa5dfaa`.

**Change:** Updated logic of naming to prevent copies

## Update 508

**Date:** 2026-11-15. **Commit:** `a3a42de8e3c442f4969ce8633f8dbbfa52a68e79`.

**Change:** Fixed naming logic to dismiss duplicates

## Update 507

**Date:** 2026-11-15. **Commit:** `db297f4a7288a6de798666338564016fe9c39273`.

**Change:** Added make a copy feature for files

## Update 506

**Date:** 2026-11-15. **Commit:** `2d75f608ff95fbc993ed0e65dc492b28d55e1fbc`.

**Change:** Updated Privacy Policy with new updates

## Update 505

**Date:** 2026-11-15. **Commit:** `186f6f42ffe206b6a8415ca2eb9777987b6ffa31`.

**Change:** Updated Terms of Service

## Update 504

**Date:** 2026-11-15. **Commit:** `52c3471116d15a562e8d19af1bb2840c23fc84b7`.

**Change:** Added a password locked files feature

## Update 503

**Date:** 2026-11-15. **Commit:** `69d4d0e109be808e308281badf1c8d07eb52f36e`.

**Change:** Added folder locking with passwords

## Update 502

**Date:** 2026-11-15. **Commit:** `41382b58ab4c8e8790ecad0f9725e3b89d155b02`.

**Change:** Added choose password for locking sections

## Update 501

**Date:** 2026-11-15. **Commit:** `3be310ab9e5c3911c9858c74390e5cbc1975dad6`.

**Change:** Updated lock toggles to account settings

## Update 500

**Date:** 2026-11-15. **Commit:** `1b26ad9759939a2cbe8536acefab749c3b7f6860`.

**Change:** Added lockable sections for platform

## Update 499

**Date:** 2026-11-14. **Commit:** `6561e71c5fb8b29b19cd381a5bc73b3cb9327b9c`.

**Change:** Added snap align for media uploads

## Update 498

**Date:** 2026-11-14. **Commit:** `1771eeb2212668ee7fede99e6fbc4c5010105670`.

**Change:** Added snap align for inserts

## Update 497

**Date:** 2026-11-14. **Commit:** `72a513a5b36c482f412c9fd20d0db36c2e4eee5e`.

**Change:** Fixed path errors for note generation

## Update 496

**Date:** 2026-11-14. **Commit:** `27df61ebcea4248f02747d531fe00f4e3e0a9dba`.

**Change:** Attempt to fix pdf generation error

## Update 495

**Date:** 2026-11-14. **Commit:** `7eb64d51295333ef4a0b244c10d8f804f6f344d7`.

**Change:** Added open calendar in new tab option

## Update 494

**Date:** 2026-11-14. **Commit:** `616454f0ec36c3985efc6e201baf713e1bf70553`.

**Change:** Moved appointment button to top of selected day

## Update 493

**Date:** 2026-11-14. **Commit:** `cd7f5934d3f1648b73f12f9a13cf94339638f9d5`.

**Change:** Updated UI for graph settings

## Update 492

**Date:** 2026-11-14. **Commit:** `51242b36c9d827dc5d9abb6ed4326c1f0c537463`.

**Change:** Implemented a time range selector for graph

## Update 491

**Date:** 2026-11-14. **Commit:** `497403452c87d7330c81df70fa68ce08aed1037c`.

**Change:** Added a collapse graph button to tasks page

## Update 490

**Date:** 2026-11-14. **Commit:** `0233d3f797fc0d7ea83ae674de75bbd2ae6c7fbe`.

**Change:** Added toggle for commit graph in account settings

## Update 489

**Date:** 2026-11-14. **Commit:** `d4d3de422b1cf4096cda35fc1ea67b5193752411`.

**Change:** Developed a GitHub style task streak graph

## Update 488

**Date:** 2026-11-14. **Commit:** `4a87bb2fc138790dccb9475f16852959f6a5a468`.

**Change:** Added ability to add links to the media

## Update 487

**Date:** 2026-11-14. **Commit:** `ed97822a9a6e131368938ac1e10e496106e13f3c`.

**Change:** Fixed styling for sort controls

## Update 486

**Date:** 2026-11-14. **Commit:** `609cadbca5ef165aa1057edf6827918eb8a8b54e`.

**Change:** Added a star filter for tasks

## Update 485

**Date:** 2026-11-13. **Commit:** `cc60544662cb1f29b4bf92c1e31f4efeba63b3ec`.

**Change:** Fixed starring logic for tasks

## Update 484

**Date:** 2026-11-13. **Commit:** `57584e50324fe7558e169fba80a71fc822238d27`.

**Change:** First iteration of star system for tasks

## Update 483

**Date:** 2026-11-13. **Commit:** `e5874c67b6f424bd2781cf0a3af0679462c00da0`.

**Change:** Added a starring system for documents

## Update 482

**Date:** 2026-11-13. **Commit:** `9e33395ea300e47124cc55b14831b4237959568c`.

**Change:** Tweaked icons to match file type

## Update 481

**Date:** 2026-11-13. **Commit:** `1c6848328fb75c04d74c351bded5e4ef6f088cbd`.

**Change:** Fixed sizing issue with account settings

## Update 480

**Date:** 2026-11-13. **Commit:** `1e658af9ec8f49ab67c859d2f190b41ae2f797f3`.

**Change:** First update of account settings for UI

## Update 479

**Date:** 2026-11-13. **Commit:** `e223c307ea4fae6da0c94b06a5218883489b2f6f`.

**Change:** Control click opens in new tabs

## Update 478

**Date:** 2026-11-13. **Commit:** `3ad04f8455e58787bbc0ae846a1046d454b0ec20`.

**Change:** Find on page stays pinned to the top

## Update 477

**Date:** 2026-11-13. **Commit:** `b1c92ba8b05ce495e7b8fa967a97d654c5b0016c`.

**Change:** Added a find on page function

## Update 476

**Date:** 2026-11-13. **Commit:** `76b44753a6eeb66ff28972f3db21dc7dff3e0957`.

**Change:** Updated support for Gemini API keys

## Update 475

**Date:** 2026-11-13. **Commit:** `ece49efba3ac810c6f4b5717ceaedf9022db473b`.

**Change:** Fixed retries for schedule import

## Update 474

**Date:** 2026-11-13. **Commit:** `7b51d0d94a9b4f9288d48e7d548d7507898d6a09`.

**Change:** Added automatic retries for Gemini timeout

## Update 473

**Date:** 2026-11-13. **Commit:** `cb914d28c92d048f53dedfd59ae0ddd6b83c0526`.

**Change:** Implemented ruler to the pdf editor toolkit

## Update 472

**Date:** 2026-11-13. **Commit:** `f66a7c0d60ba540bb628843a95929e4d01d910d1`.

**Change:** Updated handbook for updates

## Update 471

**Date:** 2026-11-12. **Commit:** `bc77b932db066209f80177abd9bbd619cc8da35a`.

**Change:** Added an open in new tab feature

## Update 470

**Date:** 2026-11-12. **Commit:** `433192be53b87577f022e5d4e11b0a0c9a352d2f`.

**Change:** Implemented shrink day for full day calendar

## Update 469

**Date:** 2026-11-12. **Commit:** `1f951b13909fbcd8d2f7cf72e1e0671d93e2abfb`.

**Change:** Added show full day option

## Update 468

**Date:** 2026-11-12. **Commit:** `dd7e6180ebb262a5c6326206f284819e143eb022`.

**Change:** Added an all work day option

## Update 467

**Date:** 2026-11-12. **Commit:** `70311ca8e60b1649cca02d7e26d5fa611631d6fc`.

**Change:** Added calculator ability for pdf editor graphs

## Update 466

**Date:** 2026-11-11. **Commit:** `778b85df3d4027674e2a1c1a4b558871d40f0279`.

**Change:** Updated UI to highlight overdue

## Update 465

**Date:** 2026-11-11. **Commit:** `086716796bd711d96700aa168c767c813870abda`.

**Change:** Added support for up to 8 tabs for stats

## Update 464

**Date:** 2026-11-11. **Commit:** `4f8fcbc063b1ecfb99961c50a62eb9bc103e1275`.

**Change:** Added more stats for customizability

## Update 463

**Date:** 2026-11-11. **Commit:** `3344fbebe93d7a16e4f5216ebf6f5b10d8230e7b`.

**Change:** Improved UI of home by adding previews

## Update 462

**Date:** 2026-11-11. **Commit:** `94aced91dfe24f6f058c67009984054e68547481`.

**Change:** Added customize stats to home page

## Update 461

**Date:** 2026-11-11. **Commit:** `60abc1463e2df227fa3302d4a81fb1d7d26d524d`.

**Change:** Added overdue counter to home page

## Update 460

**Date:** 2026-11-11. **Commit:** `e4da63efa7f1977a785cf8c45058a5ca6b4cab32`.

**Change:** Added an overdue badge to tasks

## Update 459

**Date:** 2026-11-11. **Commit:** `74c952fe4b4bf71a34bc4b9382d4a34a8214c21f`.

**Change:** Added confirmation before leaving for docs

## Update 458

**Date:** 2026-11-11. **Commit:** `2691e57f035003fdb14c9ea9fdbe8934438c1e00`.

**Change:** Developed file creation modal within in-doc editor

## Update 457

**Date:** 2026-11-11. **Commit:** `48b50cf40e299be26772d9cb8576c266f7ff9ba6`.

**Change:** Added a new file button within in-doc editor

## Update 456

**Date:** 2026-11-11. **Commit:** `342a37ac5d0dce73a140aee43ca090042b7b1386`.

**Change:** Fixed minor overlap bug in doc editor

## Update 455

**Date:** 2026-11-11. **Commit:** `9422ce192968e6b4fc7a38833c3a15640d0484cb`.

**Change:** Updated in document nav for ui updates

## Update 454

**Date:** 2026-11-11. **Commit:** `0c412a4ce8f648a040f53ebbba828b86294d5066`.

**Change:** Added a hide folder navigation button

## Update 453

**Date:** 2026-11-11. **Commit:** `88da2882cd9b7f8cac129c3c13d7c0ae1f9e4252`.

**Change:** Added in document folder navigation

## Update 452

**Date:** 2026-11-10. **Commit:** `675f22fcb12ec279c30661fb29f847f0585afdcf`.

**Change:** Added a download annotated pdf option

## Update 451

**Date:** 2026-11-10. **Commit:** `fcb88225b39fdec8b418741575cfd63e13a77374`.

**Change:** Fixed text box manipulation

## Update 450

**Date:** 2026-11-10. **Commit:** `41c0489a7e1d52e54ff1bffb9066562dbc9d981a`.

**Change:** Attempt to fix logic for import schedule

## Update 449

**Date:** 2026-11-10. **Commit:** `9208a5e7dea42e59b879889708bfe1e301e71b21`.

**Change:** Updating logic for importing class schedule

## Update 448

**Date:** 2026-11-10. **Commit:** `447ac9513d917cc38154b19d4daa21a3e62e1e80`.

**Change:** Fixing Gemini timing for class schedule

## Update 447

**Date:** 2026-11-10. **Commit:** `8a0ac61371236f4f2f3b8f2f98ab0aa52d0392fe`.

**Change:** Updated class schedule to provide more info

## Update 446

**Date:** 2026-11-10. **Commit:** `642ae854b84673959205138ea3958727f0441509`.

**Change:** Updated error logging for class schedule upload

## Update 445

**Date:** 2026-11-10. **Commit:** `25a739cf59ced879badd494f91cc244a97274a64`.

**Change:** Added save schedule as pdf option

## Update 444

**Date:** 2026-11-10. **Commit:** `86ad229de51b252622e3c0345e4a53ef885d08bc`.

**Change:** Implemented a feature to import class schedule

## Update 443

**Date:** 2026-11-10. **Commit:** `02fab8df304956d5225c030e7a1f289e6364468b`.

**Change:** Added ideas to be implemented today

## Update 442

**Date:** 2026-11-10. **Commit:** `0e0d4c32162bb299e25db8db67d5408664a75b06`.

**Change:** Merge branch 'main' of https://github.com/SarveshwarSenthilKumar/AssignmentTracker

## Update 441

**Date:** 2026-11-09. **Commit:** `e1927c4af7956e57e7951a1ecceae8fa05cecb34`.

**Change:** Update ideas.txt and removed completed features

## Update 440

**Date:** 2026-11-10. **Commit:** `68c871553cace359c8246cadc53ba007e8d16e25`.

**Change:** Added class schedule option to calendar

## Update 439

**Date:** 2026-11-09. **Commit:** `47f910aedf62062eddb76b0f0786458bd3586a31`.

**Change:** Updated streaks showcase for tasks

## Update 438

**Date:** 2026-11-06. **Commit:** `8936ad4b7c89d5a7075986f7e816fcbeb21fe9f1`.

**Change:** Updated so shapes are erasable

## Update 437

**Date:** 2026-11-06. **Commit:** `40c746c6b01b2e258902dad28e09f3b71d76cd76`.

**Change:** Updated viewing toggles in select text mode

## Update 436

**Date:** 2026-11-06. **Commit:** `850b8c55de3e70eb463388f587219cceafa8750d`.

**Change:** Updated stroke settings so any positive stroke

## Update 435

**Date:** 2026-11-06. **Commit:** `0df4272bf24e90ba68f9a53077f8d0b431dc28b2`.

**Change:** Improved UI of recreate task function

## Update 434

**Date:** 2026-11-06. **Commit:** `271af2e2617f1ec78908ee5c3f9ece5c9df7f15e`.

**Change:** Updated UI to place recreate task of completed

## Update 433

**Date:** 2026-11-06. **Commit:** `c5271be6dbf0ddbb8d5cfbb486613b6e347c974b`.

**Change:** Improved error messages if failed recreation

## Update 432

**Date:** 2026-11-06. **Commit:** `53888e9fe1cc603d512e8a59bd704c4d400e2739`.

**Change:** Implemented a recreate task feature from deleted

## Update 431

**Date:** 2026-11-06. **Commit:** `e7a0d53fc8b3c9964f378992e104109668d58586`.

**Change:** Adding finishing touches to task cleanup settings

## Update 430

**Date:** 2026-11-06. **Commit:** `2aef0ad6851ffcf994798e3953485d61ad278655`.

**Change:** Adding a turn off automatically button

## Update 429

**Date:** 2026-11-06. **Commit:** `e2cb7d7fed2cd77016464cb5bca98fb918395b71`.

**Change:** Added a permanently delete after timer

## Update 428

**Date:** 2026-11-06. **Commit:** `7083780fb560105eea4facf883de49630b7644b5`.

**Change:** Added an OFF setting for auto delete

## Update 427

**Date:** 2026-11-06. **Commit:** `94ea676bb9ebdf1358b945c238dbd3af3ecbe610`.

**Change:** Fully implemented auto delete completed

## Update 426

**Date:** 2026-11-06. **Commit:** `4efdc660b327e87282788e2dfb10bc87c7d9f43f`.

**Change:** Initial code for auto delete tasks

## Update 425

**Date:** 2026-11-06. **Commit:** `472b46e6f9c2a658805fdfa1a3c0bf651f64c6d7`.

**Change:** Added dated milestones for progress tasks

## Update 424

**Date:** 2026-11-06. **Commit:** `4010b27ee6dffdebae074980abae9e82162f5a2f`.

**Change:** Hover over a day to see task completed

## Update 423

**Date:** 2026-11-06. **Commit:** `aa3e29bf1a6c7b51edb342884625c1198c3968e3`.

**Change:** Added a birthday for the user in settings

## Update 422

**Date:** 2026-11-05. **Commit:** `dbfd6b2db6a91ab39f115ffd436eca1e60f9ed2a`.

**Change:** Improved UI to put note in day

## Update 421

**Date:** 2026-11-05. **Commit:** `8e3b98c9f289be9315c372e1e0871160c195d615`.

**Change:** Added a day note for the calendar

## Update 420

**Date:** 2026-11-05. **Commit:** `5eddae28f290cc9b3429a7c342231fc7295dd5ee`.

**Change:** Updated streaks to be more visually engaging

## Update 419

**Date:** 2026-11-05. **Commit:** `121775435f7ee610b255670b0c68c48eb5e4c943`.

**Change:** Implemented delete recently deleted for storage

## Update 418

**Date:** 2026-11-05. **Commit:** `ff9b5c5c98861257901c9a101e5d7ecd585cc9cc`.

**Change:** Added ability to add an interested in going events

## Update 417

**Date:** 2026-11-05. **Commit:** `21f8ab372bc98d7368e7b635dfdc77f98626e6bc`.

**Change:** Added ability to set a reminder for events

## Update 416

**Date:** 2026-11-05. **Commit:** `a59cb07f8c829bc3d7633aafb4052a46466151b4`.

**Change:** Add notes for daily history for tasks

## Update 415

**Date:** 2026-11-05. **Commit:** `b4ca1a78d6fc88f18e9f9b48ff7ef080e7f65a3a`.

**Change:** Added auto complete tasks

## Update 414

**Date:** 2026-11-05. **Commit:** `30f996c89550cebc44ea9e75c35eec10c485db73`.

**Change:** Added a better way to log progress on tasks

## Update 413

**Date:** 2026-11-05. **Commit:** `37397c4e34a3d08a3d7414d6aab10ced009e2e30`.

**Change:** Fixed minor JSX syntax issues in the App.jsx file

## Update 412

**Date:** 2026-11-05. **Commit:** `1260fbfa11600cff19df2ca77f97886e1c53bb5f`.

**Change:** Added tracking for streaks

## Update 411

**Date:** 2026-11-05. **Commit:** `4019ad2661bf801bb98b93c82ffbbd3cb37023d2`.

**Change:** File opens automatically in select text mode

## Update 410

**Date:** 2026-11-04. **Commit:** `061b4f79cb01433e0ab242937149f6442e45af86`.

**Change:** Tried to update identification of arrow keys

## Update 409

**Date:** 2026-11-04. **Commit:** `12f169464eabe8d1cf74a6f94cdc36e4893768b2`.

**Change:** Improving detection for arrow copy modules

## Update 408

**Date:** 2026-11-04. **Commit:** `47a88085cdbd1eb7f0618c547803de914ef46e41`.

**Change:** Added incremental buttons for size

## Update 407

**Date:** 2026-11-04. **Commit:** `8e57e169b8ac43ec2488044b880e70891151d767`.

**Change:** Improved default sizing for tips for tools

## Update 406

**Date:** 2026-11-04. **Commit:** `bb0e5529c8b29de9db0484a6dbfdbf87ec3433b1`.

**Change:** Improved styling and sizing for pens with pdfs

## Update 405

**Date:** 2026-11-04. **Commit:** `34e3ac6192de133e733ec831931d8c387a552f52`.

**Change:** Added a toggle for copy control with arrows

## Update 404

**Date:** 2026-11-04. **Commit:** `aaed9ed90a2f49eec1635ba61a77a2fa549410e5`.

**Change:** Added an arrow copy feature

## Update 403

**Date:** 2026-11-04. **Commit:** `0467de06b64877f38cc13ee577c7419871980d31`.

**Change:** Added support for various multiplication operators

## Update 402

**Date:** 2026-11-04. **Commit:** `3cf255c1dfec77ab2bf08d4e39aa73602a0a9258`.

**Change:** Updated scrolling and glide logic

## Update 401

**Date:** 2026-11-04. **Commit:** `ae5299c372fc979a1acf7227f9198fc69c823fc6`.

**Change:** Added more customizability for scrolling pdfs

## Update 400

**Date:** 2026-11-04. **Commit:** `f59c232a23e5a959804111e13a1eb71618e004c0`.

**Change:** Update the product and technical handbook and its downloadable PDF for current features.

Added current walkthroughs for progress tasks, adaptive interview coaching, personalized cold emails, GitHub and LinkedIn token connections, account appearance, touch layouts and policy availability. Replaced obsolete Daily Events/static-only and GitHub OAuth setup instructions. Preserved earlier detailed product and engineering chapters as references. The PDF uses a November 4 cover/footer, linked contents/bookmarks and current source-extracted shortcut/API appendices. The authoring script no longer rewrites the maintained Markdown as a rendering side effect.

**Setup:** Deploy the Markdown/PDF under output/pdf alongside the backend, then reload /#/handbook. No new route, dependency or database migration is needed.

**Verification:** PDF generation completed. Visual verification, automated tests, application builds, linters, live API probes and browser QA were left to the user per repository instructions. A generated PDF is not a claim of verified layout or application behavior.

**Changed files:**

- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.md`
- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.pdf`
- `tmp/pdfs/build_handbook.py`
- `tmp/pdfs/handbook-map.json`
- `LOGBOOK.md`
- `README.md`

## Update 399

**Date:** 2026-11-04. **Commit:** `f6e5afa110c39cd039b5ecab124c753923c8e260`.

**Change:** Refresh the feature breakdown and complete the numbered update history through November 4.

Added the current feature overview and all committed history after the prior October 28 cutoff, preserving existing update numbers. Resolved Update 286 to its actual commit. The logbook page displays the maintained feature breakdown above searchable history; its coverage panel retains source and verification notes. Original subjects remain unchanged, with expanded implementation notes correcting misleading GitHub/OAuth wording and recording the Daily Events progress-task revert.

**Setup:** Deploy LOGBOOK.md with the backend and refresh the logbook page. The source is read on request; no new API or package is required. Reload the frontend for the feature overview panel.

**Verification:** No automated tests, builds, linters, live API probes or browser QA were run, per repository instructions.

**Changed files:**

- `LOGBOOK.md`
- `frontend/src/components/UpdateLogbookPage.jsx`
- `frontend/src/components/HandbookPage.css`
- `README.md`

## Update 398

**Date:** 2026-11-04. **Commit:** `d9c77a4606ee0d60edecfc0172e16cf034e137e3`.

**Change:** Restyled checkboxes to match the design

Checkboxes share rounded slate styling in both account themes, with clear checked/indeterminate states, keyboard focus, disabled appearance, touch sizing, reduced-motion support and a native forced-colors fallback. Pill switches remain separate controls.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `frontend/src/checkboxes.css`
- `frontend/src/main.jsx`

## Update 397

**Date:** 2026-11-03. **Commit:** `348077a16d6f9fb13ddb204c91e3f0bf31c4f16d`.

**Change:** Implemented a match device tone toggle

Account → Appearance offers Dark, Light and Match device. System mode follows prefers-color-scheme and changes live when the device/browser preference changes. The account saves the mode while each device resolves its own palette.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/index.html`
- `frontend/public/appearance-init.js`
- `frontend/src/components/AppearanceSettings.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/light-mode.css`

## Update 396

**Date:** 2026-11-03. **Commit:** `c02aa339293642ef530c922ef82c09feb75391d6`.

**Change:** Implemented a complete dark and light mode toggle

Account appearance applies to shared surfaces, task cards, native forms, Prep tools, policies and editor chrome. It restores the cached account preference before page paint. Document page colors, embedded sites and Daily Events retain separate controls.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/light-mode.css`
- `frontend/src/main.jsx`

## Update 395

**Date:** 2026-11-03. **Commit:** `1a9c4586f8aed73f7761130ba4013006b3fb0c59`.

**Change:** Added a light and dark mode toggle

Introduced account-backed light/dark appearance data and the Appearance control. The next update completed shared UI palette integration.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/index.html`
- `frontend/public/appearance-init.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppearanceSettings.jsx`
- `frontend/src/contexts/AuthContext.jsx`

## Update 394

**Date:** 2026-11-03. **Commit:** `546cc697e60cc0a9f3ca19ef5d71e8f903b4560f`.

**Change:** Improved CSS for improved polishing of features

Refined mobile control wrapping and touch targets, including Daily Events calendar controls. Device/browser verification remains the user's responsibility.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/polish.css`

## Update 393

**Date:** 2026-11-03. **Commit:** `073a751e18ba933c3fdbedd7630440fa501d9e47`.

**Change:** Improving the UI for the main app for small screen

Added shared phone/tablet layouts for tasks, Prep forms, account controls, dialogs and policies; worksheet/PDF/canvas coordinates are not rescaled. Tablet workspace windows stack vertically.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `daily-events/index.html`
- `daily-events/polish.css`
- `frontend/src/App.jsx`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/main.jsx`
- `frontend/src/mobile.css`

## Update 392

**Date:** 2026-11-03. **Commit:** `d42f268ec0bb2b7ec5c698ed2655b131a201e72f`.

**Change:** Updated privacy policy to fit features

Expanded Privacy Policy to 1.12 while Terms remain 1.11. Covers account/browser/page-memory storage, AI context, documents/search, imports, credentials, diagnostics, recovery and reset limits. Frontend/backend privacy versions and review summary were synchronized.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 391

**Date:** 2026-11-03. **Commit:** `255ad5bd815916827e3c5a17a4aa1d2b5adc0df3`.

**Change:** Updated terms of service to keep up with features

Updated Terms to 1.11 with feature-specific task, document, career, integration, Daily Events and data-handling disclosures. These remain drafts with operator and deployment details to finalize.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`
- `frontend/src/lib/legalThirdParties.js`

## Update 390

**Date:** 2026-11-03. **Commit:** `b985fe0e3851271807d17fbb9dd1e3e5bad31270`.

**Change:** Updated cold emails to use more humanized language

Cold emails can use pasted writing, a selected writing document and voice preferences. Style examples guide phrasing; resumes and explicit background supply facts. Without a writing sample, voice is labeled an approximation. Selected document categories must be allowed in AI access settings.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/coldEmails.js`
- `frontend/src/components/ColdEmailGenerator.css`
- `frontend/src/components/ColdEmailGenerator.jsx`

## Update 389

**Date:** 2026-11-03. **Commit:** `532933e53d8ac041fb6c6bd4a85f9f7ec12840bc`.

**Change:** Added a cold email feature to the app

Prep → Cold emails creates an editable subject and message from supplied outreach details and an optional resume. Users can copy or download a text draft. The feature does not send email; drafts stay in the current Prep session.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/coldEmails.js`
- `backend/server.js`
- `frontend/src/components/ColdEmailGenerator.css`
- `frontend/src/components/ColdEmailGenerator.jsx`
- `frontend/src/components/PrepPage.jsx`

## Update 388

**Date:** 2026-11-03. **Commit:** `dc8bb8152aacae320841e80334fbb36da16b4f76`.

**Change:** Updated LinkedIn connection for OAuth

LinkedIn supports a supplied OAuth access token without storing app credentials on this server. A LinkedIn developer app and appropriate scopes are still needed to obtain the token. Only basic profile fields are linked; the token is discarded. Optional website OAuth remains available when configured.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/accountConnections.js`
- `frontend/src/components/AccountConnections.css`
- `frontend/src/components/AccountConnections.jsx`
- `frontend/src/components/LinkedInConnection.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/lib/legalThirdParties.js`

## Update 387

**Date:** 2026-11-03. **Commit:** `0d884f092bd867d0f3d7533d48d18d4c0bb72962`.

**Change:** Updated GitHub connection to use OAuth

Despite the historical commit subject mentioning OAuth, the implemented GitHub flow accepts each user's personal access token without server-side GitHub app credentials. It encrypts the saved token and supports read-only permitted repository/folder/text-file browsing. Disconnect removes the saved credential.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/accountConnections.js`
- `backend/accountReset.js`
- `backend/githubConnection.js`
- `backend/server.js`
- `frontend/src/components/AccountConnections.css`
- `frontend/src/components/AccountConnections.jsx`
- `frontend/src/components/GitHubConnection.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/lib/legalThirdParties.js`

## Update 386

**Date:** 2026-11-03. **Commit:** `5d439d6ae836134fedfa13cb74b5d18ff5b4cbb9`.

**Change:** Updated policy logic to work with lags

Policy prompts appear only on confirmed missing or outdated acceptance. Unknown, failed or timed-out checks do not invent consent or trigger a review by themselves. The backend caches confirmed states and bounds policy lookup waits.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/policyStatus.js`
- `backend/server.js`
- `frontend/src/components/PolicyGate.jsx`

## Update 385

**Date:** 2026-11-02. **Commit:** `b690d77d4f63e3f28c8e287b584908001b7dee1a`.

**Change:** Added a dedicated interview coach

Prep includes an adaptive Interview coach using a selected resume, supplied interview context and answer history. It asks one question at a time and returns practice feedback, resume comparisons and follow-ups. The session is temporary page state. Uses the existing Gemini settings and AI access controls.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/resumeQuiz.js`
- `frontend/src/components/InterviewCoach.css`
- `frontend/src/components/InterviewCoach.jsx`
- `frontend/src/components/PrepPage.jsx`

## Update 384

**Date:** 2026-11-02. **Commit:** `f7c18ce75af1504886176bdd5bee4adbe080490d`.

**Change:** Added support for same wifi hosting

Run node daily-events/server.js --lan to expose the event page to reachable devices on the local network. The terminal prints network URLs. Personal events remain separate in each browser; device isolation and firewalls can prevent access.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/server.js`

## Update 383

**Date:** 2026-11-02. **Commit:** `cd58dc43f4feb09943d80a32d90209c41ea2271b`.

**Change:** Added five total cards for metrics

Daily Events shows five cards: total available events, events today in Central time, selected-day lineup count, selected-day upcoming count, and next event. Counts include local personal events and exclude local removals.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 382

**Date:** 2026-11-02. **Commit:** `7c5cc93d0124d501b12a8b34873711a890ceb3d0`.

**Change:** Added total events stored and other metrics

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`

## Update 381

**Date:** 2026-11-02. **Commit:** `8b4a973dc0606d52f5a9c36b77df75dd918b41c1`.

**Change:** Added a more important card for next event

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 380

**Date:** 2026-11-02. **Commit:** `e6cb7aa92c9e7f821601994be2e95ce6d5e32586`.

**Change:** Added a major idea with systems behind it

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 379

**Date:** 2026-11-02. **Commit:** `6210354d9d68742c4f801e5b92aa9407258ca74b`.

**Change:** Added a toggle for show every full title

Calendar users can choose compact previews or every full event title. Full titles wrap and rows grow; smaller screens can scroll the full-title calendar horizontally.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 378

**Date:** 2026-11-02. **Commit:** `10423b9e30bc7e9758f0fc56f03a8ff21ec82b2b`.

**Change:** Added a happening now banner at top of daily

A top banner counts events currently in progress from the loaded data and opens a live lineup. Entries need a usable end time to be considered live.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 377

**Date:** 2026-11-02. **Commit:** `e4b14e273a6b232787b0cecbcb045ec751af3c16`.

**Change:** Added a expand day next to controls for daily

Expand day shows every matching event and full descriptions, with previous/next-day controls and a return to the calendar. Filters remain active.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 376

**Date:** 2026-11-02. **Commit:** `85a1f3c1e7908ae1d5bea9b6bc446f4ca1244bab`.

**Change:** Added a my events tab closer to calendar for daily

Campus events and My events links are available beside the calendar and jump directly to the lineup section.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 375

**Date:** 2026-11-02. **Commit:** `210d995fd34cdb9262c75e732db1a909221808d2`.

**Change:** Added more color schemes

Daily Events offers Forest, Ocean, Plum and Sandstone palettes, each with light/dark variants. Browser-local preferences are shared by the campus and personal-event views; QR codes and print output stay readable.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/index.html`
- `daily-events/schemes.css`
- `daily-events/server.js`
- `daily-events/theme.js`

## Update 374

**Date:** 2026-11-02. **Commit:** `ad3f52b609ae02c1970fc68cc191be9c7939d1ce`.

**Change:** Fully implemented progress tasks for tracker

Main-platform tasks can have numerical targets and units, with dated progress entries, totals, remaining amounts, progress bars and grouped history. Entries save to the signed-in account. Existing tasks can enable a target in details; reaching a target does not automatically change task status. Restart the backend and reload the frontend.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/TaskProgress.css`
- `frontend/src/components/TaskProgress.jsx`

## Update 373

**Date:** 2026-11-02. **Commit:** `fe7ce69b49d8dab9151960da7d8da6b57d39e30c`.

**Change:** First iteration of progress tasks

Added the account-owned backend data and authenticated endpoints for progress targets and daily entries. Entry IDs support retry deduplication. The follow-up frontend implementation appears in Update 374.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `backend/taskProgress.js`

## Update 372

**Date:** 2026-11-02. **Commit:** `45a5c21bb4968063ff5d62bac8ddc15a1e84efcb`.

**Change:** Reverted changes for daily events page

Removed progress-task UI, scripts and documentation from Daily Events while keeping personal events and calendars.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/index.html`
- `daily-events/polish.css`
- `daily-events/progress.js`
- `daily-events/server.js`

## Update 371

**Date:** 2026-11-02. **Commit:** `3cf1b916a179dd188f7d756ced78503ca236a00e`.

**Change:** Added progress tasks to the daily events page

Introduced progress tasks in Daily Events. This implementation was subsequently removed by Update 372; progress tasks now belong to the main Assignment Tracker.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/index.html`
- `daily-events/polish.css`
- `daily-events/progress.js`
- `daily-events/server.js`

## Update 370

**Date:** 2026-11-02. **Commit:** `96b028ada0c1de11ff1bbf0608bc88a62777b809`.

**Change:** Added more ideas for calendar and daily events

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 369

**Date:** 2026-11-02. **Commit:** `c753d213a3a1e3fbb998d4a8c5020a154c8f8a17`.

**Change:** Updating ideas for the daily events app

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 368

**Date:** 2026-11-02. **Commit:** `77c593c6f25b4405a5c22ab8f89a6ccb72376a32`.

**Change:** Personal events now appear in my events

Personal events appear on the My events calendar as well as alongside campus listings on the main calendar.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 367

**Date:** 2026-11-02. **Commit:** `147a368a56d31c96a4a6d54b091b404237d3568d`.

**Change:** Added a personal my events page

My events lists personal events using the same local browser storage as the campus calendar. It does not load private account data or synchronize between devices.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 366

**Date:** 2026-11-02. **Commit:** `ed48c30c2882001c917755e993cba99356967167`.

**Change:** Added local storage for events for daily events

Personal events and hidden campus-event IDs persist in browser localStorage. They survive source refreshes without changing the public export; clearing site data removes them.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 365

**Date:** 2026-11-02. **Commit:** `4e8a13adc1f30221573ffb786dff91cacda1de77`.

**Change:** Fixed a bug in JS script for daily events

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`

## Update 364

**Date:** 2026-11-02. **Commit:** `46922753b7aec7902dc869ee5d1c4fb76f68d6d2`.

**Change:** Updated the reload events to provide instant

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/server.js`

## Update 363

**Date:** 2026-11-02. **Commit:** `751e608353250bf25738df7156700c843b85f6df`.

**Change:** Added a node server instead of python

The standalone Node server lets Reload events collect fresh public TXST data, show progress, and publish only complete exports. Failed or incomplete collections preserve prior data. Run node daily-events/server.js; no packages or account database are required.

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/server.js`

## Update 362

**Date:** 2026-11-02. **Commit:** `884c5fbdf1b7a0452a821be069beaa5e6964c775`.

**Change:** Updated theme for daily events to work dark mode

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/index.html`
- `daily-events/polish.css`

## Update 361

**Date:** 2026-11-02. **Commit:** `b7d097c677345e261ad1df855d4a50890691d772`.

**Change:** Updating theme and Ui to fix dark mode

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/theme.css`

## Update 360

**Date:** 2026-11-01. **Commit:** `148ed088e718bc35427dac2a53016f9213162e48`.

**Change:** Updated daily events for minor fixes

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/polish.css`

## Update 359

**Date:** 2026-11-01. **Commit:** `60138083f40640b65ce52f9826272ce6d1b625df`.

**Change:** Fixed minor syntax errors in the code

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `SETUP.md`
- `frontend/package.json`
- `frontend/scripts/dev.mjs`
- `frontend/vite.config.js`

## Update 358

**Date:** 2026-11-01. **Commit:** `70828a436185118819de42495d1f4699bc482595`.

**Change:** Added ability to save appointments without ends

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/calendarEntries.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/calendar.js`
- `frontend/src/lib/calendarRecurrence.js`

## Update 357

**Date:** 2026-11-01. **Commit:** `4692a50f1ef3f53fd806a2af7f75dc43b4071942`.

**Change:** Added proper recognition for number lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/mathRecognition.js`
- `backend/numberLineRecognition.js`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/PDFDottedLineHandles.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFNumberLine.jsx`
- `frontend/src/lib/pdfNumberLine.js`

## Update 356

**Date:** 2026-11-01. **Commit:** `9919b6205e493f6c5f28fd9bb773a1e4c06c13f2`.

**Change:** Added admin stats to admin commands

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/AdminPortal.jsx`
- `frontend/src/lib/hiddenPages.js`

## Update 355

**Date:** 2026-11-01. **Commit:** `89ab86f864bd15223c4f3ee8e48cd62b73d64df3`.

**Change:** Added an advanced admin stats portal

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `SETUP.md`
- `backend/adminAccess.js`
- `backend/adminPortal.js`
- `backend/adminStats.js`
- `frontend/src/components/AdminPortal.css`
- `frontend/src/components/AdminPortal.jsx`
- `frontend/src/components/AdminStats.jsx`

## Update 354

**Date:** 2026-11-01. **Commit:** `4493d456bf88b993929f04daca7fe7415eea1ac9`.

**Change:** Updated privacy policy and tos for compliance

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 353

**Date:** 2026-11-01. **Commit:** `7e25e62e0a716b497cae11ff9145da925f2fe607`.

**Change:** Updated safety screening for prompts

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `backend/assistantSafety.js`
- `backend/server.js`
- `frontend/src/components/AccountAIAccess.jsx`

## Update 352

**Date:** 2026-11-01. **Commit:** `3e2a87e10d979860b50789e6574e63ad29095d2b`.

**Change:** Added a toggle for AI scope for users

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/aiAccess.js`
- `backend/assistant.js`
- `backend/server.js`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/AssistantChat.jsx`

## Update 351

**Date:** 2026-11-01. **Commit:** `08b77f3a905ccc6e93315b60b6107a846fb6bcef`.

**Change:** Regulated scope for AI chat bot and assistant

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `backend/assistantScope.js`
- `backend/server.js`
- `frontend/src/components/AssistantChat.jsx`

## Update 350

**Date:** 2026-11-01. **Commit:** `fb7aec206efeadc6fd574696a9d56e9b5eb30494`.

**Change:** Updated ideas.txt with finished ideas

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 349

**Date:** 2026-11-01. **Commit:** `a85dee312577439e79c73b80d93d75111a607afa`.

**Change:** Added ability to generate AI answers

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `backend/studyAnswers.js`
- `frontend/src/components/StudyPage.css`
- `frontend/src/components/StudyPage.jsx`

## Update 348

**Date:** 2026-10-31. **Commit:** `1f9d536992a5caa7ef7b70c0324da45672a82808`.

**Change:** Added ability to add multiple answers per q

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/globalSearch.js`
- `backend/study.js`
- `frontend/src/components/StudyPage.css`
- `frontend/src/components/StudyPage.jsx`

## Update 347

**Date:** 2026-10-31. **Commit:** `08e0e8260e0bc5cbffec4c757249e18e0b85794f`.

**Change:** Developed custom order for completed

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`

## Update 346

**Date:** 2026-10-31. **Commit:** `fdba03bb0e297bb48ee459a4e1c68e9d037badc1`.

**Change:** Added a generate number line feature

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFNumberLine.jsx`

## Update 345

**Date:** 2026-10-31. **Commit:** `e34cb2e631080f600f66107535f87ee7461214a0`.

**Change:** Updated normal order to be most recent

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`

## Update 344

**Date:** 2026-10-31. **Commit:** `00233375b4543cf15b0c4719f99f399787eebfc7`.

**Change:** Created a separate sort function for completed

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`

## Update 343

**Date:** 2026-10-31. **Commit:** `551d2f883a0ec24350913dc5bf7c6bd63a56412e`.

**Change:** Added ideas to be implemented

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 342

**Date:** 2026-10-30. **Commit:** `5b263289435ee5d9870f5b65e0bbde76bf4f9c35`.

**Change:** Fixed circle for complete task feature

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 341

**Date:** 2026-10-30. **Commit:** `a55eecdb386609dd98d39c8ff3ae5d5d2411af6f`.

**Change:** Added a question bank feature for prep

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/PrepPage.jsx`
- `frontend/src/components/StudyPage.css`
- `frontend/src/components/StudyPage.jsx`
- `ideas.txt`

## Update 340

**Date:** 2026-10-30. **Commit:** `d7e563b3e82b53353e209499b63984ded4bb97b4`.

**Change:** Added policy for effectivesness and results

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 339

**Date:** 2026-10-30. **Commit:** `8c3b68349a33ef9605704b10e559bea9fc6f3214`.

**Change:** Added breach and public storage clause

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 338

**Date:** 2026-10-30. **Commit:** `c99899ff6ed1b4ceded4409e15c2037a785e329f`.

**Change:** Added a private document clause

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 337

**Date:** 2026-10-30. **Commit:** `e98d406822bfbdfcecfaa831faecb19baaf2614f`.

**Change:** Updated docs to contain third parties and conns

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`
- `frontend/src/lib/legalThirdParties.js`

## Update 336

**Date:** 2026-10-30. **Commit:** `771768b35c7eb7446058d2defda38381cc82bb1d`.

**Change:** Updated dev contact to go to admin page

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/bugReports.js`
- `backend/server.js`
- `frontend/src/components/AdminPortal.jsx`
- `frontend/src/components/BugReportsPage.jsx`

## Update 335

**Date:** 2026-10-30. **Commit:** `54ee88e5d1e197d44f66d106283410737b3e5d4f`.

**Change:** Added a contact devs and a see changes feature

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicyGate.jsx`
- `frontend/src/components/PolicySupport.jsx`
- `frontend/src/components/TermsPage.css`

## Update 334

**Date:** 2026-10-30. **Commit:** `615f15f96588ca3a639a1b1180962283db42857c`.

**Change:** Updated the gate page with better UI

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PolicyGate.jsx`
- `frontend/src/components/TermsPage.css`

## Update 333

**Date:** 2026-10-30. **Commit:** `bd120296c91d00012b79e6338991e6c79d604590`.

**Change:** Added a policy updated screen to bar unwanted

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PolicyGate.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 332

**Date:** 2026-10-30. **Commit:** `dca6d8cc20ed76f2eaa9110bd7d7d7d3b3024cc8`.

**Change:** Fixed minor syntax errors

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `SETUP.md`
- `backend/server.js`
- `frontend/scripts/dev.mjs`

## Update 331

**Date:** 2026-10-30. **Commit:** `88e47d58b9031d007ca27de4af7f7621ca923d7a`.

**Change:** Updated policies to cover extensive AI usage

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/SignupTermsReview.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 330

**Date:** 2026-10-30. **Commit:** `ecced5f59596afaeb1c412356fb0382238f2bc25`.

**Change:** Improved recognition for dotted lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfDottedLine.js`

## Update 329

**Date:** 2026-10-30. **Commit:** `515cd6fbb3bafc4338a944bf3defb6f0d757456a`.

**Change:** Added recognition for dotted and broken lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFDottedLineHandles.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfDottedLine.js`

## Update 328

**Date:** 2026-10-30. **Commit:** `75f95fad8d68a86d509bec6f60b5c4e5d4297a17`.

**Change:** Added move or resize handles for straight lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFDottedLineHandles.jsx`
- `frontend/src/components/PDFEditor.jsx`

## Update 327

**Date:** 2026-10-30. **Commit:** `70cc5976c312dbb7888127432e7aa15cec6132f2`.

**Change:** Added a move or resize feature for dotted lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFDottedLineHandles.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/pdfDottedLine.js`

## Update 326

**Date:** 2026-10-30. **Commit:** `63dbe341c3d52af4556f6e879fc840a7d9d32d9f`.

**Change:** Improved detection for dotted lines for best fit

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfDottedLine.js`

## Update 325

**Date:** 2026-10-30. **Commit:** `02b51f6f020bc7a05e1cc4a67ec05ddd3924ca68`.

**Change:** Made the dotted lines bolder and fuller

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/lib/pdfDottedLine.js`

## Update 324

**Date:** 2026-10-30. **Commit:** `481394486841a1b3c304a7c0d9b7cfcfa684d5ca`.

**Change:** Added dotted line recognition

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfDottedLine.js`

## Update 323

**Date:** 2026-10-30. **Commit:** `3afee2d66b0e7ebbff276a57e12600a8483a5917`.

**Change:** Improved customizability of undo straight toggle

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 322

**Date:** 2026-10-30. **Commit:** `52d38349830c7401828b524795fa0eb554d208eb`.

**Change:** Added ability to toggle straight line detection

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 321

**Date:** 2026-10-30. **Commit:** `3ce849e72f1bf4ea154681e0665e420ae83bdfae`.

**Change:** Updated straight line detector warning disappear

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 320

**Date:** 2026-10-30. **Commit:** `9ed445f39094301e9f9fdf47719c463ebd07240a`.

**Change:** Added the ability to generate dotted lines

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PDFInsertPanel.jsx`

## Update 319

**Date:** 2026-10-30. **Commit:** `38ca9e0f541049d8af111b60a07265dc81aa4cf1`.

**Change:** Updated ideas with ideas for today

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 318

**Date:** 2026-10-30. **Commit:** `5c8f2b0e56c811ff7182299c3a74146a73fce9e2`.

**Change:** Fixed minor errors for api rejections

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `SETUP.md`
- `backend/server.js`
- `frontend/package.json`
- `frontend/scripts/dev.mjs`
- `frontend/vite.config.js`

## Update 317

**Date:** 2026-10-29. **Commit:** `25bca08b3afaa6757e35f59fd8c34d4b596b2c70`.

**Change:** Both pages establish extensive AI usage with data

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 316

**Date:** 2026-10-29. **Commit:** `1d5e879850acedce87a73e7a66d904a4f8444a6e`.

**Change:** Updated privacy policy and terms and conditions

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/SignupTermsReview.jsx`
- `frontend/src/components/TermsPage.jsx`
- `frontend/src/lib/legalPolicy.js`

## Update 315

**Date:** 2026-10-29. **Commit:** `955a10f35f8a7f03e86d073bdf52af4fb827fecf`.

**Change:** Updated privacy policy to say user data

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/PrivacyPage.jsx`

## Update 314

**Date:** 2026-10-29. **Commit:** `3386b1ccfde0677afd13775fa062f7d2dbcac6d8`.

**Change:** Added a list of no lawsuit ideas to implement

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 313

**Date:** 2026-10-29. **Commit:** `1f112d46251c076fc51015041dd9be75b3c59fc9`.

**Change:** Updated and added a recently deleted tab in tasks

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/taskDeletionRecovery.js`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/components/CalendarDayTaskInput.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/TaskDeletionUndo.jsx`
- `frontend/src/components/TaskSchedule.css`

## Update 312

**Date:** 2026-10-29. **Commit:** `9ef87cd5e4ee8b4783516428d655f02bd1cef322`.

**Change:** Added an optional email field for forms

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `SETUP.md`
- `backend/bugReports.js`
- `backend/featureSuggestions.js`
- `backend/feedbackContactEmail.js`
- `frontend/src/components/BugReportsPage.css`
- `frontend/src/components/BugReportsPage.jsx`
- `frontend/src/components/FeatureSuggestionsPage.jsx`
- `frontend/src/components/PrivacyPage.jsx`

## Update 311

**Date:** 2026-10-29. **Commit:** `2d4f1e80d0ee38cf9eb64b8f358450195234ca28`.

**Change:** Setup a proper admin portal for suggestions

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `.env.example`
- `SETUP.md`
- `backend/adminAccess.js`
- `backend/adminPortal.js`
- `backend/bugReports.js`
- `backend/featureSuggestions.js`
- `backend/server.js`
- `backend/siteRoadmap.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AdminPortal.css`
- `frontend/src/components/AdminPortal.jsx`
- `frontend/src/components/BugReportsPage.jsx`
- `frontend/src/components/FeatureSuggestionsPage.jsx`
- `frontend/src/lib/hiddenPages.js`

## Update 310

**Date:** 2026-10-29. **Commit:** `54a3c25a3a54ebbd072b22caf71a130ea8f1bf86`.

**Change:** Added suggest a feature forms

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `.env.example`
- `SETUP.md`
- `backend/accountAnalytics.js`
- `backend/accountReset.js`
- `backend/bugReports.js`
- `backend/featureSuggestions.js`
- `backend/server.js`
- `backend/siteRoadmap.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/BugReportsPage.jsx`
- `frontend/src/components/FeatureSuggestionsPage.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/SiteRoadmapPage.jsx`

## Update 309

**Date:** 2026-10-29. **Commit:** `f76745d09e2f4bdfc1ab288554d0782874b3b350`.

**Change:** Developed a bug report form for users

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `.env.example`
- `SETUP.md`
- `backend/accountAnalytics.js`
- `backend/accountReset.js`
- `backend/bugReports.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/BugReportsPage.css`
- `frontend/src/components/BugReportsPage.jsx`
- `frontend/src/components/PrivacyPage.jsx`

## Update 308

**Date:** 2026-10-29. **Commit:** `25bd060fb2f33bc871244313096cba2abaf5d46c`.

**Change:** Created a site roadmap page

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `.env.example`
- `SETUP.md`
- `backend/server.js`
- `backend/siteRoadmap.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/SiteRoadmapPage.css`
- `frontend/src/components/SiteRoadmapPage.jsx`

## Update 307

**Date:** 2026-10-29. **Commit:** `ce61d9566c94a03a357c6156e119ee704f8efabf`.

**Change:** Added due date labels to calendar

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/calendar.js`

## Update 306

**Date:** 2026-10-29. **Commit:** `8a666326ef2f311372c852150dad7721244811fb`.

**Change:** Added ability to plan a task for a day

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/calendarColors.js`
- `backend/server.js`
- `backend/taskSchedule.js`
- `backend/txstCalendar.js`
- `frontend/src/App.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/HomePage.jsx`
- `frontend/src/components/TaskSchedule.css`
- `frontend/src/components/TaskSchedule.jsx`
- `frontend/src/lib/calendar.js`

## Update 305

**Date:** 2026-10-29. **Commit:** `0fa997a01dbcc2bd7ffef03d34e0bf50978641ae`.

**Change:** Updating ideas with finished and ongoing

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `ideas.txt`

## Update 304

**Date:** 2026-10-29. **Commit:** `c95f8112d5e5985fce74a5a09baff2604041475c`.

**Change:** New users must now open terms and agree

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/Auth.jsx`
- `frontend/src/components/SignupTermsReview.jsx`
- `frontend/src/components/TermsPage.css`
- `frontend/src/components/TermsPage.jsx`

## Update 303

**Date:** 2026-10-29. **Commit:** `8e5ac46a566b2271d9f1a90391b499fc243e1494`.

**Change:** Updated signup page to contain policies

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/Auth.jsx`
- `frontend/src/components/TermsPage.css`

## Update 302

**Date:** 2026-10-29. **Commit:** `64e4e9d6890d9b29584a3047ec6e137d942d016b`.

**Change:** Developed a boilerplate private policy

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/Auth.jsx`
- `frontend/src/components/PrivacyPage.jsx`
- `frontend/src/components/TermsPage.jsx`

## Update 301

**Date:** 2026-10-29. **Commit:** `c09c79f10e49b27aeb3f3a5d79e66ace6a8bbe4b`.

**Change:** Created a boilerplate terms and conditions

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/Auth.jsx`
- `frontend/src/components/TermsPage.css`
- `frontend/src/components/TermsPage.jsx`

## Update 300

**Date:** 2026-10-29. **Commit:** `85456b3194746e0e5edfb3285e252d437b9ee89e`.

**Change:** Improved responsiveness for smaller screens

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `daily-events/index.html`
- `daily-events/responsive.css`
- `desktop/main.cjs`
- `frontend/index.html`
- `frontend/src/App.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/main.jsx`
- `frontend/src/responsive.css`

## Update 299

**Date:** 2026-10-28. **Commit:** `7acb03f04acf1c9bec291c43b7d712d867dab9b8`.

**Change:** Final commit of initial iteration of analytics

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/accountAnalytics.js`

## Update 298

**Date:** 2026-10-28. **Commit:** `edae653dd2294db8762863b0b2ba9c6d5db2dc2c`.

**Change:** Updating account analytics page

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/accountAnalytics.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AnalyticsPage.css`
- `frontend/src/components/AnalyticsPage.jsx`
- `frontend/src/components/AppNavigation.jsx`

## Update 297

**Date:** 2026-10-28. **Commit:** `ecf488b5be0d7a19ba1387cc5ed72f93da73b4a2`.

**Change:** Initial version of an account analytics page

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/accountAnalytics.js`
- `ideas.txt`

## Update 296

**Date:** 2026-10-28. **Commit:** `7fdeedfb9e2af211359b995274fbaa84f2ffd6a8`.

**Change:** Updated task ordering with proper logic

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/accountReset.js`
- `backend/server.js`
- `frontend/src/App.jsx`

## Update 295

**Date:** 2026-10-28. **Commit:** `997e91ccfcdcf72b5c78295512ae09b383596541`.

**Change:** Added advanced recongition for time keywords

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/lib/taskDateSuggestions.js`
- `ideas.txt`

## Update 294

**Date:** 2026-10-28. **Commit:** `98efecc53634c5c1bc93295586e08a1d60a74fe9`.

**Change:** Added easier keyboard input

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/TaskSearch.css`

## Update 293

**Date:** 2026-10-28. **Commit:** `0a35bb54657ed6fe29ce6f4f77c579450103999e`.

**Change:** Implemented advanced date suggestions when task

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/TaskDueInput.jsx`
- `frontend/src/components/TaskSearch.css`
- `frontend/src/lib/taskDateSuggestions.js`

## Update 292

**Date:** 2026-10-28. **Commit:** `8ce4c7c6d13110c4629700cbd1d8a6fd4dc59005`.

**Change:** Updated defaults of time to be 12 AM

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/components/TaskDueInput.jsx`

## Update 291

**Date:** 2026-10-28. **Commit:** `7437c3fc265faae9776b6c5cc7995f5d87428af9`.

**Change:** Added proper date only due dates for tasks

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `backend/server.js`
- `backend/taskDueDate.js`
- `frontend/src/App.jsx`
- `frontend/src/components/HomePage.jsx`
- `frontend/src/components/TaskDueInput.jsx`
- `frontend/src/components/TaskSearch.css`
- `frontend/src/lib/calendar.js`

## Update 290

**Date:** 2026-10-28. **Commit:** `b2225a073b7c0e441915635d6e27ed8d0ceb6469`.

**Change:** Fixed minor syntax error with search bar

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`

## Update 289

**Date:** 2026-10-28. **Commit:** `d6237c5d9cd3fdcf4f2d9e6392a1d5c48aba09ef`.

**Change:** Added a search bar for tasks with proper matches

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/TaskSearch.css`

## Update 288

**Date:** 2026-10-28. **Commit:** `53d3edc01c7c290d95c841e0cc108c6f5df4079b`.

**Change:** Implemented ultimate search for admins

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`

## Update 287

**Date:** 2026-10-28. **Commit:** `088286747b52212886d6e5e19203cc660dc7f647`.

**Change:** Added view hidden pages to admin commands

**Verification:** Source/history record; no runtime verification is claimed. Tests, builds, linters, live provider probes and browser QA were not run for this documentation refresh.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/lib/hiddenPages.js`

## Update 286

**Date:** 2026-10-28. **Commit:** `a985055cf51411353017e8eb475a9c24c4231f5f`.

**Change:** Corrected the hidden logbook page to display the actual numbered platform update history.

The unlisted /#/logbook route now loads LOGBOOK.md through authenticated GET /api/logbook. It provides newest-first update browsing, search by number/feature/commit/file, per-update selection, incremental display, refresh, Markdown download and coverage notes. It remains absent from navigation. It reads maintained documentation rather than automatically claiming to log every runtime action. Deploy LOGBOOK.md with the backend and restart it. No tests, builds, linters, API probes or browser QA were run.

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/UpdateLogbookPage.jsx`
- `frontend/src/components/HandbookPage.css`
- `LOGBOOK.md`

## Update 285

**Date:** 2026-10-28. **Commit:** `bd6a839`.

**Change:** Implemented a hidden handbook page for the site.

The original /#/logbook implementation displayed the product handbook and PDF download. Update 286 corrects this route to show the actual update logbook. The fixed-file authenticated handbook endpoints remain available; no navigation item was added.

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/HandbookPage.jsx`
- `frontend/src/components/HandbookPage.css`

## Update 284

**Date:** 2026-10-28. **Commit:** `c5020f3`.

**Change:** Updated the product and technical handbook.

Added feature instructions, technical boundaries and update-number references for Prep, resume layouts, interview quizzes, campus suggestions, attendance, event focus, font replacement, native phone browsing and login handling. Regenerated the handbook PDF with current source-derived shortcut and API inventories. PDF authoring was performed; application tests and visual QA were not run.

**Changed files:**

- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.md`
- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.pdf`
- `tmp/pdfs/build_handbook.py`
- `tmp/pdfs/handbook-map.json`

## Update 283

**Date:** 2026-10-28. **Commit:** `bd7c154`.

- Created a numbered logbook for every commit reachable from HEAD, including dates, subjects, hashes and changed-file inventories.
- Expanded recent feature/fix entries with behavior, setup requirements, limitations and verification status.
- Linked the logbook from README.md. No application behavior changed in this update.

## Complete numbered history

Newest entries appear first. Numbers were assigned from oldest to newest. File inventories include additions, changes and deletions as reported by Git name-only output. Entries without expanded notes retain their original commit summary.

## Update 282

**Date:** 2026-10-28. **Commit:** `5d82697fe1035dfbe5c6dda88162802cb3f826f8`.

**Change:** Updated focusing logic in calendar

Calendar event selection now scrolls to and focuses its details, including repeat clicks. Day-list, month and agenda selections use the same helper. Suggested events also use it. Rendering is allowed to finish before scrolling; reduced motion, animation-frame cleanup and sticky-header clearance are included.

**Changed files:**

- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `ideas.txt`

## Update 281

**Date:** 2026-10-28. **Commit:** `cfef494c7dee4e8fc85b4bf1c6e0800b92c6fb8e`.

**Change:** Added more ideas for the future of the platform

Ideas-only planning update. Entries in ideas.txt are proposals, not a claim that those features have been implemented.

**Changed files:**

- `ideas.txt`

## Update 280

**Date:** 2026-10-28. **Commit:** `9a0c46e505a55bf179a47139687c206bb1b613d3`.

**Change:** Added ability to log events for attendance

Calendar includes an account-owned attended-events log with manual entries and Log attendance from event details. Records include name, date, location, notes and takeaways, with search, editing and inline-confirmed removal. Removing attendance leaves the calendar event intact. Calendar-linked records have duplicate protection; full account reset clears attendance. GET/POST /api/event-attendance and PUT/DELETE /api/event-attendance/:id require a backend restart.

**Changed files:**

- `backend/accountReset.js`
- `backend/eventAttendance.js`
- `backend/server.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/EventAttendance.css`
- `frontend/src/components/EventAttendance.jsx`

## Update 279

**Date:** 2026-10-28. **Commit:** `35fb92de4ad604773e517558c1027d3a4de304d7`.

**Change:** Added suggested events to calendar

Suggested events appear on Calendar and Home: up to six loaded TXST events within 30 days, ordered by date, with times, locations and detail actions. Calendar suggestions follow the TXST source toggle; both surfaces respect removed events and the account-wide TXST removal setting. Loading, warning and empty states are included. These are chronological discovery suggestions, not AI-personalized recommendations.

**Changed files:**

- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/HomePage.jsx`
- `frontend/src/components/SuggestedEvents.css`
- `frontend/src/components/SuggestedEvents.jsx`

## Update 278

**Date:** 2026-10-28. **Commit:** `b699987457c70b026d258fc7b3d9c4179aa0f640`.

**Change:** Added an editable original template for resume

Added editable Word adaptations of Jake Gutierrez’s resume and Sourabh Bajaj’s developer resume. All / Built-in / From the web filters, original-source links and MIT license notices are included. License text is retained in Word description metadata. Adaptations use user-supplied content and are not official or pixel-identical Word editions. Sources: https://github.com/jakegut/resume and https://github.com/sb2nov/resume.

**Changed files:**

- `frontend/src/assets/resume-template-licenses.txt`
- `frontend/src/components/ResumeTemplateGallery.jsx`
- `frontend/src/components/ResumesPage.css`
- `frontend/src/lib/resumeTemplates.js`

## Update 277

**Date:** 2026-10-27. **Commit:** `37743761ffd2f1b2b7eb82e80145ceed5120bf87`.

**Change:** Added a career prep page

Career → Prep (#/prep) collects interview practice, resumes and templates, cover letters and saved jobs. Visited tools remain mounted while switching within Prep to preserve the practice session. Leaving Prep clears the current quiz; saved documents and jobs persist.

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/PrepPage.css`
- `frontend/src/components/PrepPage.jsx`
- `frontend/src/components/ResumeQuiz.jsx`
- `frontend/src/components/ResumesPage.jsx`

## Update 276

**Date:** 2026-10-27. **Commit:** `b5aabed84a49adb62024efdea083d5053ab66c1a`.

**Change:** Added ability to get quizzed on the resume

Resume/project interview practice accepts a saved document or pasted description, three difficulty levels and 3/5/8/10 questions. Features include hints, answers, Gemini feedback, strengths, improvements, coaching scores, example answers, navigation, skip/revisit and a session summary. POST /api/resumes/quiz checks ownership, AI scopes and saved Gemini credentials, with bounded requests, rate limiting, concurrency control, timeout and cancellation. Selected source content and saved text edits are sent; unsaved edits are excluded. Sessions are page-local. Feedback may be inaccurate and is not a hiring prediction. Restart the backend and configure a Gemini key.

**Changed files:**

- `backend/resumeQuiz.js`
- `backend/server.js`
- `frontend/src/components/ResumeQuiz.css`
- `frontend/src/components/ResumeQuiz.jsx`
- `frontend/src/components/ResumesPage.jsx`

## Update 275

**Date:** 2026-10-27. **Commit:** `03a23f4fd284a5792ebc1274e31b21dd89c29cb8`.

**Change:** Added multiple types of resume templates

Added Classic, Modern, Compact and Academic layouts with illustrative previews and content-preserving selection. Name, contact information, profile, experience, education, projects and skills generate an editable DOCX using the existing docx dependency. Empty sections are omitted; hyphen-prefixed lines become bullets. Saved templates appear in Resumes/Documents and can be selected for tailoring. Existing uploaded resumes also support Use as template. Template creation needs no AI key.

**Changed files:**

- `frontend/src/components/ResumeTemplateGallery.jsx`
- `frontend/src/components/ResumesPage.css`
- `frontend/src/components/ResumesPage.jsx`

## Update 274

**Date:** 2026-10-27. **Commit:** `e99cfa04a4cc25a39af7af7393cd318fdc363b2e`.

**Change:** Updating resumes to work with templates

Resume template workflow integration. The subsequent numbered template and syntax updates document completion of the picker and related corrections.

**Changed files:**

- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/components/ResumeTemplateGallery.jsx`
- `frontend/src/components/ResumesPage.css`
- `frontend/src/components/ResumesPage.jsx`
- `frontend/src/lib/resumeTemplates.js`

## Update 273

**Date:** 2026-10-27. **Commit:** `6e74ed54fc0d524bb0071d68ae344aed4312e34f`.

**Change:** Fixed minor syntax error

Syntax/implementation corrections and login-response handling: login/register use the shared API reader, request timeouts, token/user validation and email normalization. Vite returns JSON 503 responses when the backend is unreachable. Authentication checks JWT_SECRET and database readiness; malformed stored sessions are discarded. Restart frontend/backend. Clearer errors still require a working API, configured secret and database.

**Changed files:**

- `backend/server.js`
- `frontend/src/components/Auth.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/lib/apiResponse.js`
- `frontend/vite.config.js`

## Update 272

**Date:** 2026-10-26. **Commit:** `f7aa291f4d30c12f23abeffa480f717738239e67`.

**Change:** Improved pdf font matching for pdf editor

PDF replacement text recognizes Computer Modern variants including CMMI and uses bundled KaTeX-compatible font bytes for preview/export. Use font file accepts TTF/OTF data, retains it with saved annotations and restores preview fonts. Embedded fonts retain priority. Substitutes do not guarantee original outlines, and unsupported replacement glyphs may still block export. Exact font recovery requires original font data.

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/pdfExistingText.js`
- `frontend/src/lib/pdfFontCatalog.js`
- `frontend/src/lib/pdfReplacementFonts.js`
- `frontend/src/lib/pdfTextStyle.js`

## Update 271

**Date:** 2026-10-26. **Commit:** `20ec236a5dba2a439927173d43ae343aa03a4d0c`.

**Change:** Fixing website inside phones

Optional Electron desktop host places sandboxed WebContentsView pages inside the study phone, with actual navigation, zoom, bounds tracking and tab lifecycle handling. Website sessions are partitioned per account; reset clears website storage. Start the usual backend/frontend, install desktop dependencies and run npm start in desktop; see desktop/README.md. Regular browsers retain framing restrictions. Website/sign-in compatibility, including Chess.com, was not runtime-verified. Device permissions and downloads are disabled.

**Changed files:**

- `desktop/README.md`
- `desktop/main.cjs`
- `desktop/package.json`
- `desktop/preload.cjs`
- `frontend/src/components/NativePhonePage.jsx`
- `frontend/src/components/PhoneBrowser.css`
- `frontend/src/components/PhoneBrowser.jsx`
- `frontend/src/components/StudyPhone.jsx`

## Update 270

**Date:** 2026-10-26. **Commit:** `96a106439106f5fb1e8d7254a81b8309833d57bd`.

**Change:** Fixed phone shaking issue for emulator

**Changed files:**

- `README.md`
- `frontend/src/components/DocumentEditor.css`
- `frontend/src/components/PhoneBrowser.css`
- `frontend/src/components/PhoneBrowser.jsx`
- `frontend/src/components/StudyPhone.jsx`
- `frontend/src/lib/phoneWeb.js`

## Update 269

**Date:** 2026-10-26. **Commit:** `5117adb638dcc80f3455a7f47ce77669c260938a`.

**Change:** Updated phone with improved feature set

**Changed files:**

- `README.md`
- `backend/phoneReference.js`
- `frontend/src/components/PhoneBrowser.css`
- `frontend/src/components/PhoneBrowser.jsx`
- `frontend/src/components/PhoneToolkit.css`
- `frontend/src/components/PhoneToolkit.jsx`
- `frontend/src/components/StudyPhone.css`
- `frontend/src/components/StudyPhone.jsx`
- `frontend/src/hooks/usePhoneApps.js`
- `frontend/src/lib/phoneWeb.js`

## Update 268

**Date:** 2026-10-26. **Commit:** `8fe7c14d52e34144dd0d0ab10d76f5f239ba2aaf`.

**Change:** Added more complex features to the embedded phone

**Changed files:**

- `README.md`
- `frontend/src/components/PhoneBrowser.css`
- `frontend/src/components/PhoneBrowser.jsx`
- `frontend/src/components/StudyPhone.jsx`

## Update 267

**Date:** 2026-10-26. **Commit:** `68887582b05d9b5921f3093d4e55b11e0a0171f2`.

**Change:** Updated rendering logic for latex and markdown

**Changed files:**

- `README.md`
- `backend/phoneReference.js`
- `frontend/src/components/AssistantMarkdown.jsx`
- `frontend/src/components/StudyPhone.css`
- `frontend/src/components/StudyPhone.jsx`
- `frontend/src/lib/referenceMarkdown.js`

## Update 266

**Date:** 2026-10-26. **Commit:** `2a22cdb5213250193e612682462889e3146f47a1`.

**Change:** Updated references to redirect to wikipedia

**Changed files:**

- `README.md`
- `backend/phoneReference.js`
- `frontend/src/components/StudyPhone.jsx`

## Update 265

**Date:** 2026-10-26. **Commit:** `c7989a030ce6183caabe6dbdb75fa42ab404269e`.

**Change:** Attempt to save phone as the main device

**Changed files:**

- `README.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/phoneReference.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/StudyPhone.css`
- `frontend/src/components/StudyPhone.jsx`

## Update 264

**Date:** 2026-10-26. **Commit:** `e184a081c10efc33139089aa62fc22e7911cfadd`.

**Change:** Added option to open in normal tab as a fallback

**Changed files:**

- `README.md`
- `frontend/src/components/StudyPhone.css`
- `frontend/src/components/StudyPhone.jsx`

## Update 263

**Date:** 2026-10-26. **Commit:** `b311133d1430133c196a6e5e314c065ec0b02299`.

**Change:** Added a toggle for the study phone in accounts

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/NoteStudio.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/StudyPhone.jsx`
- `frontend/src/components/StudyPhoneSettings.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `ideas.txt`

## Update 262

**Date:** 2026-10-26. **Commit:** `c0f3d36f040eda2968972d578107067789edabb9`.

**Change:** Added an emulated phone while studying

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/NoteStudio.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/StudyPhone.css`
- `frontend/src/components/StudyPhone.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/lib/shortcuts.js`

## Update 261

**Date:** 2026-10-26. **Commit:** `1ee2a16e15a7996cfdf3681a6de61149e71b593f`.

**Change:** Fixed syntax error preventing startup

**Changed files:**

- `frontend/src/components/PDFGraph.jsx`

## Update 260

**Date:** 2026-10-26. **Commit:** `7aea42322d7e9e5af5a0802d754688374ef0c14d`.

**Change:** Updated to remove keyword for technical handbook

**Changed files:**

- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.md`
- `output/pdf/AssignmentTracker-Product-and-Technical-Handbook.pdf`
- `tmp/pdfs/build_handbook.py`
- `tmp/pdfs/handbook-map.json`
- `tmp/pdfs/review-1.png`
- `tmp/pdfs/review-2.png`
- `tmp/pdfs/review-3.png`
- `tmp/pdfs/revise_handbook.py`
- `tmp/pdfs/revised-01.png`
- `tmp/pdfs/revised-02.png`
- `tmp/pdfs/revised-03.png`
- `tmp/pdfs/revised-04.png`
- `tmp/pdfs/revised-05.png`
- `tmp/pdfs/revised-06.png`
- `tmp/pdfs/revised-07.png`
- `tmp/pdfs/revised-08.png`
- `tmp/pdfs/revised-09.png`
- `tmp/pdfs/revised-10.png`
- `tmp/pdfs/revised-11.png`
- `tmp/pdfs/revised-12.png`
- `tmp/pdfs/revised-13.png`
- `tmp/pdfs/revised-14.png`
- `tmp/pdfs/revised-15.png`
- `tmp/pdfs/revised-16.png`
- `tmp/pdfs/revised-17.png`
- `tmp/pdfs/revised-18.png`
- `tmp/pdfs/revised-19.png`
- `tmp/pdfs/revised-20.png`
- `tmp/pdfs/revised-21.png`
- `tmp/pdfs/revised-22.png`
- `tmp/pdfs/revised-23.png`
- `tmp/pdfs/revised-24.png`
- `tmp/pdfs/revised-25.png`
- `tmp/pdfs/revised-26.png`
- `tmp/pdfs/revised-27.png`
- `tmp/pdfs/revised-28.png`
- `tmp/pdfs/revised-29.png`
- `tmp/pdfs/revised-30.png`
- `tmp/pdfs/revised-31.png`
- `tmp/pdfs/revised-32.png`
- `tmp/pdfs/revised-33.png`
- `tmp/pdfs/revised-34.png`
- `tmp/pdfs/revised-35.png`
- `tmp/pdfs/revised-36.png`
- `tmp/pdfs/revised-37.png`
- `tmp/pdfs/revised-38.png`
- `tmp/pdfs/revised-39.png`
- `tmp/pdfs/revised-40.png`
- `tmp/pdfs/revised-41.png`
- `tmp/pdfs/revised-42.png`
- `tmp/pdfs/revised-43.png`
- `tmp/pdfs/revised-44.png`
- `tmp/pdfs/revised-45.png`
- `tmp/pdfs/revised-46.png`
- `tmp/pdfs/revised-47.png`
- `tmp/pdfs/revised-48.png`
- `tmp/pdfs/revised-49.png`
- `tmp/pdfs/revised-50.png`
- `tmp/pdfs/revised-51.png`
- `tmp/pdfs/revised-52.png`
- `tmp/pdfs/revised-53.png`
- `tmp/pdfs/revised-54.png`
- `tmp/pdfs/revised-55.png`
- `tmp/pdfs/revised-56.png`
- `tmp/pdfs/revised-57.png`

## Update 259

**Date:** 2026-10-26. **Commit:** `902a182ad953cde3581a248ebe847543dc11c836`.

**Change:** Created a handbook for platform

**Changed files:**

- `output/pdf/AssignmentTracker-Feature-and-Interview-Handbook.md`
- `output/pdf/AssignmentTracker-Feature-and-Interview-Handbook.pdf`
- `tmp/pdfs/build_handbook.py`
- `tmp/pdfs/contact-1.png`
- `tmp/pdfs/contact-2.png`
- `tmp/pdfs/contact-3.png`
- `tmp/pdfs/detail.png`
- `tmp/pdfs/final-01.png`
- `tmp/pdfs/final-02.png`
- `tmp/pdfs/final-03.png`
- `tmp/pdfs/final-04.png`
- `tmp/pdfs/final-05.png`
- `tmp/pdfs/final-06.png`
- `tmp/pdfs/final-07.png`
- `tmp/pdfs/final-08.png`
- `tmp/pdfs/final-09.png`
- `tmp/pdfs/final-10.png`
- `tmp/pdfs/final-11.png`
- `tmp/pdfs/final-12.png`
- `tmp/pdfs/final-13.png`
- `tmp/pdfs/final-14.png`
- `tmp/pdfs/final-15.png`
- `tmp/pdfs/final-16.png`
- `tmp/pdfs/final-17.png`
- `tmp/pdfs/final-18.png`
- `tmp/pdfs/final-19.png`
- `tmp/pdfs/final-20.png`
- `tmp/pdfs/final-21.png`
- `tmp/pdfs/final-22.png`
- `tmp/pdfs/final-23.png`
- `tmp/pdfs/final-24.png`
- `tmp/pdfs/final-25.png`
- `tmp/pdfs/final-26.png`
- `tmp/pdfs/final-27.png`
- `tmp/pdfs/final-28.png`
- `tmp/pdfs/final-29.png`
- `tmp/pdfs/final-30.png`
- `tmp/pdfs/final-31.png`
- `tmp/pdfs/final-32.png`
- `tmp/pdfs/final-33.png`
- `tmp/pdfs/final-34.png`
- `tmp/pdfs/final-35.png`
- `tmp/pdfs/final-36.png`
- `tmp/pdfs/final-37.png`
- `tmp/pdfs/final-38.png`
- `tmp/pdfs/final-39.png`
- `tmp/pdfs/final-40.png`
- `tmp/pdfs/final-41.png`
- `tmp/pdfs/final-42.png`
- `tmp/pdfs/final-43.png`
- `tmp/pdfs/final-44.png`
- `tmp/pdfs/final-45.png`
- `tmp/pdfs/final-46.png`
- `tmp/pdfs/final-47.png`
- `tmp/pdfs/final-48.png`
- `tmp/pdfs/final-49.png`
- `tmp/pdfs/final-50.png`
- `tmp/pdfs/final-51.png`
- `tmp/pdfs/final-52.png`
- `tmp/pdfs/final-53.png`
- `tmp/pdfs/final-54.png`
- `tmp/pdfs/final-55.png`
- `tmp/pdfs/final-56.png`
- `tmp/pdfs/final-57.png`
- `tmp/pdfs/final-contact-1.png`
- `tmp/pdfs/final-contact-2.png`
- `tmp/pdfs/final-contact-3.png`
- `tmp/pdfs/handbook-01.png`
- `tmp/pdfs/handbook-02.png`
- `tmp/pdfs/handbook-03.png`
- `tmp/pdfs/handbook-04.png`
- `tmp/pdfs/handbook-05.png`
- `tmp/pdfs/handbook-06.png`
- `tmp/pdfs/handbook-07.png`
- `tmp/pdfs/handbook-08.png`
- `tmp/pdfs/handbook-09.png`
- `tmp/pdfs/handbook-10.png`
- `tmp/pdfs/handbook-11.png`
- `tmp/pdfs/handbook-12.png`
- `tmp/pdfs/handbook-13.png`
- `tmp/pdfs/handbook-14.png`
- `tmp/pdfs/handbook-15.png`
- `tmp/pdfs/handbook-16.png`
- `tmp/pdfs/handbook-17.png`
- `tmp/pdfs/handbook-18.png`
- `tmp/pdfs/handbook-19.png`
- `tmp/pdfs/handbook-20.png`
- `tmp/pdfs/handbook-21.png`
- `tmp/pdfs/handbook-22.png`
- `tmp/pdfs/handbook-23.png`
- `tmp/pdfs/handbook-24.png`
- `tmp/pdfs/handbook-25.png`
- `tmp/pdfs/handbook-26.png`
- `tmp/pdfs/handbook-27.png`
- `tmp/pdfs/handbook-28.png`
- `tmp/pdfs/handbook-29.png`
- `tmp/pdfs/handbook-30.png`
- `tmp/pdfs/handbook-31.png`
- `tmp/pdfs/handbook-32.png`
- `tmp/pdfs/handbook-33.png`
- `tmp/pdfs/handbook-34.png`
- `tmp/pdfs/handbook-35.png`
- `tmp/pdfs/handbook-36.png`
- `tmp/pdfs/handbook-37.png`
- `tmp/pdfs/handbook-38.png`
- `tmp/pdfs/handbook-39.png`
- `tmp/pdfs/handbook-40.png`
- `tmp/pdfs/handbook-41.png`
- `tmp/pdfs/handbook-42.png`
- `tmp/pdfs/handbook-43.png`
- `tmp/pdfs/handbook-44.png`
- `tmp/pdfs/handbook-45.png`
- `tmp/pdfs/handbook-46.png`
- `tmp/pdfs/handbook-47.png`
- `tmp/pdfs/handbook-48.png`
- `tmp/pdfs/handbook-49.png`
- `tmp/pdfs/handbook-50.png`
- `tmp/pdfs/handbook-51.png`
- `tmp/pdfs/handbook-52.png`
- `tmp/pdfs/handbook-53.png`
- `tmp/pdfs/handbook-54.png`
- `tmp/pdfs/handbook-55.png`
- `tmp/pdfs/handbook-56.png`
- `tmp/pdfs/handbook-57.png`
- `tmp/pdfs/handbook-58.png`
- `tmp/pdfs/handbook-59.png`
- `tmp/pdfs/handbook-60.png`
- `tmp/pdfs/handbook-61.png`
- `tmp/pdfs/handbook-map.json`

## Update 258

**Date:** 2026-10-25. **Commit:** `da2648780244c6060a5fdbd57a5a6515be9642bb`.

**Change:** Added ability to add media to folder descs

**Changed files:**

- `README.md`
- `backend/folderAttachments.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/FolderAttachments.css`
- `frontend/src/components/FolderAttachments.jsx`
- `frontend/src/components/FolderDescription.jsx`
- `frontend/src/components/FolderHierarchyControls.jsx`

## Update 257

**Date:** 2026-10-25. **Commit:** `ebbb626b017481b25ac41440a3c8a2bba185437f`.

**Change:** Added ability to give each folder a description

**Changed files:**

- `README.md`
- `backend/folderHierarchy.js`
- `backend/globalSearch.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/FolderDescription.css`
- `frontend/src/components/FolderDescription.jsx`
- `frontend/src/components/FolderHierarchyControls.jsx`
- `frontend/src/components/UploadFolderPicker.jsx`

## Update 256

**Date:** 2026-10-25. **Commit:** `ab9e086f13145215b96ff66a5e0a2bdf32977e57`.

**Change:** Added ability to toggle in progress bar

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/TaskDisplaySettings.jsx`

## Update 255

**Date:** 2026-10-25. **Commit:** `553704c8f7dfc70c55625deed3d3810745f7f7ad`.

**Change:** Fixed syntax error in Note Studio file

**Changed files:**

- `frontend/src/components/NoteStudio.jsx`

## Update 254

**Date:** 2026-10-25. **Commit:** `761fc74ba6dafa4eaabc7896c42b043cc45bc0b0`.

**Change:** Updating ideas with finished ideas

**Changed files:**

- `ideas.txt`

## Update 253

**Date:** 2026-10-25. **Commit:** `bf6ef832f9ff81c7a6e7852381707d20cb5c9ece`.

**Change:** Implemented new folder when new doc feature

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/OneNoteImport.jsx`
- `frontend/src/components/PDFUploadModal.jsx`
- `frontend/src/components/UploadFolderPicker.css`
- `frontend/src/components/UploadFolderPicker.jsx`

## Update 252

**Date:** 2026-10-25. **Commit:** `667372d3a94a2ed65e5b844e8f5bbd61cc815cc2`.

**Change:** Added the ability to save the location when saving

**Changed files:**

- `README.md`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/CoverLettersPage.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/MarkdownPDFCreator.jsx`
- `frontend/src/components/NoteStudio.jsx`
- `frontend/src/components/OneNoteImport.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFGraph.jsx`
- `frontend/src/components/ResumesPage.jsx`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/lib/documentFormats.js`
- `frontend/src/lib/download.css`
- `frontend/src/lib/download.js`

## Update 251

**Date:** 2026-10-25. **Commit:** `f32b133219ae30cf543e80f497b78abd9d3d716a`.

**Change:** Updated formatting of existing typed notes

**Changed files:**

- `README.md`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/MarkdownPDFCreator.jsx`
- `frontend/src/components/NoteStudio.css`
- `frontend/src/components/NoteStudio.jsx`
- `frontend/src/lib/noteTemplates.js`

## Update 250

**Date:** 2026-10-25. **Commit:** `d38722e18efc4128f8ae56610b74863892a6a442`.

**Change:** Implemented study stars for topics and questions

**Changed files:**

- `backend/accountReset.js`
- `backend/globalSearch.js`
- `backend/server.js`
- `backend/study.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/GlobalSearch.jsx`
- `frontend/src/components/StudyPage.css`
- `frontend/src/components/StudyPage.jsx`
- `frontend/src/lib/study.js`

## Update 249

**Date:** 2026-10-25. **Commit:** `1308bf12d42ec3688fa2117abb6d8ff17a992faf`.

**Change:** Added company research and tailoring for covers

**Changed files:**

- `README.md`
- `backend/companyResearch.js`
- `backend/coverLetterGeneration.js`
- `backend/coverLetterPrompt.js`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 248

**Date:** 2026-10-25. **Commit:** `e2b57278091c3d1c4094e40190bf4f3ed9321e0b`.

**Change:** Implemented company website research for tailoring

**Changed files:**

- `README.md`
- `backend/companyResearch.js`
- `backend/coverLetterGeneration.js`
- `backend/jobs.js`
- `backend/resumePrompt.js`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 247

**Date:** 2026-10-25. **Commit:** `ba1877893129e07af6693ea1f32338011693daa4`.

**Change:** Created a search bar for all abilities

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/globalSearch.js`
- `backend/jobs.js`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/searchTextWorker.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.css`
- `frontend/src/components/AppNavigation.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/GlobalSearch.css`
- `frontend/src/components/GlobalSearch.jsx`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/ShortcutsPage.jsx`
- `frontend/src/lib/editorBridge.js`
- `frontend/src/lib/shortcuts.js`

## Update 246

**Date:** 2026-10-25. **Commit:** `f2c05d5db9f536a92f309abb4cc8694fd20611ae`.

**Change:** Improved the task bar for better UIs

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/AppNavigation.css`
- `frontend/src/components/AppNavigation.jsx`

## Update 245

**Date:** 2026-10-25. **Commit:** `b7ce45fa463311def7b650953757302650ebca68`.

**Change:** Created a proper home dashboard

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/HomePage.css`
- `frontend/src/components/HomePage.jsx`

## Update 244

**Date:** 2026-10-25. **Commit:** `9809c0608f4fffd81916f175c9fe9be0bf0543b0`.

**Change:** Implemented subfolders for documents and tasks

**Changed files:**

- `README.md`
- `backend/folderHierarchy.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/FolderHierarchyControls.css`
- `frontend/src/components/FolderHierarchyControls.jsx`
- `frontend/src/components/FolderParentSelect.jsx`
- `frontend/src/lib/folderHierarchy.js`

## Update 243

**Date:** 2026-10-25. **Commit:** `7bdaf8bb02eed22875d4f02ad2b16ae50d456f3c`.

**Change:** Added support for annotated pdfs

**Changed files:**

- `README.md`
- `backend/coverLetterGeneration.js`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/lib/tailoringTemplateRuns.js`

## Update 242

**Date:** 2026-10-25. **Commit:** `75c8e104b043b13cee01d3f5789caf7b22467825`.

**Change:** Added ability to cater resumes to jobs

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/accountReset.js`
- `backend/coverLetterGeneration.js`
- `backend/resumePrompt.js`
- `backend/server.js`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/components/ResumesPage.jsx`
- `frontend/src/lib/coverLetterPdfLayout.js`

## Update 241

**Date:** 2026-10-25. **Commit:** `f73d4d1e98311f0af5d716c85013c6c6debb327d`.

**Change:** Added ability to add separate F1 events

**Changed files:**

- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/F1SeasonImport.jsx`

## Update 240

**Date:** 2026-10-25. **Commit:** `a4adc396a59d245865c707fc9a9fc0e80a528908`.

**Change:** Added ability to create calendar categories

**Changed files:**

- `backend/accountReset.js`
- `backend/calendarCategories.js`
- `backend/calendarEntries.js`
- `backend/calendarHistory.js`
- `backend/calendarSeries.js`
- `backend/f1Calendar.js`
- `backend/server.js`
- `frontend/src/components/CalendarCategories.jsx`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/F1SeasonImport.jsx`
- `frontend/src/lib/calendar.js`

## Update 239

**Date:** 2026-10-25. **Commit:** `187cf5d1d61e058d51b419175e1d2aa6ef2636fb`.

**Change:** Added the ability to add sports events

**Changed files:**

- `backend/calendarEntries.js`
- `backend/calendarSeries.js`
- `backend/server.js`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/calendar.js`

## Update 238

**Date:** 2026-10-24. **Commit:** `6734007e884d5431dead0ec03b49029c431e25a9`.

**Change:** Fixed copy text feature for pdf editor with format

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFSelectableLayer.jsx`
- `frontend/src/lib/pdfCopyText.js`

## Update 237

**Date:** 2026-10-24. **Commit:** `dfb02cc39dc8c5e41ce37c70c1e2102012c441b7`.

**Change:** Fixed wrapping logic for copying lines

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFSelectableLayer.jsx`
- `frontend/src/lib/pdfCopyText.js`

## Update 236

**Date:** 2026-10-24. **Commit:** `b875f6bfa06977edb8e5677d9c298746061dc387`.

**Change:** Added more ideas for the future of the platform

**Changed files:**

- `ideas.txt`

## Update 235

**Date:** 2026-10-24. **Commit:** `1a50ff1bc6aaabee80e7004cb4fa6f17bc58a22e`.

**Change:** Improved select text feature to work with all text

**Changed files:**

- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFSelectableLayer.jsx`
- `frontend/src/lib/pdfSelectableText.js`

## Update 234

**Date:** 2026-10-24. **Commit:** `bbae8c87d7321701ebb7b7eadb90e2657fa2173c`.

**Change:** Created a select text tool in pdf editor

**Changed files:**

- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfSelectableText.js`

## Update 233

**Date:** 2026-10-24. **Commit:** `7f761a565fc279325a65c5e318c9b863fdb4da5b`.

**Change:** Added pdf cleanup feature

**Changed files:**

- `backend/pdfCleanup.js`
- `backend/server.js`
- `frontend/src/components/PDFCleanup.css`
- `frontend/src/components/PDFCleanup.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfCleanup.js`

## Update 232

**Date:** 2026-10-24. **Commit:** `ffb3a897b2625b858f2423297f063f3f3bf05480`.

**Change:** Added clean up a letter feature

**Changed files:**

- `backend/coverLetterGeneration.js`
- `backend/coverLetterPrompt.js`
- `frontend/src/components/CoverLetterGenerator.css`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 231

**Date:** 2026-10-24. **Commit:** `cc218aa9af4b94c623155441cf36195c96681fd1`.

**Change:** Fixed formatting issues for generated cover letter

**Changed files:**

- `backend/coverLetterGeneration.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/coverLetterPdfLayout.js`
- `frontend/src/lib/coverLetterText.js`
- `frontend/src/lib/wordTemplateEditor.js`

## Update 230

**Date:** 2026-10-24. **Commit:** `42e024885b047645a33828a3a7de7620c0c33f41`.

**Change:** Fixed choppy letter boxes with one text box

**Changed files:**

- `backend/coverLetterGeneration.js`
- `frontend/src/components/CoverLetterGenerator.css`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/lib/coverLetterText.js`

## Update 229

**Date:** 2026-10-24. **Commit:** `6c2cab1be89c0efd913cbd03722a58bbb6959030`.

**Change:** Fixed

**Changed files:**

- `backend/coverLetterGeneration.js`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 228

**Date:** 2026-10-24. **Commit:** `412462ea16d0b90498b0006c01c902f4e11d611c`.

**Change:** Added an error detais dropdown for cover letters

**Changed files:**

- `backend/coverLetterGeneration.js`
- `frontend/src/components/CoverLetterError.jsx`
- `frontend/src/components/CoverLetterGenerator.css`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 227

**Date:** 2026-10-24. **Commit:** `d4c184792057668c0ad252430d8387af475f3e6d`.

**Change:** Improved response overhead and shortened prompt

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/coverLetterGeneration.js`
- `backend/coverLetterPrompt.js`
- `frontend/src/components/CoverLetterGenerator.jsx`

## Update 226

**Date:** 2026-10-24. **Commit:** `3561bd30bf4dd52304c2188f5bed96c0db07e517`.

**Change:** Added an AI toggle for pdf parsing for jobs

**Changed files:**

- `README.md`
- `backend/jobFileImport.js`
- `backend/server.js`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/JobFileImport.jsx`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`

## Update 225

**Date:** 2026-10-24. **Commit:** `d6812c80319d1def7a04a13eb069f7fe4e3580f8`.

**Change:** Extended attempt to improve parser for pdf input

**Changed files:**

- `README.md`
- `backend/jobHeaderFields.js`
- `frontend/src/components/JobFileImport.jsx`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/lib/jobParsing/jobHeaderFields.js`
- `frontend/src/lib/jobParsing/jobLayoutParser.js`
- `frontend/src/lib/jobParsing/jobTextParser.js`
- `frontend/src/lib/localJobFile.js`

## Update 224

**Date:** 2026-10-24. **Commit:** `d0b683696e6694f6dd610e454b1966be5b6d4fb0`.

**Change:** Tried to improve parser logic for pdf for jobs

**Changed files:**

- `README.md`
- `backend/jobHeaderFields.js`
- `backend/jobLayoutParser.js`
- `backend/jobTextParser.js`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`

## Update 223

**Date:** 2026-10-24. **Commit:** `aea9a3302ee5333a7b7622b28809c39481bceffa`.

**Change:** Updated parser logic for job imports

**Changed files:**

- `README.md`
- `backend/handshakeJobs.js`
- `backend/jobLayoutParser.js`
- `backend/jobTextParser.js`
- `backend/jobs.js`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/lib/jobDocumentLayout.js`
- `frontend/src/lib/localJobFile.js`

## Update 222

**Date:** 2026-10-24. **Commit:** `28e3bd3f9f87df4c4a254facb5b0bfdf2bd29617`.

**Change:** Improved PDF parser for job imports

**Changed files:**

- `README.md`
- `backend/handshakeJobs.js`
- `backend/jobExtraction.js`
- `backend/jobTextParser.js`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/lib/localJobFile.js`

## Update 221

**Date:** 2026-10-24. **Commit:** `cebf2f3a71b8bd25955a6466680c865bcec378d0`.

**Change:** Attempt to implement local scanning for pdfs

**Changed files:**

- `README.md`
- `backend/jobExtraction.js`
- `backend/jobFileImport.js`
- `backend/jobs.js`
- `backend/server.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/JobFileImport.jsx`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/lib/localJobFile.js`

## Update 220

**Date:** 2026-10-24. **Commit:** `bc7f79a8451f5a9ebd55da0d7f6a7b0ef9be0786`.

**Change:** Added ability to export a job from a pdf or image

**Changed files:**

- `README.md`
- `backend/jobFileImport.js`
- `backend/server.js`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/JobFileImport.jsx`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`

## Update 219

**Date:** 2026-10-24. **Commit:** `947bee1dab66eb476dcfb002b79b466ab470e222`.

**Change:** Added Handshake specific jon import handling

**Changed files:**

- `README.md`
- `backend/handshakeJobs.js`
- `backend/jobExtraction.js`
- `backend/jobs.js`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`

## Update 218

**Date:** 2026-10-24. **Commit:** `0b0acf9627979dc84aa96b8080a701942f1515fd`.

**Change:** Developed cover letter generator

**Changed files:**

- `README.md`
- `backend/coverLetterGeneration.js`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `ideas.txt`

## Update 217

**Date:** 2026-10-24. **Commit:** `e57fce92a5c7ec19c796353216bf650a9ed76bbd`.

**Change:** Created a tailored cover letter generator

**Changed files:**

- `README.md`
- `backend/coverLetterGeneration.js`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/server.js`
- `frontend/src/components/CoverLetterGenerator.css`
- `frontend/src/components/CoverLetterGenerator.jsx`
- `frontend/src/components/CoverLettersPage.jsx`
- `frontend/src/components/PDFEditor.jsx`

## Update 216

**Date:** 2026-10-24. **Commit:** `71b912053151f7ab75603d95a8b75ef117aeffde`.

**Change:** Fixed minor bug with multiple uploads

**Changed files:**

- `frontend/src/components/CoverLettersPage.jsx`
- `frontend/src/components/ResumesPage.css`

## Update 215

**Date:** 2026-10-24. **Commit:** `657b66137f540708d25aefda786cc106bc49348b`.

**Change:** Added multiple cover letter uploads

**Changed files:**

- `frontend/src/components/CoverLettersPage.jsx`
- `frontend/src/components/ResumesPage.css`

## Update 214

**Date:** 2026-10-24. **Commit:** `eea415ab83d5415f3cd8cd7e6427133c144e1496`.

**Change:** Added ability to make cover letters

**Changed files:**

- `README.md`
- `backend/aiAccess.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/CoverLettersPage.jsx`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/components/ResumesPage.jsx`

## Update 213

**Date:** 2026-10-24. **Commit:** `bd918b4685fdee991874998cc7cded3719d649e2`.

**Change:** Updated importer with better analysis function

**Changed files:**

- `README.md`
- `backend/jobExtraction.js`
- `backend/jobs.js`
- `backend/package-lock.json`
- `backend/package.json`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`

## Update 212

**Date:** 2026-10-24. **Commit:** `c96275362e72f736d1f2a6bbc5f43fa7ab4a9d77`.

**Change:** Added the ability to get jobs by link

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/jobs.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/JobsPage.css`
- `frontend/src/components/JobsPage.jsx`
- `frontend/src/components/ResumesPage.css`
- `frontend/src/components/ResumesPage.jsx`

## Update 211

**Date:** 2026-10-24. **Commit:** `29d67b635076e81d09e73d8ea2ce5aa517abb95f`.

**Change:** Added automatic detection for pdfs

**Changed files:**

- `README.md`
- `frontend/src/lib/pdfExistingText.js`
- `frontend/src/lib/pdfPeerFont.js`

## Update 210

**Date:** 2026-10-24. **Commit:** `511da49c5b534f4c6d14c45c7f13e3a480f6fea3`.

**Change:** Added more fonts for analysis to pdf editor

**Changed files:**

- `README.md`
- `frontend/src/lib/pdfExistingText.js`
- `frontend/src/lib/pdfFontCatalog.js`
- `frontend/src/lib/pdfTextStyle.js`

## Update 209

**Date:** 2026-10-23. **Commit:** `ec11349276bda9fad86d101c200e5e12b132e357`.

**Change:** Fixed tasks to make wrap toggle instead of auto

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 208

**Date:** 2026-10-23. **Commit:** `1d0704d3079a79555f2af607f283a1d3982ccf4a`.

**Change:** Updated tasks page to wrap around with title

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 207

**Date:** 2026-10-23. **Commit:** `74a8d2c71c0bd2805ec44c776672cb78d78bc90d`.

**Change:** Implemented function calculating

**Changed files:**

- `frontend/src/components/PDFCalculator.css`
- `frontend/src/components/PDFCalculator.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 206

**Date:** 2026-10-23. **Commit:** `fd170370a5932a44c895581248cf44b290689784`.

**Change:** Added vertical align for toolbar

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 205

**Date:** 2026-10-23. **Commit:** `5a57d2a1d0032e587d2a7e46998c58b498f0500f`.

**Change:** Added ability to change location of toolbar

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 204

**Date:** 2026-10-23. **Commit:** `3bd081b1ec9ba5c0d4e51ede76fa64c0d411e40f`.

**Change:** Fixed syntax error with timer

**Changed files:**

- `frontend/src/components/PDFCountdown.jsx`

## Update 203

**Date:** 2026-10-23. **Commit:** `dd1622c43c9f68cb56501a166008f4da6e8c7425`.

**Change:** Added a countdown timer

**Changed files:**

- `frontend/src/components/PDFCountdown.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 202

**Date:** 2026-10-23. **Commit:** `41ffc4831799efa5f59ca1dd6e0794ab8a76129a`.

**Change:** Added a timer and clock feature

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFEditorClock.jsx`
- `frontend/src/components/PDFStopwatch.jsx`

## Update 201

**Date:** 2026-10-22. **Commit:** `d4b8daa4ec4685f024ccea3028f4b1e4e39b826d`.

**Change:** Improved local recognition when possible

**Changed files:**

- `backend/mathRecognition.js`
- `frontend/src/lib/mathSelectionImage.js`

## Update 200

**Date:** 2026-10-22. **Commit:** `e2da93bf55b7c031aa7b7831914e02d7d4e26215`.

**Change:** Added support for computer dragging

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFGraph.jsx`

## Update 199

**Date:** 2026-10-22. **Commit:** `0250778bb20c773dc31d630c905dd660b87dee3b`.

**Change:** Added the ability to auto graph an equation

**Changed files:**

- `README.md`
- `backend/mathRecognition.js`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFGraph.css`
- `frontend/src/components/PDFGraph.jsx`
- `frontend/src/lib/pdfGraph.js`

## Update 198

**Date:** 2026-10-21. **Commit:** `c467c23a7320318179ec6577097646cc3e83a4e4`.

**Change:** Added a connection to LinkedIn and GitHub

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/accountConnections.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountConnections.css`
- `frontend/src/components/AccountConnections.jsx`

## Update 197

**Date:** 2026-10-21. **Commit:** `0c44677baaab33f1260fbac291a227de9f3beffb`.

**Change:** Added smoother finger scrolling for pages

**Changed files:**

- `README.md`
- `frontend/src/hooks/usePDFTouchInput.js`

## Update 196

**Date:** 2026-10-21. **Commit:** `1b3d89d7e907e8ae343d6a4379f659a4df01cedf`.

**Change:** Added smooth finger scrolling for pdf editor

**Changed files:**

- `README.md`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFFingerMode.jsx`
- `frontend/src/hooks/usePDFTouchInput.js`

## Update 195

**Date:** 2026-10-21. **Commit:** `b7ff9f2e9eeded9cbc100e560bdd66926b708654`.

**Change:** Fixing latency issues with efficiency improvements

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInkLayer.jsx`
- `frontend/src/components/PDFReferencePane.jsx`
- `frontend/src/lib/annotationSerializer.js`
- `frontend/src/lib/pdfEraser.js`
- `frontend/src/workers/annotationSerializer.js`

## Update 194

**Date:** 2026-10-21. **Commit:** `dda572f33b2decc11e2c145a41901091b9f117e4`.

**Change:** Added an automatic straight line detector

**Changed files:**

- `README.md`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/lib/pdfStraightLine.js`

## Update 193

**Date:** 2026-10-21. **Commit:** `9806ef0ebd697d09f36afa89baac161e12c8fe17`.

**Change:** Fixed bug with disappearing annotations

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 192

**Date:** 2026-10-21. **Commit:** `e74712eba421aa3984dca363bb90ce5b7cef42b5`.

**Change:** Attempt to fix bugs with auto focus

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 191

**Date:** 2026-10-21. **Commit:** `8ca5f00a39860ab5229777ad7ce6046404d629dc`.

**Change:** Implemented auto adjust for pages instead of click

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.jsx`

## Update 190

**Date:** 2026-10-21. **Commit:** `b9d09a061fe924534aab899eb7bbec3cda87bb43`.

**Change:** Added AI enabling section to accounts page

**Changed files:**

- `README.md`
- `backend/aiAccess.js`
- `backend/assistant.js`
- `backend/assistantEditor.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountAIAccess.css`
- `frontend/src/components/AccountAIAccess.jsx`
- `frontend/src/components/AssistantChat.jsx`

## Update 189

**Date:** 2026-10-21. **Commit:** `791195c67b2299485051a49d8bd26e2c7f63fe01`.

**Change:** Added AI Assistant editing for documents

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `backend/assistantEditor.js`
- `backend/server.js`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/editorBridge.js`
- `frontend/src/lib/pdfExistingText.js`

## Update 188

**Date:** 2026-10-21. **Commit:** `e82f0ec75fa75b9ef62630f972d9df973cfa14b1`.

**Change:** Updated PDF editor to support original font

**Changed files:**

- `README.md`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/pdfExistingText.js`
- `frontend/src/lib/pdfTextStyle.js`

## Update 187

**Date:** 2026-10-21. **Commit:** `c6d72d08abb3f1458c19b978a909cd092cb05589`.

**Change:** Added ability to change existing text in pdf files

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/pdfExistingText.js`

## Update 186

**Date:** 2026-10-21. **Commit:** `5e2b57901973f4095bb1b767cce4a6fd27fba297`.

**Change:** Added ability to store resumes for the user

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/ResumesPage.css`
- `frontend/src/components/ResumesPage.jsx`

## Update 185

**Date:** 2026-10-21. **Commit:** `fc1c4cb52532cf0eb7ab8ef09563fd9e60e2873c`.

**Change:** Added resumes section to navigation

**Changed files:**

- `frontend/src/App.jsx`

## Update 184

**Date:** 2026-10-21. **Commit:** `37fa9449b3053819b767713816952e05e1569c1f`.

**Change:** Added undo deletion for tasks

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/server.js`
- `backend/taskDeletionRecovery.js`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/components/TaskDeletionUndo.jsx`
- `ideas.txt`

## Update 183

**Date:** 2026-10-21. **Commit:** `81cb062704246060d3efaa69268e958f45e65fa7`.

**Change:** Fixed OneNote import with proper annotations

**Changed files:**

- `README.md`
- `backend/scripts/export_onenote.ps1`
- `frontend/src/components/OneNoteImport.jsx`
- `ideas.txt`

## Update 182

**Date:** 2026-10-21. **Commit:** `1b9b519702e349e4abe10599f93530495d8f1fde`.

**Change:** Added shrink toolbar to the pdf editor

**Changed files:**

- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`

## Update 181

**Date:** 2026-10-21. **Commit:** `b8fc6cea9215ee79451f69324a5c4e46bd3f1fcf`.

**Change:** Updated ideas with new features for the future

**Changed files:**

- `ideas.txt`

## Update 180

**Date:** 2026-10-21. **Commit:** `18da5df32366d6af5c2e7171167fceb6043a3150`.

**Change:** Updated backend to try to fix import OneNote issue

**Changed files:**

- `README.md`
- `backend/oneNoteImport.js`
- `backend/scripts/export_onenote.ps1`
- `backend/scripts/import_onenote.py`
- `frontend/src/components/OneNoteImport.jsx`

## Update 179

**Date:** 2026-10-20. **Commit:** `1176c01e4f2fd63d8c237f5547f78d87031f3822`.

**Change:** Fixed OneNote automation calls

**Changed files:**

- `README.md`
- `backend/oneNoteImport.js`
- `backend/scripts/export_onenote.ps1`
- `backend/scripts/import_onenote.py`

## Update 178

**Date:** 2026-10-20. **Commit:** `70a6b6da7d54d5d12958477d374bcc276e26d986`.

**Change:** Fixed support for OneNote imports

**Changed files:**

- `README.md`
- `backend/oneNoteImport.js`
- `backend/scripts/export_onenote.ps1`
- `backend/scripts/import_onenote.py`
- `frontend/src/components/OneNoteImport.css`
- `frontend/src/components/OneNoteImport.jsx`

## Update 177

**Date:** 2026-10-20. **Commit:** `d22cd3eaef6f22bdfc079818821eea18cb36a6e7`.

**Change:** Added support for one files

**Changed files:**

- `README.md`
- `backend/oneNoteImport.js`
- `backend/scripts/import_onenote.py`
- `frontend/src/components/OneNoteImport.jsx`
- `frontend/src/components/PDFUploadModal.jsx`

## Update 176

**Date:** 2026-10-20. **Commit:** `9d4b0883e59064d8ee868f5e12c6a8d01e748fcd`.

**Change:** Created import ability through OneNote

**Changed files:**

- `.gitignore`
- `README.md`
- `backend/oneNoteImport.js`
- `backend/requirements-onenote.txt`
- `backend/scripts/import_onenote.py`
- `backend/server.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/OneNoteImport.css`
- `frontend/src/components/OneNoteImport.jsx`

## Update 175

**Date:** 2026-10-20. **Commit:** `98e2517b43f18b6beeac36069a22d9feb426e234`.

**Change:** Added ability to add recurring events to calendar

**Changed files:**

- `backend/calendarHistory.js`
- `backend/calendarSeries.js`
- `backend/server.js`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/CalendarRecurrence.jsx`
- `frontend/src/lib/calendarRecurrence.js`

## Update 174

**Date:** 2026-10-20. **Commit:** `6ba638b74cf83b1d03bcec69cb1b9a037c120230`.

**Change:** Added color picker for calendar appointments

**Changed files:**

- `backend/accountReset.js`
- `backend/calendarColors.js`
- `backend/calendarHistory.js`
- `backend/server.js`
- `frontend/src/components/CalendarColorPicker.jsx`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/hooks/useCalendarColors.js`
- `frontend/src/lib/calendar.js`
- `ideas.txt`

## Update 173

**Date:** 2026-10-19. **Commit:** `23bc64e40117a280816a56ce5ef39f775e82c1d0`.

**Change:** Adding ideas for the future

**Changed files:**

- `ideas.txt`

## Update 172

**Date:** 2026-10-19. **Commit:** `04fe764ee67ae29b793875cf65a8c5a74969a227`.

**Change:** Improved UI for the pdf editor

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEditorChrome.css`
- `frontend/src/components/PDFEditorChrome.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`

## Update 171

**Date:** 2026-10-19. **Commit:** `f7723c94811cc902b389983301016a72b8904a50`.

**Change:** Removed redundant ask AI Assistant button

**Changed files:**

- `frontend/src/App.jsx`

## Update 170

**Date:** 2026-10-19. **Commit:** `c0acd462bd63cac4fa994ccdefb5a7311afd83e4`.

**Change:** Added logic from Excalidraw for draw detection

**Changed files:**

- `frontend/public/licenses/excalidraw.txt`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/hooks/usePDFTouchInput.js`
- `frontend/src/lib/vendor/excalidraw/LICENSE`
- `frontend/src/lib/vendor/excalidraw/SOURCE.md`
- `frontend/src/lib/vendor/excalidraw/pointerInput.js`

## Update 169

**Date:** 2026-10-19. **Commit:** `6834ccb3dfc24d88d4416cdb40b3a05a933e2c33`.

**Change:** Improving logic to check for strokes in pdf editor

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFFingerMode.jsx`
- `frontend/src/hooks/usePDFTouchInput.js`

## Update 168

**Date:** 2026-10-19. **Commit:** `d7cd01f217f6b693c2df2a9d74338156582ca737`.

**Change:** Developed a prominent side view button

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 167

**Date:** 2026-10-19. **Commit:** `d22d170d65e066422cab32b76fa82ba1d26b044e`.

**Change:** Implemented a side view feature for pages

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFReferencePane.css`
- `frontend/src/components/PDFReferencePane.jsx`

## Update 166

**Date:** 2026-10-19. **Commit:** `c76e635d7fca4b395b31c384977f4a390f0adcad`.

**Change:** Improved recognition for finger inputs for pdfs

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFFingerMode.jsx`
- `frontend/src/hooks/usePDFTouchInput.js`

## Update 165

**Date:** 2026-10-19. **Commit:** `57bd895aca9ae71c27cbaf3048c8cc3138025ad6`.

**Change:** Improved support and customizability for styluses

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFStylusSettings.css`
- `frontend/src/components/PDFStylusSettings.jsx`

## Update 164

**Date:** 2026-10-19. **Commit:** `78d6d03d6e1be784f540baaa73f9f4f9eaced7da`.

**Change:** Implemented native support for stylus buttons

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 163

**Date:** 2026-10-19. **Commit:** `dfacf14bbdc028160af6e6e9f221548523783f6a`.

**Change:** Added small arrows for improved page navigation

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 162

**Date:** 2026-10-19. **Commit:** `fbb2f037794362cf7c7a33221a27ce936b349770`.

**Change:** Added an AI assistant button for full screen mode

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 161

**Date:** 2026-10-19. **Commit:** `d729c2a724b9e365272048aab5fc71bc807e4a23`.

**Change:** Added ability to create a clean copy version

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/PDFEditor.jsx`

## Update 160

**Date:** 2026-10-19. **Commit:** `0cc6bcf165b34d06ff2ebb0ea6cdb2ef6bd610c9`.

**Change:** Improved finger tracking and input handling

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/hooks/usePDFTouchInput.js`

## Update 159

**Date:** 2026-10-18. **Commit:** `dff8fad6de711a0123e3898adef5b820850a6ddc`.

**Change:** Added proper processing for large files

**Changed files:**

- `frontend/src/components/MarkdownPDFCreator.jsx`
- `frontend/src/lib/markdownPdfExport.js`

## Update 158

**Date:** 2026-10-18. **Commit:** `53533042d38ac240a3b9ab89537ce0938de555b9`.

**Change:** Updated markdown to properly interpret spaces

**Changed files:**

- `frontend/src/components/AssistantMarkdown.jsx`
- `frontend/src/components/MarkdownPDFCreator.css`
- `frontend/src/components/MarkdownPDFCreator.jsx`

## Update 157

**Date:** 2026-10-18. **Commit:** `175299e8bf2379b27cede8ed2ff62f8832a42d8e`.

**Change:** Improved markdown rendering to fix bugs

**Changed files:**

- `frontend/src/components/MarkdownPDFCreator.css`
- `frontend/src/components/MarkdownPDFCreator.jsx`
- `frontend/src/lib/markdownPdfExport.js`

## Update 156

**Date:** 2026-10-18. **Commit:** `95d3b3d4dc958b9e53de3df6e8d8d5c4d1197694`.

**Change:** Adding ideas for future implementation

**Changed files:**

- `ideas.txt`

## Update 155

**Date:** 2026-10-18. **Commit:** `ce4ded16f628cb77fb4cd871222494c30dcc5560`.

**Change:** Implemented feature to create a blank notebook

**Changed files:**

- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/PDFEditor.jsx`

## Update 154

**Date:** 2026-10-18. **Commit:** `33af69801b22b651a0b10a57c218295a92eebd4a`.

**Change:** Adding ideas for future improvements

**Changed files:**

- `ideas.txt`

## Update 153

**Date:** 2026-10-18. **Commit:** `9aec6d6b099876855c04e02644d82541001bb6cc`.

**Change:** Added finger scrolling for the PDF editor

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `ideas.txt`

## Update 152

**Date:** 2026-10-18. **Commit:** `9649a35a6d82ea65de787acd41d7080c22ace2b0`.

**Change:** Implemented a full screen mode for taking notes

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 151

**Date:** 2026-10-18. **Commit:** `9dd95957b7bbb66ded50d722a896fa40c9c0bc93`.

**Change:** Added delete page to toolbar

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 150

**Date:** 2026-10-18. **Commit:** `65273ee8fe29b93e5bb5ddd34dbcd6f77caaebc1`.

**Change:** Added drag and drop rearrange to pdf editor

**Changed files:**

- `backend/pdfPages.js`
- `frontend/src/components/PDFEditor.jsx`

## Update 149

**Date:** 2026-10-18. **Commit:** `b6d7acaf623d6be3fd43c88621a7d442200bc4d2`.

**Change:** Added PDF snippets to editor

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/mathSelectionImage.js`

## Update 148

**Date:** 2026-10-18. **Commit:** `6ed8f57fe3b04effbb4660835cec422e5facd056`.

**Change:** Fixed PDF Vite error

**Changed files:**

- `frontend/src/components/PDFContinuousView.jsx`

## Update 147

**Date:** 2026-10-18. **Commit:** `5719fb316cf816295e8315f6069b45f370deb390`.

**Change:** First iteration of continuous view for pdf

**Changed files:**

- `README.md`
- `frontend/src/components/PDFContinuousView.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 146

**Date:** 2026-10-18. **Commit:** `4fd93b2e721ac0dfca83e4c4443e29c18c6a4075`.

**Change:** Implemented add blank page feature

**Changed files:**

- `README.md`
- `frontend/src/components/PDFEditor.jsx`

## Update 145

**Date:** 2026-10-18. **Commit:** `2424905d5c7d432425833fe7084cdb8c0e162daf`.

**Change:** Added new types of eraser customizability

**Changed files:**

- `README.md`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFEraserControls.jsx`
- `frontend/src/lib/pdfEraser.js`

## Update 144

**Date:** 2026-10-18. **Commit:** `2ed6f4ead61b9376b422be84a5af546bb34de3f2`.

**Change:** Added dark mode to pdf editor

**Changed files:**

- `README.md`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`

## Update 143

**Date:** 2026-10-18. **Commit:** `5c6a112d145ad2b9a128be489312a08844e9b1a5`.

**Change:** Added a markdown to pdf converter to documents

**Changed files:**

- `README.md`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/MarkdownPDFCreator.css`
- `frontend/src/components/MarkdownPDFCreator.jsx`

## Update 142

**Date:** 2026-10-18. **Commit:** `1a023f55e1e678ba789b5c1bde822f7e9e8819c5`.

**Change:** Created a AI document generation feature

**Changed files:**

- `README.md`
- `backend/generatedDocuments.js`
- `backend/server.js`
- `frontend/src/components/AIDocumentCreator.css`
- `frontend/src/components/AIDocumentCreator.jsx`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `ideas.txt`

## Update 141

**Date:** 2026-10-18. **Commit:** `16990f017c6acd20b5011d5357326cef94e7dcd5`.

**Change:** Improved math assistant for helper functions

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AssistantMarkdown.jsx`
- `frontend/src/components/AssistantMath.css`
- `frontend/src/lib/assistantMath.js`
- `ideas.txt`

## Update 140

**Date:** 2026-10-18. **Commit:** `acd3168a703118f17ea9600acc3991d413e8c092`.

**Change:** Added support for handwritten calculator

**Changed files:**

- `README.md`
- `backend/mathRecognition.js`
- `backend/server.js`
- `frontend/src/components/PDFCalculator.css`
- `frontend/src/components/PDFCalculator.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/mathSelectionImage.js`

## Update 139

**Date:** 2026-10-18. **Commit:** `1c898d1d9eae1bd2931cb795a092e3c7254292ee`.

**Change:** Added a selection calculator for the pdf editor

**Changed files:**

- `README.md`
- `frontend/src/components/PDFCalculator.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/pdfCalculation.js`

## Update 138

**Date:** 2026-10-18. **Commit:** `b166d1574be511cc882397033aa9093927df86b4`.

**Change:** Implemented a calculator into pdf editor for notes

**Changed files:**

- `frontend/src/components/PDFCalculator.css`
- `frontend/src/components/PDFCalculator.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/lib/calculator.js`

## Update 137

**Date:** 2026-10-18. **Commit:** `f2849b6c71ba897bf7d63e2a2a1913507a0e01e9`.

**Change:** Adding ideas for future improvements

**Changed files:**

- `ideas.txt`

## Update 136

**Date:** 2026-10-18. **Commit:** `afa9ef87336d93f50080f35e34047eaaae14181d`.

**Change:** Fixed pointer drag for task management

**Changed files:**

- `frontend/src/hooks/useTaskPointerDrag.js`

## Update 135

**Date:** 2026-10-18. **Commit:** `495b6c4fee83b89a5cb40ccfbf2ddadb1a04b294`.

**Change:** Improved drag and drop mechanics

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/hooks/useTaskPointerDrag.js`

## Update 134

**Date:** 2026-10-18. **Commit:** `0acf177c221fb884322510c107b319128a64b037`.

**Change:** Updated ideas with more notes

**Changed files:**

- `ideas.txt`

## Update 133

**Date:** 2026-10-18. **Commit:** `d061821ac8d8bcec2a480998d3db12ecc729ce04`.

**Change:** Added scroll navigation with task held

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/hooks/useTaskDragScroll.js`
- `frontend/src/hooks/useTaskPointerDrag.js`

## Update 132

**Date:** 2026-10-18. **Commit:** `dc3b46d13ae6e658b57610e1b763442f9a486e1d`.

**Change:** Improved UI with ability to scroll with task

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/hooks/useTaskDragScroll.js`

## Update 131

**Date:** 2026-10-18. **Commit:** `d29117e53d32cba62d029858d1ae2b9622b98099`.

**Change:** Updated ideas with ideas for future projects

**Changed files:**

- `ideas.txt`

## Update 130

**Date:** 2026-10-18. **Commit:** `b3ffcdc20ce13562e317d751487aa7e108cd5cd6`.

**Change:** Added ability to change the order of tasks

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 129

**Date:** 2026-10-18. **Commit:** `2f6c1c497053f7df3cca3dca965fb01a91676a9c`.

**Change:** Updating ideas with more ideas for both platforms

**Changed files:**

- `ideas.txt`

## Update 128

**Date:** 2026-10-18. **Commit:** `15bdf7c95916bae6e6a94e5d336d55acfdc7af8a`.

**Change:** Improved user personalization

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/components/ConfirmationSettings.jsx`
- `frontend/src/hooks/useInlineConfirm.js`
- `ideas.txt`

## Update 127

**Date:** 2026-10-17. **Commit:** `98d000104dd5350627356d0edcf2c64c0f200d8b`.

**Change:** Improved styling of select feature to match style

**Changed files:**

- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 126

**Date:** 2026-10-17. **Commit:** `0cbd3ecacf5918b26370af55f0cb6acaab49466a`.

**Change:** Fixed JSON error for tasks

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/lib/apiResponse.js`

## Update 125

**Date:** 2026-10-17. **Commit:** `1e0e0519ee1d9d268283d4ed494fe93adc9f4c74`.

**Change:** First iteration of select delete feature for tasks

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`

## Update 124

**Date:** 2026-10-17. **Commit:** `0e7b66229116dbaa1e7a51330dd38a172c78567f`.

**Change:** Fixed toggle for light mode in daily events

**Changed files:**

- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/theme.js`

## Update 123

**Date:** 2026-10-17. **Commit:** `5718d45b16245949b7eab822a5c976207e0aa241`.

**Change:** Added a proper dark mode for the daily updates

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/index.html`
- `daily-events/theme.css`

## Update 122

**Date:** 2026-10-17. **Commit:** `f5db0a47995e405cdd3de5b5f9232033834353ba`.

**Change:** Updated ideas.txt with ideas for the new site

**Changed files:**

- `ideas.txt`

## Update 121

**Date:** 2026-10-17. **Commit:** `5672cd9971f50ed2bd175c5eb1e56d3a6685995d`.

**Change:** Added proper events for calendar site

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/events.json`
- `daily-events/index.html`
- `daily-events/styles.css`

## Update 120

**Date:** 2026-10-17. **Commit:** `80156d2057ab99a7490b186f50a0050fd4ee6645`.

**Change:** Created the foundations for a BobcatToday platform

**Changed files:**

- `daily-events/README.md`
- `daily-events/app.js`
- `daily-events/events.json`
- `daily-events/index.html`
- `daily-events/styles.css`
- `daily-events/vendor/LICENSE-qrcode.txt`
- `daily-events/vendor/qrcode.js`

## Update 119

**Date:** 2026-10-17. **Commit:** `0d8a31354c0a096d2322be9ea80b48b4c3f05115`.

**Change:** Created an initial directory for daily events site

**Changed files:**

- `daily-events/README.md`
- `daily-events/ideas.txt`

## Update 118

**Date:** 2026-10-16. **Commit:** `6555e32a492045d366f3d8c568333712261a396b`.

**Change:** Fixed delete task bug

**Changed files:**

- `frontend/src/App.jsx`
- `ideas.txt`

## Update 117

**Date:** 2026-10-16. **Commit:** `41bc98ca2e5a848ed71ae90ac18a74828bad1f35`.

**Change:** Added more ideas for the future of the platform

**Changed files:**

- `ideas.txt`

## Update 116

**Date:** 2026-10-15. **Commit:** `e65482e33ea73a3c42803b3101354cf764ca3759`.

**Change:** Added more notes for ideas

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/hooks/useTxstEvents.js`
- `ideas.txt`

## Update 115

**Date:** 2026-10-15. **Commit:** `c84316c31de5ef365cd9b75777de7bfa2feeea8a`.

**Change:** Implemented ability to undo for calendar features

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/accountReset.js`
- `backend/calendarHistory.js`
- `backend/server.js`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/CalendarUndo.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/index.css`
- `frontend/src/lib/shortcuts.js`

## Update 114

**Date:** 2026-10-15. **Commit:** `cebb525dd15591e871a5810fd3103d008b550e5b`.

**Change:** Added ability to restore events from the db

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/SimilarEvents.css`
- `frontend/src/components/SimilarEvents.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/hooks/useTxstEvents.js`

## Update 113

**Date:** 2026-10-15. **Commit:** `111042195ec758cab41e78c698f72186075d108d`.

**Change:** Added more ideas for events and the future

**Changed files:**

- `ideas.txt`

## Update 112

**Date:** 2026-10-15. **Commit:** `ed1fa9cf1728ebee9b46b8f6c19211c3797f2f35`.

**Change:** Added a proper delete control for TXST events

**Changed files:**

- `backend/TXST_EVENTS.md`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/InlineConfirmation.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/hooks/useTxstEvents.js`

## Update 111

**Date:** 2026-10-15. **Commit:** `ab7a402bae5283cac87ad73f0915f687777f5a77`.

**Change:** Optimized controls with events deletion

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/accountReset.js`
- `backend/server.js`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/components/WorkflowWorkspace.css`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/hooks/useTxstEvents.js`

## Update 110

**Date:** 2026-10-15. **Commit:** `09025f2cdcda561b000b379d9f97b13fc47359e7`.

**Change:** Added a list of ideas relating to TXST events

**Changed files:**

- `ideas.txt`

## Update 109

**Date:** 2026-10-15. **Commit:** `2c41de3f7af40f32d08481fbaa4fe01f5280df8f`.

**Change:** Second iteration of proper TXST events

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/scrapeTxstEvents.js`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/hooks/useTxstEvents.js`

## Update 108

**Date:** 2026-10-15. **Commit:** `18db6642bd5deb7a344a5f364789133a35d72531`.

**Change:** Initial version of event with TXST events

**Changed files:**

- `backend/TXST_EVENTS.md`
- `backend/scrapeTxstEvents.js`
- `backend/server.js`
- `backend/txstCalendar.js`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/calendar.js`

## Update 107

**Date:** 2026-10-15. **Commit:** `3e0f4e70276063d2e65ec1e5e145955b3f77dcf1`.

**Change:** Created a scraper for TXST events

**Changed files:**

- `.gitignore`
- `README.md`
- `backend/TXST_EVENTS.md`
- `backend/package.json`
- `backend/scrapeTxstEvents.js`

## Update 106

**Date:** 2026-10-15. **Commit:** `7cd0f575f00bcdf10a881fedc445d42cb5707905`.

**Change:** Fixed API key input

**Changed files:**

- `backend/assistantCredentials.js`
- `frontend/src/components/AccountAISettings.jsx`

## Update 105

**Date:** 2026-10-14. **Commit:** `3e98bfef7954de3286376ba89da5bc6cad03cd9c`.

**Change:** Fixed minor error of workspace

**Changed files:**

- `frontend/src/components/WorkflowTools.jsx`

## Update 104

**Date:** 2026-10-14. **Commit:** `c01196f7e85e1920fd17dc14d4af5b9ffc0687f2`.

**Change:** Added a workplace adjustment

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/server.js`
- `backend/workspaceSettings.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountReset.jsx`
- `frontend/src/components/WorkflowTools.jsx`
- `frontend/src/components/WorkflowWorkspace.css`
- `frontend/src/components/WorkflowWorkspace.jsx`
- `frontend/src/components/WorkspaceWindow.jsx`
- `frontend/src/hooks/useWorkspaceLayout.js`
- `frontend/src/lib/shortcuts.js`
- `frontend/src/lib/workspace.js`
- `ideas.txt`

## Update 103

**Date:** 2026-10-14. **Commit:** `e77d4a1a0dc5b017dfa4507faada4b3cdc63aee6`.

**Change:** Added ability to add a customized API key for AI

**Changed files:**

- `README.md`
- `backend/.env.example`
- `backend/accountReset.js`
- `backend/assistantCredentials.js`
- `backend/assistantDiagnostics.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountAISettings.css`
- `frontend/src/components/AccountAISettings.jsx`
- `frontend/src/components/AccountReset.jsx`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/AssistantDiagnostics.jsx`

## Update 102

**Date:** 2026-10-14. **Commit:** `ed9a15fe3fb0e40d81c2ec71f8514c402b1ca2af`.

**Change:** Improved sizing of AI assistant

**Changed files:**

- `README.md`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/hooks/useAssistantResize.js`
- `frontend/src/lib/shortcuts.js`

## Update 101

**Date:** 2026-10-14. **Commit:** `e1e0110bd6bfd19324fdc8bcad0a2b4c4a73f502`.

**Change:** Developed a dedicated AI assistant page

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `backend/assistantConversations.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/AssistantFiles.jsx`
- `frontend/src/components/AssistantMarkdown.jsx`
- `frontend/src/lib/shortcuts.js`

## Update 100

**Date:** 2026-10-14. **Commit:** `fa66186424817e0060c9af28fd1f517fce247ea2`.

**Change:** Added proper storage of chats for AI chat

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/assistantConversations.js`
- `backend/server.js`
- `frontend/src/components/AccountReset.jsx`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`

## Update 099

**Date:** 2026-10-14. **Commit:** `23341960257808545325f8fdc67088e131afa22d`.

**Change:** Fixed AI loading of markdown

**Changed files:**

- `backend/assistant.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/AssistantMarkdown.jsx`

## Update 098

**Date:** 2026-10-14. **Commit:** `e4cc980844a586e203ebff14dfde4dd769583988`.

**Change:** Updated ideas.txt with new ideas for the project

**Changed files:**

- `ideas.txt`

## Update 097

**Date:** 2026-10-14. **Commit:** `bf52e007622bc7acaa2329a3ea151eb77fd85f5a`.

**Change:** Switched AI API providers from OpenAI to Gemini

**Changed files:**

- `AGENTS.md`
- `README.md`
- `backend/.env.example`
- `backend/assistant.js`
- `backend/assistantDiagnostics.js`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/server.js`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/AssistantDiagnostics.jsx`
- `frontend/src/lib/assistant.js`

## Update 096

**Date:** 2026-10-14. **Commit:** `0d1d886fc35b128bf8c44e998b93a85fd5fa15bc`.

**Change:** Improved error logic for AI API responses

**Changed files:**

- `README.md`
- `backend/assistantDiagnostics.js`
- `backend/assistantDiagnostics.test.js`
- `backend/server.js`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/AssistantDiagnostics.jsx`
- `frontend/src/lib/assistant.js`
- `frontend/src/lib/assistant.test.js`

## Update 095

**Date:** 2026-10-14. **Commit:** `61665087dcc03f40a6ecbd571c696663b1f29fe0`.

**Change:** Added more ideas for the future

**Changed files:**

- `ideas.txt`

## Update 094

**Date:** 2026-10-14. **Commit:** `f0c58e58c9f107ad7a58040303744334b05c667b`.

**Change:** Implementing an AI chatbot for help with tasks

**Changed files:**

- `README.md`
- `backend/assistant.js`
- `backend/assistant.test.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AssistantChat.css`
- `frontend/src/components/AssistantChat.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/assistant.js`
- `frontend/src/lib/assistant.test.js`
- `frontend/src/lib/shortcuts.js`
- `ideas.txt`

## Update 093

**Date:** 2026-10-14. **Commit:** `39fd4f0db10eb188349b4bc55092d9b3bd96a1ff`.

**Change:** Reminder to add OPENAI API KEY to .env file

**Changed files:**

- `backend/.env.example`

## Update 092

**Date:** 2026-10-14. **Commit:** `4436ec2612f68e2ff01961ca16d9c54da94ae692`.

**Change:** Implemented flexibility with appointments

**Changed files:**

- `README.md`
- `backend/calendarEntries.js`
- `backend/calendarLinks.js`
- `backend/calendarLinks.test.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/CalendarAttachments.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/TaskAttachments.jsx`
- `frontend/src/lib/calendar.js`
- `frontend/src/lib/calendar.test.js`
- `ideas.txt`

## Update 091

**Date:** 2026-10-14. **Commit:** `9686ec76263c632303b2c211cf6b15109cca96d8`.

**Change:** Improved time zone handling and choosing for users

**Changed files:**

- `README.md`
- `frontend/src/components/TimeZoneSettings.jsx`
- `frontend/src/lib/timeZoneLookup.js`
- `frontend/src/lib/timeZoneLookup.test.js`

## Update 090

**Date:** 2026-10-14. **Commit:** `0803352c83cecfaa3d4fd4ea743ed8dfedb1241b`.

**Change:** Added ability to change time zone in account

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/TaskVisualization.jsx`
- `frontend/src/components/TimeZoneSettings.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/lib/calendar.js`
- `frontend/src/lib/taskVisualization.js`
- `frontend/src/lib/timeZone.js`
- `frontend/src/lib/timeZone.test.js`
- `ideas.txt`

## Update 089

**Date:** 2026-10-14. **Commit:** `2fa9a7b128692debdd5b3fc250dc64d8dbcac77f`.

**Change:** Fixed minor bugs of calendar page

**Changed files:**

- `frontend/.calendar-check.html`
- `frontend/src/.calendar-check.jsx`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/lib/calendar.js`
- `frontend/src/lib/calendar.test.js`

## Update 088

**Date:** 2026-10-14. **Commit:** `5fb61328459a2c067e57430379d93487f2aae03c`.

**Change:** Added a proper calendar functionality

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/accountReset.test.js`
- `backend/calendarEntries.js`
- `backend/calendarEntries.test.js`
- `backend/calendarICS.js`
- `backend/calendarICS.test.js`
- `backend/canvasPagination.js`
- `backend/canvasPagination.test.js`
- `backend/canvasTasks.js`
- `backend/canvasTasks.test.js`
- `backend/server.js`
- `frontend/.calendar-check.html`
- `frontend/src/.calendar-check.jsx`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountReset.jsx`
- `frontend/src/components/CalendarPage.css`
- `frontend/src/components/CalendarPage.jsx`
- `frontend/src/components/TaskVisualization.jsx`
- `frontend/src/lib/calendar.js`
- `frontend/src/lib/calendar.test.js`
- `frontend/src/lib/shortcuts.js`
- `frontend/src/lib/taskVisualization.js`
- `frontend/src/lib/taskVisualization.test.js`

## Update 087

**Date:** 2026-10-13. **Commit:** `26591374b14a25845045a59e39ae6bcc130ad93d`.

**Change:** Fixed UI to make it more professional

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/components/Auth.jsx`
- `frontend/src/components/DocumentEditor.css`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.css`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `frontend/src/components/PDFUploadModal.jsx`
- `frontend/src/components/TaskAttachments.css`
- `frontend/src/components/TaskDependencies.css`
- `frontend/src/components/TaskVisualization.css`
- `frontend/src/index.css`
- `frontend/src/theme.css`
- `ideas.txt`

## Update 086

**Date:** 2026-10-13. **Commit:** `a2d5c68c977beaf947e318a37d2a02d9a5634ac9`.

**Change:** Created continous string task ability

**Changed files:**

- `README.md`
- `backend/server.js`
- `backend/taskDependencies.js`
- `backend/taskDependencies.test.js`
- `frontend/src/App.jsx`
- `frontend/src/components/TaskDependencies.css`
- `frontend/src/components/TaskDependencies.jsx`
- `frontend/src/components/TaskVisualization.jsx`
- `frontend/src/lib/taskDependencies.js`
- `frontend/src/lib/taskDependencies.test.js`
- `frontend/src/lib/taskVisualization.js`
- `ideas.txt`

## Update 085

**Date:** 2026-10-13. **Commit:** `2c27b1acacbfba77de2434608136cc2bb63a79df`.

**Change:** Added ability to do a full clean reset of acc

**Changed files:**

- `README.md`
- `backend/accountReset.js`
- `backend/accountReset.test.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/AccountReset.jsx`
- `ideas.txt`

## Update 084

**Date:** 2026-10-13. **Commit:** `750341f27aab04f645b0fed4ec08b90a4d3d7e4d`.

**Change:** Added ability to link different media to tasks

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/TaskAttachments.css`
- `frontend/src/components/TaskAttachments.jsx`
- `frontend/src/components/TaskVisualization.jsx`
- `frontend/src/lib/taskAttachments.js`
- `frontend/src/lib/taskAttachments.test.js`
- `frontend/src/lib/taskVisualization.js`
- `frontend/src/lib/taskVisualization.test.js`
- `ideas.txt`

## Update 083

**Date:** 2026-10-13. **Commit:** `da3efdc9122ea7f2340da56f2136586055009b7a`.

**Change:** Updated and add visualization page

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/components/TaskVisualization.css`
- `frontend/src/components/TaskVisualization.jsx`
- `frontend/src/lib/shortcuts.js`
- `frontend/src/lib/taskVisualization.js`
- `frontend/src/lib/taskVisualization.test.js`
- `ideas.txt`

## Update 082

**Date:** 2026-10-13. **Commit:** `6e6d8ca82d9b6f52353e198dd5395578ac1cfe94`.

**Change:** Added future improvement ideas to ideas.txt

**Changed files:**

- `ideas.txt`

## Update 081

**Date:** 2026-10-13. **Commit:** `b872c20197eac634d3ec27ad3d5d26b971e13d52`.

**Change:** Added ideas to ideas.txt file

**Changed files:**

- `ideas.txt`

## Update 080

**Date:** 2026-10-13. **Commit:** `ab946ae6ff4d0ff45cbf36e04654ac9ecb33c80d`.

**Change:** Updated navigation and added keyboard shortcuts

**Changed files:**

- `README.md`
- `frontend/src/App.jsx`
- `frontend/src/Navigation.css`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/ShortcutsPage.jsx`
- `frontend/src/hooks/useInlineConfirm.js`
- `frontend/src/hooks/useShortcuts.js`
- `frontend/src/lib/shortcuts.js`
- `frontend/src/lib/shortcuts.test.js`
- `ideas.txt`

## Update 079

**Date:** 2026-10-13. **Commit:** `c4e1a347bba0e3e97319e355406fde5c0b5e9d52`.

**Change:** Improved UI with professional colors and design

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/Auth.jsx`
- `frontend/src/components/DocumentEditor.css`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/DocumentLibrary.css`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/InlineConfirmation.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `frontend/src/components/PDFUploadModal.jsx`
- `frontend/src/hooks/useInlineConfirm.js`
- `frontend/src/index.css`
- `frontend/tailwind.config.js`

## Update 078

**Date:** 2026-10-13. **Commit:** `6663fa0374a4f31dda0b1dff10a893da52111b5e`.

**Change:** Revamped main organization structure for files

**Changed files:**

- `README.md`
- `backend/documentActions.js`
- `backend/documentActions.test.js`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentLibrary.css`
- `frontend/src/components/DocumentLibrary.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFUploadModal.jsx`
- `ideas.txt`

## Update 077

**Date:** 2026-10-13. **Commit:** `24fca58d4095ef70217407587fcb02f0225667fd`.

**Change:** Improved support for file types beyond pdfs

**Changed files:**

- `README.md`
- `backend/server.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/components/DocumentEditor.css`
- `frontend/src/components/DocumentEditor.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `frontend/src/components/PDFUploadModal.jsx`
- `frontend/src/lib/documentFormats.js`
- `frontend/src/lib/documentFormats.test.js`
- `ideas.txt`

## Update 076

**Date:** 2026-10-13. **Commit:** `65a8f8d30502589d7ffb5ad37da8762d84e579f2`.

**Change:** Added feature to allow users to merge pdfs

**Changed files:**

- `backend/pdfPages.js`
- `backend/pdfPages.test.js`
- `backend/server.js`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `ideas.txt`

## Update 075

**Date:** 2026-10-13. **Commit:** `2aed12e1607ae3b2ab48a91aed8ffdde09808390`.

**Change:** Fixed drag and sizing functionality for PDF editor

**Changed files:**

- `frontend/src/components/InsertHandles.jsx`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `frontend/src/lib/insertGeometry.js`
- `frontend/src/lib/insertGeometry.test.js`

## Update 074

**Date:** 2026-10-12. **Commit:** `2edd84d59897bdd634b67c2e6e6e1e7e41fae836`.

**Change:** Updated ideas page to keep current

**Changed files:**

- `ideas.txt`

## Update 073

**Date:** 2026-10-12. **Commit:** `1d3eb6e87fe921672e6eaa89169ded8d506af217`.

**Change:** Improved insert capabilities to improve UI

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`

## Update 072

**Date:** 2026-10-12. **Commit:** `a5c5e109a41c7aad8c9077992a3db628a8e4db44`.

**Change:** Added insert capabilities for many pages

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFInsertPanel.jsx`
- `ideas.txt`

## Update 071

**Date:** 2026-10-12. **Commit:** `6d9402ac5d9c497f627c7339131946e9b4c66c67`.

**Change:** Added delete page feature

**Changed files:**

- `backend/package-lock.json`
- `backend/package.json`
- `backend/pdfPages.js`
- `backend/pdfPages.test.js`
- `backend/server.js`
- `frontend/src/components/PDFEditor.jsx`

## Update 070

**Date:** 2026-10-11. **Commit:** `68bc939a75e4cfa2193ea4ca3dcbc9e360727840`.

**Change:** Added pages view to pdf editor and other features

**Changed files:**

- `frontend/src/components/PDFEditor.css`
- `frontend/src/components/PDFEditor.jsx`
- `ideas.txt`

## Update 069

**Date:** 2026-10-11. **Commit:** `06fd31aafe5414b4a95eb11f6aeac14f44ebfa81`.

**Change:** Fixed pdf editor font for insert text feature

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `ideas.txt`

## Update 068

**Date:** 2026-10-09. **Commit:** `59d0be9662a936587d0f9a28294a23d96c8643dc`.

**Change:** Updated ideas for future reference

**Changed files:**

- `ideas.txt`

## Update 067

**Date:** 2026-10-09. **Commit:** `bc6e49a025ef6dd6cec25106a9876163a55e1f13`.

**Change:** Fixed pdf editor logic for insert text feature

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 066

**Date:** 2026-10-04. **Commit:** `127fc6657441154d6fb8bcd6d63580892f052799`.

**Change:** Updated logic for pdf editor text insert

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 065

**Date:** 2026-10-03. **Commit:** `5fc22b127908de32708c4a7b3bceab90367c4d21`.

**Change:** Added cline rules to .gitignore

**Changed files:**

- `.gitignore`

## Update 064

**Date:** 2026-10-03. **Commit:** `dbd5fa8928dbd359ef14932d888a3de617be7474`.

**Change:** Improving insert text functionality

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 063

**Date:** 2026-10-02. **Commit:** `9c199832d4dda70006a8b087bc18765ba64878e2`.

**Change:** Implemented first iteration of insert text

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 062

**Date:** 2026-10-01. **Commit:** `7ca1d99438444dbf0270c57dd2b417157437471d`.

**Change:** Created a codebase summary

**Changed files:**

- `codebase_summary.md`

## Update 061

**Date:** 2026-10-01. **Commit:** `cf088735443aefb29be21dda668bbbd21bf53877`.

**Change:** Improved UI for pdf file menu

**Changed files:**

- `frontend/src/App.jsx`

## Update 060

**Date:** 2026-10-01. **Commit:** `5d849ecacdbfd2459525f0e315b52d91401f7082`.

**Change:** Improved UI for pdf folder menu

**Changed files:**

- `frontend/src/App.jsx`

## Update 059

**Date:** 2026-10-01. **Commit:** `ca46f1a3ecb4ed9dc48c239ea1f22534d50b0b9a`.

**Change:** Added support for pen and styluses

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 058

**Date:** 2026-10-01. **Commit:** `e0a978aab5a04ca7a318b60801ece894e51045e0`.

**Change:** Improved autosaving logic

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 057

**Date:** 2026-10-01. **Commit:** `8291f8fd4ccbe703d7d52f149cb913037ec6795a`.

**Change:** Added autosaving feature

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`
- `ideas.txt`

## Update 056

**Date:** 2026-10-01. **Commit:** `68338e566b6a0512d4d377fed6ddb12dd278897b`.

**Change:** Added burned annotations

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 055

**Date:** 2026-10-01. **Commit:** `8a9acec2ec42f6de77648fb975f58b43a127502f`.

**Change:** Improved error logging for pdfs

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 054

**Date:** 2026-09-30. **Commit:** `604d22a33a72855136733f92710b807effeaa25b`.

**Change:** Fixed annotations feature for pdf editor

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 053

**Date:** 2026-09-30. **Commit:** `6d36e29e84fe28c3763cabe2bde984ba66704f1e`.

**Change:** Fixed features in editor

**Changed files:**

- `frontend/src/components/PDFEditor.jsx`

## Update 052

**Date:** 2026-09-30. **Commit:** `30df1e592f231ed965a992bc74780468dbead42d`.

**Change:** Fixed dependency errors

**Changed files:**

- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/PDFEditor.jsx`

## Update 051

**Date:** 2026-09-30. **Commit:** `d4cdfac9427e35aba16be3d29aa1df29f4edeb54`.

**Change:** Added ideas

**Changed files:**

- `ideas.txt`

## Update 050

**Date:** 2026-09-30. **Commit:** `350c30022decc7321e40e8ae64c4714041a21796`.

**Change:** Updated show pdf file debugging

**Changed files:**

- `backend/server.js`
- `frontend/src/components/PDFEditor.jsx`

## Update 049

**Date:** 2026-09-30. **Commit:** `40c1b845531946e44be3524c0ae66ff732ac7319`.

**Change:** Initial version of pdf organizing system

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFUploadModal.jsx`

## Update 048

**Date:** 2026-09-29. **Commit:** `a48c1858a3f60c3d8fa1cd68fba9e07d2f6006dc`.

**Change:** Created a PDF Editor

**Changed files:**

- `backend/server.js`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/components/PDFEditor.jsx`
- `frontend/src/components/PDFUploadModal.jsx`

## Update 047

**Date:** 2026-09-28. **Commit:** `ab378c2b1e2726b9a58c56cd7d831ac271158968`.

**Change:** Updated delete all feature

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 046

**Date:** 2026-09-28. **Commit:** `cad2e3aed8f309b60e0451d1fd4571367b095475`.

**Change:** Added a delete all tasks in folder feature

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 045

**Date:** 2026-09-28. **Commit:** `51e50ddd1e0a9a0d2157c901ef4c2cbc6c60f5c3`.

**Change:** Automatic logout if expired API keys

**Changed files:**

- `frontend/src/App.jsx`

## Update 044

**Date:** 2026-09-28. **Commit:** `54455d61f8f9f3af067b62770992839090bb78fd`.

**Change:** Fixed minor UI tweak for error details

**Changed files:**

- `frontend/src/App.jsx`

## Update 043

**Date:** 2026-09-28. **Commit:** `345cf84cddbaf05d26d97b22f8508e6600a723fe`.

**Change:** Improved error messages

**Changed files:**

- `frontend/src/App.jsx`

## Update 042

**Date:** 2026-09-28. **Commit:** `5ae4a0da4f9b3c1ef71543f5a23b023bb73be162`.

**Change:** Removed commands button from main home page

**Changed files:**

- `frontend/src/App.jsx`

## Update 041

**Date:** 2026-09-27. **Commit:** `852474c292fa943ba8e7636c02c324c3a88e0b64`.

**Change:** Updated ideas.txt

**Changed files:**

- `ideas.txt`

## Update 040

**Date:** 2026-09-26. **Commit:** `0a414208a324bb7481d79224060ba20e62fea758`.

**Change:** Added ideas for a resume tailoring app

**Changed files:**

- `ideas.txt`

## Update 039

**Date:** 2026-09-21. **Commit:** `8d22d0784278eff1e21ac5691daef956d113ca31`.

**Change:** Fixed folder logic for imported tasks

**Changed files:**

- `frontend/src/App.jsx`

## Update 038

**Date:** 2026-09-19. **Commit:** `57e6aa6ec046ca4e70fbcd85c5a146d396ab0682`.

**Change:** Improved organization of importing calendar

**Changed files:**

- `backend/server.js`

## Update 037

**Date:** 2026-09-19. **Commit:** `9dfa4ba9ad4597510d314038f257095185e86c0b`.

**Change:** Added admin bar

**Changed files:**

- `frontend/src/App.jsx`

## Update 036

**Date:** 2026-09-19. **Commit:** `1b95d19c20415c6d5d723c784f7b8cab07bc3f0b`.

**Change:** Added proper due date functionality

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 035

**Date:** 2026-09-19. **Commit:** `3638887aba5987b225a5851221cfb71271c5e79f`.

**Change:** Added support to import from calendar

**Changed files:**

- `backend/package-lock.json`
- `backend/package.json`
- `backend/server.js`
- `frontend/src/App.jsx`

## Update 034

**Date:** 2026-09-19. **Commit:** `d00476cb444d2b3cfe97cd1963b5678e3216d077`.

**Change:** Added ICS file accessibility endpoint

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 033

**Date:** 2026-09-19. **Commit:** `8ded8d67f8af1f8451ed6c5ab67876b1c116933b`.

**Change:** Test feature with calendar endpoint not courses

**Changed files:**

- `backend/server.js`

## Update 032

**Date:** 2026-09-19. **Commit:** `857c41d3712a8f50411b3d074384d863cfe73d34`.

**Change:** Sidelining direct canvas connect

**Changed files:**

- `backend/server.js`

## Update 031

**Date:** 2026-09-19. **Commit:** `335140921ea9e067dc9378984d47fee47521fcb0`.

**Change:** Fixed test connection feature

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 030

**Date:** 2026-09-19. **Commit:** `a1c5f687e6902441c92e360172902eaefcb108f5`.

**Change:** Updated error message to be more descriptive

**Changed files:**

- `backend/server.js`

## Update 029

**Date:** 2026-09-19. **Commit:** `a660a5bf3a4e419988f45e76aeb959116dca8276`.

**Change:** Adding sync to canvas calendar capabilities

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 028

**Date:** 2026-09-19. **Commit:** `4068c6eb456a8506ae23a579c538417b8359f04b`.

**Change:** Added data endpoints for canvas integration

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 027

**Date:** 2026-09-19. **Commit:** `01b04f70570c38c573472667d37c1485ebdad506`.

**Change:** Implemented folder indicator for all tasks

**Changed files:**

- `frontend/src/App.jsx`

## Update 026

**Date:** 2026-09-19. **Commit:** `f7a0e62a67ab9daa8f6b0300fa7334cf2e37c937`.

**Change:** Developed All Tasks and Inbox functionality

**Changed files:**

- `frontend/src/App.jsx`

## Update 025

**Date:** 2026-09-19. **Commit:** `1485580886e24cf33c47dc6098540ac658e780a0`.

**Change:** Added clear inbox feature

**Changed files:**

- `frontend/src/App.jsx`

## Update 024

**Date:** 2026-09-19. **Commit:** `0ef9b41f4bb22b7d294acffc050d21469270f0dd`.

**Change:** Added ability to rename folders

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 023

**Date:** 2026-09-19. **Commit:** `fead7c1217ccb6757f5c6523081567eb602046fa`.

**Change:** Clear notifications button added

**Changed files:**

- `frontend/src/App.jsx`

## Update 022

**Date:** 2026-09-18. **Commit:** `7cdd7119f69fe968e82f5590f0bed0242d57b088`.

**Change:** Added timestamps to when completed

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 021

**Date:** 2026-09-16. **Commit:** `5799837cd81df1e329dc884552f232ca110eb79f`.

**Change:** Updated ideas.txt

**Changed files:**

- `ideas.txt`

## Update 020

**Date:** 2026-09-15. **Commit:** `e62b85c4dc9458c7dcfb5f4870c506a59835c4e7`.

**Change:** Addedd sorting functionality

**Changed files:**

- `frontend/src/App.jsx`

## Update 019

**Date:** 2026-09-14. **Commit:** `3dc1e07f6b970ef7b99a2872987f5429bb6356e7`.

**Change:** Focus button to new task added with slash

**Changed files:**

- `frontend/src/App.jsx`

## Update 018

**Date:** 2026-09-13. **Commit:** `4244a335c73dc36f1ece5dc836990cbbd0dcb024`.

**Change:** Added click outside to close feature for detail

**Changed files:**

- `frontend/src/App.jsx`

## Update 017

**Date:** 2026-09-13. **Commit:** `411b34fac8a6b22f29aa09420bfb2c3bf64ae046`.

**Change:** Added a task detail modal

**Changed files:**

- `frontend/src/App.jsx`

## Update 016

**Date:** 2026-09-13. **Commit:** `2c92317ec6f9cdeec0d73fe550a05579bfa9414e`.

**Change:** Updating font sizes to improve readability

**Changed files:**

- `frontend/src/App.jsx`

## Update 015

**Date:** 2026-09-13. **Commit:** `36a1561f2c1d1e02d511c67e73065486ee8aef90`.

**Change:** Fixed margins for site

**Changed files:**

- `frontend/src/App.jsx`

## Update 014

**Date:** 2026-09-13. **Commit:** `b0278f09ae4870aa200350c36c7add78b79bc111`.

**Change:** Improved styling to use entire screen

**Changed files:**

- `frontend/src/App.jsx`

## Update 013

**Date:** 2026-09-13. **Commit:** `ca818f1b1fca7ee75588e2c29769fc0df091beaf`.

**Change:** Updated UI behavior with edit widgets

**Changed files:**

- `frontend/src/App.jsx`

## Update 012

**Date:** 2026-09-12. **Commit:** `ee558727edec353301bcaef22316e80a7bb6d33e`.

**Change:** Added a profile page with user stats and settings

**Changed files:**

- `frontend/src/App.jsx`

## Update 011

**Date:** 2026-09-09. **Commit:** `b26ae97ba49ffe5345d52bceedf25f04ea7c33b9`.

**Change:** Added backend ability for desc and links

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 010

**Date:** 2026-09-08. **Commit:** `4525e585d3b10aa20ae481046eec86998b065e4a`.

**Change:** Added drag and drop UI

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 009

**Date:** 2026-09-08. **Commit:** `3d07ff47a015e3bee9bb2255fb8e49ee625c8559`.

**Change:** Updated package json with necessary dependencies

**Changed files:**

- `backend/package-lock.json`
- `backend/package.json`

## Update 008

**Date:** 2026-09-07. **Commit:** `ad714b8c7db46d819e493043ee59d79ef8c28444`.

**Change:** Added authentication system

**Changed files:**

- `.env.example`
- `backend/.env.example`
- `backend/package.json`
- `backend/server.js`
- `frontend/src/App.jsx`
- `frontend/src/components/Auth.jsx`
- `frontend/src/contexts/AuthContext.jsx`
- `frontend/src/main.jsx`

## Update 007

**Date:** 2026-09-07. **Commit:** `871cefe50fd1d28d175a73c6566c117e0c2c568b`.

**Change:** Updated vertical alignment of home page

**Changed files:**

- `frontend/src/App.jsx`
- `ideas.txt`

## Update 006

**Date:** 2026-09-07. **Commit:** `d51edf994afd6dedfabd7ee291633e482f8f89f8`.

**Change:** Added logic for folders

**Changed files:**

- `backend/server.js`
- `frontend/src/App.jsx`

## Update 005

**Date:** 2026-09-07. **Commit:** `59b0a885ec58d567d1ee0b428e6f5c1ca67810c7`.

**Change:** Updated to move completed into a separate folder

**Changed files:**

- `frontend/src/App.jsx`

## Update 004

**Date:** 2026-09-07. **Commit:** `7d743a1c5ffaa700b66521ee4b3dcf1ced69222c`.

**Change:** Added an ideas.txt file

**Changed files:**

- `ideas.txt`

## Update 003

**Date:** 2026-09-07. **Commit:** `7c9fa47e441919a4650c6c4d59846149ee2fdc86`.

**Change:** Added env example and updated gitignore

**Changed files:**

- `.env.example`
- `.gitignore`

## Update 002

**Date:** 2026-09-07. **Commit:** `177bb0b7c8b942e67e566a214bf5444d652edcfa`.

**Change:** Basic packaging file

**Changed files:**

- `frontend/package-lock.json`

## Update 001

**Date:** 2026-09-07. **Commit:** `34ee120c2b90140fef644a65ca5211c22732059e`.

**Change:** Initial version of Assignment Tracker

**Changed files:**

- `README.md`
- `SETUP.md`
- `backend/.env.example`
- `backend/.gitignore`
- `backend/Procfile`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/server.js`
- `frontend/.gitignore`
- `frontend/index.html`
- `frontend/package.json`
- `frontend/postcss.config.js`
- `frontend/src/App.jsx`
- `frontend/src/index.css`
- `frontend/src/lib/utils.js`
- `frontend/src/main.jsx`
- `frontend/tailwind.config.js`
- `frontend/vite.config.js`
