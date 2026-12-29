import http from "node:http";
import { handleApiRequest } from "~/api/router.ts";
import { env } from "~/shared/env.ts";

/**
 * Starts the HTTP REST API server for managing and querying series.
 */
export function startApiServer(): void {
  const port = env.PORT ?? 3000;

  const server = http.createServer((req, res) => {
    void handleApiRequest(req, res, port);
  });

  server.listen(port, () => {
    console.log(`🌐 API server listening on http://localhost:${port}`);
  });
}
