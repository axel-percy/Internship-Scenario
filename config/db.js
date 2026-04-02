const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // Update if you have a password
  database: 'crpms_db'
});

connection.connect(err => {
  if (err) console.error('Error connecting: ' + err.stack);
  else console.log('Connected as id ' + connection.threadId);
});

module.exports = connection;