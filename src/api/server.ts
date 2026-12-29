import http from "node:http";
import mongoose from "mongoose";
import { FansubRole, Series } from "~/database/models/Series.ts";
import { env } from "~/shared/env.ts";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function sendJson(
  res: http.ServerResponse,
  status: number,
  data: unknown
): void {
  res.writeHead(status, {
    "Content-Type": "application/json",
    ...CORS_HEADERS,
  });
  res.end(JSON.stringify(data));
}

async function readBody<T>(req: http.IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf-8");
  return raw ? (JSON.parse(raw) as T) : ({} as T);
}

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

/**
 * Starts the HTTP REST API server for managing and querying series.
 */
export function startApiServer(): void {
  const port = env.PORT ?? 3000;

  const server = http.createServer(async (req, res) => {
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
      // GET /api/series?guildId=...
      if (path === "/api/series" && req.method === "GET") {
        const guildId = url.searchParams.get("guildId");
        const filter = guildId ? { guildId } : {};
        const series = await Series.find(filter).sort({ name: 1 });
        sendJson(res, 200, series);
        return;
      }

      // POST /api/series
      if (path === "/api/series" && req.method === "POST") {
        const body = await readBody<{
          guildId?: string;
          name?: string;
          totalEpisodes?: number;
        }>(req);

        if (!body.guildId || !body.name || !body.totalEpisodes) {
          sendJson(res, 400, {
            error: "guildId, name, and totalEpisodes are required.",
          });
          return;
        }

        const created = await Series.create({
          guildId: body.guildId,
          name: body.name.trim(),
          totalEpisodes: body.totalEpisodes,
          currentEpisode: 1,
        });
        sendJson(res, 201, created);
        return;
      }

      // /api/series/:id
      const idMatch = path.match(/^\/api\/series\/([a-fA-F0-9]{24})$/);
      if (idMatch) {
        const id = idMatch[1];

        if (req.method === "GET") {
          const series = await Series.findById(id);
          if (!series) {
            sendJson(res, 404, { error: "Not found" });
            return;
          }
          sendJson(res, 200, series);
          return;
        }

        if (req.method === "DELETE") {
          const deleted = await Series.findByIdAndDelete(id);
          if (!deleted) {
            sendJson(res, 404, { error: "Not found" });
            return;
          }
          sendJson(res, 200, { deleted: true, id });
          return;
        }
      }

      // PATCH /api/series/:id/progress
      const progressMatch = path.match(
        /^\/api\/series\/([a-fA-F0-9]{24})\/progress$/
      );
      if (progressMatch && req.method === "PATCH") {
        const id = progressMatch[1];
        const body = await readBody<{
          role?: FansubRole;
          completed?: boolean;
          currentEpisode?: number;
        }>(req);

        const series = await Series.findById(id);
        if (!series) {
          sendJson(res, 404, { error: "Not found" });
          return;
        }

        if (body.role && typeof body.completed === "boolean") {
          series.stages[body.role] = body.completed;
        }
        if (typeof body.currentEpisode === "number") {
          series.currentEpisode = body.currentEpisode;
        }

        await series.save();
        sendJson(res, 200, series);
        return;
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (error) {
      console.error("API Error:", error);
      sendJson(res, 500, { error: "Internal server error" });
    }
  });

  server.listen(port, () => {
    console.log(`🌐 API server listening on http://localhost:${port}`);
  });
}
