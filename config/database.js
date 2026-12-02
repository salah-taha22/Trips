const sql = require('mssql/msnodesqlv8');

const config = {
  connectionString:
    'Driver={ODBC Driver 18 for SQL Server};Server=localhost;Database=Trips;Trusted_Connection=yes;TrustServerCertificate=yes;'
};

const connectDB = async () => {
  try {
    await sql.connect(config);
    console.log('SQL Server Connected Successfully');
  } catch (error) {
    console.error('Database Connection Failed:', error);
  }
};

module.exports = { sql, connectDB };