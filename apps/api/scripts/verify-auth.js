#!/usr/bin/env node
/**
 * Self-contained auth smoke check (no external test framework or live DB required).
 * Stubs Mongoose model methods in-memory to verify JWT, cookies, middleware,
 * login, refresh rotation, reuse detection, and logout end-to-end over HTTP.
 */
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";
process.env.NODE_ENV = "test";

const User = require("../src/db/models/user.model");
const RefreshToken = require("../src/db/models/refresh-token.model");
const responseHandler = require("../src/middleware/responseHandler");
const errorHandler = require("../src/middleware/errorHandler");
const authRouter = require("../src/routes/auth.routes");
const { hashToken } = require("../src/utils/jwt");

function extractCookies(setCookieHeaders = []) {
  const jar = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) jar[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
  }
  return jar;
}

async function run() {
  const passwordHash = await bcrypt.hash("secret-pass", 4);
  const fakeUser = {
    _id: "507f1f77bcf86cd799439011",
    email: "admin@example.com",
    verifyPassword: (plain) => bcrypt.compare(plain, passwordHash),
  };
  const tokenStore = new Map();

  User.findOne = async ({ email }) => (email === fakeUser.email ? fakeUser : null);
  RefreshToken.create = async ({ tokenHash, userId, expiresAt }) => {
    const doc = {
      tokenHash,
      userId,
      expiresAt,
      deleteOne: async () => tokenStore.delete(tokenHash),
    };
    tokenStore.set(tokenHash, doc);
    return doc;
  };
  RefreshToken.findOne = async ({ tokenHash }) => tokenStore.get(tokenHash) || null;
  RefreshToken.deleteOne = async ({ tokenHash }) => tokenStore.delete(tokenHash);
  RefreshToken.deleteMany = async ({ userId }) => {
    for (const [k, v] of tokenStore.entries()) {
      if (v.userId === userId) tokenStore.delete(k);
    }
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(responseHandler);
  app.use("/api", authRouter);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Unauthenticated /me -> 401
    let res = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(res.status, 401);

    // 2. Bad password -> 401
    res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "wrong" }),
    });
    assert.equal(res.status, 401);

    // 3. Valid login (with whitespace/uppercase email) -> 200 + cookies
    res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "  ADMIN@Example.com ", password: "secret-pass" }),
    });
    assert.equal(res.status, 200);
    const loginBody = await res.json();
    assert.equal(loginBody.data.email, "admin@example.com");

    const cookies1 = extractCookies(res.headers.getSetCookie());
    assert.ok(cookies1.accessToken, "accessToken cookie set");
    assert.ok(cookies1.refreshToken, "refreshToken cookie set");
    assert.equal(tokenStore.size, 1);

    // 4. Authenticated /me -> 200
    res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: `accessToken=${cookies1.accessToken}` },
    });
    assert.equal(res.status, 200);
    const meBody = await res.json();
    assert.equal(meBody.data.id, fakeUser._id);

    // 5. Refresh rotates token
    res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { cookie: `refreshToken=${cookies1.refreshToken}` },
    });
    assert.equal(res.status, 200);
    const cookies2 = extractCookies(res.headers.getSetCookie());
    assert.ok(cookies2.refreshToken);
    assert.equal(tokenStore.has(hashToken(cookies1.refreshToken)), false);
    assert.equal(tokenStore.has(hashToken(cookies2.refreshToken)), true);

    // 6. Replaying old refresh token triggers reuse detection & nukes all tokens
    res = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { cookie: `refreshToken=${cookies1.refreshToken}` },
    });
    assert.equal(res.status, 401);
    assert.equal(tokenStore.size, 0);

    // 7. Logout clears cookies
    res = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { cookie: `refreshToken=${cookies2.refreshToken}` },
    });
    assert.equal(res.status, 200);

    console.log("✓ Auth verification passed (7/7 checks)");
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
