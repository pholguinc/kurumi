import { SlashCommandBuilder } from "discord.js";
import mongoose from "mongoose";
import { IPlaylistTrack, Playlist } from "~/database/models/Playlist.ts";
import { createCommand } from "~/shared/command.ts";
import { ensurePlayer, requireActivePlayer } from "~/services/music.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("playlist")
    .setDescription("Crea, guarda y carga playlists.")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Crear una playlist vacía")
        .addStringOption((opt) =>
          opt.setName("nombre").setDescription("Nombre de la playlist").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("save")
        .setDescription("Guardar la cola actual como playlist")
        .addStringOption((opt) =>
          opt.setName("nombre").setDescription("Nombre de la playlist").setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("load")
        .setDescription("Cargar una playlist en la cola")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la playlist")
            .setRequired(true)
            .setAutocomplete(true)
        )
    ),
  execute: async (interaction) => {
    if (mongoose.connection.readyState !== 1) {
      await interaction.reply({
        content: "❌ MongoDB no está conectado; las playlists no están disponibles.",
        ephemeral: true,
      });
      return;
    }

    const sub = interaction.options.getSubcommand();
    const name = interaction.options.getString("nombre", true).trim();
    const guildId = interaction.guildId!;

    if (sub === "create") {
      const exists = await Playlist.findOne({ guildId, name });
      if (exists) {
        await interaction.reply({
          content: `⚠️ Ya existe una playlist llamada **${name}**.`,
          ephemeral: true,
        });
        return;
      }
      await Playlist.create({ guildId, name, creatorId: interaction.user.id, tracks: [] });
      await interaction.reply(`✅ Playlist **${name}** creada.`);
      return;
    }

    if (sub === "save") {
      const player = await requireActivePlayer(interaction);
      if (!player) return;

      const all = [
        ...(player.queue.current ? [player.queue.current] : []),
        ...player.queue.tracks,
      ];
      if (all.length === 0) {
        await interaction.reply({
          content: "❌ No hay canciones en reproducción ni en la cola.",
          ephemeral: true,
        });
        return;
      }

      const tracks: IPlaylistTrack[] = all.map((t) => ({
        encoded: "encoded" in t ? t.encoded : undefined,
        title: t.info.title,
        author: t.info.author ?? "Desconocido",
        uri: t.info.uri ?? "",
        duration: t.info.duration ?? 0,
        sourceName: t.info.sourceName,
        artworkUrl: t.info.artworkUrl,
      }));

      await Playlist.findOneAndUpdate(
        { guildId, name },
        { $set: { tracks, creatorId: interaction.user.id } },
        { upsert: true }
      );

      await interaction.reply(
        `💾 Guardadas **${tracks.length}** canción(es) en la playlist **${name}**.`
      );
      return;
    }

    // sub === "load"
    const playlist = await Playlist.findOne({ guildId, name });
    if (!playlist || playlist.tracks.length === 0) {
      await interaction.reply({
        content: `❌ La playlist **${name}** no existe o está vacía.`,
        ephemeral: true,
      });
      return;
    }

    const player = await ensurePlayer(interaction);
    if (!player) return;

    await interaction.deferReply();
    try {
      let added = 0;
      for (const item of playlist.tracks.slice(0, 50)) {
        if (!item.uri) continue;
        const result = await player.search({ query: item.uri }, interaction.user);
        if (result.tracks[0]) {
          player.queue.add(result.tracks[0]);
          added++;
        }
      }
      if (!player.playing && !player.paused && player.queue.current) player.play();
      await interaction.editReply(
        `📂 Cargadas **${added}** canción(es) de **${name}** en la cola.`
      );
    } catch (error) {
      console.error("Playlist load error:", error);
      await interaction.editReply("❌ No se pudo cargar la playlist.");
    }
  },
  autocomplete: async (interaction) => {
    if (!interaction.guildId || mongoose.connection.readyState !== 1) {
      await interaction.respond([]);
      return;
    }
    const focused = interaction.options.getFocused().trim();
    const filter: Record<string, unknown> = { guildId: interaction.guildId };
    if (focused) {
      filter.name = {
        $regex: focused.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i",
      };
    }
    const lists = await Playlist.find(filter).limit(25);
    await interaction.respond(
      lists.map((p) => ({ name: p.name.slice(0, 100), value: p.name.slice(0, 100) }))
    );
  },
});
