#!/usr/bin/env node
/**
 * Self-contained smoke check for PUT /api/experiences/:id (no live DB required).
 */
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";

const ExperienceModel = require("../src/db/models/experiences.model");
const responseHandler = require("../src/middleware/responseHandler");
const errorHandler = require("../src/middleware/errorHandler");
const experienceRouter = require("../src/routes/experiences.routes");
const { signAccess } = require("../src/utils/jwt");

async function run() {
  const expId = new mongoose.Types.ObjectId().toString();
  const techId = new mongoose.Types.ObjectId().toString();

  const stored = {
    _id: expId,
    title: "Junior Dev",
    companyName: "Old Co",
    companyLogo: "",
    des: "Old description",
    position: "Full-time",
    duration: { joiningDate: "2024-01-01", leavingDate: "2024-06-01" },
    skills: [],
    save: async function () {
      return this;
    },
    populate: async function () {
      this.skills = this.skills.map((id) => ({ _id: String(id), code: "react", name: "React" }));
      return this;
    },
  };

  ExperienceModel.findById = async (id) => (id === expId ? stored : null);

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(responseHandler);
  app.use("/api", experienceRouter);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const authCookie = `accessToken=${signAccess({ sub: "admin1", email: "admin@example.com" })}`;

  try {
    // 1. Auth required
    let res = await fetch(`${baseUrl}/api/experiences/${expId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "Senior Dev" }),
    });
    assert.equal(res.status, 401);

    // 2. Invalid skill ID -> 400
    res = await fetch(`${baseUrl}/api/experiences/${expId}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ skills: ["bad-id"] }),
    });
    assert.equal(res.status, 400);

    // 3. Valid update
    res = await fetch(`${baseUrl}/api/experiences/${expId}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({
        title: "Senior Dev",
        companyName: "New Co",
        des: "## Highlights",
        skills: [techId],
      }),
    });
    assert.equal(res.status, 200);
    const updated = (await res.json()).data;
    assert.equal(updated.title, "Senior Dev");
    assert.equal(updated.companyName, "New Co");
    assert.equal(updated.des, "## Highlights");
    assert.equal(updated.skills[0].code, "react");

    console.log("✓ Experience edit verification passed (3/3 checks)");
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
