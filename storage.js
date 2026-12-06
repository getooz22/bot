const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const CUSTOM_FILE = path.join(DATA_DIR, 'custom-templates.json');
const CONFIG_FILE = path.join(DATA_DIR, 'guild-config.json');

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  ensureDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function loadCustomTemplates() {
  return readJson(CUSTOM_FILE, {});
}

function saveCustomTemplate(key, template) {
  const all = loadCustomTemplates();
  all[key] = template;
  writeJson(CUSTOM_FILE, all);
  return all;
}

function deleteCustomTemplate(key) {
  const all = loadCustomTemplates();
  delete all[key];
  writeJson(CUSTOM_FILE, all);
  return all;
}

function loadGuildConfig(guildId) {
  const all = readJson(CONFIG_FILE, {});
  return all[guildId] || {};
}

function saveGuildConfig(guildId, patch) {
  const all = readJson(CONFIG_FILE, {});
  all[guildId] = { ...(all[guildId] || {}), ...patch };
  writeJson(CONFIG_FILE, all);
  return all[guildId];
}

module.exports = {
  slugify,
  loadCustomTemplates,
  saveCustomTemplate,
  deleteCustomTemplate,
  loadGuildConfig,
  saveGuildConfig,
};
