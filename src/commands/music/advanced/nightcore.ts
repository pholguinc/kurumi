import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("nightcore")
    .setDescription("Efecto Nightcore.")
    .addBooleanOption((opt) =>
      opt
        .setName("activo")
        .setDescription("Activar o desactivar (omítelo para alternar)")
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const enabled =
      interaction.options.getBoolean("activo") ??
      !player.filterManager.filters.nightcore;

    if (player.filterManager.filters.nightcore !== enabled) {
      await player.filterManager.toggleNightcore();
    }

    await interaction.reply(
      enabled ? "✨ Nightcore activado." : "✨ Nightcore desactivado."
    );
  },
});
