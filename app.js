import express, {urlencoded} from 'express'
import { loadEnvFile } from 'node:process';
import { DatabaseSync } from 'node:sqlite';

loadEnvFile();

const app = express()
app.use(urlencoded({extended:false}))

app.set('view engine', 'ejs');



const db = new DatabaseSync(process.env.DB_PATH || 'database.sqlite');

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS user (
      user_ID INTEGER PRIMARY KEY AUTOINCREMENT,
      userName TEXT NOT NULL,
      Email TEXT NOT NULL,
      Password TEXT NOT NULL
    )
  `);
} catch (err) {
  console.error('Error creating table:', err.message);
  process.exit(1);
}

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Messages (
      message_ID INTEGER PRIMARY KEY AUTOINCREMENT,
      user_ID TEXT NOT NULL,
      timeSent DATETIME NOT NULL,
      messageContent TEXT NOT NULL,
      FOREIGN KEY(user_ID) REFERENCES user(user_ID)
    )
  `);
} catch (err) {
  console.error('Error creating table:', err.message);
  process.exit(1);
}

app.get('/', (req, res) => {
  try {
    const rows = db.prepare('SELECT user_ID, userName, Email, Password FROM user ORDER BY user_ID DESC').all();
    console.log(rows)
    res.render('index', { users: rows});
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error: ' + err);
  }
});

app.post('/add', (req, res) => {
  const {userName, Email, Password } = req.body;
  if (!userName || !Email || !Password) {
    return res.status(400).send('Name, email, and password are required');
  }
  try {
    // Note the question marks here - those anonymous paramaters are replaced by the values of 'id, email and hashedPassword' in the run() method.
    db.prepare('INSERT INTO user (userName, Email, Password) VALUES (?, ?, ?)').run(userName, Email, Password);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});