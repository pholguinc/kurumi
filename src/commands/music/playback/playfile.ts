import { SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { buildTrackEmbed, ensurePlayer } from "~/services/music.ts";

const ALLOWED_EXTENSIONS = [
  ".mp3",
  ".ogg",
  ".wav",
  ".flac",
  ".m4a",
  ".opus",
  ".webm",
];

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("playfile")
    .setDescription("Reproduce un archivo de audio permitido.")
    .addAttachmentOption((opt) =>
      opt
        .setName("archivo")
        .setDescription("Archivo de audio (.mp3, .ogg, .wav, .flac, .m4a, .opus, .webm)")
        .setRequired(true)
    ),
  execute: async (interaction) => {
    const file = interaction.options.getAttachment("archivo", true);
    const name = file.name ?? "";
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      await interaction.reply({
        content: `❌ Formato no permitido. Usa: ${ALLOWED_EXTENSIONS.join(", ")}.`,
        ephemeral: true,
      });
      return;
    }

    const player = await ensurePlayer(interaction);
    if (!player) return;

    await interaction.deferReply();
    try {
      const result = await player.search(
        { query: file.url },
        interaction.user
      );
      const track = result.tracks[0];
      if (!track) {
        await interaction.editReply(
          "❌ No se pudo cargar el archivo de audio."
        );
        return;
      }

      player.queue.add(track);
      if (!player.playing && !player.paused) player.play();

      await interaction.editReply({
        embeds: [buildTrackEmbed("🎵 Reproduciendo archivo", track)],
      });
    } catch (error) {
      console.error("Playfile error:", error);
      await interaction.editReply("❌ No se pudo reproducir el archivo.");
    }
  },
});
