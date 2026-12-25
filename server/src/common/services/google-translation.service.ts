export class GoogleTranslationError extends Error {
  constructor(public readonly kind: "not-configured" | "provider-unavailable") {
    super(kind);
    this.name = "GoogleTranslationError";
  }
}

type GoogleTranslationResponse = {
  data?: { translations?: Array<{ translatedText?: string }> };
};

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(?:amp|lt|gt|quot|#39|#x[\da-f]+|#\d+);/gi, (entity) => {
    const lower = entity.toLowerCase();
    if (lower === "&amp;") return "&";
    if (lower === "&lt;") return "<";
    if (lower === "&gt;") return ">";
    if (lower === "&quot;") return '"';
    if (lower === "&#39;") return "'";
    const codePoint = lower.startsWith("&#x")
      ? Number.parseInt(lower.slice(3, -1), 16)
      : Number.parseInt(lower.slice(2, -1), 10);
    return Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff
      ? String.fromCodePoint(codePoint)
      : entity;
  });
}

export class GoogleTranslationService {
  constructor(
    private readonly apiKey = process.env.GOOGLE_TRANSLATE_API_KEY,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async translateTexts(texts: string[], sourceLanguage: "en" | "fr" = "en", targetLanguage: "en" | "fr" = "fr"): Promise<string[]> {
    if (sourceLanguage === targetLanguage) return texts;
    if (!this.apiKey) return texts; // Manual/source-language text remains usable until the company configures translation.
    if (texts.length === 0) return [];
    const url = new URL("https://translation.googleapis.com/language/translate/v2");
    url.searchParams.set("key", this.apiKey);
    let response: Response;
    try {
      response = await this.fetcher(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: texts, source: sourceLanguage, target: targetLanguage, format: "text" }),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new GoogleTranslationError("provider-unavailable");
    }
    if (!response.ok) throw new GoogleTranslationError("provider-unavailable");
    let payload: GoogleTranslationResponse;
    try {
      payload = await response.json() as GoogleTranslationResponse;
    } catch {
      throw new GoogleTranslationError("provider-unavailable");
    }
    const translations = payload.data?.translations;
    if (!translations || translations.length !== texts.length || translations.some((item) => typeof item.translatedText !== "string")) {
      throw new GoogleTranslationError("provider-unavailable");
    }
    return translations.map((item) => decodeHtmlEntities(item.translatedText!));
  }
}
