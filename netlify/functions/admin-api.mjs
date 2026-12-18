import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";

const STORE = getStore({ name: "tjstudio-admin-data", consistency: "strong" });
const DB_KEY = "leads-database-v1";
const SESSION_SECONDS = 8 * 60 * 60;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const LEAD_STATUSES = new Set(["New", "Contacted", "Follow-up", "Qualified", "Converted", "Lost"]);
const PROJECT_STATUSES = new Set(["Planning", "In Progress", "Completed", "On Hold", "Cancelled"]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store, max-age=0",
      "x-content-type-options": "nosniff"
    }
  });
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a ?? ""));
  const right = Buffer.from(String(b ?? ""));
  return left.length === right.length && timingSafeEqual(left, right);
}

function config() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (!username || !password || !secret || secret.length < 32) {
    throw new Error("Admin environment variables are not configured. Set ADMIN_USERNAME, ADMIN_PASSWORD and SESSION_SECRET (at least 32 characters). ");
  }
  return { username, password, secret };
}

function issueToken(username, secret) {
  const payload = Buffer.from(JSON.stringify({ sub: username, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function validToken(request, username, secret) {
  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  const token = header.slice(7);
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest();
  let received;
  try { received = Buffer.from(signature, "base64url"); } catch { return false; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.sub === username && Number(data.exp) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function cleanText(value, max = 1000) {
  return String(value ?? "").trim().slice(0, max);
}

function cleanDatabase(input) {
  if (!input || !Array.isArray(input.leads)) throw new Error("Invalid data: expected a leads array.");
  if (input.leads.length > 5000) throw new Error("The backup contains too many records (maximum 5,000).");

  const leads = input.leads.map((lead) => {
    const status = LEAD_STATUSES.has(lead?.status) ? lead.status : "New";
    const projects = Array.isArray(lead?.projects) ? lead.projects.slice(0, 200).map((project) => ({
      id: cleanText(project?.id, 100) || randomUUID(),
      name: cleanText(project?.name, 160),
      description: cleanText(project?.description, 1500),
      status: PROJECT_STATUSES.has(project?.status) ? project.status : "Planning",
      budget: cleanText(project?.budget, 80),
      dueDate: cleanText(project?.dueDate, 20),
      createdAt: cleanText(project?.createdAt, 40),
      updatedAt: cleanText(project?.updatedAt, 40)
    })) : [];
    const notes = Array.isArray(lead?.notes) ? lead.notes.slice(-1000).map((note) => ({
      id: cleanText(note?.id, 100) || randomUUID(),
      text: cleanText(note?.text, 3000),
      status: LEAD_STATUSES.has(note?.status) ? note.status : "",
      createdAt: cleanText(note?.createdAt, 40)
    })) : [];
    return {
      id: cleanText(lead?.id, 100) || randomUUID(),
      name: cleanText(lead?.name, 160),
      address: cleanText(lead?.address, 1000),
      phones: Array.isArray(lead?.phones) ? [...new Set(lead.phones.map((phone) => cleanText(phone, 30)).filter(Boolean))].slice(0, 20) : [],
      status,
      projects,
      notes,
      createdAt: cleanText(lead?.createdAt, 40) || new Date().toISOString(),
      updatedAt: cleanText(lead?.updatedAt, 40) || new Date().toISOString()
    };
  });
  return { version: 1, leads, updatedAt: new Date().toISOString() };
}

export default async (request) => {
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  let settings;
  try {
    settings = config();
  } catch (error) {
    return json({ error: error.message }, 503);
  }

  if (request.method === "POST") {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return json({ error: "Request is too large." }, 413);
    let body;
    try { body = JSON.parse(raw || "{}"); }
    catch { return json({ error: "Invalid JSON request." }, 400); }

    if (body.action === "login") {
      const usernameOk = safeEqual(body.username, settings.username);
      const passwordOk = safeEqual(body.password, settings.password);
      if (!usernameOk || !passwordOk) return json({ error: "Invalid login ID or password." }, 401);
      return json({ token: issueToken(settings.username, settings.secret), expiresIn: SESSION_SECONDS });
    }

    if (!validToken(request, settings.username, settings.secret)) return json({ error: "Unauthorized. Please sign in again." }, 401);
    if (body.action !== "save") return json({ error: "Unknown action." }, 400);

    try {
      const data = cleanDatabase(body.data);
      await STORE.setJSON(DB_KEY, data);
      return json({ ok: true, data });
    } catch (error) {
      return json({ error: error.message || "Unable to save data." }, 400);
    }
  }

  if (!validToken(request, settings.username, settings.secret)) return json({ error: "Unauthorized. Please sign in again." }, 401);
  try {
    const data = await STORE.get(DB_KEY, { type: "json", consistency: "strong" }) || { version: 1, leads: [] };
    return json({ data });
  } catch {
    return json({ error: "Unable to read the hosted database." }, 500);
  }
};
