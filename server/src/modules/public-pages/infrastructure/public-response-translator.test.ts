import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { createPublicResponseTranslationMiddleware, PublicResponseTranslator } from "./public-response-translator.js";

test("public response translation localizes public content while preserving ids and existing French text", async () => {
  const translator = new PublicResponseTranslator({ translateTexts: async (texts) => texts.map((text) => `FR:${text}`) });
  const response = {
    programmes: [{ id: "id-1", slug: "training", name: "Training", description: "Learn", learningObjectives: ["Plan", "Grow"] }],
    events: [{ id: "id-2", title: "Workshop", titleFr: "Atelier", venue: "Buea" }],
    businesses: [{ id: "id-3", name: "TGE Market", description: "Local goods", categories: [{ id: "cat-1", name: "Food" }] }],
    page: { title: "English title", titleFr: "Titre français", content: "English body" },
    settings: { aboutHeroTitle: "About our organization", email: "hello@example.org" },
  };

  assert.deepEqual(await translator.translate(response), {
    programmes: [{ id: "id-1", slug: "training", name: "FR:Training", description: "FR:Learn", learningObjectives: ["FR:Plan", "FR:Grow"] }],
    events: [{ id: "id-2", title: "Workshop", titleFr: "Atelier", venue: "FR:Buea" }],
    businesses: [{ id: "id-3", name: "TGE Market", description: "FR:Local goods", categories: [{ id: "cat-1", name: "FR:Food" }] }],
    page: { title: "English title", titleFr: "Titre français", content: "FR:English body" },
    settings: { aboutHeroTitle: "FR:About our organization", email: "hello@example.org" },
  });
});

test("public response translation falls back when Google is unavailable", async () => {
  const translator = new PublicResponseTranslator({ translateTexts: async () => { throw new Error("unavailable"); } });
  const data = { title: "English title" };
  assert.equal(await translator.translate(data), data);
  assert.deepEqual(data, { title: "English title" });
});

test("public translation middleware translates French GET responses and leaves English requests alone", async () => {
  let providerCalls = 0;
  const translator = new PublicResponseTranslator({
    translateTexts: async (texts) => { providerCalls += 1; return texts.map((text) => `FR:${text}`); },
  });
  const middleware = createPublicResponseTranslationMiddleware(translator);

  async function send(locale?: string) {
    let resolveResponse!: (body: unknown) => void;
    const received = new Promise<unknown>((resolve) => { resolveResponse = resolve; });
    const response = {
      statusCode: 200,
      json(body: unknown) { resolveResponse(body); return this; },
    } as unknown as Response;
    middleware({ method: "GET", query: locale ? { locale } : {} } as Request, response, () => {
      response.json({ data: { title: "Welcome" } });
    });
    return received;
  }

  assert.deepEqual(await send("fr"), { data: { title: "FR:Welcome" } });
  assert.deepEqual(await send("en"), { data: { title: "Welcome" } });
  assert.equal(providerCalls, 1);
});
