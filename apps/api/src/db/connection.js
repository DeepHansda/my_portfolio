const mongoose = require("mongoose");

mongoose.set("strictQuery", true);

let cachedConnection = null;
let connectionPromise = null;

const connection = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI environment variable is missing.");
  }

  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 5000 })
      .then((conn) => {
        cachedConnection = conn;
        console.log("MongoDB connected successfully");
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        cachedConnection = null;
        console.error("MongoDB Connection Error:", err.message);
        throw err;
      });
  }

  return connectionPromise;
};

module.exports = connection;
