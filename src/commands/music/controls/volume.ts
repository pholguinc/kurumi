import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Modificar volumen.")
    .addIntegerOption((opt) =>
      opt
        .setName("nivel")
        .setDescription("Volumen de 0 a 100 (omítelo para ver el actual)")
        .setMinValue(0)
        .setMaxValue(100)
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const level = interaction.options.getInteger("nivel");
    if (level === null) {
      await interaction.reply(`🔊 Volumen actual: **${player.volume}%**`);
      return;
    }

    await player.setVolume(level);
    await interaction.reply(`🔊 Volumen establecido en **${level}%**.`);
  },
});
