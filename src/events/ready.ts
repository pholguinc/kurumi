import { Client } from "discord.js";
import { initLavalink } from "~/services/lavalink.ts";

export async function onReady(readyClient: Client<true>): Promise<void> {
  console.log(`Ready! Logged in as ${readyClient.user.tag}`);
  try {
    await initLavalink(readyClient);
    console.log("🎵 NodeLink inicializado.");
  } catch (error) {
    console.error("❌ Error al inicializar NodeLink:", error);
  }
}
