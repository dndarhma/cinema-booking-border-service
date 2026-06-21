const { userServiceBaseUrl } = require('../config');
const REQUEST_TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS || 3000);
const MAX_RETRIES = Number(process.env.UPSTREAM_RETRIES || 1);

async function fetchWithRetry(url) {
  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (response.status >= 500 && attempt < MAX_RETRIES) {
        continue;
      }
      return response;
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (attempt === MAX_RETRIES) {
        throw new Error(`UserService unreachable: ${error.message}`);
      }
    }
  }
  throw lastError;
}

async function getUserById(userId) {
  const response = await fetchWithRetry(`${userServiceBaseUrl}/api/users/${userId}`);

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }

    throw new Error(`UserService error: ${response.status}`);
  }

  const payload = await response.json();
  return payload.data;
}

module.exports = {
  getUserById
};
