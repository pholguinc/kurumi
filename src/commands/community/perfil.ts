import { EmbedBuilder, GuildMember, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";

const STATUS_LABELS: Record<string, string> = {
  online: "🟢 En línea",
  idle: "🟡 Ausente",
  dnd: "🔴 No molestar",
  offline: "⚪ Desconectado",
};

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("perfil")
    .setDescription("Muestra información de tu perfil de Discord.")
    .addUserOption((opt) =>
      opt
        .setName("usuario")
        .setDescription("Usuario del que ver el perfil (por defecto tú)")
        .setRequired(false)
    ),
  execute: async (interaction) => {
    const target = interaction.options.getUser("usuario") ?? interaction.user;

    let member: GuildMember | null = null;
    if (interaction.member instanceof GuildMember && target.id === interaction.user.id) {
      member = interaction.member;
    } else if (interaction.guild) {
      member = await interaction.guild.members
        .fetch(target.id)
        .catch(() => null);
    }

    const created = Math.floor(target.createdTimestamp / 1000);
    const status = member?.presence?.status ?? "offline";
    const activity = member?.presence?.activities.find((a) => a.name);

    const roles =
      member instanceof GuildMember
        ? member.roles.cache
            .filter((r) => r.id !== interaction.guildId)
            .sort((a, b) => b.position - a.position)
            .first(10)
            .map((r) => r.toString())
            .join(", ")
        : "";

    const embed = new EmbedBuilder()
      .setTitle(`👤 Perfil de ${target.username}`)
      .setColor(member?.displayHexColor || target.accentColor || 0xe11d48)
      .setThumbnail(target.displayAvatarURL({ size: 256 }))
      .addFields(
        {
          name: "🏷️ Usuario",
          value: `${target.tag} (\`${target.id}\`)`,
          inline: true,
        },
        { name: "💬 Mención", value: target.toString(), inline: true },
        {
          name: "📅 Cuenta creada",
          value: `<t:${created}:D> (<t:${created}:R>)`,
          inline: true,
        },
        {
          name: "📥 Se unió al servidor",
          value: member?.joinedTimestamp
            ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`
            : "N/A",
          inline: true,
        },
        {
          name: "🟢 Estado",
          value: activity
            ? `${STATUS_LABELS[status] ?? status} — *${activity.name}*`
            : (STATUS_LABELS[status] ?? status),
          inline: true,
        },
        {
          name: "🎭 Roles",
          value: roles || "Sin roles",
          inline: false,
        }
      )
      .setFooter({
        text: `Solicitado por ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTimestamp();

    if (member?.premiumSinceTimestamp) {
      embed.addFields({
        name: "✨ Boost",
        value: `Desde <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:D>`,
        inline: true,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
});
