import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("remove")
    .setDescription("Eliminar canción de la cola.")
    .addIntegerOption((opt) =>
      opt
        .setName("posicion")
        .setDescription("Posición en la cola (empieza en 1)")
        .setMinValue(1)
        .setRequired(true)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const index = interaction.options.getInteger("posicion", true) - 1;
    const track = player.queue.tracks[index];
    if (!track) {
      await interaction.reply({
        content: "❌ No existe una canción en esa posición.",
        ephemeral: true,
      });
      return;
    }

    await player.queue.splice(index, 1);
    await interaction.reply(`🗑️ Eliminada: **${track.info.title}**.`);
  },
});
