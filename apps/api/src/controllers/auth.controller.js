const asyncHandler = require("../utils/asyncHandler");
const User = require("../db/models/user.model");
const RefreshToken = require("../db/models/refresh-token.model");
const {
  signAccess,
  signRefresh,
  verifyRefresh,
  hashToken,
  refreshExpiresAt,
  REFRESH_TTL_MS,
} = require("../utils/jwt");

const IS_PROD = process.env.NODE_ENV === "production";

const COOKIE_BASE = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: IS_PROD ? "none" : "lax",
  path: "/",
};

function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie("accessToken", accessToken, {
    ...COOKIE_BASE,
    maxAge: 15 * 60 * 1000, // 15 min
  });
  res.cookie("refreshToken", refreshToken, {
    ...COOKIE_BASE,
    maxAge: REFRESH_TTL_MS,
    path: "/api/auth", // refresh token cookie only sent to auth routes
  });
}

function clearAuthCookies(res) {
  res.clearCookie("accessToken", { ...COOKIE_BASE });
  res.clearCookie("refreshToken", { ...COOKIE_BASE, path: "/api/auth" });
}

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return res.error("Email and password are required", 400);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await user.verifyPassword(password))) {
    return res.error("Invalid credentials", 401);
  }

  const payload = { sub: user._id.toString(), email: user.email };
  const accessToken = signAccess(payload);
  const refreshToken = signRefresh(payload);

  await RefreshToken.create({
    tokenHash: hashToken(refreshToken),
    userId: user._id,
    expiresAt: refreshExpiresAt(),
  });

  setAuthCookies(res, accessToken, refreshToken);
  res.success({ id: user._id, email: user.email }, "Login successful");
});

// POST /api/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken;
  if (!rawToken) return res.error("No refresh token", 401);

  let payload;
  try {
    payload = verifyRefresh(rawToken);
  } catch {
    clearAuthCookies(res);
    return res.error("Invalid or expired refresh token", 401);
  }

  const tokenHash = hashToken(rawToken);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    // Token was already rotated — potential replay attack: nuke all tokens for this user
    await RefreshToken.deleteMany({ userId: payload.sub });
    clearAuthCookies(res);
    return res.error("Refresh token reuse detected", 401);
  }

  // Rotate: delete old, issue new
  await stored.deleteOne();

  const newPayload = { sub: payload.sub, email: payload.email };
  const newAccess = signAccess(newPayload);
  const newRefresh = signRefresh(newPayload);

  await RefreshToken.create({
    tokenHash: hashToken(newRefresh),
    userId: payload.sub,
    expiresAt: refreshExpiresAt(),
  });

  setAuthCookies(res, newAccess, newRefresh);
  res.success(null, "Tokens refreshed");
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.refreshToken;

  if (rawToken) {
    await RefreshToken.deleteOne({ tokenHash: hashToken(rawToken) });
  }

  clearAuthCookies(res);
  res.success(null, "Logged out");
});

// GET /api/auth/me
const me = asyncHandler(async (req, res) => {
  res.success({ id: req.user.sub, email: req.user.email }, "Authenticated");
});

module.exports = { login, refresh, logout, me };
