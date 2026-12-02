const env = require('dotenv');
const config = env.config({ path: './config.env' });
const db = require(`${__dirname}/config/database`)
const app = require('./app');
const port = process.env.PORT
async function main() {
    await db.connectDB().then(() =>
        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        })
    )
}
main().catch(err => console.log('DB is not running', err));