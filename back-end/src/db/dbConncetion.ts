import database from "mongoose";

require("dotenv").config("../.env");
const DB_CONNECTION = process.env.MONGODB_URI;

export const init = async () => {
  if (!DB_CONNECTION) {
    console.warn("MONGODB_URI is not set - database backed features are disabled");
    return;
  }

  try {
    await database.connect(DB_CONNECTION);
    console.log("connected to mongodb");
  } catch (error) {
    console.error("mongodb connection failed", error);
  }
};
