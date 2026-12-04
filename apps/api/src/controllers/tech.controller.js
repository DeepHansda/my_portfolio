const mongoose = require("mongoose");
const TechModel = require("../db/models/tech.model");
const asyncHandler = require("../utils/asyncHandler");

const toCode = (name, code) => {
  if (code && typeof code === "string" && code.trim()) {
    return code.trim().toLowerCase();
  }
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");
};

module.exports = {
  createTech: asyncHandler(async (req, res) => {
    const { name, code } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.error("Tech name is required.", 400);
    }

    const formattedCode = toCode(name, code);
    if (!formattedCode) {
      return res.error("Valid tech code or name is required.", 400);
    }

    const existing = await TechModel.findOne({ code: formattedCode });
    if (existing) {
      return res.error("Tech with this code already exists.", 409);
    }

    const tech = new TechModel({
      name: name.trim(),
      code: formattedCode,
    });

    const saved = await tech.save();
    return res.success(saved, "Tech created successfully.", 201);
  }),

  getTechs: asyncHandler(async (req, res) => {
    const techs = await TechModel.find().sort({ name: 1 });
    return res.success(techs, "Success");
  }),

  updateTech: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, code } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid tech ID format.", 400);
    }

    const tech = await TechModel.findById(id);
    if (!tech) {
      return res.error("Tech not found.", 404);
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.error("Tech name cannot be empty.", 400);
      }
      tech.name = name.trim();
    }

    if (code !== undefined) {
      const formattedCode = toCode(name || tech.name, code);
      if (!formattedCode) {
        return res.error("Valid tech code is required.", 400);
      }
      const existing = await TechModel.findOne({
        code: formattedCode,
        _id: { $ne: id },
      });
      if (existing) {
        return res.error("Tech with this code already exists.", 409);
      }
      tech.code = formattedCode;
    }

    const saved = await tech.save();
    return res.success(saved, "Tech updated successfully.");
  }),

  deleteTech: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid tech ID format.", 400);
    }

    const result = await TechModel.findByIdAndDelete(id);
    if (!result) {
      return res.error("Tech not found.", 404);
    }

    return res.success(result, "Tech deleted successfully.");
  }),
};
