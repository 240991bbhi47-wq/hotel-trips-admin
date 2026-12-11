require('./env');
// usage: node server/backup.js  -> writes backups/app-YYYY-MM-DD.db (keeps last 14)
const fs = require('fs'); const path = require('path'); const db = require('./db');
const dir = path.join(__dirname, '..', 'backups'); fs.mkdirSync(dir, { recursive: true });
const f = path.join(dir, `app-${new Date().toISOString().slice(0, 10)}.db`);
if (fs.existsSync(f)) fs.unlinkSync(f);
db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
fs.readdirSync(dir).filter(n => n.endsWith('.db')).sort().slice(0, -14).forEach(n => fs.unlinkSync(path.join(dir, n)));
console.log('backup written', f);
