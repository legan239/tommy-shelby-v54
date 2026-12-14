"use strict";
// TOMMY SHELBY V42 - MEMORY
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "memories.json");

function loadAll() {
  try {
    if (!fs.existsSync(FILE)) return {};
    return JSON.parse(fs.readFileSync(FILE, "utf8") || "{}");
  } catch { return {}; }
}

function saveAll(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function validDevice(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(id);
}

function saveMemory(deviceId, content) {
  if (!validDevice(deviceId)) throw new Error("Invalid device ID");
  if (typeof content !== "string" || !content.trim() || content.length > 2000) throw new Error("Invalid memory content");
  const all = loadAll();
  if (!all[deviceId]) all[deviceId] = [];
  const mem = { id: Date.now(), content: content.trim(), createdAt: new Date().toISOString() };
  all[deviceId].push(mem);
  if (all[deviceId].length > 50) all[deviceId] = all[deviceId].slice(-50);
  saveAll(all);
  return mem;
}

function getMemories(deviceId) {
  const all = loadAll();
  return all[deviceId] || [];
}

function deleteMemory(deviceId, memoryId) {
  const all = loadAll();
  if (!all[deviceId]) return false;
  const before = all[deviceId].length;
  all[deviceId] = all[deviceId].filter(m => m.id !== memoryId);
  saveAll(all);
  return all[deviceId].length !== before;
}

function clearMemories(deviceId) {
  const all = loadAll();
  all[deviceId] = [];
  saveAll(all);
}

module.exports = { validDevice, saveMemory, getMemories, deleteMemory, clearMemories };
