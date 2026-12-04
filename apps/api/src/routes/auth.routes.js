const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const { login, refresh, logout, me } = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 5,
  message: { success: 0, message: "Too many login attempts, try again later" },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/auth/login", loginLimiter, login);
router.post("/auth/refresh", refresh);
router.post("/auth/logout", logout);
router.get("/auth/me", authMiddleware, me);

module.exports = router;
