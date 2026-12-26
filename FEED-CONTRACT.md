# Feed contract v1 + monthly archive

The public site renders `docs/feed.json`. The active feed is limited to 100 articles (Web and YouTube combined). The monthly archive is stored under `docs/archive/`. Do not edit the HTML/CSS/JS when publishing news.

## Publication procedure

1. Read the current `docs/feed.json` before editing, read `docs/archive/index.json` and every listed monthly file; retain all existing items across active and archived data unless explicitly corrected, and deduplicate globally by stable ID and canonical original URL (YouTube video ID).
2. Append only explicitly approved, public information. No private inputs, personal rankings, notes, credentials, full third-party articles, or transcripts.
3. Check title, accurate short summary, date, and source URL against accessible sources. Identify uncertainty in the summary instead of speculating.
4. Combine the active feed and approved new items. Keep the 100 newest by `publishedAt` (ascending date, existing order then append order breaks ties; last 100 remain active). Move older items unchanged to their publication month. Preserve all existing archived entries and their IDs. Set `updatedAt` to the publication date (YYYY-MM-DD); commit the active feed, changed monthly files, and index atomically. Re-read and validate them after commit. Never delete or overwrite an existing article.
5. The frontend defaults to the active feed. Selecting a month merges its active and archived articles, scoped to Web or YouTube; search and topic filters apply within the selected period. No regeneration of HTML is needed.

## Archive

`docs/archive/index.json`: `{"schemaVersion":1,"months":["2026-12"]}` (unique YYYY-MM strings, newest first; empty list until needed). `docs/archive/YYYY-MM.json` uses the same article schema as the active feed; all its articles must belong to that month. Do not change already stored article objects or create copies across files. The archive index lists every nonempty monthly file. Verify that each ID and canonical URL occurs once across the union, with no missing articles, before updating main. If a read, validation, or branch-head check fails, leave published files unchanged and retry safely.

## Structure

```json
{"schemaVersion":1,"updatedAt":"2026-12-18","articles":[{"id":"stable-unique-id","publishedAt":"2026-12-18","title":"Factual headline","summary":"Concise independently phrased summary.","source":"Publisher","url":"https://example.com/article","category":"Modelle","type":"Release","tags":["LLM"],"image":null}]}
```

All fields except tags and image are required. Dates use ISO calendar dates. Category and type are human-readable German labels (or established English terms). Reuse categories where appropriate. IDs must remain stable.

### Optional article images

Default to `null`. Only add an image when its publication/embedding rights are verified. No hotlinking an arbitrary Open Graph image just because it is discoverable. Use `{"url":"./images/example.png","alt":"Meaningful image description","credit":"Creator / license","rightsApproved":true}` for verified image rights; approval is a publication requirement, not a way to infer permission. The interface hides missing, unapproved or broken images.

## Scope

Version 0.2 is a responsive, installable PWA with a compact mobile layout, optional offline cache and an unchanged feed schema. RSS is a future extension. Do not edit the manifest, service worker, icons or frontend when publishing articles. The existing five approved news items were migrated from the first edition unchanged; categories, types and tags are editorial metadata.
