import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("pause")
    .setDescription("Pausar reproducción."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    if (player.paused) {
      await interaction.reply({ content: "⏸️ Ya está pausada.", ephemeral: true });
      return;
    }
    await player.pause();
    await interaction.reply("⏸️ Reproducción pausada.");
  },
});
