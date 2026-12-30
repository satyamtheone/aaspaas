import { MongoClient } from "mongodb";
import { EventEmitter } from "node:events";
const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  throw new Error("Set MONGODB_URI in the project .env file or the hosting environment before starting the server.");
}
const mongo = await new MongoClient(uri).connect();
const db = mongo.db();
const users = db.collection("users"),
  requests = db.collection("requests"),
  messages = db.collection("messages");
const reports = db.collection("reports"),
  sessions = db.collection("sessions"),
  media = db.collection("media");
const roomMembers = db.collection("room_members");
await Promise.all([
  roomMembers.createIndex({ room: 1, user: 1 }, { unique: true }),
  users.createIndex({ email: 1 }, { unique: true }),
  users.createIndex({ location: "2dsphere" }),
  requests.createIndex({ location: "2dsphere" }),
  messages.createIndex({ room: 1, created: -1 }),
  sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
]);
const changes = new EventEmitter();
changes.setMaxListeners(0);
const pins = db.collection("pins");
export {
  mongo,
  users,
  requests,
  messages,
  reports,
  sessions,
  media,
  pins,
  changes,
  roomMembers,
};
