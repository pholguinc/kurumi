import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import {
  formatDuration,
  MUSIC_COLOR,
  requireActivePlayer,
  trackRequesterMention,
} from "~/services/music.ts";

function progressBar(position: number, duration: number): string {
  if (duration <= 0) return "";
  const bars = 15;
  const filled = Math.min(bars, Math.round((position / duration) * bars));
  return "▬".repeat(filled) + "🔘" + "▬".repeat(bars - filled);
}

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("nowplaying")
    .setDescription("Mostrar canción actual."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const track = player.queue.current;
    if (!track) {
      await interaction.reply({
        content: "❌ No se está reproduciendo ninguna canción.",
        ephemeral: true,
      });
      return;
    }

    const duration = track.info.duration ?? 0;
    const embed = new EmbedBuilder()
      .setTitle("🎵 Reproduciendo ahora")
      .setColor(MUSIC_COLOR)
      .setDescription(
        `**${track.info.title}**\nAutor: ${track.info.author ?? "Desconocido"}\n` +
          `Pedida por: ${trackRequesterMention(track)}`
      )
      .addFields(
        {
          name: player.paused ? "⏸️ Pausada" : "▶️ En reproducción",
          value:
            `${formatDuration(player.position)} / ${formatDuration(duration)}\n` +
            (duration > 0 ? progressBar(player.position, duration) : ""),
        },
        { name: "🔁 Repetición", value: player.repeatMode, inline: true },
        { name: "🔊 Volumen", value: `${player.volume}%`, inline: true }
      )
      .setTimestamp();

    if (track.info.artworkUrl) embed.setThumbnail(track.info.artworkUrl);
    if (track.info.uri) embed.setURL(track.info.uri);

    await interaction.reply({ embeds: [embed] });
  },
});
