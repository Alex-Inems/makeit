import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  r2AccessKeyId,
  r2AccountId,
  r2Bucket,
  r2PublicBaseUrl,
  r2SecretAccessKey,
} from "@/lib/env";

let cached: S3Client | null = null;

function client() {
  if (cached) return cached;
  cached = new S3Client({
    region: "auto",
    endpoint: `https://${r2AccountId()}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: r2AccessKeyId(),
      secretAccessKey: r2SecretAccessKey(),
    },
  });
  return cached;
}

export function r2ObjectUrl(key: string) {
  return `${r2PublicBaseUrl().replace(/\/$/, "")}/${key}`;
}

export async function uploadPng(key: string, body: Buffer) {
  await client().send(
    new PutObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
      Body: body,
      ContentType: "image/png",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { key, url: r2ObjectUrl(key) };
}

export async function deleteObject(key: string) {
  await client().send(
    new DeleteObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
    }),
  );
}

export function screenshotKey(templateId: string, kind: "desktop" | "mobile") {
  return `designs/${templateId}/${kind}.png`;
}
