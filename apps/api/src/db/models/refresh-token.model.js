const mongoose = require("mongoose");

const refreshTokenSchema = new mongoose.Schema({
  // SHA-256 hash of the raw token — raw value lives only in the cookie
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  expiresAt: { type: Date, required: true },
});

// Auto-delete expired documents (MongoDB TTL index)
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
