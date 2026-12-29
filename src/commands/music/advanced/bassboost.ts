import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

const PRESETS = [
  "BassboostLow",
  "BassboostMedium",
  "BassboostHigh",
  "BassboostEarrape",
] as const;

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("bassboost")
    .setDescription("Refuerzo de graves.")
    .addIntegerOption((opt) =>
      opt
        .setName("nivel")
        .setDescription("0 = desactivado, 1-4 = intensidad")
        .setMinValue(0)
        .setMaxValue(4)
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const level = interaction.options.getInteger("nivel") ?? 2;
    if (level === 0) {
      await player.filterManager.setEQ([]);
      await interaction.reply("🔇 Bassboost desactivado.");
      return;
    }

    await player.filterManager.setEQPreset(PRESETS[level - 1]);
    await interaction.reply(`🔊 Bassboost nivel **${level}** activado.`);
  },
});
