import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { buildTrackEmbed, requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Saltar canción.")
    .addIntegerOption((opt) =>
      opt
        .setName("cantidad")
        .setDescription("Número de canciones a saltar (1-10)")
        .setMinValue(1)
        .setMaxValue(10)
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const amount = interaction.options.getInteger("cantidad") ?? 1;
    if (player.queue.tracks.length < amount) {
      await interaction.reply({
        content: "❌ No hay suficientes canciones en la cola para saltar.",
        ephemeral: true,
      });
      return;
    }

    await player.skip(amount);
    await interaction.reply(
      amount === 1
        ? "⏭️ Canción saltada."
        : `⏭️ Se saltaron ${amount} canciones.`
    );
    if (player.queue.current) {
      await interaction.followUp({
        embeds: [buildTrackEmbed("🎵 Reproduciendo ahora", player.queue.current)],
      });
    }
  },
});
