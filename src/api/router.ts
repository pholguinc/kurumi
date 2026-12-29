import http from "node:http";
import mongoose from "mongoose";
import {
  createSeries,
  deleteSeriesById,
  getSeriesById,
  listSeries,
  updateSeriesProgress,
} from "~/api/controllers/series.controller.ts";
import { CORS_HEADERS, sendJson } from "~/api/utils/http.ts";

const OPENAPI_SPEC = {
  openapi: "3.1.0",
  info: {
    title: "Kurumi Bot API",
    version: "1.0.0",
    description: "API REST para administrar series y progreso de fansub en MongoDB.",
  },
  paths: {
    "/health": {
      get: {
        summary: "Estado del servidor y MongoDB",
        responses: { "200": { description: "OK" } },
      },
    },
    "/api/series": {
      get: {
        summary: "Lista todas las series",
        parameters: [
          { name: "guildId", in: "query", required: false, schema: { type: "string" } },
        ],
        responses: { "200": { description: "Lista de series" } },
      },
      post: {
        summary: "Crea una nueva serie",
        responses: { "201": { description: "Serie creada" } },
      },
    },
    "/api/series/{id}": {
      get: {
        summary: "Obtiene una serie por ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Serie encontrada" }, "404": { description: "No encontrada" } },
      },
      delete: {
        summary: "Elimina una serie por ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Eliminada" } },
      },
    },
    "/api/series/{id}/progress": {
      patch: {
        summary: "Actualiza el progreso o episodio de una serie",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Actualizada" } },
      },
    },
  },
};

const SCALAR_HTML = `<!doctype html>
<html>
  <head>
    <title>Kurumi API Docs</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;

export async function handleApiRequest(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  port: number
): Promise<void> {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  const path = url.pathname;

  if (path === "/openapi.json" && req.method === "GET") {
    sendJson(res, 200, OPENAPI_SPEC);
    return;
  }

  if (path === "/docs" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(SCALAR_HTML);
    return;
  }

  if (path === "/health" && req.method === "GET") {
    sendJson(res, 200, {
      status: "ok",
      dbConnected: mongoose.connection.readyState === 1,
    });
    return;
  }

  if (mongoose.connection.readyState !== 1) {
    sendJson(res, 503, {
      error: "Database not connected. Configure MONGODB_URI in .env.",
    });
    return;
  }

  try {
    if (path === "/api/series" && req.method === "GET") {
      await listSeries(req, res, url);
      return;
    }

    if (path === "/api/series" && req.method === "POST") {
      await createSeries(req, res);
      return;
    }

    const idMatch = path.match(/^\/api\/series\/([a-fA-F0-9]{24})$/);
    if (idMatch) {
      const id = idMatch[1]!;
      if (req.method === "GET") {
        await getSeriesById(req, res, id);
        return;
      }
      if (req.method === "DELETE") {
        await deleteSeriesById(req, res, id);
        return;
      }
    }

    const progressMatch = path.match(
      /^\/api\/series\/([a-fA-F0-9]{24})\/progress$/
    );
    if (progressMatch && req.method === "PATCH") {
      await updateSeriesProgress(req, res, progressMatch[1]!);
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    console.error("API Error:", error);
    sendJson(res, 500, { error: "Internal server error" });
  }
}
