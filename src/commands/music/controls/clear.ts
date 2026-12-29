import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Vaciar la cola."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const removed = player.queue.tracks.length;
    if (removed === 0) {
      await interaction.reply({ content: "📭 La cola ya está vacía.", ephemeral: true });
      return;
    }

    await player.queue.splice(0, removed);
    await interaction.reply(`🧹 Se eliminaron ${removed} canción(es) de la cola.`);
  },
});
