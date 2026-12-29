import { Client } from "discord.js";
import { LavalinkManager } from "lavalink-client";
import mongoose from "mongoose";
import { PlayHistory } from "~/database/models/PlayHistory.ts";
import { env } from "~/shared/env.ts";

let manager: LavalinkManager | null = null;

/** Builds the Lavalink manager using the configuration from .env. */
export function createLavalink(client: Client): LavalinkManager {
  const m = new LavalinkManager({
    nodes: [
      {
        id: "main",
        host: env.NODELINK_HOST,
        port: env.NODELINK_PORT,
        authorization: env.NODELINK_PASSWORD,
        secure: env.NODELINK_SECURE === "true",
        retryAmount: 5,
        retryDelay: 10_000,
      },
    ],
    sendToShard: (guildId, payload) =>
      client.guilds.cache.get(guildId)?.shard?.send(payload as never),
    autoSkip: true,
    catchLifeCycleRejections: true,
    client: {
      id: env.CLIENT_ID,
      username: client.user?.username ?? "KurumiBot",
    },
    playerOptions: {
      defaultSearchPlatform: "ytmsearch",
      volumeDecrementer: 0.75,
      onDisconnect: {
        autoReconnect: true,
        destroyPlayer: false,
      },
      onEmptyQueue: {
        destroyAfterMs: 30_000,
        autoPlayFunction: async (player, lastPlayedTrack) => {
          if (!player.getData("autoplay") || !lastPlayedTrack) return;
          try {
            const response = await player.search(
              {
                query: `${lastPlayedTrack.info.author} ${lastPlayedTrack.info.title}`,
                source: "ytmsearch",
              },
              lastPlayedTrack.requester
            );
            if (response.tracks.length > 0) {
              player.queue.add(response.tracks[0]);
            }
          } catch (error) {
            console.error("Autoplay error:", error);
          }
        },
      },
    },
    queueOptions: {
      maxPreviousTracks: 25,
    },
  });

  // Sin listener de "error", NodeManager lanza ERR_UNHANDLED_ERROR y tumba el bot
  // cuando el nodo está inaccesible (VPN caída, puerto cerrado, password inválida).
  m.nodeManager.on("error", (node, error) => {
    console.error(
      `NodeLink node "${node.options.id}" (${node.options.host}:${node.options.port}): ${error.message}`
    );
  });
  m.nodeManager.on("connect", (node) => {
    console.log(`🎵 NodeLink node "${node.options.id}" conectado.`);
  });
  m.nodeManager.on("disconnect", (node, reason) => {
    console.warn(
      `NodeLink node "${node.options.id}" desconectado:`,
      reason.code ?? reason.reason ?? "sin motivo"
    );
  });
  m.nodeManager.on("reconnecting", (node) => {
    console.log(`NodeLink node "${node.options.id}" reconectando...`);
  });

  m.on("trackStart", (player, track) => {
    if (!track || mongoose.connection.readyState !== 1) return;
    const requester = track.requester as { id?: string } | undefined;
    PlayHistory.create({
      guildId: player.guildId,
      title: track.info.title,
      author: track.info.author,
      uri: track.info.uri,
      duration: track.info.duration,
      playedBy: requester?.id ?? "desconocido",
    }).catch((error) => console.error("PlayHistory error:", error));
  });

  m.on("playerDestroy", (player, reason) => {
    console.log(
      `NodeLink: reproductor destruido en ${player.guildId} (${reason ?? "motivo desconocido"})`
    );
  });

  manager = m;
  return m;
}

/** Initializes the manager once the Discord client is ready. */
export async function initLavalink(client: Client): Promise<void> {
  const m = manager ?? createLavalink(client);
  if (!client.user) throw new Error("El cliente de Discord aún no está listo.");
  await m.init({ id: client.user.id, username: client.user.username });
}

export function getLavalink(): LavalinkManager {
  if (!manager) throw new Error("NodeLink no está inicializado.");
  return manager;
}

export async function forwardVoiceData(
  data: Parameters<LavalinkManager["sendRawData"]>[0]
): Promise<void> {
  await manager?.sendRawData(data);
}
