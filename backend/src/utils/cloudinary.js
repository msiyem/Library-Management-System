const https = require("https");
const { createHash } = require("crypto");
const env = require("../config/env");
const ApiError = require("./ApiError");

function credentials() {
  const { cloudName, apiKey, apiSecret, folder } = env.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw ApiError.internal("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
  }
  return { cloudName, apiKey, apiSecret, folder };
}

function signature(params, secret) {
  const value = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return createHash("sha1").update(value + secret).digest("hex");
}

function postForm(url, fields, file) {
  return new Promise((resolve, reject) => {
    const boundary = `----library-${createHash("sha1").update(String(Date.now()) + Math.random()).digest("hex")}`;
    const chunks = [];
    for (const [name, value] of Object.entries(fields)) {
      chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
    }
    if (file) {
      const filename = (file.originalname || "cover").replace(/["\r\n]/g, "_");
      chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${file.mimetype}\r\n\r\n`));
      chunks.push(file.buffer);
      chunks.push(Buffer.from("\r\n"));
    }
    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    const body = Buffer.concat(chunks);
    const request = https.request(url, {
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, "Content-Length": body.length },
    }, (response) => {
      const responseChunks = [];
      response.on("data", (chunk) => responseChunks.push(chunk));
      response.on("end", () => {
        let data;
        try { data = JSON.parse(Buffer.concat(responseChunks).toString("utf8")); }
        catch { return reject(new Error("Cloudinary returned an invalid response.")); }
        if (response.statusCode < 200 || response.statusCode >= 300) {
          return reject(new Error(data.error?.message || "Cloudinary upload failed."));
        }
        resolve(data);
      });
    });
    request.setTimeout(30000, () => request.destroy(new Error("Cloudinary request timed out.")));
    request.on("error", reject);
    request.end(body);
  });
}

async function uploadCover(file) {
  const { cloudName, apiKey, apiSecret, folder } = credentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp };
  const result = await postForm(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    ...params,
    api_key: apiKey,
    signature: signature(params, apiSecret),
  }, file);
  return { url: result.secure_url, publicId: result.public_id };
}

async function deleteCover(url) {
  if (!url || !url.includes("res.cloudinary.com/")) return;
  const { cloudName, apiKey, apiSecret } = credentials();
  const uploadPath = new URL(url).pathname.split("/image/upload/")[1];
  if (!uploadPath) return;
  const publicId = decodeURIComponent(uploadPath.split("/").filter((part) => !/^v\d+$/.test(part)).join("/")).replace(/\.[^/.]+$/, "");
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  await postForm(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, {
    ...params,
    api_key: apiKey,
    signature: signature(params, apiSecret),
  });
}

module.exports = { uploadCover, deleteCover };
