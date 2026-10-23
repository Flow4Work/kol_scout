# Influencer Scout

LOCAL: http://localhost:3500

## 2026-10-23 local candidate expansion
- Taiwan: original 100 + 400 verified-existing source records = 500
- Japan: original 100 + 400 records from read-only Fixup `creator_candidates` query = 500
- Taiwan additional rows selected from `core-makers/.data/before-worker-candidates.json` and `source-local-tables.json`, without duplicates by Instagram handle
- Japan additional rows read from source DB with SELECT only and sorted by followers descending, without duplicates by Instagram handle
- Old 100 rows are preserved in each country dataset; local backups: `data/backup-before-500/`
- `data/core-makers.json` and `data/fixup.json` are the local server data paths; copies in `public/data/` are synchronized, but **Vercel was not redeployed** for this change
- Both tabs and their local data tables show 500 records. Validation: select-all 500, category switch 500, JavaScript errors 0
- Records are existing candidates, not 400 newly discovered/independently verified Instagram profiles
- Original core makers and Fixup source services/databases remain unchanged

## UI
- Dark theme, 3 columns: compact activity summary, candidate table, LLM chat
- Table has checkbox and row multi-selection, candidate details, filters, sort, country tabs
- /api/live checks Japan post-baseline additions every 60 seconds; /api/chat drafts text, but cannot send DMs

## Deployment
- Root index.html/app.js/styles.css are source files
- Static deploy copies are under public/; server code under api/
- The user requested LOCAL 3500 only, so no production deploy was performed for this expansion

## 2026-10-23 evidence display update (LOCAL only)
- Top toolbar now keeps only the name/Instagram ID search. Recommendation and follower sorting still work through table-column headers.
- Taiwan: 400 evidence strings condensed to Korean one-line summaries. Long Chinese sales posts are summarized by product/activity without showing raw copy in the table; the other 100 candidates retain their original group-buy dates/counts where present.
- Japan: table heading switches to '방한 근거'. Enriched each of 500 local candidate records using read-only evidence data from the original Fixup database. 167 have visit/residence-related posts or signals, 333 are explicitly marked '방한 근거 미확인'. Related posts/signals are **not** independent proof of a completed visit.
- The source projects and remote databases were not changed. Backup files: data/backup-before-evidence-20261023/. Refresh data scripts are kept in scripts/.
- No deployment was performed; only localhost:3500 and its local static copies changed.

## 2026-10-23 Scout mascot animation (LOCAL only)
- The supplied eagle is mirrored to face left and has a transparent background. It is the header mark and favicon; asset: `public/assets/scout-eagle.png`.
- First load plays a short arrival to the Japan candidate count. Subsequent actual count increases trigger the flight, yellow target, impact burst, blinking yellow count-up and floating +N.
- Header `효과 보기` demonstrates +10. It restores the current real count after playback and does not create candidates or change the data. The small `미리보기` caption was removed at the user's request.
- Viewport changes, scrolling and backgrounding cancel the overlay cleanly. Reduced-motion preference skips flight, burst and blinking while keeping the count and increment visible.
- Verified in the browser: 500 → 510 / +10, real feed increments using browser-only mock data, duplicate feed deduplication, preview restoration, mobile layout, reduced motion, asset loading and no JavaScript errors. No DM, paid chat request or deployment was performed.

## 2026-10-23 Scout chat portrait (LOCAL only)
- Assistant messages show the standing three-quarter Scout eagle in a circular avatar, including during pending replies. The original flying mascot remains the header mark and flight asset.
- Chat title and greeting now use Scout, and the chat system instruction uses the same persona. All existing source-data and action limitations remain in place.
- Chat portrait: `public/assets/scout-standing.png`, replaced with the user's supplied `3dc0e051-f389-4688-9773-7a1929470324.png` head-and-body illustration. It is framed inside a white circle. Root UI sources and public copies are synchronized.
- Browser checks cover the welcome message, pending/reply portraits, successful image decoding, removal of the metric preview caption, +10 animation and mobile layout. Chat replies were mocked in the browser; no paid model call or message send was made.

## 2026-10-23 obvious irrelevant account cleanup (LOCAL 3500)
- Removed 116 Taiwan and 107 Japan records from local snapshot JSON (223 total).
- Retained 384 Taiwan and 393 Japan records (777 total); borderline personal creators and rejected-but-personal profiles were not broadly deleted.
- Removed categories: world-famous unreachable celebrities, unrelated global profiles, corporate/retail brands, official government/travel accounts, media/magazine accounts and platform listings.
- Source databases remain untouched. Full pre-cleanup source JSON backups plus the specific removal audit live under `data/backup-before-prune-20261023/`.
- Local and `public/data` snapshots are synchronized. `data/excluded-handles.json` prevents deleted accounts from reappearing via the automatic Japan feed in this build.
- QA tested localhost with 384 Taiwan rows, 393 Japan rows, absence of `meta.ai` / `kimkardashian`, 0 browser JavaScript errors.
- No Vercel deployment performed.
