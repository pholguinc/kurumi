import {
  AttachmentBuilder,
  GuildMember,
  PartialGuildMember,
  TextChannel,
} from "discord.js";
import { generateGreetingCard } from "~/services/welcomeCanvas.ts";

export async function onGuildMemberRemove(
  member: GuildMember | PartialGuildMember
): Promise<void> {
  const channel =
    member.guild.systemChannel ??
    (member.guild.channels.cache.find(
      (ch) =>
        ch.isTextBased() &&
        ["despedida", "farewell", "bienvenida", "welcome", "general"].includes(
          ch.name.toLowerCase()
        )
    ) as TextChannel | undefined);

  if (!channel) return;

  try {
    const buffer = await generateGreetingCard({
      user: member.user,
      guildName: member.guild.name,
      type: "farewell",
    });
    const attachment = new AttachmentBuilder(buffer, { name: "farewell.png" });
    await channel.send({
      content: `**${member.user.username}** ha salido del servidor.`,
      files: [attachment],
    });
  } catch (error) {
    console.error("Error sending farewell card:", error);
  }
}
