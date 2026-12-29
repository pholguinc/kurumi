import { AttachmentBuilder, GuildMember, TextChannel } from "discord.js";
import { generateGreetingCard } from "~/services/welcomeCanvas.ts";

export async function onGuildMemberAdd(member: GuildMember): Promise<void> {
  const channel =
    member.guild.systemChannel ??
    (member.guild.channels.cache.find(
      (ch) =>
        ch.isTextBased() &&
        ["bienvenida", "welcome", "general"].includes(ch.name.toLowerCase())
    ) as TextChannel | undefined);

  if (!channel) return;

  try {
    const buffer = await generateGreetingCard({
      user: member.user,
      guildName: member.guild.name,
      memberCount: member.guild.memberCount,
      type: "welcome",
    });
    const attachment = new AttachmentBuilder(buffer, { name: "welcome.png" });
    await channel.send({
      content: `¡Bienvenido/a al servidor, <@${member.id}>!`,
      files: [attachment],
    });
  } catch (error) {
    console.error("Error sending welcome card:", error);
  }
}
