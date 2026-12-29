import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import {
  formatDuration,
  MUSIC_COLOR,
  requireActivePlayer,
  trackRequesterMention,
} from "~/services/music.ts";

const PAGE_SIZE = 10;

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Mostrar canciones pendientes.")
    .addIntegerOption((opt) =>
      opt
        .setName("pagina")
        .setDescription("Página de la cola")
        .setMinValue(1)
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const tracks = player.queue.tracks;
    const totalPages = Math.max(1, Math.ceil(tracks.length / PAGE_SIZE));
    const page = Math.min(
      interaction.options.getInteger("pagina") ?? 1,
      totalPages
    );
    const slice = tracks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const lines = slice.map((track, i) => {
      const idx = (page - 1) * PAGE_SIZE + i + 1;
      return `\`${idx}.\` **${track.info.title}** — ${track.info.author ?? "Desconocido"} (\`${formatDuration(
        track.info.duration ?? 0
      )}\`) · ${trackRequesterMention(track)}`;
    });

    const embed = new EmbedBuilder()
      .setTitle("📜 Cola de reproducción")
      .setColor(MUSIC_COLOR)
      .setDescription(
        (player.queue.current
          ? `**En reproducción:** ${player.queue.current.info.title}\n\n`
          : "") +
          (lines.length > 0 ? lines.join("\n") : "No hay canciones pendientes.")
      )
      .setFooter({
        text: `${tracks.length} en cola • Página ${page}/${totalPages} • Total ${formatDuration(
          player.queue.utils.totalDuration()
        )}`,
      });

    await interaction.reply({ embeds: [embed] });
  },
});
