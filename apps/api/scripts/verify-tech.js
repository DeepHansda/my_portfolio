#!/usr/bin/env node
/**
 * Self-contained tech CRUD + ref validation smoke check (no live DB required).
 */
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";

const TechModel = require("../src/db/models/tech.model");
const ExperienceModel = require("../src/db/models/experiences.model");
const ProjectModel = require("../src/db/models/project.model");
const ProjectTypeModel = require("../src/db/models/project-type.model");
const responseHandler = require("../src/middleware/responseHandler");
const errorHandler = require("../src/middleware/errorHandler");
const techRouter = require("../src/routes/tech.routes");
const experienceRouter = require("../src/routes/experiences.routes");
const projectRouter = require("../src/routes/projects.route");
const { signAccess } = require("../src/utils/jwt");

async function run() {
  const techs = [];
  const validTypeId = new mongoose.Types.ObjectId().toString();

  TechModel.findOne = async (query) => {
    return (
      techs.find((t) => {
        if (query.code && t.code !== query.code) return false;
        if (query._id?.$ne && t._id === query._id.$ne) return false;
        return true;
      }) || null
    );
  };
  TechModel.find = () => ({ sort: async () => [...techs].sort((a, b) => a.name.localeCompare(b.name)) });
  TechModel.findById = async (id) => {
    const doc = techs.find((t) => t._id === id);
    if (!doc) return null;
    return {
      ...doc,
      save: async function () {
        doc.name = this.name;
        doc.code = this.code;
        return doc;
      },
    };
  };
  TechModel.findByIdAndDelete = async (id) => {
    const idx = techs.findIndex((t) => t._id === id);
    return idx >= 0 ? techs.splice(idx, 1)[0] : null;
  };
  TechModel.prototype.save = async function () {
    const doc = { _id: String(this._id || new mongoose.Types.ObjectId()), name: this.name, code: this.code };
    techs.push(doc);
    return doc;
  };

  ProjectTypeModel.findById = async (id) => (id === validTypeId ? { _id: validTypeId, key: "web", name: "Web" } : null);
  ExperienceModel.prototype.save = async function () {
    return {
      _id: String(this._id),
      title: this.title,
      skills: this.skills,
      populate: async function () {
        this.skills = this.skills.map((id) => techs.find((t) => t._id === String(id)) || id);
        return this;
      },
    };
  };
  ProjectModel.prototype.save = async function () {
    return {
      _id: String(this._id),
      title: this.title,
      tech_list: this.tech_list,
      populate: async function () {
        this.tech_list = this.tech_list.map((id) => techs.find((t) => t._id === String(id)) || id);
        return this;
      },
    };
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(responseHandler);
  app.use("/api", techRouter);
  app.use("/api", experienceRouter);
  app.use("/api", projectRouter);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const authCookie = `accessToken=${signAccess({ sub: "admin1", email: "admin@example.com" })}`;

  try {
    // 1. Auth required on POST /techs
    let res = await fetch(`${baseUrl}/api/techs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "React", code: "react" }),
    });
    assert.equal(res.status, 401);

    // 2. Create tech
    res = await fetch(`${baseUrl}/api/techs`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ name: "React", code: "REACT" }),
    });
    assert.equal(res.status, 201);
    const created = (await res.json()).data;
    assert.equal(created.code, "react");

    // 3. Duplicate code -> 409
    res = await fetch(`${baseUrl}/api/techs`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ name: "ReactJS", code: "react" }),
    });
    assert.equal(res.status, 409);

    // 4. GET /techs
    res = await fetch(`${baseUrl}/api/techs`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.length, 1);

    // 5. PUT /techs/:id
    res = await fetch(`${baseUrl}/api/techs/${created._id}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ name: "React 19", code: "react-19" }),
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.code, "react-19");

    // 6. Invalid tech ObjectId rejected on /experiences & /projects
    res = await fetch(`${baseUrl}/api/experiences`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ title: "Dev", companyName: "Co", position: "Full-time", skills: ["not-an-id"] }),
    });
    assert.equal(res.status, 400);

    res = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ title: "App", description: "Desc", type: validTypeId, tech_list: ["not-an-id"] }),
    });
    assert.equal(res.status, 400);

    // 7. Valid tech ObjectId populated on /experiences & /projects
    res = await fetch(`${baseUrl}/api/experiences`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ title: "Dev", companyName: "Co", position: "Full-time", skills: [created._id] }),
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).data.skills[0].code, "react-19");

    res = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ title: "App", description: "Desc", type: validTypeId, tech_list: JSON.stringify([created._id]) }),
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).data.tech_list[0].code, "react-19");

    // 8. DELETE /techs/:id
    res = await fetch(`${baseUrl}/api/techs/${created._id}`, {
      method: "DELETE",
      headers: { cookie: authCookie },
    });
    assert.equal(res.status, 200);
    assert.equal(techs.length, 0);

    console.log("✓ Tech CRUD + ref verification passed (10/10 checks)");
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
