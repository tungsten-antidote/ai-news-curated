# Feed contract v1

The public site renders `docs/feed.json`. This file is the only content source for the web frontend. Do not edit the HTML/CSS/JS when publishing news.

## Publication procedure

1. Read the current `docs/feed.json` before editing, retain all existing items unless explicitly corrected, and deduplicate by stable ID and canonical original URL.
2. Append only explicitly approved, public information. No private inputs, personal rankings, notes, credentials, full third-party articles, or transcripts.
3. Check title, accurate short summary, date, and source URL against accessible sources. Identify uncertainty in the summary instead of speculating.
4. Set `updatedAt` to the publication date (YYYY-MM-DD) and commit the validated JSON file. Re-read it after commit.
5. The frontend sorts and filters by publication date, category, source, tags, and text; no regeneration of HTML is needed.

## Structure

```json
{"schemaVersion":1,"updatedAt":"2026-12-18","articles":[{"id":"stable-unique-id","publishedAt":"2026-12-18","title":"Factual headline","summary":"Concise independently phrased summary.","source":"Publisher","url":"https://example.com/article","category":"Modelle","type":"Release","tags":["LLM"],"image":null}]}
```

All fields except tags and image are required. Dates use ISO calendar dates. Category and type are human-readable German labels (or established English terms). Reuse categories where appropriate. IDs must remain stable.

### Optional article images

Default to `null`. Only add an image when its publication/embedding rights are verified. No hotlinking an arbitrary Open Graph image just because it is discoverable. Use `{"url":"./images/example.png","alt":"Meaningful image description","credit":"Creator / license","rightsApproved":true}` for verified image rights; approval is a publication requirement, not a way to infer permission. The interface hides missing, unapproved or broken images.

## Scope

Version 0.2 is a responsive, installable PWA with a compact mobile layout, optional offline cache and an unchanged feed schema. RSS is a future extension. Do not edit the manifest, service worker, icons or frontend when publishing articles. The existing five approved news items were migrated from the first edition unchanged; categories, types and tags are editorial metadata.
