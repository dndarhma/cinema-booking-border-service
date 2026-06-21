const { productServiceBaseUrl } = require('../config');
const REQUEST_TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS || 3000);
const MAX_RETRIES = Number(process.env.UPSTREAM_RETRIES || 1);

async function fetchWithRetry(url, options = {}) {
  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeout);
      if (response.status >= 500 && attempt < MAX_RETRIES) {
        continue;
      }
      return response;
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (attempt === MAX_RETRIES) {
        throw new Error(`ProductService unreachable: ${error.message}`);
      }
    }
  }
  throw lastError;
}

async function getProductById(productId) {
  const response = await fetchWithRetry(`${productServiceBaseUrl}/api/products/${productId}`);

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }

    throw new Error(`ProductService error: ${response.status}`);
  }

  const payload = await response.json();
  return payload.data;
}
async function decreaseProductStock(productId, quantity) {
  const response = await fetchWithRetry(`${productServiceBaseUrl}/api/products/${productId}/stock/decrease`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ quantity })
  });

  if (!response.ok) {
    let message = `ProductService error: ${response.status}`;
    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch (_error) {
      // ignore parse error and keep fallback message
    }

    const error = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  const payload = await response.json();
  return payload.data;
}

module.exports = {
  getProductById,
  decreaseProductStock
};
