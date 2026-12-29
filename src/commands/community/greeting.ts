import { AttachmentBuilder, SlashCommandBuilder } from "discord.js";
import { createCommand } from "~/shared/command.ts";
import { CardType, generateGreetingCard } from "~/services/welcomeCanvas.ts";

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("greeting")
    .setDescription("Genera una tarjeta de bienvenida o despedida de Kurumi Tokisaki")
    .addStringOption((option) =>
      option
        .setName("tipo")
        .setDescription("Tipo de tarjeta a generar")
        .setRequired(true)
        .addChoices(
          { name: "Bienvenida", value: "welcome" },
          { name: "Despedida", value: "farewell" }
        )
    )
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario para mostrar en la tarjeta (por defecto tú)")
        .setRequired(false)
    ),
  execute: async (interaction) => {
    await interaction.deferReply();

    const type = interaction.options.getString("tipo", true) as CardType;
    const targetUser = interaction.options.getUser("usuario") ?? interaction.user;
    const guildName = interaction.guild?.name ?? "el servidor";
    const memberCount =
      type === "welcome" ? interaction.guild?.memberCount : undefined;

    const buffer = await generateGreetingCard({
      user: targetUser,
      guildName,
      memberCount,
      type,
    });

    const attachment = new AttachmentBuilder(buffer, {
      name: `${type}.png`,
    });

    await interaction.editReply({ files: [attachment] });
  },
});
