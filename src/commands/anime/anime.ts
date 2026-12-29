import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import {
  searchAniListAnime,
  searchAniListAnimeList,
} from "~/services/anilist.ts";
import { createCommand } from "~/shared/command.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("anime")
    .setDescription("Busca información de un anime en AniList")
    .addStringOption((opt) =>
      opt
        .setName("nombre")
        .setDescription("Nombre del anime a buscar")
        .setRequired(true)
        .setAutocomplete(true)
    ),
  execute: async (interaction) => {
    await interaction.deferReply();
    const query = interaction.options.getString("nombre", true).trim();
    const anime = await searchAniListAnime(query);

    if (!anime) {
      await interaction.editReply(
        `❌ No se encontró ningún anime con el nombre **${query}**.`
      );
      return;
    }

    const title = anime.title.romaji ?? anime.title.english ?? query;
    const rawDesc = anime.description
      ? anime.description.replace(/<[^>]*>/g, "")
      : "Sin sinopsis disponible.";
    const description =
      rawDesc.length > 400 ? `${rawDesc.slice(0, 397)}...` : rawDesc;

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setColor(0xe11d48)
      .setDescription(description)
      .addFields(
        {
          name: "Episodios",
          value: anime.episodes ? String(anime.episodes) : "Desconocido",
          inline: true,
        },
        {
          name: "Estado",
          value: anime.status ?? "Desconocido",
          inline: true,
        },
        {
          name: "Puntuación",
          value: anime.averageScore ? `${anime.averageScore}%` : "N/A",
          inline: true,
        }
      );

    if (anime.genres && anime.genres.length > 0) {
      embed.addFields({
        name: "Géneros",
        value: anime.genres.slice(0, 5).join(", "),
        inline: false,
      });
    }

    if (anime.siteUrl) {
      embed.setURL(anime.siteUrl);
    }

    if (anime.coverImage.large) {
      embed.setImage(anime.coverImage.large);
    }

    await interaction.editReply({ embeds: [embed] });
  },
  autocomplete: async (interaction) => {
    const focused = interaction.options.getFocused().trim();
    if (!focused) {
      await interaction.respond([]);
      return;
    }

    const results = await searchAniListAnimeList(focused);
    const choices = results.map((media) => {
      const title = media.title.romaji ?? media.title.english ?? "Sin título";
      const eps = media.episodes ? `${media.episodes} eps` : "? eps";
      return {
        name: `${title} (${eps})`.slice(0, 100),
        value: title.slice(0, 100),
      };
    });

    await interaction.respond(choices.slice(0, 25));
  },
});
