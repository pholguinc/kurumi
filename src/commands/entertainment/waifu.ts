import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { env } from "~/shared/env.ts";

interface WaifuImage {
  id?: number;
  url?: string;
  isNsfw?: boolean;
  source?: string | null;
  artists?: { name?: string }[];
  tags?: { name?: string }[];
}

// The Waifu API has no dedicated "anime" field; title/character names appear
// as tags alongside generic content tags.
const GENERIC_TAGS = new Set([
  "waifu",
  "ero",
  "ecchi",
  "oppai",
  "hentai",
  "milf",
  "uniform",
  "ass",
  "maid",
  "selfies",
  "paizuri",
  "oral",
]);

const animeInfo = (item: WaifuImage): string | undefined =>
  (item.tags ?? [])
    .map((t) => t.name)
    .filter(
      (name): name is string =>
        typeof name === "string" && !GENERIC_TAGS.has(name.toLowerCase())
    )
    .join(", ") || undefined;

const artistName = (item: WaifuImage): string | undefined =>
  (item.artists ?? []).map((a) => a.name).filter(Boolean).join(", ") ||
  undefined;

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("waifu")
    .setDescription("Obtiene una waifu aleatoria."),
  execute: async (interaction) => {
    try {
      const response = await fetch(
        `${env.WAIFU_API_URL}/images?PageSize=10`
      );

      if (!response.ok) {
        await interaction.reply("❌ Error al obtener waifus de la API.");
        return;
      }

      const json = (await response.json()) as {
        items?: WaifuImage[];
      };
      const items = (json.items ?? []).filter(
        (i) => !i.isNsfw && Boolean(i.url)
      );

      if (items.length === 0) {
        await interaction.reply("❌ No se encontraron waifus.");
        return;
      }

      // Prefer an image tagged with an anime/character name when available.
      const named = items.filter((i) => animeInfo(i));
      const pool = named.length > 0 ? named : items;
      const picked = pool[Math.floor(Math.random() * pool.length)]!;

      const embed = new EmbedBuilder()
        .setTitle("🎀 Waifu")
        .setColor(0xe11d48)
        .setImage(picked.url!);

      const anime = animeInfo(picked);
      const artist = artistName(picked);

      if (anime || artist) {
        embed.addFields(
          ...(anime ? [{ name: "Anime", value: anime, inline: true }] : []),
          ...(artist ? [{ name: "Artista", value: artist, inline: true }] : [])
        );
      }

      if (picked.source) {
        embed.setURL(picked.source);
      }

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error("Waifu error:", error);
      await interaction.reply("❌ Ocurrió un error al obtener la waifu.");
    }
  },
});
