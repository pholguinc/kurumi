import { Collection, Interaction } from "discord.js";
import { CommandConfig } from "~/shared/command.ts";

export async function onInteractionCreate(
  interaction: Interaction,
  commands: Collection<string, CommandConfig>
): Promise<void> {
  if (interaction.isAutocomplete()) {
    const command = commands.get(interaction.commandName);
    if (!command?.autocomplete) return;
    try {
      await command.autocomplete(interaction);
    } catch (error) {
      console.error("Autocomplete error:", error);
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  const command = commands.get(interaction.commandName);

  if (!command) {
    console.error(`No command matching ${interaction.commandName} was found.`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    if (interaction.replied || interaction.deferred)
      await interaction.followUp({
        content: "There was an error while executing this command!",
        ephemeral: true,
      });
    else
      await interaction.reply({
        content: "There was an error while executing this command!",
        ephemeral: true,
      });
  }
}
