const mongoose = require("mongoose");
const ResumeModel = require("../db/models/resume.model");
const asyncHandler = require("../utils/asyncHandler");

const isValidUrl = (url) => {
  return (
    typeof url === "string" &&
    /^(https?:\/\/|www\.)[^\s/$.?#].[^\s]*$/i.test(url.trim())
  );
};

module.exports = {
  uploadResume: asyncHandler(async (req, res) => {
    const resumeUrl = (req.body.resume || req.body.link)?.trim();
    const isActive = req.body.isActive === true || req.body.isActive === "true";

    if (!resumeUrl || !isValidUrl(resumeUrl)) {
      return res.error("A valid resume URL link is required.", 400);
    }

    if (isActive) {
      await ResumeModel.updateMany({}, { $set: { isActive: false } });
    }

    const resume = new ResumeModel({
      resume: resumeUrl,
      isActive,
    });

    const savedResume = await resume.save();
    return res.success(savedResume, "Resume added successfully.", 201);
  }),

  getActiveResume: asyncHandler(async (req, res) => {
    const activeResume = await ResumeModel.findOne({ isActive: true }).sort({
      updatedAt: -1,
      createdAt: -1,
    });

    return res.success(activeResume, "Success");
  }),

  getAllResumes: asyncHandler(async (req, res) => {
    const resumes = await ResumeModel.find().sort({ createdAt: -1 });
    return res.success(resumes, "Success");
  }),

  updateResume: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { resume, link, isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid resume ID format.", 400);
    }

    const existingResume = await ResumeModel.findById(id);
    if (!existingResume) {
      return res.error("Resume not found.", 404);
    }

    const newResumeUrl = (resume || link)?.trim();
    if (newResumeUrl !== undefined) {
      if (!isValidUrl(newResumeUrl)) {
        return res.error("A valid resume URL link is required.", 400);
      }
      existingResume.resume = newResumeUrl;
    }

    if (isActive !== undefined) {
      const shouldBeActive = isActive === true || isActive === "true";
      if (shouldBeActive) {
        await ResumeModel.updateMany(
          { _id: { $ne: id } },
          { $set: { isActive: false } }
        );
        existingResume.isActive = true;
      } else {
        existingResume.isActive = false;
      }
    }

    const savedResume = await existingResume.save();
    return res.success(savedResume, "Resume updated successfully.");
  }),

  deleteResume: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid resume ID format.", 400);
    }

    const deletedResume = await ResumeModel.findByIdAndDelete(id);

    if (!deletedResume) {
      return res.error("Resume not found.", 404);
    }

    return res.success(deletedResume, "Resume deleted successfully.");
  }),
};
