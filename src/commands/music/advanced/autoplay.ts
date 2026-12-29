import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("autoplay")
    .setDescription("Continuar con canciones relacionadas.")
    .addBooleanOption((opt) =>
      opt
        .setName("activo")
        .setDescription("Activar o desactivar (omítelo para alternar)")
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    const current = Boolean(player.getData("autoplay"));
    const enabled = interaction.options.getBoolean("activo") ?? !current;
    player.setData("autoplay", enabled ? 1 : 0);

    await interaction.reply(
      enabled
        ? "🔄 Autoplay activado: se añadirán canciones relacionadas al terminar la cola."
        : "🔄 Autoplay desactivado."
    );
  },
});
