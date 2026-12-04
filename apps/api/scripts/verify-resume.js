#!/usr/bin/env node
/**
 * Self-contained resume smoke check (no external test framework or live DB required).
 * Stubs ResumeModel methods in-memory to verify URL validation, active toggling,
 * auth protection, /resumes, /getResume alias, /resumes/all, PUT, and DELETE.
 */
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "test-access-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";

const ResumeModel = require("../src/db/models/resume.model");
const responseHandler = require("../src/middleware/responseHandler");
const errorHandler = require("../src/middleware/errorHandler");
const resumeRouter = require("../src/routes/resume.routes");
const { signAccess } = require("../src/utils/jwt");

async function run() {
  const store = [];

  ResumeModel.updateMany = async (filter, update) => {
    const excludeId = filter?._id?.$ne;
    for (const doc of store) {
      if (!excludeId || doc._id !== excludeId) {
        if (update?.$set?.isActive !== undefined) doc.isActive = update.$set.isActive;
      }
    }
  };
  ResumeModel.prototype.save = async function () {
    const idStr = String(this._id || new mongoose.Types.ObjectId());
    const record = {
      _id: idStr,
      resume: this.resume,
      isActive: Boolean(this.isActive),
      createdAt: this.createdAt || new Date(),
      updatedAt: new Date(),
    };
    const idx = store.findIndex((d) => d._id === idStr);
    if (idx >= 0) store[idx] = record;
    else store.push(record);
    return record;
  };
  ResumeModel.findOne = (filter) => ({
    sort: async () => store.find((d) => (filter?.isActive !== undefined ? d.isActive === filter.isActive : true)) || null,
  });
  ResumeModel.find = () => ({
    sort: async () => [...store].reverse(),
  });
  ResumeModel.findById = async (id) => {
    const doc = store.find((d) => d._id === id);
    if (!doc) return null;
    return {
      ...doc,
      save: async function () {
        doc.resume = this.resume;
        doc.isActive = this.isActive;
        doc.updatedAt = new Date();
        return doc;
      },
    };
  };
  ResumeModel.findByIdAndDelete = async (id) => {
    const idx = store.findIndex((d) => d._id === id);
    if (idx < 0) return null;
    return store.splice(idx, 1)[0];
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(responseHandler);
  app.use("/api", resumeRouter);
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const authCookie = `accessToken=${signAccess({ sub: "admin1", email: "admin@example.com" })}`;

  try {
    // 1. Protected /resumes/all rejects unauthenticated
    let res = await fetch(`${baseUrl}/api/resumes/all`);
    assert.equal(res.status, 401);

    // 2. Invalid URL -> 400
    res = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ resume: "not-a-url", isActive: true }),
    });
    assert.equal(res.status, 400);

    // 3. Create first active resume -> 201
    res = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ resume: "https://example.com/r1.pdf", isActive: true }),
    });
    assert.equal(res.status, 201);
    const r1 = (await res.json()).data;

    // 4. Create second active resume -> deactivates first
    res = await fetch(`${baseUrl}/api/resumes`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ resume: "https://example.com/r2.pdf", isActive: true }),
    });
    assert.equal(res.status, 201);
    const r2 = (await res.json()).data;
    assert.equal(store.find((d) => d._id === r1._id).isActive, false);
    assert.equal(store.find((d) => d._id === r2._id).isActive, true);

    // 5. Public GET /resumes & /getResume?latest=true return active resume
    for (const path of ["/api/resumes", "/api/getResume?latest=true"]) {
      res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.data._id, r2._id);
    }

    // 6. PUT /resumes/:id switches active back to r1 and updates URL
    res = await fetch(`${baseUrl}/api/resumes/${r1._id}`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: authCookie },
      body: JSON.stringify({ resume: "https://example.com/r1-v2.pdf", isActive: true }),
    });
    assert.equal(res.status, 200);
    assert.equal(store.find((d) => d._id === r1._id).isActive, true);
    assert.equal(store.find((d) => d._id === r2._id).isActive, false);

    // 7. GET /resumes/all returns all
    res = await fetch(`${baseUrl}/api/resumes/all`, { headers: { cookie: authCookie } });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).data.length, 2);

    // 8. DELETE /resumes/:id deletes r2
    res = await fetch(`${baseUrl}/api/resumes/${r2._id}`, {
      method: "DELETE",
      headers: { cookie: authCookie },
    });
    assert.equal(res.status, 200);
    assert.equal(store.length, 1);

    console.log("✓ Resume verification passed (8/8 checks)");
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
