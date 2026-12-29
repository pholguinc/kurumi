import { Collection, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { env } from "~/shared/env.ts";

function formatUptime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("info")
    .setDescription("Muestra información del bot."),
  execute: async (interaction) => {
    const client = interaction.client as typeof interaction.client & {
      commands: Collection<string, unknown>;
    };
    const botUser = client.user;

    const ownerIds = (env.ADMIN_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    const owners =
      ownerIds.slice(0, 3).map((id) => `<@${id}>`).join(", ") || "Desconocido";

    const created = botUser
      ? `<t:${Math.floor(botUser.createdTimestamp / 1000)}:D>`
      : "Desconocido";

    const embed = new EmbedBuilder()
      .setTitle(`🤖 Información de ${botUser?.username ?? "Kurumi"}`)
      .setColor(0xe11d48)
      .setDescription(
        "Bot de Discord para gestión de proyectos de fansub, anime, waifus, nekos y más."
      )
      .addFields(
        {
          name: "🏷️ Usuario",
          value: botUser ? `${botUser.tag} (\`${botUser.id}\`)` : "Desconocido",
          inline: true,
        },
        { name: "📅 Creado", value: created, inline: true },
        {
          name: "⏱️ Tiempo activo",
          value: formatUptime(client.uptime ?? 0),
          inline: true,
        },
        {
          name: "🏠 Servidores",
          value: String(client.guilds.cache.size),
          inline: true,
        },
        {
          name: "👥 Usuarios",
          value: String(client.users.cache.size),
          inline: true,
        },
        {
          name: "⚡ Comandos",
          value: String(client.commands.size),
          inline: true,
        },
        { name: "📶 Latencia", value: `${client.ws.ping} ms`, inline: true },
        { name: "👑 Propietario(s)", value: owners, inline: true },
        { name: "📚 Librería", value: "discord.js v14", inline: true }
      )
      .setFooter({
        text: `Solicitado por ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    if (botUser) {
      embed.setThumbnail(botUser.displayAvatarURL({ size: 256 }));
    }

    await interaction.reply({ embeds: [embed] });
  },
});
