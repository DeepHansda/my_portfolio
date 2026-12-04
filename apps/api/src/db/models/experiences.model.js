const mongoose = require("mongoose");

const ExperienceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      required: true,
    },
    companyName: {
      type: String,
      trim: true,
      required: true,
    },
    companyLogo: {
      type: String,
      trim: true,
      default: "",
    },
    des: {
      type: String,
      trim: true,
      required: true,
    },
    duration: {
      joiningDate: {
        type: Date,
        trim: true,
        required: true,
      },
      leavingDate: {
        type: Date,
        trim: true,
        required: true,
      },
    },
    position: {
      type: String,
      trim: true,
      required: true,
    },
    skills: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tech",
      },
    ],
  },
  { timestamps: { createdAt: true, updatedAt: true } },
);

module.exports = mongoose.model("Experience", ExperienceSchema);
