import { SlashCommandBuilder } from "discord.js";
import { RepeatMode } from "lavalink-client";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

const LABELS: Record<RepeatMode, string> = {
  off: "🔁 Repetición desactivada.",
  track: "🔂 Repitiendo la canción actual.",
  queue: "🔁 Repitiendo la cola.",
};

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("loop")
    .setDescription("Repetir canción o cola.")
    .addStringOption((opt) =>
      opt
        .setName("modo")
        .setDescription("Modo de repetición")
        .setRequired(true)
        .addChoices(
          { name: "Desactivado", value: "off" },
          { name: "Canción", value: "track" },
          { name: "Cola", value: "queue" }
        )
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const mode = interaction.options.getString("modo", true) as RepeatMode;
    await player.setRepeatMode(mode);
    await interaction.reply(LABELS[mode]);
  },
});
