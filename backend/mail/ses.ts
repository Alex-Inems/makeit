import "server-only";

import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

let client: SESv2Client | null = null;

export function sesConfigured() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim() &&
      (process.env.SES_REGION?.trim() || process.env.AWS_REGION?.trim()),
  );
}

export function platformFrom() {
  return process.env.SES_PLATFORM_FROM?.trim() || "Yangaa <hello@yangaa.store>";
}

export function storeDomain() {
  return process.env.SES_STORE_DOMAIN?.trim() || "stores.yangaa.store";
}

export function storeFromAddress(shop: { name: string; shop_domain: string }) {
  const label = (shop.shop_domain.split(".")[0] || "store").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "store";
  const name = shop.name.replace(/["<>]/g, "").trim() || "Shop";
  return `${name} <${label}@${storeDomain()}>`;
}

function sesClient() {
  if (client) return client;
  client = new SESv2Client({
    region: process.env.SES_REGION?.trim() || process.env.AWS_REGION?.trim() || "eu-west-1",
  });
  return client;
}

export async function sendSesEmail(input: {
  from: string;
  to: string;
  replyTo?: string | null;
  subject: string;
  html: string;
  text: string;
  kind: string;
}) {
  const result = await sesClient().send(
    new SendEmailCommand({
      FromEmailAddress: input.from,
      Destination: { ToAddresses: [input.to] },
      ReplyToAddresses: input.replyTo ? [input.replyTo] : undefined,
      ConfigurationSetName: process.env.SES_CONFIGURATION_SET?.trim() || undefined,
      EmailTags: [{ Name: "kind", Value: input.kind.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 40) || "mail" }],
      Content: {
        Simple: {
          Subject: { Data: input.subject, Charset: "UTF-8" },
          Body: {
            Html: { Data: input.html, Charset: "UTF-8" },
            Text: { Data: input.text, Charset: "UTF-8" },
          },
        },
      },
    }),
  );
  return result.MessageId || "";
}
