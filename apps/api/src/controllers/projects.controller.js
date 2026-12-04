const mongoose = require("mongoose");
const fs = require("fs").promises;
const {
  cloudinaryUploads,
  deleteCloudinaryImage,
} = require("../services/projects.service");
const ProjectModel = require("../db/models/project.model");
const ProjectTypeModel = require("../db/models/project-type.model");
const asyncHandler = require("../utils/asyncHandler");

async function cleanupTempFiles(files) {
  await Promise.all(files.map((f) => fs.unlink(f.path).catch(() => {})));
}

module.exports = {
  uploadProjects: asyncHandler(async (req, res) => {
    const imgUrlList = [];
    const files = req.files || [];

    for (let file of files) {
      const result = await cloudinaryUploads(file.path, "portfolio_images");

      if (!result.success) {
        return res.error(
          result.message || "Error uploading image to Cloudinary",
          400,
          result.error,
        );
      }

      imgUrlList.push({
        img: result.url,
        public_id: result.public_id,
      });
    }

    const {
      type,
      title,
      description,
      tech_list,
      visit_link,
      git_link,
      startingDate,
      endingDate,
      rating,
    } = req.body;

    if (!title || !description || !type) {
      return res.error("Type, title, and description are required", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(type)) {
      return res.error("Invalid project type ID format", 400);
    }

    const typeExists = await ProjectTypeModel.findById(type);
    if (!typeExists) {
      return res.error("Project type not found", 404);
    }

    const techList =
      typeof tech_list === "string"
        ? JSON.parse(tech_list)
        : Array.isArray(tech_list)
          ? tech_list
          : [];

    const projectData = {
      type,
      project_img: imgUrlList,
      title,
      description,
      tech_list: techList,
      visit_link: visit_link || "",
      git_link: git_link || "",
      duration: {
        startingDate: startingDate || null,
        endingDate: endingDate || null,
      },
      rating: rating ? Number(rating) : 0,
    };

    const project = new ProjectModel(projectData);
    const savedProject = await project.save();
    await savedProject.populate(["type", "tech_list"]);

    return res.success(savedProject, "Project added successfully", 201);
  }),

  showProjects: asyncHandler(async (req, res) => {
    const { type } = req.query;
    let filter = {};

    if (type && type.trim().toLowerCase() !== "all") {
      if (mongoose.Types.ObjectId.isValid(type)) {
        filter.type = type;
      } else {
        const rawKey = type.trim();
        const slugKey = rawKey
          .replace(/([a-z])([A-Z])/g, "$1-$2")
          .replace(/[\s_]+/g, "-")
          .toLowerCase();
        const escapedKey = rawKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const foundType = await ProjectTypeModel.findOne({
          $or: [
            { key: rawKey.toLowerCase() },
            { key: slugKey },
            { name: new RegExp(`^${escapedKey}$`, "i") },
          ],
        });
        if (foundType) {
          filter.type = foundType._id;
        } else {
          return res.success([], "Success");
        }
      }
    }

    const projects = await ProjectModel.find(filter)
      .sort({ rating: -1, createdAt: -1 })
      .populate("type")
      .populate("tech_list");

    // ponytail: in-memory numeric sort handles legacy string/null ratings in MongoDB;
    // ceiling: assumes portfolio project count stays small enough to sort in memory.
    projects.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));

    return res.success(projects, "Success");
  }),

  updateProject: asyncHandler(async (req, res) => {
    const { id } = req.params;
    const files = req.files || [];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      await cleanupTempFiles(files);
      return res.error("Invalid project ID", 400);
    }

    const existing = await ProjectModel.findById(id);
    if (!existing) {
      await cleanupTempFiles(files);
      return res.error("Project not found", 404);
    }

    const {
      type,
      title,
      description,
      tech_list,
      visit_link,
      git_link,
      startingDate,
      endingDate,
      rating,
      retained_images,
    } = req.body;

    if (type !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(type)) {
        await cleanupTempFiles(files);
        return res.error("Invalid project type ID format", 400);
      }
      const typeExists = await ProjectTypeModel.findById(type);
      if (!typeExists) {
        await cleanupTempFiles(files);
        return res.error("Project type not found", 404);
      }
      existing.type = type;
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        await cleanupTempFiles(files);
        return res.error("Title cannot be empty", 400);
      }
      existing.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        await cleanupTempFiles(files);
        return res.error("Description cannot be empty", 400);
      }
      existing.description = description;
    }

    if (visit_link !== undefined)
      existing.visit_link = String(visit_link).trim();
    if (git_link !== undefined) existing.git_link = String(git_link).trim();
    if (rating !== undefined) existing.rating = Number(rating) || 0;

    if (startingDate !== undefined || endingDate !== undefined) {
      existing.duration = {
        startingDate:
          startingDate !== undefined
            ? startingDate || null
            : existing.duration?.startingDate,
        endingDate:
          endingDate !== undefined
            ? endingDate || null
            : existing.duration?.endingDate,
      };
    }

    if (tech_list !== undefined) {
      existing.tech_list =
        typeof tech_list === "string"
          ? JSON.parse(tech_list)
          : Array.isArray(tech_list)
            ? tech_list
            : [];
    }

    let keptImages = existing.project_img || [];
    let removedImages = [];
    if (retained_images !== undefined) {
      let retainedKeys;
      try {
        retainedKeys = Array.isArray(retained_images)
          ? retained_images
          : JSON.parse(retained_images);
      } catch (err) {
        await cleanupTempFiles(files);
        return res.error(
          "Invalid retained_images format. Must be a JSON array.",
          400,
          err.message,
        );
      }
      if (!Array.isArray(retainedKeys)) {
        await cleanupTempFiles(files);
        return res.error(
          "Invalid retained_images format. Must be an array.",
          400,
        );
      }
      const retainedSet = new Set(retainedKeys.map(String));
      keptImages = (existing.project_img || []).filter(
        (item) =>
          retainedSet.has(String(item._id)) || retainedSet.has(item.img),
      );
      removedImages = (existing.project_img || []).filter(
        (item) =>
          !retainedSet.has(String(item._id)) && !retainedSet.has(item.img),
      );
    }

    if (keptImages.length + files.length > 4) {
      await cleanupTempFiles(files);
      return res.error("Maximum 4 project images allowed.", 400);
    }

    const uploadedImages = [];
    for (const file of files) {
      const result = await cloudinaryUploads(file.path, "portfolio_images");
      if (!result.success) {
        await cleanupTempFiles(files);
        return res.error(
          result.message || "Error uploading image to Cloudinary",
          400,
          result.error,
        );
      }
      uploadedImages.push({ img: result.url, public_id: result.public_id });
    }

    for (const imgObj of removedImages) {
      if (imgObj.public_id) {
        await deleteCloudinaryImage(imgObj.public_id);
      }
    }

    existing.project_img = [...keptImages, ...uploadedImages];
    const savedProject = await existing.save();
    await savedProject.populate(["type", "tech_list"]);

    return res.success(savedProject, "Project updated successfully");
  }),

  deleteProject: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid project ID", 400);
    }

    const project = await ProjectModel.findById(id);
    if (!project) {
      return res.error("Project not found", 404);
    }

    if (Array.isArray(project.project_img)) {
      for (const imgObj of project.project_img) {
        if (imgObj.public_id) {
          await deleteCloudinaryImage(imgObj.public_id);
        }
      }
    }

    await ProjectModel.findByIdAndDelete(id);

    return res.success(project, "Deleted successfully");
  }),

  getProjectById: asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.error("Invalid project ID", 400);
    }

    const project = await ProjectModel.findById(id)
      .populate("type")
      .populate("tech_list");
    if (!project) {
      return res.error("Project not found", 404);
    }

    return res.success(project, "Success");
  }),
};
