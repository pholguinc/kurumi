import {
  ActionRowBuilder,
  ComponentType,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
} from "discord.js";
import { createCommand } from "~/shared/command.ts";
import {
  buildTrackEmbed,
  ensurePlayer,
  formatDuration,
  isUrl,
} from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("search")
    .setDescription("Busca canciones y permite elegir.")
    .addStringOption((opt) =>
      opt
        .setName("consulta")
        .setDescription("Nombre de la canción o URL")
        .setRequired(true)
    ),
  execute: async (interaction) => {
    const player = await ensurePlayer(interaction);
    if (!player) return;

    await interaction.deferReply();
    const query = interaction.options.getString("consulta", true).trim();

    try {
      const result = await player.search(
        isUrl(query) ? { query } : { query, source: "ytmsearch" },
        interaction.user
      );
      const tracks = result.tracks.slice(0, 5);

      if (tracks.length === 0) {
        await interaction.editReply("❌ No se encontraron resultados.");
        return;
      }

      const select = new StringSelectMenuBuilder()
        .setCustomId(`search-${interaction.id}`)
        .setPlaceholder("Elige una canción")
        .addOptions(
          tracks.map((t, i) => ({
            label: t.info.title.slice(0, 100),
            description: `${t.info.author ?? "Desconocido"} • ${formatDuration(
              t.info.duration ?? 0
            )}`.slice(0, 100),
            value: String(i),
          }))
        );

      const row =
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

      const message = await interaction.editReply({
        content: `🔍 Resultados para **${query}**:`,
        components: [row],
      });

      const choice = await message.awaitMessageComponent({
        componentType: ComponentType.StringSelect,
        filter: (i) => i.user.id === interaction.user.id,
        time: 60_000,
      });

      const track = tracks[Number(choice.values[0])];
      if (!track) return;

      player.queue.add(track);
      if (!player.playing && !player.paused) player.play();

      await choice.update({
        embeds: [buildTrackEmbed("➕ Añadida a la cola", track)],
        components: [],
      });
    } catch (error) {
      console.error("Search error:", error);
      await interaction.editReply("❌ No se pudo completar la búsqueda.");
    }
  },
});
