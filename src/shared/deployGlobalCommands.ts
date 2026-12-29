import { Collection, REST, Routes } from "discord.js";
import { readdir } from "fs/promises";
import { join } from "node:path";
import { env } from "./env.ts";
import { CommandConfig } from "./command.ts";

async function collectCommandFiles(
  dir: string,
  prefix = ""
): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(
        ...(await collectCommandFiles(join(dir, entry.name), relativePath))
      );
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(relativePath);
    }
  }

  return files.sort();
}

/** Deploys all commands to all permitted guilds. Returns the collection of deployed commands. */
export async function deployGlobalCommands() {
  const commandFiles = await collectCommandFiles("src/commands");

  console.log(`Commands to deploy: ${commandFiles.toString()}`);

  const commands: CommandConfig[] = await Promise.all(
    commandFiles.map(
      async (file) => (await import(`~/commands/${file}`)).default
    )
  );

  const rest = new REST().setToken(env.TOKEN);

  try {
    console.log(`Started reloading ${commands.length} application commands.`);

    await rest.put(Routes.applicationCommands(env.CLIENT_ID), {
      body: commands.map((command) => command.data.toJSON()),
    });

    console.log(
      `Successfully reloaded ${commands.length} application commands.`
    );

    return new Collection<string, CommandConfig>(
      commands.map((command) => [command.data.name, command])
    );
  } catch (error) {
    console.error(`Error reloading application commands:`, error);
    throw error;
  }
}
