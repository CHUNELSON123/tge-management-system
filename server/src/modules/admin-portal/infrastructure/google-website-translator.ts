export interface WebsiteTranslationInput {
  title: string;
  summary?: string;
  content: string;
}

export interface WebsiteTranslationResult {
  titleFr: string;
  summaryFr?: string;
  contentFr: string;
}

export class WebsiteTranslationError extends Error {
  constructor(public readonly kind: "not-configured" | "provider-unavailable") {
    super(kind);
    this.name = "WebsiteTranslationError";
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

export class GoogleWebsiteTranslator {
  constructor(
    private readonly apiKey = process.env.GOOGLE_TRANSLATE_API_KEY,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async translate(input: WebsiteTranslationInput): Promise<WebsiteTranslationResult> {
    if (!this.apiKey) throw new WebsiteTranslationError("not-configured");
    const fields = [input.title, ...(input.summary === undefined ? [] : [input.summary]), input.content];
    const url = new URL("https://translation.googleapis.com/language/translate/v2");
    url.searchParams.set("key", this.apiKey);

    let response: Response;
    try {
      response = await this.fetcher(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: fields, source: "en", target: "fr", format: "text" }),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new WebsiteTranslationError("provider-unavailable");
    }
    if (!response.ok) throw new WebsiteTranslationError("provider-unavailable");

    let payload: GoogleTranslationResponse;
    try {
      payload = await response.json() as GoogleTranslationResponse;
    } catch {
      throw new WebsiteTranslationError("provider-unavailable");
    }
    const translations = payload.data?.translations;
    if (!translations || translations.length !== fields.length || translations.some((item) => typeof item.translatedText !== "string")) {
      throw new WebsiteTranslationError("provider-unavailable");
    }

    const values = translations.map((item) => decodeHtmlEntities(item.translatedText!));
    return {
      titleFr: values[0],
      ...(input.summary === undefined ? {} : { summaryFr: values[1] }),
      contentFr: values.at(-1)!,
    };
  }
}
