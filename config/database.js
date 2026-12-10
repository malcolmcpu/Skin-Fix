// config/database.js
// The connection string lives in .env (MONGO_URI), never in this file.
// Put the database name in the URI itself, e.g. ...mongodb.net/skincare?retryWrites=true&w=majority
module.exports = {
  url: process.env.MONGO_URL,
  dbName: 'skincare',
};
