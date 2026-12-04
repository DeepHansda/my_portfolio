const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    type: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProjectType",
      required: true,
    },
    project_img: [
      {
        img: {
          type: String,
          trim: true,
          required: true,
        },
        public_id: {
          type: String,
          trim: true,
        },
      },
    ],
    title: {
      type: String,
      trim: true,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      required: true,
    },
    tech_list: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tech",
      },
    ],
    visit_link: {
      type: String,
      required: true,
      trim: true,
    },
    git_link: {
      type: String,
      required: true,
      trim: true,
    },

    duration: {
      startingDate: {
        type: Date,
        required: true,
      },
      endingDate: {
        type: Date,
        required: true,
      },
    },
    rating: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Project", projectSchema);
