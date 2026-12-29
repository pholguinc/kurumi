import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { ensurePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Ingresa al canal de voz."),
  execute: async (interaction) => {
    const player = await ensurePlayer(interaction);
    if (!player) return;

    await interaction.reply(
      `✅ Conectado a <#${player.voiceChannelId}>.`
    );
  },
});
