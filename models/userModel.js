const { sql } = require('../config/database');

exports.findByEmail = async (email) => {
  const rows = await new sql.Request().input('email', sql.VARCHAR(255), email.trim().toLowerCase())
  .query('SELECT user_id, name, email, phone, role, password FROM USERS WHERE email = @email');
  return rows.recordset[0];
};

exports.findById = async (userId) => {
  const result = await new sql.Request()
    .input('userId', sql.Int, userId)
    .query(`
      SELECT user_id, name, email, phone, role, status
      FROM Users
      WHERE user_id = @userId
    `);

  return result.recordset[0];
};

exports.create = async ({ name, email, phone, password}) => {
   
 const result =await new sql.Request()
    .input('name', sql.VARCHAR(30), name)
    .input('email', sql.VARCHAR(200), email)
    .input('phone', sql.VARCHAR(11), phone)
    .input('password', sql.VARCHAR(100), password)
    .query(
      'INSERT INTO users (name, email, phone, password) VALUES (@name, @email, @phone, @password)'
    );
  };



