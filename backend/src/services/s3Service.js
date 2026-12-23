const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand
} = require("@aws-sdk/client-s3");

const {
  getSignedUrl
} = require("@aws-sdk/s3-request-presigner");

const {
  randomUUID
} = require("node:crypto");

const AWS_REGION = process.env.AWS_REGION;
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME;

const DOWNLOAD_EXPIRY = 300;

let s3Client;

function getS3Client() {
  if (!AWS_REGION || !S3_BUCKET_NAME) {
    throw new Error(
      "AWS S3 configuration is missing."
    );
  }

  if (!s3Client) {
    s3Client = new S3Client({
      region: AWS_REGION
    });
  }

  return s3Client;
}

function validateUserId(userId) {
  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0
  ) {
    throw new Error("Invalid user ID.");
  }
}

function generateFileName() {
  const date = new Date()
    .toISOString()
    .slice(0, 10);

  return `PocketFlow-Report-${date}-${randomUUID()}.csv`;
}

function generateFileKey(userId, fileName) {
  return `reports/user-${userId}/${fileName}`;
}

async function generateDownloadUrl(key) {
  const client = getS3Client();

  const command = new GetObjectCommand({
    Bucket: S3_BUCKET_NAME,
    Key: key
  });

  return getSignedUrl(client, command, {
    expiresIn: DOWNLOAD_EXPIRY
  });
}

async function uploadExpenseReport({
  userId,
  csv
}) {
  validateUserId(userId);

  if (
    typeof csv !== "string" ||
    !csv.trim()
  ) {
    throw new Error(
      "Expense report cannot be empty."
    );
  }

  const client = getS3Client();

  const fileName = generateFileName();

  const key = generateFileKey(
    userId,
    fileName
  );

  const command = new PutObjectCommand({
    Bucket: S3_BUCKET_NAME,

    Key: key,

    Body: Buffer.from(csv, "utf8"),

    ContentType: "text/csv; charset=utf-8",

    ContentDisposition:
      `attachment; filename="${fileName}"`,

    CacheControl: "private, no-store",

    ServerSideEncryption: "AES256"
  });

  await client.send(command);

  const downloadUrl =
    await generateDownloadUrl(key);

  return {
    fileName,
    key,
    downloadUrl,
    expiresIn: DOWNLOAD_EXPIRY
  };
}

module.exports = {
  uploadExpenseReport
};