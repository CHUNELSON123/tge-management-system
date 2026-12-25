import assert from "node:assert/strict";
import test from "node:test";
import { GoogleWebsiteTranslator, WebsiteTranslationError } from "./google-website-translator.js";

test("GoogleWebsiteTranslator sends content to French and maps translated fields", async () => {
  let requestUrl = "";
  let requestBody: Record<string, unknown> = {};
  const translator = new GoogleWebsiteTranslator("test-key", async (input, init) => {
    requestUrl = String(input);
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Response.json({ data: { translations: [
      { translatedText: "Bonjour &amp; bienvenue" },
      { translatedText: "Résumé" },
      { translatedText: "Contenu &#39;français&#39;" },
    ] } });
  });

  assert.deepEqual(await translator.translate({ title: "Hello & welcome", summary: "Summary", content: "English content" }), {
    titleFr: "Bonjour & bienvenue", summaryFr: "Résumé", contentFr: "Contenu 'français'",
  });
  assert.equal(new URL(requestUrl).searchParams.get("key"), "test-key");
  assert.deepEqual(requestBody, { q: ["Hello & welcome", "Summary", "English content"], source: "en", target: "fr", format: "text" });
});

test("GoogleWebsiteTranslator omits optional summaries", async () => {
  const translator = new GoogleWebsiteTranslator("test-key", async () => Response.json({ data: { translations: [
    { translatedText: "Titre" }, { translatedText: "Texte" },
  ] } }));
  assert.deepEqual(await translator.translate({ title: "Title", content: "Body" }), { titleFr: "Titre", contentFr: "Texte" });
});

test("GoogleWebsiteTranslator preserves source text without making a request when no key is configured", async () => {
  let called = false;
  const translator = new GoogleWebsiteTranslator("", async () => { called = true; return Response.json({}); });
  assert.deepEqual(await translator.translate({ title: "Title", summary: "Summary", content: "Body" }), {
    titleFr: "Title", summaryFr: "Summary", contentFr: "Body",
  });
  assert.equal(called, false);
});

test("GoogleWebsiteTranslator hides provider failures", async () => {
  const translator = new GoogleWebsiteTranslator("test-key", async () => new Response("provider detail", { status: 403 }));
  await assert.rejects(translator.translate({ title: "Title", content: "Body" }), (error: unknown) => error instanceof WebsiteTranslationError && error.kind === "provider-unavailable");
});
