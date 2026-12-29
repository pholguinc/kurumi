import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Detener y limpiar la cola."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    await player.stopPlaying(true);
    await interaction.reply("⏹️ Reproducción detenida y cola limpiada.");
  },
});
