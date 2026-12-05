import assert from "node:assert/strict";
import test from "node:test";
import { websiteContentQuerySchema, websiteEntryWriteSchema, websiteNewsWriteSchema, websitePageWriteSchema, websiteTranslationSchema } from "./admin-website.dto.js";

test("website content requires a unique-form slug and plain-text body", () => {
  assert.equal(websitePageWriteSchema.safeParse({ slug: "about-us", title: "About Us", content: "Welcome" }).success, true);
  assert.equal(websitePageWriteSchema.safeParse({ slug: "About Us", title: "About Us", content: "Welcome" }).success, false);
  assert.equal(websitePageWriteSchema.safeParse({ slug: "about-us", title: "About Us", content: "<script>alert(1)</script>" }).success, false);
  assert.equal(websiteNewsWriteSchema.safeParse({ slug: "update", title: "Update", summary: "Short summary", content: "Plain text" }).success, true);
  assert.equal(websiteNewsWriteSchema.safeParse({ slug: "update", title: "Update", summary: "", content: "Plain text" }).success, false);
});

test("new content types are filterable and retain plain-text validation", () => {
  for (const type of ["blog", "testimonial", "faq", "media"]) assert.equal(websiteContentQuerySchema.safeParse({ type }).success, true);
  assert.equal(websiteContentQuerySchema.safeParse({ type: "unknown" }).success, false);
  assert.equal(websiteEntryWriteSchema.safeParse({ slug: "story", title: "A story", content: "Plain text" }).success, true);
  assert.equal(websiteEntryWriteSchema.safeParse({ slug: "story", title: "A story", content: "<script>bad</script>" }).success, false);
});

test("French website content is optional and follows the same plain-text rules", () => {
  const entry = { slug: "story", title: "Story", content: "Welcome", titleFr: "Histoire", summaryFr: "Résumé", contentFr: "Bienvenue" };
  assert.equal(websiteEntryWriteSchema.safeParse(entry).success, true);
  assert.equal(websiteEntryWriteSchema.safeParse({ ...entry, contentFr: "<script>bad</script>" }).success, false);
  assert.equal(websitePageWriteSchema.safeParse({ slug: "page", title: "Page", content: "Welcome", titleFr: null, contentFr: null }).success, true);
  assert.equal(websiteNewsWriteSchema.safeParse({ slug: "news", title: "News", summary: "Summary", content: "Welcome", titleFr: "Nouvelles", summaryFr: "Bref", contentFr: "Bienvenue" }).success, true);
});

test("website translation input is limited to valid plain-text content", () => {
  assert.equal(websiteTranslationSchema.safeParse({ title: "Welcome", content: "Plain text" }).success, true);
  assert.equal(websiteTranslationSchema.safeParse({ title: "", content: "Body" }).success, false);
  assert.equal(websiteTranslationSchema.safeParse({ title: "Title", content: "x".repeat(25001) }).success, false);
  assert.equal(websiteTranslationSchema.safeParse({ title: "Title", content: "<script>bad</script>" }).success, false);
});
