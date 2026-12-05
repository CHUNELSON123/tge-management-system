# Website translation

The public website uses Google Cloud Translation Basic for content that has no saved French version. French page requests add `?locale=fr` to public API reads; the server translates approved public text fields and leaves dates, identifiers, contact details, and other structured values unchanged. Existing editorial French fields take precedence, and English requests are unchanged. A bounded in-memory cache avoids repeating the same translations while an API process is running. Translation failures fall back to the source language so public content remains available.

The admin website editor can also generate a French draft. It sends the title, optional summary, and plain-text content from the API server to Google; the browser never receives the API key. French text is returned to the editor for review and is saved only when an administrator saves the content.

Enable Cloud Translation API in a Google Cloud project, create a restricted API key, and set `GOOGLE_TRANSLATE_API_KEY` in the server environment. Restrict the key to the Translation API and the server's allowed IP addresses where supported. Set a Google Cloud budget alert and review the current free quota and overage pricing in [Cloud Translation pricing](https://cloud.google.com/translate/pricing).

The endpoint accepts plain-text content up to 25,000 characters per request to stay within the provider's per-request limit. Translation is English to French; provider errors are returned as a generic unavailable response and do not expose provider details or the key.
