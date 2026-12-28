import { v2 as cloudinary } from 'cloudinary';
import { env, isRealValue } from './env.js';

export const isCloudinaryConfigured = Boolean(
  isRealValue(env.cloudinary.cloudName) &&
    isRealValue(env.cloudinary.apiKey) &&
    isRealValue(env.cloudinary.apiSecret)
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Streams an in-memory file buffer (from Multer) directly to Cloudinary.
 * Avoids persisting temporary upload files on disk.
 */
export const uploadBannerBuffer = (buffer, folder = 'pass-me/events') => {
  if (!isCloudinaryConfigured) {
    return Promise.reject(
      new Error(
        'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      )
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 1440, height: 810, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteBannerByPublicId = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured) return null;
  return cloudinary.uploader.destroy(publicId);
};

export { cloudinary };
