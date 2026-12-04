const express = require("express");
const {
  uploadResume,
  getActiveResume,
  getAllResumes,
  updateResume,
  deleteResume,
} = require("../controllers/resume.controller");
const authMiddleware = require("../middleware/auth");

const router = new express.Router();

router.get("/resumes", getActiveResume);
router.get("/getResume", getActiveResume); // backwards-compatible alias for apps/web
router.get("/resumes/all", authMiddleware, getAllResumes);
router.post("/resumes", authMiddleware, uploadResume);
router.put("/resumes/:id", authMiddleware, updateResume);
router.delete("/resumes/:id", authMiddleware, deleteResume);

module.exports = router;
