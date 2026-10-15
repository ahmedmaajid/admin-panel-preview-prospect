import mongoose from "mongoose";

const { Schema } = mongoose;

const LoginAttemptSchema = new Schema(
  {
    // A SHA-256 digest of the client address; never persist the raw address.
    clientKey: { type: String, required: true, unique: true, index: true },
    attempts: { type: [Date], default: [] },
    lockedUntil: { type: Date, default: null },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export default mongoose.models.LoginAttempt || mongoose.model("LoginAttempt", LoginAttemptSchema);
