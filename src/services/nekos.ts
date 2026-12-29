import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import mongoose from "mongoose";
import {
  ACTION_LABELS,
  NekosAction,
  NekosInteractionCount,
} from "~/database/models/NekosInteractionCount.ts";
import { createCommand } from "~/shared/command.ts";
import { env } from "~/shared/env.ts";

interface NekosResult {
  url?: string;
  anime_name?: string | null;
  artist_name?: string | null;
  artist_href?: string | null;
  source_url?: string | null;
}

interface NekosCommandOptions {
  name: string;
  description: string;
  category: NekosAction;
  action: string;
}

async function incrementInteractionCount(
  guildId: string,
  targetId: string,
  action: NekosAction,
): Promise<number | null> {
  if (mongoose.connection.readyState !== 1) return null;

  const doc = await NekosInteractionCount.findOneAndUpdate(
    { guildId, targetId, action },
    { $inc: { count: 1 } },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
  ).exec();

  return doc?.count ?? null;
}

/**
 * Creates a slash command that fetches a random image/GIF from Nekos.best.
 * Docs: https://docs.nekos.best/es/
 */
export function createNekosCommand({
  name,
  description,
  category,
  action,
}: NekosCommandOptions) {
  return createCommand({
    data: new SlashCommandBuilder()
      .setName(name)
      .setDescription(description)
      .addUserOption((opt) =>
        opt
          .setName("usuario")
          .setDescription("Usuario al que va dirigido el comando")
          .setRequired(true),
      ),
    execute: async (interaction) => {
      const target = interaction.options.getUser("usuario", true);
      try {
        const response = await fetch(`${env.NEKOS_API_URL}/${category}`, {
          headers: {
            // Nekos.best recommends a specific User-Agent over generic ones.
            "User-Agent": `KurumiBot (https://discord.com/oauth2/authorize?client_id=${env.CLIENT_ID})`,
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const json = (await response.json()) as {
          results?: NekosResult[];
        };
        const result = json.results?.[0];

        if (!result?.url) {
          await interaction.reply("❌ No se encontraron resultados.");
          return;
        }

        let count: number | null = null;
        if (interaction.guildId) {
          count = await incrementInteractionCount(
            interaction.guildId,
            target.id,
            category,
          ).catch((error) => {
            console.error("Nekos count error:", error);
            return null;
          });
        }

        const footerParts: string[] = [];
        if (result.anime_name) footerParts.push(`Anime: ${result.anime_name}`);
        if (result.artist_name)
          footerParts.push(`Artista: ${result.artist_name}`);

        const counterText =
          count !== null
            ? `${target} ${ACTION_LABELS[category]} ${count} ${
                count === 1 ? "vez" : "veces"
              }.`
            : "⚠️ No se pudo registrar el contador (MongoDB desconectado).";

        const embed = new EmbedBuilder()
          .setColor(0xe11d48)
          .setDescription(
            `${interaction.user} ${action} ${target}\n\n${counterText}`
          )
          .setImage(result.url);

        if (footerParts.length > 0) {
          embed.setFooter({ text: footerParts.join(" • ") });
        }

        await interaction.reply({ embeds: [embed] });
      } catch (error) {
        console.error(`Nekos.best (${category}) error:`, error);
        await interaction.reply("❌ Error al consultar Nekos.best.");
      }
    },
  });
}
