// Loads every built-in question file in this folder: questions/bank/<topicId>.js
// Each file exports an array of { q, a, w: [3], src?, exp? }.
const fs = require('fs');
const path = require('path');

const bank = {};
for (const file of fs.readdirSync(__dirname)) {
  if (!file.endsWith('.js') || file === 'index.js') continue;
  bank[path.basename(file, '.js')] = require(path.join(__dirname, file));
}
module.exports = bank;
