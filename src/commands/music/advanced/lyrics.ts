import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { MUSIC_COLOR, requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("lyrics")
    .setDescription("Consultar letras."),
  execute: async (interaction) => {
    const player = await requireActivePlayer(interaction);
    if (!player) return;

    await interaction.deferReply();
    try {
      const lyrics = await player.getCurrentLyrics();
      if (!lyrics?.text && !lyrics?.lines?.length) {
        await interaction.editReply("❌ No se encontraron letras para esta canción.");
        return;
      }

      const text = lyrics.text || lyrics.lines.map((l) => l.line).join("\n");
      const truncated =
        text.length > 4000 ? `${text.slice(0, 3997)}...` : text;

      const embed = new EmbedBuilder()
        .setTitle(`📝 Letras: ${player.queue.current?.info.title ?? "Canción actual"}`)
        .setColor(MUSIC_COLOR)
        .setDescription(truncated);

      if (lyrics.provider) {
        embed.setFooter({ text: `Fuente: ${lyrics.provider}` });
      }

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Lyrics error:", error);
      await interaction.editReply("❌ No se pudieron obtener las letras.");
    }
  },
});
