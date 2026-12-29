import { Client, Events, GatewayIntentBits } from "discord.js";
import { env } from "~/shared/env.ts";
import { deployGlobalCommands } from "~/shared/deployGlobalCommands.ts";
import { connectDatabase } from "~/database/connectDatabase.ts";
import { startApiServer } from "~/api/server.ts";
import { forwardVoiceData } from "~/services/lavalink.ts";
import { onReady } from "~/events/ready.ts";
import { onInteractionCreate } from "~/events/interactionCreate.ts";
import { onGuildMemberAdd } from "~/events/guildMemberAdd.ts";
import { onGuildMemberRemove } from "~/events/guildMemberRemove.ts";

const client = Object.assign(
  new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.MessageContent,
    ],
  }),
  {
    commands: await deployGlobalCommands(),
  }
);

client.on("raw", (data) => forwardVoiceData(data));
client.once(Events.ClientReady, onReady);
client.on(Events.InteractionCreate, (interaction) =>
  onInteractionCreate(interaction, client.commands)
);
client.on(Events.GuildMemberAdd, onGuildMemberAdd);
client.on(Events.GuildMemberRemove, onGuildMemberRemove);

await connectDatabase();
startApiServer();
client.login(env.TOKEN);
