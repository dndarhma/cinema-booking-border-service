const fs = require('fs/promises');
const path = require('path');

async function readJson(relativePath) {
  const fullPath = path.join(__dirname, '..', relativePath);
  const content = await fs.readFile(fullPath, 'utf-8');
  return JSON.parse(content);
}

async function writeJson(relativePath, data) {
  const fullPath = path.join(__dirname, '..', relativePath);
  await fs.writeFile(fullPath, JSON.stringify(data, null, 2));
}

module.exports = {
  readJson,
  writeJson
};
