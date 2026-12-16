# Changelog

## 2.3.1 (2026-12-16)

- A throwing SDK callback no longer prevents other widgets from receiving ready or error notifications.
- Replacing a widget mid-load reuses the pending script. A conflicting script ID reports one error per affected subscriber.
- Lazy widgets skip the loading state when the SDK is already ready. Saved commands stop working after unmount or a mode change.
- The inline, popup and theme demos now show loading progress and offer retry in English and Korean.

## 2.3.0 (2026-12-16)

- Show loading on demand and gesture-safe popup controls in English and Korean
- Add lazy SDK loading, explicit preload and cancellable inline search

## 2.2.0 (2026-12-16)

- Demonstrate headless popup search with the current query in English and Korean
- Add useKakaoPostcode, per-call open options and shared SDK retry

## 2.1.1 (2026-12-16)

- Test packed consumers on React 16.8, 18 and 19 and automate releases with provenance
- Show a bilingual checkout with a ready trigger and the selected address type
- Recover shared SDK loads and preserve scroll and focus after selection
