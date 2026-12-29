import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import {
  formatDuration,
  parseDuration,
  requireActivePlayer,
} from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("seek")
    .setDescription("Saltar a un momento específico.")
    .addStringOption((opt) =>
      opt
        .setName("tiempo")
        .setDescription("Tiempo en segundos o mm:ss (ej. 1:30)")
        .setRequired(true)
    ),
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

    const ms = parseDuration(interaction.options.getString("tiempo", true));
    if (ms === null) {
      await interaction.reply({
        content: "❌ Formato inválido. Usa segundos, `mm:ss` u `hh:mm:ss`.",
        ephemeral: true,
      });
      return;
    }

    const duration = track.info.duration ?? 0;
    if (duration > 0 && ms >= duration) {
      await interaction.reply({
        content: `❌ El tiempo debe ser menor que ${formatDuration(duration)}.`,
        ephemeral: true,
      });
      return;
    }

    await player.seek(ms);
    await interaction.reply(`⏩ Saltado a **${formatDuration(ms)}**.`);
  },
});
