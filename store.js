const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
function createStore(file = process.env.DB_PATH || path.join(__dirname, 'data', 'quotes.sqlite')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS favorites (id TEXT PRIMARY KEY, text TEXT NOT NULL CHECK(length(text) BETWEEN 1 AND 500), author TEXT NOT NULL CHECK(length(author)<=100), text_key TEXT NOT NULL UNIQUE, saved_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS daily (date TEXT PRIMARY KEY, text TEXT NOT NULL, author TEXT NOT NULL, source TEXT NOT NULL);`);
  const fields = 'id, text, author, saved_at AS savedAt';
  return {
    list: () => db.prepare(`SELECT ${fields} FROM favorites ORDER BY saved_at DESC, rowid DESC`).all(),
    add(f, key) {
      const result = db.prepare('INSERT INTO favorites(id,text,author,text_key,saved_at) VALUES(?,?,?,?,?) ON CONFLICT(text_key) DO NOTHING').run(f.id,f.text,f.author,key,f.savedAt);
      return result.changes ? {created:true, favorite:f} : {created:false, favorite:db.prepare(`SELECT ${fields} FROM favorites WHERE text_key=?`).get(key)};
    },
    remove: id => db.prepare('DELETE FROM favorites WHERE id=?').run(id).changes > 0,
    getDaily: date => db.prepare('SELECT date,text,author,source FROM daily WHERE date=?').get(date),
    saveDaily(q) {
      db.prepare('INSERT INTO daily(date,text,author,source) VALUES(?,?,?,?) ON CONFLICT(date) DO NOTHING').run(q.date,q.text,q.author,q.source);
      return this.getDaily(q.date);
    },
    close: () => db.close()
  };
}
module.exports = {createStore};
