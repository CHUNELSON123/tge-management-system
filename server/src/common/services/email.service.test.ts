import test from "node:test";
import assert from "node:assert/strict";
import { EmailService } from "./email.service.js";

test("disabled email delivery is a no-op without contacting a provider", async () => {
  const previous = process.env.EMAIL_DELIVERY_DISABLED;
  process.env.EMAIL_DELIVERY_DISABLED = "true";
  try {
    const service = new EmailService();
    await assert.doesNotReject(service.sendEmail({ to: "member@example.test", subject: "Test", html: "Test" }));
  } finally {
    if (previous === undefined) delete process.env.EMAIL_DELIVERY_DISABLED;
    else process.env.EMAIL_DELIVERY_DISABLED = previous;
  }
});

test("email delivery is a no-op when provider credentials are not configured", async () => {
  const previous = {
    disabled: process.env.EMAIL_DELIVERY_DISABLED,
    apiKey: process.env.RESEND_API_KEY,
    sender: process.env.EMAIL_FROM,
  };
  delete process.env.EMAIL_DELIVERY_DISABLED;
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
  try {
    const service = new EmailService();
    await assert.doesNotReject(service.sendEmail({ to: "member@example.test", subject: "Test", html: "Test" }));
  } finally {
    if (previous.disabled === undefined) delete process.env.EMAIL_DELIVERY_DISABLED;
    else process.env.EMAIL_DELIVERY_DISABLED = previous.disabled;
    if (previous.apiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previous.apiKey;
    if (previous.sender === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = previous.sender;
  }
});
