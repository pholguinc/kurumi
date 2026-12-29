import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Reproducción ralentizada.")
    .addNumberOption((opt) =>
      opt
        .setName("velocidad")
        .setDescription("Velocidad (0.5 = mitad, 0.75, 1 = normal)")
        .setMinValue(0.5)
        .setMaxValue(1)
        .setRequired(false)
        .addChoices(
          { name: "0.5x (muy lenta)", value: 0.5 },
          { name: "0.75x (lenta)", value: 0.75 },
          { name: "1x (normal)", value: 1 }
        )
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const speed = interaction.options.getNumber("velocidad") ?? 0.75;
    await player.filterManager.setSpeed(speed);
    await interaction.reply(
      speed === 1
        ? "▶️ Velocidad normal restaurada."
        : `🐢 Reproducción a **${speed}x**.`
    );
  },
});
