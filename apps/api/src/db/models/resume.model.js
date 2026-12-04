const mongoose = require("mongoose");

const ResumeSchema = new mongoose.Schema(
  {
    resume: {
      type: String,
      trim: true,
      required: true,
      match: [
        /^(https?:\/\/|www\.)[^\s/$.?#].[^\s]*$/i,
        "Please provide a valid URL for the resume link",
      ],
    },
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", ResumeSchema, "resumes");
