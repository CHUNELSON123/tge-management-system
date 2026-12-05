import { GoogleTranslationError, GoogleTranslationService } from "../../../common/services/google-translation.service.js";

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

export class GoogleWebsiteTranslator {
  private readonly translationService: GoogleTranslationService;

  constructor(
    apiKey = process.env.GOOGLE_TRANSLATE_API_KEY,
    fetcher: typeof fetch = fetch,
  ) { this.translationService = new GoogleTranslationService(apiKey, fetcher); }

  async translate(input: WebsiteTranslationInput): Promise<WebsiteTranslationResult> {
    const fields = [input.title, ...(input.summary === undefined ? [] : [input.summary]), input.content];
    let values: string[];
    try { values = await this.translationService.translateTexts(fields); }
    catch (error) { throw new WebsiteTranslationError(error instanceof GoogleTranslationError ? error.kind : "provider-unavailable"); }
    return {
      titleFr: values[0],
      ...(input.summary === undefined ? {} : { summaryFr: values[1] }),
      contentFr: values.at(-1)!,
    };
  }
}
