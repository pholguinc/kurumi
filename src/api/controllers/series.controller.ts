import http from "node:http";
import { Series } from "~/database/models/Series.ts";
import { CreateSeriesDto, UpdateProgressDto } from "~/api/models/series.dto.ts";
import { readBody, sendJson } from "~/api/utils/http.ts";

export async function listSeries(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  url: URL
): Promise<void> {
  const guildId = url.searchParams.get("guildId");
  const filter = guildId ? { guildId } : {};
  const series = await Series.find(filter).sort({ name: 1 });
  sendJson(res, 200, series);
}

export async function createSeries(
  req: http.IncomingMessage,
  res: http.ServerResponse
): Promise<void> {
  const body = await readBody<CreateSeriesDto>(req);

  if (!body.guildId || !body.name || !body.totalEpisodes) {
    sendJson(res, 400, {
      error: "guildId, name, and totalEpisodes are required.",
    });
    return;
  }

  const qcCount = body.qcCount ?? 1;
  if (!Number.isInteger(qcCount) || qcCount < 1 || qcCount > 4) {
    sendJson(res, 400, {
      error: "qcCount must be an integer between 1 and 4.",
    });
    return;
  }

  const created = await Series.create({
    guildId: body.guildId,
    name: body.name.trim(),
    totalEpisodes: body.totalEpisodes,
    qcCount,
    currentEpisode: 1,
  });
  sendJson(res, 201, created);
}

export async function getSeriesById(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  id: string
): Promise<void> {
  const series = await Series.findById(id);
  if (!series) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }
  sendJson(res, 200, series);
}

export async function deleteSeriesById(
  _req: http.IncomingMessage,
  res: http.ServerResponse,
  id: string
): Promise<void> {
  const deleted = await Series.findByIdAndDelete(id);
  if (!deleted) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }
  sendJson(res, 200, { deleted: true, id });
}

export async function updateSeriesProgress(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  id: string
): Promise<void> {
  const body = await readBody<UpdateProgressDto>(req);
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
}
