#!/usr/bin/env node
/**
 * Self-contained smoke check for PUT /api/projects/:id (no live DB required).
 */
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";

const ProjectModel = require("../src/db/models/project.model");
const ProjectTypeModel = require("../src/db/models/project-type.model");
const responseHandler = require("../src/middleware/responseHandler");
const errorHandler = require("../src/middleware/errorHandler");
const projectRouter = require("../src/routes/projects.route");
const { signAccess } = require("../src/utils/jwt");

async function run() {
  const projectId = new mongoose.Types.ObjectId().toString();
  const typeId = new mongoose.Types.ObjectId().toString();
  const techId = new mongoose.Types.ObjectId().toString();
  const img1Id = new mongoose.Types.ObjectId().toString();
  const img2Id = new mongoose.Types.ObjectId().toString();

  const stored = {
    _id: projectId,
    type: typeId,
    title: "Old Title",
    description: "<p>Old</p>",
    visit_link: "https://old.com",
    git_link: "https://github.com/old",
    rating: 3,
    tech_list: [],
    project_img: [
      { _id: img1Id, img: "https://cdn.example.com/1.png", public_id: "p1" },
      { _id: img2Id, img: "https://cdn.example.com/2.png", public_id: "p2" },
    ],
    duration: { startingDate: "2025-01-01", endingDate: "2025-02-01" },
    save: async function () {
      return this;
    },
    populate: async function () {
      this.tech_list = this.tech_list.map((id) => ({ _id: String(id), code: "react", name: "React" }));
      return this;
    },
  };

  ProjectTypeModel.findById = async (id) => (id === typeId ? { _id: typeId, key: "web", name: "Web" } : null);
  ProjectModel.findById = async (id) => (id === projectId ? stored : null);

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(responseHandler);
  app.use("/api", projectRouter);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const authCookie = `accessToken=${signAccess({ sub: "admin1", email: "admin@example.com" })}`;

  try {
    // 1. Auth required
    let res = await fetch(`${baseUrl}/api/projects/${projectId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "New" }),
    });
    assert.equal(res.status, 401);

    // 2. 404 on unknown ID
    const missingId = new mongoose.Types.ObjectId().toString();
    res = await fetch(`${baseUrl}/api/projects/${missingId}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ title: "New" }),
    });
    assert.equal(res.status, 404);

    // 3. Valid update retaining img2 and updating title + tech_list
    res = await fetch(`${baseUrl}/api/projects/${projectId}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({
        title: "New Title",
        type: typeId,
        tech_list: [techId],
        retained_images: [img2Id],
      }),
    });
    assert.equal(res.status, 200);
    const updated = (await res.json()).data;
    assert.equal(updated.title, "New Title");
    assert.equal(updated.project_img.length, 1);
    assert.equal(updated.project_img[0].img, "https://cdn.example.com/2.png");
    assert.equal(updated.tech_list[0].code, "react");

    console.log("✓ Project edit verification passed (3/3 checks)");
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
