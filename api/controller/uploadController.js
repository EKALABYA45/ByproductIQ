import crypto from 'node:crypto';

export async function uploadImageController(body = {}) {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_CLOUD_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_CLOUD_SECRET_API_KEY || '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return {
      status: 503,
      payload: {
        ok: false,
        error:
          'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_CLOUD_API_KEY, and CLOUDINARY_CLOUD_SECRET_API_KEY in .env.local.',
      },
    };
  }

  const file = typeof body?.image === 'string' ? body.image.trim() : '';
  if (!file) {
    return {
      status: 400,
      payload: { ok: false, error: 'Missing image payload.' },
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'byproductiq/listings';
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.secure_url) {
      console.error('[Cloudinary Upload Error]', response.status, data?.error || data);
      return {
        status: response.status || 502,
        payload: {
          ok: false,
          error: data?.error?.message || 'Cloudinary upload failed.',
        },
      };
    }

    return {
      status: 200,
      payload: {
        ok: true,
        url: data.secure_url,
        publicId: data.public_id,
      },
    };
  } catch (err) {
    console.error('[Cloudinary Network Error]', err);
    return {
      status: 502,
      payload: { ok: false, error: 'Failed to reach Cloudinary.' },
    };
  }
}
