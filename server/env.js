// Loads .env from the project root when it exists, using only Node built-ins.
// Real environment variables always win over the file.
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', '.env');

if (fs.existsSync(file)) {
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    const quoted = /^(["']).*\1/.exec(val);
    if (quoted) {
      val = val.slice(1, val.lastIndexOf(quoted[1]));           // keep spaces and # inside quotes
    } else {
      val = val.replace(/\s+#.*$/, '').trim();                  // drop a trailing comment
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}
