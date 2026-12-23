import { v2 as cloudinary } from "cloudinary";
import crypto from "crypto";

let configured = false;

export function getCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export function createUploadSignature({ folder = "vibesphere/videos", resourceType = "video", eager } = {}) {
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

  if (!apiSecret || !apiKey || !cloudName) {
    return null;
  }

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = { timestamp, folder };
  if (eager) paramsToSign.eager = eager;

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    resourceType,
    eager: eager || null,
  };
}

export function verifyCloudinaryWebhook(bodyString, timestamp, signature) {
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiSecret || !timestamp || !signature) return false;
  const expected = crypto
    .createHash("sha1")
    .update(`${bodyString}${timestamp}${apiSecret}`)
    .digest("hex");
  return expected === signature;
}

export function uploadBufferToCloudinary(buffer, { folder = "vibesphere/videos", resourceType = "auto" } = {}) {
  const cld = getCloudinary();
  if (!cld) return Promise.resolve(null);

  return new Promise((resolve, reject) => {
    const stream = cld.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export function isReadOnlyServerless() {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}
