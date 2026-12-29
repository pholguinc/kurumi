import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { env } from "~/shared/env.ts";

interface WallhavenItem {
  id: string;
  url: string;
  resolution: string;
  path: string;
}

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("wallpaper")
    .setDescription("Busca wallpapers de anime.")
    .addStringOption((opt) =>
      opt
        .setName("tema")
        .setDescription("Personaje o anime a buscar (ej. naruto, kurumi)")
        .setRequired(true)
    ),
  execute: async (interaction) => {
    await interaction.deferReply();
    const query = interaction.options.getString("tema", true).trim();

    try {
      const url = `${env.WALLHAVEN_API_URL}?q=${encodeURIComponent(query)}&categories=010&purity=100`;
      const response = await fetch(url);

      if (!response.ok) {
        await interaction.editReply(
          "❌ Error al consultar la API de Wallhaven."
        );
        return;
      }

      const json = (await response.json()) as { data?: WallhavenItem[] };
      const items = json.data ?? [];

      if (items.length === 0) {
        await interaction.editReply(
          `❌ No se encontraron wallpapers de anime para **${query}**.`
        );
        return;
      }

      const picked = items[Math.floor(Math.random() * items.length)]!;

      const embed = new EmbedBuilder()
        .setTitle(`🖼️ Wallpaper: ${query}`)
        .setURL(picked.url)
        .setColor(0xe11d48)
        .setImage(picked.path)
        .setFooter({ text: `Resolución: ${picked.resolution}` });

      await interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Wallhaven error:", error);
      await interaction.editReply(
        "❌ Ocurrió un error al buscar el wallpaper."
      );
    }
  },
});
