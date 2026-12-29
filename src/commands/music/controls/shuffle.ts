import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("shuffle")
    .setDescription("Mezclar la cola."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    if (player.queue.tracks.length < 2) {
      await interaction.reply({
        content: "❌ Se necesitan al menos 2 canciones en la cola.",
        ephemeral: true,
      });
      return;
    }

    await player.queue.shuffle();
    await interaction.reply("🔀 Cola mezclada.");
  },
});
