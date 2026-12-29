import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    /** Your bot token. */
    TOKEN: z.string().min(1),
    /** Your client ID. */
    CLIENT_ID: z.string().min(1),
    /** MongoDB connection string. */
    MONGODB_URI: z.string().min(1).optional(),
    /** HTTP API port. */
    PORT: z.coerce.number().int().positive().optional(),
    /** AniList GraphQL API URL. */
    ANILIST_API_URL: z.string().url().default("https://graphql.anilist.co"),
    /** Discord Role ID allowed to view private projects. */
    SLAVE_ROLE_ID: z.string().min(1).optional(),
    /** Comma-separated Discord User IDs of bot admins. */
    ADMIN_IDS: z.string().optional(),
    /** Wallhaven API search URL. */
    WALLHAVEN_API_URL: z
      .string()
      .url()
      .default("https://wallhaven.cc/api/v1/search"),
    /** AnimeThemes GraphQL API URL. */
    ANIMETHEMES_API_URL: z
      .string()
      .url()
      .default("https://rs.animethemes.moe/graphql"),
    /** Waifu API URL. */
    WAIFU_API_URL: z
      .string()
      .url()
      .default("https://api.waifu.best"),
    /** Nekos.best API URL. */
    NEKOS_API_URL: z
      .string()
      .url()
      .default("https://nekos.best/api/v2"),
    /** NodeLink audio server host. */
    NODELINK_HOST: z.string().default("localhost"),
    /** NodeLink audio server port. */
    NODELINK_PORT: z.coerce.number().int().positive().default(2333),
    /** NodeLink server password. */
    NODELINK_PASSWORD: z.string().default("youshallnotpass"),
    /** Use wss:// for the NodeLink connection. */
    NODELINK_SECURE: z.enum(["true", "false"]).default("false"),
  },

  /**
   * The prefix that client-side variables must have. This is enforced both at
   * a type-level and at runtime.
   */
  //   clientPrefix: "PUBLIC_",

  //   client: {
  //     PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  //   },

  /**
   * What object holds the environment variables at runtime. This is usually
   * `process.env` or `import.meta.env`.
   */
  runtimeEnv: process.env,

  /**
   * By default, this library will feed the environment variables directly to
   * the Zod validator.
   *
   * This means that if you have an empty string for a value that is supposed
   * to be a number (e.g. `PORT=` in a ".env" file), Zod will incorrectly flag
   * it as a type mismatch violation. Additionally, if you have an empty string
   * for a value that is supposed to be a string with a default value (e.g.
   * `DOMAIN=` in an ".env" file), the default value will never be applied.
   *
   * In order to solve these issues, we recommend that all new projects
   * explicitly specify this option as true.
   */
  emptyStringAsUndefined: true,
});
