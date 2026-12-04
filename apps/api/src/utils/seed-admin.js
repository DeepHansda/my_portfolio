#!/usr/bin/env node
/**
 * One-shot admin seeder.
 * Usage: node src/utils/seed-admin.js
 *
 * Reads ADMIN_EMAIL + ADMIN_PASSWORD from .env.
 * Safe to re-run — skips if the user already exists.
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../db/models/user.model");

async function seed() {
  const { MONGO_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Missing MONGO_URI, ADMIN_EMAIL or ADMIN_PASSWORD in .env");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);

  const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    console.log(`Admin user '${normalizedEmail}' already exists — nothing to do.`);
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.create({ email: normalizedEmail, passwordHash });

  console.log(`✓ Admin user '${normalizedEmail}' created.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
