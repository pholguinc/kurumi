import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import {
  buildTrackEmbed,
  ensurePlayer,
  isUrl,
} from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("play")
    .setDescription("Busca y reproduce una canción.")
    .addStringOption((opt) =>
      opt
        .setName("consulta")
        .setDescription("Nombre de la canción o URL")
        .setRequired(true)
    ),
  execute: async (interaction) => {
    const player = await ensurePlayer(interaction);
    if (!player) return;

    await interaction.deferReply();
    const query = interaction.options.getString("consulta", true).trim();

    try {
      const result = await player.search(
        isUrl(query) ? { query } : { query, source: "ytmsearch" },
        interaction.user
      );

      const track = result.tracks[0];
      if (!track) {
        await interaction.editReply("❌ No se encontraron resultados.");
        return;
      }

      player.queue.add(track);
      if (!player.playing && !player.paused) player.play();

      await interaction.editReply({
        embeds: [
          buildTrackEmbed(
            player.queue.current === track ? "🎵 Reproduciendo" : "➕ Añadida a la cola",
            track
          ),
        ],
      });
    } catch (error) {
      console.error("Play error:", error);
      await interaction.editReply("❌ No se pudo reproducir la canción.");
    }
  },
});
