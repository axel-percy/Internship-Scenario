const express = require('express');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcrypt');
const db = require('./config/db');

const app = express();

app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: 'secret',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false }
}));

const isAuthenticated = (req, res, next) => {
  if (req.session.user) next();
  else res.status(401).json({ message: 'Unauthorized' });
};

// Auth
app.post('/signup', async (req, res) => {
  const { username, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  db.query('INSERT INTO Users (username, password) VALUES (?, ?)', [username, hashed], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'User created' });
  });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.query('SELECT * FROM Users WHERE username = ?', [username], async (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(400).json({ message: 'User not found' });
    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Wrong password' });
    req.session.user = user;
    res.json({ message: 'Logged in' });
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out' });
});

app.get('/auth/check', (req, res) => {
  res.json({ authenticated: !!req.session.user });
});

// Cars
app.get('/cars', isAuthenticated, (req, res) => {
  db.query('SELECT * FROM Cars', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/cars', isAuthenticated, (req, res) => {
  db.query('INSERT INTO Cars SET ?', req.body, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Car added' });
  });
});

// Services
app.get('/services', isAuthenticated, (req, res) => {
  db.query('SELECT * FROM Services', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/services', isAuthenticated, (req, res) => {
  db.query('INSERT INTO Services SET ?', req.body, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Service added' });
  });
});

// Records
app.get('/records', isAuthenticated, (req, res) => {
  db.query('SELECT * FROM ServiceRecords', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/records', isAuthenticated, (req, res) => {
  db.query('INSERT INTO ServiceRecords SET ?', req.body, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Record added' });
  });
});

app.put('/records/:id', isAuthenticated, (req, res) => {
  db.query('UPDATE ServiceRecords SET ? WHERE RecordNumber = ?', [req.body, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Record updated' });
  });
});

app.delete('/records/:id', isAuthenticated, (req, res) => {
  db.query('DELETE FROM ServiceRecords WHERE RecordNumber = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Record deleted' });
  });
});

// Payments
app.get('/payments', isAuthenticated, (req, res) => {
  db.query('SELECT * FROM Payments', (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/payments', isAuthenticated, (req, res) => {
  db.query('INSERT INTO Payments SET ?', req.body, (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Payment added' });
  });
});

// Home data
app.get('/home', isAuthenticated, (req, res) => {
  const query = `
    SELECT c.PlateNumber, c.Model, s.ServiceName, s.ServicePrice, r.ServiceDate, p.AmountPaid, p.PaymentDate
    FROM Cars c
    LEFT JOIN ServiceRecords r ON c.PlateNumber = r.PlateNumber
    LEFT JOIN Services s ON r.ServiceCode = s.ServiceCode
    LEFT JOIN Payments p ON c.PlateNumber = p.PlateNumber
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// Bill for car
app.get('/bill/:plate', isAuthenticated, (req, res) => {
  const query = `
    SELECT c.*, GROUP_CONCAT(CONCAT(s.ServiceName, ' - ', s.ServicePrice) SEPARATOR ', ') as ServicesList,
    SUM(s.ServicePrice) as TotalPrice, p.AmountPaid, p.PaymentDate
    FROM Cars c
    LEFT JOIN ServiceRecords r ON c.PlateNumber = r.PlateNumber
    LEFT JOIN Services s ON r.ServiceCode = s.ServiceCode
    LEFT JOIN Payments p ON c.PlateNumber = p.PlateNumber
    WHERE c.PlateNumber = ?
    GROUP BY c.PlateNumber, p.PaymentNumber
  `;
  db.query(query, [req.params.plate], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.listen(5000, () => console.log('Server running on 5000'));