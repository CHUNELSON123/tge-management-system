import { Resend } from "resend";

export class EmailService {
  private readonly resend: Resend | null;
  private readonly sender: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    const sender = process.env.EMAIL_FROM;

    // Email is optional until TGE configures its own provider account.
    // A missing or partial configuration must not prevent the API from starting.
    if (process.env.EMAIL_DELIVERY_DISABLED === "true" || !apiKey || !sender) {
      this.resend = null;
      this.sender = "";
      return;
    }

    this.resend = new Resend(apiKey);
    this.sender = sender;
  }

  async sendEmail(input: {
    to: string;
    subject: string;
    html: string;
  }): Promise<void> {
    // Email delivery is intentionally a no-op until the provider is configured.
    if (!this.resend) return;
    const { error } = await this.resend.emails.send({
      from: this.sender,
      to: input.to,
      subject: input.subject,
      html: input.html,
    });

    if (error) {
      throw new Error(`Email delivery failed: ${error.message}`);
    }
  }
}
