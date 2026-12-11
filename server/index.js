require('./env');
const app = require('./app');
const db = require('./db');
if (!db.get('SELECT 1 x FROM users LIMIT 1')) console.log('No users yet. Run: npm run seed   (demo data)  or  npm run create-admin');
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Admin running on http://localhost:${port}`));
