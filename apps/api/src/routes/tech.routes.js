const express = require("express");
const {
  createTech,
  getTechs,
  updateTech,
  deleteTech,
} = require("../controllers/tech.controller");
const authMiddleware = require("../middleware/auth");

const router = new express.Router();

router.get("/techs", getTechs);
router.post("/techs", authMiddleware, createTech);
router.put("/techs/:id", authMiddleware, updateTech);
router.delete("/techs/:id", authMiddleware, deleteTech);

module.exports = router;
