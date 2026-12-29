import {
  ChatInputCommandInteraction,
  EmbedBuilder,
  GuildMember,
} from "discord.js";
import { Player, Track, TrackInfo } from "lavalink-client";
import { getLavalink } from "~/services/lavalink.ts";

export const MUSIC_COLOR = 0xe11d48;

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
}

/** Parses "ss", "mm:ss" or "hh:mm:ss" into milliseconds. */
export function parseDuration(input: string): number | null {
  const trimmed = input.trim();
  if (!/^[0-9:]+$/.test(trimmed)) return null;
  const parts = trimmed.split(":").map((p) => Number.parseInt(p, 10));
  if (parts.length > 3 || parts.some((n) => Number.isNaN(n) || n < 0)) {
    return null;
  }
  const [a, b, c] = parts;
  let seconds: number;
  if (parts.length === 1) seconds = a!;
  else if (parts.length === 2) seconds = a! * 60 + b!;
  else seconds = a! * 3600 + b! * 60 + c!;
  return seconds * 1000;
}

export function isUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

export type TrackLike = {
  info: Partial<TrackInfo> & { title: string };
  requester?: unknown;
};

export function trackRequesterMention(track: TrackLike | null | undefined): string {
  const requester = track?.requester as { id?: string } | undefined;
  return requester?.id ? `<@${requester.id}>` : "Desconocido";
}

export function trackTitle(track: TrackLike | null | undefined): string {
  if (!track) return "Desconocida";
  return track.info.uri
    ? `[${track.info.title}](${track.info.uri})`
    : track.info.title;
}

export function buildTrackEmbed(
  title: string,
  track: TrackLike | null | undefined,
  extra?: string
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(MUSIC_COLOR)
    .setTimestamp();

  if (track) {
    embed.setDescription(
      `${extra ? `${extra}\n\n` : ""}**${track.info.title}**\n` +
        `Autor: ${track.info.author ?? "Desconocido"}\n` +
        `Duración: ${formatDuration(track.info.duration ?? 0)}\n` +
        `Pedida por: ${trackRequesterMention(track)}`
    );
    if (track.info.artworkUrl) embed.setThumbnail(track.info.artworkUrl);
    if (track.info.uri) embed.setURL(track.info.uri);
  } else if (extra) {
    embed.setDescription(extra);
  }

  return embed;
}

/** Verifies that a Lavalink node is connected; replies on failure. */
export async function ensureLavalinkNode(
  interaction: ChatInputCommandInteraction
): Promise<boolean> {
  if (!getLavalink().useable) {
    await interaction.reply({
      content:
        "❌ No hay ningún servidor NodeLink conectado. Verifica `NODELINK_HOST`, `NODELINK_PORT` y `NODELINK_PASSWORD` en `.env`.",
      ephemeral: true,
    });
    return false;
  }
  return true;
}

export interface VoiceContext {
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  member: GuildMember;
}

/** Requires the command to run in a guild with the author connected to voice. */
export async function requireVoiceContext(
  interaction: ChatInputCommandInteraction
): Promise<VoiceContext | null> {
  if (!(await ensureLavalinkNode(interaction))) return null;

  if (!interaction.guildId || !(interaction.member instanceof GuildMember)) {
    await interaction.reply({
      content: "❌ Este comando solo funciona dentro de un servidor.",
      ephemeral: true,
    });
    return null;
  }

  const voiceChannelId = interaction.member.voice.channelId;
  if (!voiceChannelId) {
    await interaction.reply({
      content: "❌ Debes estar conectado a un canal de voz.",
      ephemeral: true,
    });
    return null;
  }

  return {
    guildId: interaction.guildId,
    voiceChannelId,
    textChannelId: interaction.channelId,
    member: interaction.member,
  };
}

/** Returns the active player in the guild, checking the bot and author are in the same voice channel. */
export async function requireActivePlayer(
  interaction: ChatInputCommandInteraction
): Promise<Player | null> {
  const ctx = await requireVoiceContext(interaction);
  if (!ctx) return null;

  const player = getLavalink().getPlayer(ctx.guildId);
  if (!player) {
    await interaction.reply({
      content: "❌ No hay música reproduciéndose en este servidor.",
      ephemeral: true,
    });
    return null;
  }

  if (player.voiceChannelId !== ctx.voiceChannelId) {
    await interaction.reply({
      content: "❌ Debes estar en el mismo canal de voz que el bot.",
      ephemeral: true,
    });
    return null;
  }

  return player;
}

/** Returns the existing player or creates one in the author's voice channel. */
export async function ensurePlayer(
  interaction: ChatInputCommandInteraction
): Promise<Player | null> {
  const ctx = await requireVoiceContext(interaction);
  if (!ctx) return null;

  const lavalink = getLavalink();
  let player = lavalink.getPlayer(ctx.guildId);
  if (player && player.voiceChannelId !== ctx.voiceChannelId) {
    await interaction.reply({
      content: "❌ El bot ya está en otro canal de voz.",
      ephemeral: true,
    });
    return null;
  }

  if (!player) {
    player = lavalink.createPlayer({
      guildId: ctx.guildId,
      voiceChannelId: ctx.voiceChannelId,
      textChannelId: ctx.textChannelId,
      selfDeaf: true,
    });
  }

  if (!player.connected) await player.connect();
  return player;
}
