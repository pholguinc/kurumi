import { SlashCommandBuilder } from "discord.js";
import { getLavalink } from "~/services/lavalink.ts";
import { createCommand } from "~/shared/command.ts";
import { requireVoiceContext } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Sacar el bot del canal."),
  execute: async (interaction) => {
    const ctx = await requireVoiceContext(interaction);
    if (!ctx) return;

    const player = getLavalink().getPlayer(ctx.guildId);
    if (!player) {
      await interaction.reply({
        content: "❌ El bot no está en un canal de voz.",
        ephemeral: true,
      });
      return;
    }

    if (player.voiceChannelId !== ctx.voiceChannelId) {
      await interaction.reply({
        content: "❌ Debes estar en el mismo canal de voz que el bot.",
        ephemeral: true,
      });
      return;
    }

    await player.destroy("leave command");
    await interaction.reply("👋 He salido del canal de voz.");
  },
});
