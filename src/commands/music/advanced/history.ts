import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import mongoose from "mongoose";
import { PlayHistory } from "~/database/models/PlayHistory.ts";
import { createCommand } from "~/shared/command.ts";
import { formatDuration, MUSIC_COLOR } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("history")
    .setDescription("Historial de reproducción."),
  execute: async (interaction) => {
    if (!interaction.guildId || mongoose.connection.readyState !== 1) {
      await interaction.reply({
        content: "❌ El historial no está disponible (MongoDB desconectado).",
        ephemeral: true,
      });
      return;
    }

    const entries = await PlayHistory.find({ guildId: interaction.guildId })
      .sort({ playedAt: -1 })
      .limit(10);

    if (entries.length === 0) {
      await interaction.reply("📭 Aún no se ha reproducido ninguna canción.");
      return;
    }

    const lines = entries.map(
      (e, i) =>
        `\`${i + 1}.\` **${e.title}** — ${e.author} (\`${formatDuration(
          e.duration
        )}\`) · <@${e.playedBy}> · <t:${Math.floor(
          e.playedAt.getTime() / 1000
        )}:R>`
    );

    const embed = new EmbedBuilder()
      .setTitle("📜 Historial de reproducción")
      .setColor(MUSIC_COLOR)
      .setDescription(lines.join("\n"))
      .setFooter({ text: `Últimas ${entries.length} canciones` });

    await interaction.reply({ embeds: [embed] });
  },
});
