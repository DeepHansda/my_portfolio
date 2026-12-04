const mongoose = require("mongoose");
const ExperienceModel = require("../db/models/experiences.model");
const asyncHandler = require("../utils/asyncHandler");

function validateSkills(skills) {
  if (skills === undefined) return { value: undefined };
  if (!Array.isArray(skills)) return { error: "skills must be an array of tech IDs." };
  if (skills.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
    return { error: "Invalid tech ID in skills." };
  }
  return { value: skills };
}

module.exports = {
  createExperience: asyncHandler(async (req, res) => {
    const {
      title,
      companyName,
      companyLogo,
      des,
      duration,
      position,
      skills,
    } = req.body;

    if (!title || !companyName || !position) {
      return res.error("Title, company name, and position are required.", 400);
    }

    const { value: normalizedSkills, error: skillsError } = validateSkills(skills || []);
    if (skillsError) {
      return res.error(skillsError, 400);
    }

    const experience = new ExperienceModel({
      title: title.trim(),
      companyName: companyName.trim(),
      companyLogo: companyLogo || "",
      des: des || "",
      duration: duration || {},
      position: position.trim(),
      skills: normalizedSkills,
    });

    const savedExperience = await experience.save();
    await savedExperience.populate("skills");

    return res.success(savedExperience, "Experience added successfully.", 201);
  }),

  getExperiences: asyncHandler(async (req, res) => {
    const experiences = await ExperienceModel.find()
      .populate("skills")
      .sort({
        "duration.joiningDate": -1,
      });

    return res.success(experiences, "Success");
  }),

  updateExperience: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid experience ID format.", 400);
    }

    const existing = await ExperienceModel.findById(id);
    if (!existing) {
      return res.error("Experience not found.", 404);
    }

    const { title, companyName, companyLogo, des, duration, position, skills } = req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.error("Title cannot be empty.", 400);
      }
      existing.title = title.trim();
    }
    if (companyName !== undefined) {
      if (typeof companyName !== "string" || !companyName.trim()) {
        return res.error("Company name cannot be empty.", 400);
      }
      existing.companyName = companyName.trim();
    }
    if (position !== undefined) {
      if (typeof position !== "string" || !position.trim()) {
        return res.error("Position cannot be empty.", 400);
      }
      existing.position = position.trim();
    }
    if (companyLogo !== undefined) existing.companyLogo = companyLogo || "";
    if (des !== undefined) existing.des = des || "";
    if (duration !== undefined) {
      existing.duration = {
        joiningDate: duration?.joiningDate ?? existing.duration?.joiningDate,
        leavingDate: duration?.leavingDate ?? existing.duration?.leavingDate,
      };
    }

    const { value: validatedSkills, error: skillsError } = validateSkills(skills);
    if (skillsError) {
      return res.error(skillsError, 400);
    }
    if (validatedSkills !== undefined) {
      existing.skills = validatedSkills;
    }

    const saved = await existing.save();
    await saved.populate("skills");

    return res.success(saved, "Experience updated successfully.");
  }),

  deleteExperience: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid experience ID format.", 400);
    }

    const result = await ExperienceModel.findByIdAndDelete(id);

    if (!result) {
      return res.error("Experience not found.", 404);
    }

    return res.success(result, "Experience deleted successfully.");
  }),
};
