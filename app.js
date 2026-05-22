import express, {urlencoded} from 'express'
import { loadEnvFile } from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import session from 'express-session';
import memorystore from 'memorystore';
import {createHash, randomBytes} from 'node:crypto';


try {
  loadEnvFile();
} catch (e) {
  if (e.code !== 'ENOENT') {
    throw e;
  }
}


const app = express()
const MemoryStore = memorystore(session);


app.use(express.static(import.meta.dirname + '/public'));

app.use(session({
  cookie: { maxAge: 86400000 },
  store: new MemoryStore({
    checkPeriod: 86400000 // prune expired entries every 24h
  }),
  resave: false,
  saveUninitialized: false,
  secret: randomBytes(32).toString('hex'),
}));

app.use(urlencoded())

app.set('view engine', 'ejs');



const db = new DatabaseSync(process.env.DB_PATH || 'database.sqlite');

function sha256(password) {
  return createHash('sha256').update(password).digest('hex');
}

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
      user_ID INTEGER NOT NULL,
      timeSent TEXT DEFAULT CURRENT_TIMESTAMP,
      messageContent TEXT NOT NULL,
      FOREIGN KEY(user_ID) REFERENCES user(user_ID)
    )
  `);
} catch (err) {
  console.error('Error creating table:', err.message);
  process.exit(1);
}

function requireLogin(req, res, next) {
if (req.session.userID) return next(); 
res.redirect('/');

}

app.get('/', (req, res) => {
  try {
    res.render('index', {error : null});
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
    const hashedPassword = sha256(Password);
    // Note the question marks here - those anonymous paramaters are replaced by the values of 'id, email and hashedPassword' in the run() method.
    db.prepare('INSERT INTO user (userName, Email, Password) VALUES (?, ?, ?)').run(userName, Email, hashedPassword);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});

app.post('/logout', (req, res) =>{
  req.session.destroy(() => res.redirect('/'));
})

app.post('/login', (req, res) =>{
  //check that there is a matching user
    // Get email and password from the request body (sent via the form)
  const { Email, Password } = req.body;
  
  //check user has input an email and password
  if (!Email || !Password) {
    return res.render('index', { error: 'Email and password are required' });
  }

  // If no email or password send error data to be displayed on the login page

  // Try to match the login data with a database query.
  //if there isnt a matching username display error message
  // If the user exists and the password is correct, create a user session and redirect to the home page
  try {
    const hashedPassword = sha256(Password);
    const row = db.prepare('SELECT * FROM user WHERE Email = ? AND Password = ?').get(Email, hashedPassword)
    if (!row) {
      return res.render('index', { error: 'Invalid email or password' });
    };
    //if there is a matching username send the user to chatroom
    req.session.userID = row.user_ID;
    req.session.userName = row.userName;
    res.redirect('/chat');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }


})

app.get('/chat', requireLogin, (req, res) =>{
  
  try {
    const rows = db.prepare('SELECT messageContent, timeSent, userName FROM Messages LEFT JOIN user ON Messages.user_ID = user.user_ID;  ORDER BY timeSent DESC').all();
    res.render('chat', {userName: req.session.userName, messages: rows});
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error: ' + err);
  }
});

  


app.post('/message', (req, res)=>{
  const { message } = req.body;
  if (!message) {
    return res.status(400).send('Please input a message.');
  }
  try {
    db.prepare('INSERT INTO Messages (user_ID, messageContent) VALUES (?, ?)').run(req.session.userID, message);
    res.redirect('/chat');
  } catch (err) {
    console.error(err);
    return res.status(500).send('Database error');
  }
});

app.use((req, res, next) => {
  res.status(404).send("<h1>404: Sorry, that resource doesn't exist!</h1>")
})



const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});