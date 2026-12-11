require('./env');
// usage: node server/create-admin.js "Name" email password
const bcrypt = require('bcryptjs'); const db = require('./db');
const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) { console.error('usage: node server/create-admin.js "Name" email password(8+ chars)'); process.exit(1); }
db.run('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?)', name, email.toLowerCase(), bcrypt.hashSync(password, 12), 'admin');
console.log('admin created');
