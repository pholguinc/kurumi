import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("resume")
    .setDescription("Reanudar reproducción."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    if (!player.paused) {
      await interaction.reply({ content: "▶️ No está pausada.", ephemeral: true });
      return;
    }
    await player.resume();
    await interaction.reply("▶️ Reproducción reanudada.");
  },
});
