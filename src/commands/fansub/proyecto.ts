import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  EmbedBuilder,
  GuildMemberRoleManager,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import mongoose from "mongoose";
import { FansubRole, ISeries, Series } from "~/database/models/Series.ts";
import {
  searchAniListAnime,
  searchAniListAnimeList,
} from "~/services/anilist.ts";
import { createCommand } from "~/shared/command.ts";
import { env } from "~/shared/env.ts";
import { generateProjectCard } from "~/utils/projectCanvas.ts";

const BASE_ROLES: FansubRole[] = ["tl", "tlc", "enc", "ed", "ts"];

function getQcRoles(
  series?: Pick<ISeries, "staff" | "stages"> | null,
): FansubRole[] {
  const hasQc2 = Boolean(series?.staff?.qc2 || series?.stages?.qc2);
  const hasQc3 = Boolean(series?.staff?.qc3 || series?.stages?.qc3);
  const hasQc4 = Boolean(series?.staff?.qc4 || series?.stages?.qc4);
  const max = hasQc4 ? 4 : hasQc3 ? 3 : hasQc2 ? 2 : 1;
  const roles: FansubRole[] = ["qc"];
  if (max >= 2) roles.push("qc2");
  if (max >= 3) roles.push("qc3");
  if (max >= 4) roles.push("qc4");
  return roles;
}

function getSeriesRoles(
  series?: Pick<ISeries, "staff" | "stages"> | null,
): FansubRole[] {
  return [...BASE_ROLES, ...getQcRoles(series)];
}

function getRoleShortLabel(
  role: FansubRole,
  series?: Pick<ISeries, "staff" | "stages"> | null,
): string {
  if (role === "qc") return getQcRoles(series).length > 1 ? "QC1" : "QC";
  if (role === "qc2") return "QC2";
  if (role === "qc3") return "QC3";
  if (role === "qc4") return "QC4";
  return role.toUpperCase();
}

function getRoleLabel(
  role: FansubRole,
  series?: Pick<ISeries, "staff" | "stages"> | null,
): string {
  const labels: Record<string, string> = {
    tl: "TL (Traducción)",
    tlc: "TLC (Corrección)",
    enc: "ENC (Encodeo)",
    ed: "ED (Edición)",
    ts: "TS (Typesetting)",
  };
  if (labels[role]) return labels[role];
  const short = getRoleShortLabel(role, series);
  return `${short} (Control de Calidad)`;
}

const ROLE_LABELS: Record<FansubRole, string> = {
  tl: "TL (Traducción)",
  tlc: "TLC (Corrección)",
  enc: "ENC (Encodeo)",
  ed: "ED (Edición)",
  ts: "TS (Typesetting)",
  tm: "TM (Timing / Sincro)",
  stl: "STL (Trad. Canciones)",
  sed: "SED (Edición Canciones)",
  kfx: "KFX (Karaokes)",
  stm: "STM (Timing Canciones)",
  prep: "PREP (Preparación)",
  spot: "SPOT (Spotting)",
  atlc: "ATLC (Alt TLC)",
  qc: "QC (Control de Calidad)",
  qc2: "QC2 (Control de Calidad)",
  qc3: "QC3 (Control de Calidad)",
  qc4: "QC4 (Control de Calidad)",
};

function buildStages(value: boolean) {
  return {
    tl: value,
    tlc: value,
    enc: value,
    ed: value,
    ts: value,
    tm: value,
    stl: value,
    sed: value,
    kfx: value,
    stm: value,
    prep: value,
    spot: value,
    atlc: value,
    qc: value,
    qc2: value,
    qc3: value,
    qc4: value,
  };
}

function formatStages(series: ISeries): string {
  return getSeriesRoles(series)
    .map((role) => {
      const done = series.stages?.[role];
      return `${done ? "✅" : "⏳"} **${getRoleShortLabel(role, series)}**`;
    })
    .join("  |  ");
}

function formatStaff(series: ISeries): string {
  const assigned = getSeriesRoles(series)
    .filter((role) => series.staff?.[role])
    .map(
      (role) =>
        `**${getRoleShortLabel(role, series)}:** <@${series.staff[role]}>`,
    );
  return assigned.length > 0 ? assigned.join("\n") : "*Sin staff asignado*";
}

function isAdmin(userId: string, roles: unknown): boolean {
  const adminIds = (env.ADMIN_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (adminIds.includes(userId)) return true;

  if (roles instanceof GuildMemberRoleManager) {
    return adminIds.some((id) => roles.cache.has(id));
  }
  if (Array.isArray(roles)) {
    return adminIds.some((id) => roles.includes(id));
  }
  return false;
}

function canViewPrivate(userId: string, roles: unknown): boolean {
  const allowedIds = (env.ADMIN_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  if (env.SLAVE_ROLE_ID) {
    allowedIds.push(env.SLAVE_ROLE_ID.trim());
  }

  if (allowedIds.includes(userId)) return true;

  if (roles instanceof GuildMemberRoleManager) {
    return allowedIds.some((id) => roles.cache.has(id));
  }
  if (Array.isArray(roles)) {
    return allowedIds.some((id) => roles.includes(id));
  }
  return false;
}

export default createCommand({
  data: new SlashCommandBuilder()
    .setName("project")
    .setDescription("Administra el progreso de series/fansub en MongoDB")
    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Busca en AniList y registra una nueva serie")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre del anime a buscar en AniList")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addBooleanOption((opt) =>
          opt
            .setName("publico")
            .setDescription(
              "¿Proyecto público? (Por defecto Sí; si es No, solo el rol Slave puede verlo)",
            )
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("blame")
        .setDescription("Consulta el estado de un proyecto")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("episodio")
            .setDescription("Número de episodio a consultar")
            .setRequired(false)
            .setMinValue(1)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Lista todas las series registradas en el servidor"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("staff")
        .setDescription("Asigna uno o varios miembros del staff a la serie")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addUserOption((opt) =>
          opt.setName("tl").setDescription("Traductor (TL)").setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("tlc")
            .setDescription("Corrector (TLC)")
            .setRequired(false),
        )
        .addUserOption((opt) =>
          opt.setName("enc").setDescription("Encoder (ENC)").setRequired(false),
        )
        .addUserOption((opt) =>
          opt.setName("ed").setDescription("Editor (ED)").setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("ts")
            .setDescription("Typesetter (TS)")
            .setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("qc")
            .setDescription("Control de calidad (QC / QC1)")
            .setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("qc2")
            .setDescription("Control de calidad (QC2)")
            .setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("qc3")
            .setDescription("Control de calidad (QC3)")
            .setRequired(false),
        )
        .addUserOption((opt) =>
          opt
            .setName("qc4")
            .setDescription("Control de calidad (QC4)")
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("edit")
        .setDescription("Edita la visibilidad o el staff de una serie")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addBooleanOption((opt) =>
          opt
            .setName("publico")
            .setDescription(
              "¿Proyecto público? (False = Privado, solo rol Slave)",
            )
            .setRequired(false),
        )
        .addStringOption((opt) =>
          opt
            .setName("rol")
            .setDescription("Rol del fansub a editar")
            .setRequired(false)
            .addChoices(
              { name: "TL - Traducción", value: "tl" },
              { name: "TLC - Corrección", value: "tlc" },
              { name: "ENC - Encodeo", value: "enc" },
              { name: "ED - Edición", value: "ed" },
              { name: "TS - Typesetting", value: "ts" },
              { name: "QC (Control de Calidad)", value: "qc" },
              { name: "QC2 (Control de Calidad)", value: "qc2" },
              { name: "QC3 (Control de Calidad)", value: "qc3" },
              { name: "QC4 (Control de Calidad)", value: "qc4" },
            ),
        )
        .addUserOption((opt) =>
          opt
            .setName("miembro")
            .setDescription("Nuevo miembro para el rol seleccionado")
            .setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("done")
        .setDescription("Marca rápidamente una etapa como completada")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("rol")
            .setDescription("Etapa/rol completado")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("undone")
        .setDescription("Desmarca una etapa como pendiente")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("rol")
            .setDescription("Etapa/rol a desmarcar")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("release")
        .setDescription("Publica el episodio actual y avanza al siguiente")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("blameall")
        .setDescription("Muestra el estado de todos los proyectos activos"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("atme")
        .setDescription("Muestra las tareas pendientes asignadas a ti"),
    )
    .addSubcommand((sub) =>
      sub
        .setName("bulk")
        .setDescription("Avanza varios episodios de un proyecto a la vez")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("episodio")
            .setDescription("Número de episodio al que quieres avanzar")
            .setRequired(true)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("pause")
        .setDescription("Pausa o reanuda un proyecto (hiatus)")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("drop")
        .setDescription("Marca un proyecto como cancelado (dropped)")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("unassign")
        .setDescription("Quita a un miembro del staff de un rol")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("rol")
            .setDescription("Rol a liberar")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("skip")
        .setDescription("Salta el episodio actual y avanza al siguiente")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("cover")
        .setDescription("Cambia la portada o el total de episodios de un proyecto")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addStringOption((opt) =>
          opt
            .setName("url")
            .setDescription("Nueva URL de la imagen cover")
            .setRequired(false),
        )
        .addIntegerOption((opt) =>
          opt
            .setName("episodios")
            .setDescription("Nuevo total de episodios")
            .setRequired(false)
            .setMinValue(1),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("history")
        .setDescription("Muestra el historial de etapas completadas")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("Elimina una serie de la base de datos")
        .addStringOption((opt) =>
          opt
            .setName("nombre")
            .setDescription("Nombre de la serie")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    ),
  execute: async (interaction) => {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "Este comando solo funciona dentro de un servidor.",
        ephemeral: true,
      });
      return;
    }

    if (mongoose.connection.readyState !== 1) {
      await interaction.reply({
        content:
          "❌ La base de datos MongoDB no está conectada. Configura `MONGODB_URI` en `.env`.",
        ephemeral: true,
      });
      return;
    }

    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    if (subcommand === "create") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.reply({
          content: "❌ Solo los administradores pueden crear proyectos.",
          ephemeral: true,
        });
        return;
      }
      await interaction.deferReply();
      const query = interaction.options.getString("nombre", true).trim();
      const isPublic = interaction.options.getBoolean("publico") ?? true;
      const anime = await searchAniListAnime(query);

      const defaultTitle = anime?.title.romaji ?? anime?.title.english ?? query;
      const defaultEpisodes = String(anime?.episodes ?? 12);
      const defaultCover = anime?.coverImage.large ?? "";

      const previewEmbed = new EmbedBuilder()
        .setTitle(`🔍 Vista previa: ${defaultTitle}`)
        .setColor(0xe11d48)
        .setDescription(`**Episodios:** ${defaultEpisodes}`);

      if (defaultCover) {
        previewEmbed.setImage(defaultCover);
      }

      const buttonId = `open-crear-modal-${interaction.id}`;
      const button = new ButtonBuilder()
        .setCustomId(buttonId)
        .setLabel("Confirmar / Editar")
        .setStyle(ButtonStyle.Primary);

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

      const replyMessage = await interaction.editReply({
        embeds: [previewEmbed],
        components: [row],
      });

      try {
        const buttonInteraction = await replyMessage.awaitMessageComponent({
          componentType: ComponentType.Button,
          filter: (i) =>
            i.customId === buttonId && i.user.id === interaction.user.id,
          time: 120_000,
        });

        const modalId = `crear-proyecto-${interaction.id}`;
        const modal = new ModalBuilder()
          .setCustomId(modalId)
          .setTitle("Crear Proyecto (AniList)");

        const nameInput = new TextInputBuilder()
          .setCustomId("nombre")
          .setLabel("Nombre de la serie")
          .setStyle(TextInputStyle.Short)
          .setValue(defaultTitle.slice(0, 100))
          .setRequired(true);

        const episodesInput = new TextInputBuilder()
          .setCustomId("episodios")
          .setLabel("Total de episodios")
          .setStyle(TextInputStyle.Short)
          .setValue(defaultEpisodes)
          .setRequired(true);

        const coverInput = new TextInputBuilder()
          .setCustomId("cover")
          .setLabel("URL de la imagen cover")
          .setStyle(TextInputStyle.Short)
          .setValue(defaultCover)
          .setRequired(false);

        modal.addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(nameInput),
          new ActionRowBuilder<TextInputBuilder>().addComponents(episodesInput),
          new ActionRowBuilder<TextInputBuilder>().addComponents(coverInput),
        );

        await buttonInteraction.showModal(modal);

        const submitted = await buttonInteraction.awaitModalSubmit({
          filter: (i) =>
            i.customId === modalId && i.user.id === interaction.user.id,
          time: 120_000,
        });

        await submitted.deferReply();

        const name = submitted.fields.getTextInputValue("nombre").trim();
        const totalEpisodes = Number.parseInt(
          submitted.fields.getTextInputValue("episodios").trim(),
          10,
        );
        const coverImage =
          submitted.fields.getTextInputValue("cover").trim() || undefined;

        if (Number.isNaN(totalEpisodes) || totalEpisodes < 1) {
          await submitted.editReply(
            "❌ El número de episodios debe ser un entero mayor o igual a 1.",
          );
          return;
        }

        const existing = await Series.findOne({ guildId, name });
        if (existing) {
          await submitted.editReply(
            `⚠️ La serie **${name}** ya está registrada.`,
          );
          return;
        }

        const series = await Series.create({
          guildId,
          name,
          totalEpisodes,
          currentEpisode: 1,
          coverImage,
          isPublic,
        });

        const embed = new EmbedBuilder()
          .setTitle(`⚠️ ${series.name} — Falta asignar el Staff`)
          .setColor(0xf59e0b)
          .setDescription(
            `El proyecto se guardó (**${series.totalEpisodes} episodios**), pero aún no tiene staff asignado.\n\n` +
              `Usa \`/proyecto staff nombre:${series.name}\` y selecciona uno o varios roles (TL, TLC, ENC, ED, TS, QC) para asignar a los responsables.`,
          );

        if (series.coverImage) {
          embed.setThumbnail(series.coverImage);
        }

        await submitted.editReply({ embeds: [embed] });
      } catch {
        // Button or modal timed out
      }
      return;
    }

    await interaction.deferReply();

    if (subcommand === "blame") {
      const name = interaction.options.getString("nombre", true).trim();
      const requestedEpisode = interaction.options.getInteger("episodio");
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (
        !series.isPublic &&
        !canViewPrivate(interaction.user.id, interaction.member?.roles)
      ) {
        await interaction.editReply(
          "🔒 Este proyecto es **privado**. Solo los miembros con el rol autorizado pueden ver su estado.",
        );
        return;
      }

      const stageRoles = getSeriesRoles(series);
      const allDone = stageRoles.every((role) => series.stages[role]);
      const completedEpisodes = Math.max(
        0,
        series.currentEpisode - 1 + (allDone ? 1 : 0),
      );
      const displayedEpisodes = Math.min(
        completedEpisodes,
        series.totalEpisodes,
      );

      if (
        requestedEpisode !== null &&
        requestedEpisode > series.totalEpisodes
      ) {
        await interaction.editReply(
          `❌ El episodio **${requestedEpisode}** no existe. La serie **${series.name}** tiene ${series.totalEpisodes} episodio(s).`,
        );
        return;
      }

      const episodeToShow = requestedEpisode ?? series.currentEpisode;
      const isCurrentEpisode = episodeToShow === series.currentEpisode;
      const isCompletedEpisode =
        episodeToShow < series.currentEpisode || (isCurrentEpisode && allDone);

      const stageStatus = (role: FansubRole): boolean => {
        if (episodeToShow < series.currentEpisode) return true;
        if (episodeToShow > series.currentEpisode) return false;
        return Boolean(series.stages[role]);
      };

      const progressText = stageRoles
        .map((role) => {
          const label = getRoleShortLabel(role, series);
          return stageStatus(role) ? `~~${label}~~` : `**${label}**`;
        })
        .join(" · ");

      const episodeLabel = isCompletedEpisode
        ? "Completado"
        : isCurrentEpisode
          ? "En progreso"
          : "Pendiente";

      const visibilityBadge = series.isPublic ? "🌐 Público" : "🔒 Privado";
      const botAvatar = interaction.client.user.displayAvatarURL();
      const canManage = canViewPrivate(
        interaction.user.id,
        interaction.member?.roles,
      );
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({
          name: "KURUMI FANSUB",
          iconURL: botAvatar,
        })
        .setTitle(`🎬 ${series.name}`)
        .addFields(
          {
            name:
              requestedEpisode !== null
                ? `Progreso (Ep. ${episodeToShow}):`
                : "Progreso:",
            value: progressText,
            inline: false,
          },
          ...(canManage
            ? [
                {
                  name: "🌐 Visibilidad",
                  value: `\`${visibilityBadge}\``,
                  inline: true as const,
                },
              ]
            : []),
          {
            name: "📌 Estado",
            value: `\`${episodeLabel}\``,
            inline: true,
          },
          ...(displayedEpisodes >= series.totalEpisodes
            ? [
                {
                  name: "📺 Episodio",
                  value: `\`${episodeToShow} / ${series.totalEpisodes}\``,
                  inline: true as const,
                },
              ]
            : []),
        )
        .setFooter({
          text:
            requestedEpisode !== null
              ? `Kurumi Fansub • Estado del episodio ${episodeToShow}`
              : "Kurumi Fansub • Estado del proyecto",
          iconURL: botAvatar,
        })
        .setTimestamp();

      if (series.coverImage) {
        embed.setThumbnail(series.coverImage);
      }

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "list") {
      const showPrivate = canViewPrivate(
        interaction.user.id,
        interaction.member?.roles,
      );
      const filter = showPrivate
        ? { guildId, status: { $nin: ["paused" as const, "dropped" as const] } }
        : {
            guildId,
            isPublic: true,
            status: { $nin: ["paused" as const, "dropped" as const] },
          };
      const allSeries = await Series.find(filter).sort({ name: 1 });
      if (allSeries.length === 0) {
        await interaction.editReply(
          "📭 No hay series visibles registradas en este servidor. Usa `/proyecto crear` para agregar una.",
        );
        return;
      }

      const lines = allSeries.map((s) => {
        const icon = s.isPublic ? "🌐" : "🔒";
        return `${icon} **${s.name}** — Ep. ${s.currentEpisode}/${s.totalEpisodes} (${formatStages(s)})`;
      });

      const embed = new EmbedBuilder()
        .setTitle("📚 Series registradas")
        .setColor(0xe11d48)
        .setDescription(lines.join("\n\n"));

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "staff") {
      const name = interaction.options.getString("nombre", true).trim();
      const roleOptions: FansubRole[] = [
        "tl",
        "tlc",
        "enc",
        "ed",
        "ts",
        "qc",
        "qc2",
        "qc3",
        "qc4",
      ];
      const assignments = roleOptions.flatMap((role) => {
        const user = interaction.options.getUser(role);
        return user ? [{ role, user }] : [];
      });

      if (assignments.length === 0) {
        await interaction.editReply(
          "⚠️ Debes indicar al menos un miembro para asignar (TL, TLC, ENC, ED, TS, QC1-QC4).",
        );
        return;
      }

      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (!series.staff) {
        series.staff = {};
      }

      for (const { role, user } of assignments) {
        series.staff[role] = user.id;
      }
      await series.save();

      const changes = assignments
        .map(
          ({ role, user }) =>
            `• **${getRoleLabel(role, series)}**: <@${user.id}>`,
        )
        .join("\n");

      const embed = new EmbedBuilder()
        .setTitle(`👥 Staff actualizado: ${series.name}`)
        .setColor(0xe11d48)
        .setDescription(
          `Se asignó el staff:\n${changes}\n\n**Staff actual:**\n${formatStaff(series)}`,
        );

      if (series.coverImage) {
        embed.setThumbnail(series.coverImage);
      }

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "edit") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden editar proyectos.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const isPublic = interaction.options.getBoolean("publico");
      const role = interaction.options.getString("rol") as FansubRole | null;
      const member = interaction.options.getUser("miembro");

      if (isPublic === null && (!role || !member)) {
        await interaction.editReply(
          "⚠️ Debes indicar `publico`, o bien `rol` y `miembro` para editar.",
        );
        return;
      }

      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      const changes: string[] = [];

      if (isPublic !== null) {
        series.isPublic = isPublic;
        changes.push(`Visibilidad: ${isPublic ? "🌐 Público" : "🔒 Privado"}`);
      }

      if (role && member) {
        if (!series.staff) series.staff = {};
        series.staff[role] = member.id;
        changes.push(`**${getRoleLabel(role, series)}**: <@${member.id}>`);
      }

      await series.save();

      await interaction.editReply(
        `✅ **${series.name}** actualizado:\n• ${changes.join("\n• ")}`,
      );
      return;
    }

    if (subcommand === "done" || subcommand === "undone") {
      const name = interaction.options.getString("nombre", true).trim();
      const role = interaction.options.getString("rol", true) as FansubRole;
      const completed = subcommand === "done";

      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (completed) {
        const dependencies: Partial<Record<FansubRole, FansubRole[]>> = {
          ed: ["tl"],
          tlc: ["ed"],
          atlc: ["tlc"],
          ts: ["tl"],
          sed: ["stl"],
          kfx: ["sed"],
          qc: ["tl", "ed", "tlc", "ts", "enc"],
        };
        const reqs = dependencies[role] ?? [];
        const missing = reqs.filter((r) => !series.stages?.[r]);
        if (missing.length > 0) {
          const missingText = missing
            .map((r) => {
              const uid = series.staff?.[r];
              return uid
                ? `**${r.toUpperCase()}** (<@${uid}>)`
                : `**${r.toUpperCase()}**`;
            })
            .join(", ");
          const botAvatar = interaction.client.user.displayAvatarURL();
          const waitEmbed = new EmbedBuilder()
            .setColor(0xf59e0b)
            .setAuthor({
              name: "KURUMI FANSUB",
              iconURL: botAvatar,
            })
            .setTitle(`⏳ ${series.name} — Etapa en espera`)
            .setDescription(
              `No puedes marcar **${ROLE_LABELS[role]}** todavía.\n\n**Primero debes esperar a que se complete:**\n${missingText}`
            )
            .setFooter({
              text: `Kurumi Fansub • Episodio ${series.currentEpisode}`,
              iconURL: botAvatar,
            })
            .setTimestamp();

          if (series.coverImage) {
            waitEmbed.setThumbnail(series.coverImage);
          }

          await interaction.editReply({ embeds: [waitEmbed] });
          return;
        }
      }

      series.stages[role] = completed;
      if (!series.history) series.history = [];
      series.history.push({
        episode: series.currentEpisode,
        role,
        userId: interaction.user.id,
        action: completed ? "done" : "undone",
        at: new Date(),
      });
      await series.save();

      const botAvatar = interaction.client.user.displayAvatarURL();
      const visibilityBadge = series.isPublic ? "🌐 Público" : "🔒 Privado";
      const allRoles: FansubRole[] = ["tl", "tlc", "enc", "ed", "ts", "qc"];
      const progressText = allRoles
        .map((r) =>
          series.stages[r]
            ? `~~${r.toUpperCase()}~~`
            : `**${r.toUpperCase()}**`,
        )
        .join(" · ");

      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({
          name: "KURUMI FANSUB",
          iconURL: botAvatar,
        })
        .setTitle(`🎬 ${series.name}`)
        .setDescription(
          completed
            ? `🔥 **${ROLE_LABELS[role]}** marcado como completado en el episodio **${series.currentEpisode}**.`
            : `⏳ **${ROLE_LABELS[role]}** desmarcado como pendiente en el episodio **${series.currentEpisode}**.`,
        )
        .addFields(
          {
            name: `Progreso (Ep. ${series.currentEpisode}):`,
            value: progressText,
            inline: false,
          },
          {
            name: "🌐 Visibilidad",
            value: `\`${visibilityBadge}\``,
            inline: true,
          },
          {
            name: "📺 Episodio",
            value: `\`${series.currentEpisode} / ${series.totalEpisodes}\``,
            inline: true,
          },
        )
        .setFooter({
          text: "Kurumi Fansub • Progreso actualizado",
          iconURL: botAvatar,
        })
        .setTimestamp();

      if (series.coverImage) {
        embed.setThumbnail(series.coverImage);
      }

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "release") {
      const name = interaction.options.getString("nombre", true).trim();
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      const releasedEp = series.currentEpisode;
      if (series.currentEpisode < series.totalEpisodes) {
        series.currentEpisode += 1;
        series.stages = buildStages(false);
      } else {
        series.stages = buildStages(true);
      }
      await series.save();

      const embed = new EmbedBuilder()
        .setTitle(`🚀 ¡Episodio ${releasedEp} publicado! — ${series.name}`)
        .setColor(0x22c55e)
        .setDescription(
          releasedEp >= series.totalEpisodes
            ? `🎉 ¡Se completó la serie (**${series.totalEpisodes}/${series.totalEpisodes}**)!`
            : `Siguiente episodio en curso: **${series.currentEpisode} / ${series.totalEpisodes}**`,
        );

      if (series.coverImage) {
        embed.setThumbnail(series.coverImage);
      }

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "blameall") {
      const showPrivate = canViewPrivate(
        interaction.user.id,
        interaction.member?.roles,
      );
      const filter = showPrivate
        ? { guildId, status: { $nin: ["paused" as const, "dropped" as const] } }
        : {
            guildId,
            isPublic: true,
            status: { $nin: ["paused" as const, "dropped" as const] },
          };
      const allSeries = await Series.find(filter).sort({ name: 1 });

      const botAvatar = interaction.client.user.displayAvatarURL();
      if (allSeries.length === 0) {
        await interaction.editReply(
          "📭 No hay series visibles registradas en este servidor.",
        );
        return;
      }

      const lines = allSeries.map((s) => {
        const baseRoles: FansubRole[] = ["tl", "tlc", "enc", "ed", "ts", "qc"];
        const pending = baseRoles
          .filter((r) => !s.stages?.[r])
          .map((r) => r.toUpperCase());
        const status =
          pending.length === 0
            ? "✅ Listo"
            : `⏳ Faltan: **${pending.join(", ")}**`;
        return `${s.isPublic ? "🌐" : "🔒"} **${s.name}** (Ep. ${s.currentEpisode}/${s.totalEpisodes}) — ${status}`;
      });

      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle("📊 Estado de todos los proyectos")
        .setDescription(lines.join("\n"))
        .setFooter({ text: "Kurumi Fansub • BlameAll", iconURL: botAvatar })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "atme") {
      const showPrivate = canViewPrivate(
        interaction.user.id,
        interaction.member?.roles,
      );
      const filter = showPrivate
        ? { guildId, status: { $nin: ["paused" as const, "dropped" as const] } }
        : {
            guildId,
            isPublic: true,
            status: { $nin: ["paused" as const, "dropped" as const] },
          };
      const allSeries = await Series.find(filter).sort({ name: 1 });
      const allRoles = Object.keys(ROLE_LABELS) as FansubRole[];
      const userId = interaction.user.id;

      const tasks: string[] = [];
      for (const s of allSeries) {
        const myPending = allRoles.filter(
          (r) => s.staff?.[r] === userId && !s.stages?.[r],
        );
        if (myPending.length > 0) {
          tasks.push(
            `• **${s.name}** (Ep. ${s.currentEpisode}/${s.totalEpisodes}): **${myPending.map((r) => r.toUpperCase()).join(", ")}**`,
          );
        }
      }

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`📌 Tareas pendientes de ${interaction.user.username}`)
        .setDescription(
          tasks.length > 0
            ? tasks.join("\n")
            : "✅ No tienes tareas pendientes asignadas.",
        )
        .setFooter({ text: "Kurumi Fansub • AtMe", iconURL: botAvatar })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "bulk") {
      const name = interaction.options.getString("nombre", true).trim();
      const targetEpisode = interaction.options.getInteger("episodio", true);
      const series = await Series.findOne({ guildId, name });

      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      const clamped = Math.min(targetEpisode, series.totalEpisodes);
      series.currentEpisode = clamped;
      series.stages = buildStages(false);
      await series.save();

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`⏩ ${series.name} — Actualizado en lote`)
        .setDescription(
          `El episodio actual se estableció en **${series.currentEpisode} / ${series.totalEpisodes}** y se reiniciaron las etapas.`,
        )
        .setFooter({ text: "Kurumi Fansub • Bulk", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) {
        embed.setThumbnail(series.coverImage);
      }

      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "pause" || subcommand === "drop") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden pausar o cancelar proyectos.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (subcommand === "pause") {
        series.status = series.status === "paused" ? "active" : "paused";
      } else {
        series.status = series.status === "dropped" ? "active" : "dropped";
      }
      await series.save();

      const statusText =
        series.status === "paused"
          ? "⏸️ Pausado (Hiatus)"
          : series.status === "dropped"
            ? "🛑 Cancelado (Dropped)"
            : "▶️ Activo";

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(series.status === "active" ? 0x22c55e : 0xf59e0b)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`🎬 ${series.name}`)
        .setDescription(`Estado del proyecto actualizado a: **${statusText}**`)
        .setFooter({ text: "Kurumi Fansub • Estado", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) embed.setThumbnail(series.coverImage);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "unassign") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden liberar roles del staff.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const role = interaction.options.getString("rol", true) as FansubRole;
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (series.staff) {
        series.staff[role] = undefined;
      }
      await series.save();

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`🎬 ${series.name}`)
        .setDescription(
          `Se liberó el rol **${ROLE_LABELS[role]}** (ahora está \`Sin asignar\`).`,
        )
        .setFooter({ text: "Kurumi Fansub • Staff", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) embed.setThumbnail(series.coverImage);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "skip") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden saltar episodios.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      const skippedEp = series.currentEpisode;
      if (series.currentEpisode < series.totalEpisodes) {
        series.currentEpisode += 1;
        series.stages = buildStages(false);
        await series.save();
      }

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`⏭️ ${series.name} — Episodio ${skippedEp} saltado`)
        .setDescription(
          `Episodio actual: **${series.currentEpisode} / ${series.totalEpisodes}** (etapas reiniciadas).`,
        )
        .setFooter({ text: "Kurumi Fansub • Skip", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) embed.setThumbnail(series.coverImage);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "cover") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden editar la portada o episodios.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const url = interaction.options.getString("url")?.trim();
      const episodes = interaction.options.getInteger("episodios");

      if (!url && episodes === null) {
        await interaction.editReply(
          "⚠️ Debes indicar `url` o `episodios` para actualizar.",
        );
        return;
      }

      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      if (url) series.coverImage = url;
      if (episodes !== null) series.totalEpisodes = episodes;
      await series.save();

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`🖼️ ${series.name} — Actualizado`)
        .setDescription(
          `• **Episodios totales:** \`${series.totalEpisodes}\`\n• **Cover:** ${series.coverImage ? "Actualizado" : "Sin cover"}`,
        )
        .setFooter({ text: "Kurumi Fansub • Cover", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) embed.setThumbnail(series.coverImage);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "history") {
      const name = interaction.options.getString("nombre", true).trim();
      const series = await Series.findOne({ guildId, name });
      if (!series) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      const recent = (series.history ?? []).slice(-15).reverse();
      const lines = recent.map((h) => {
        const ts = Math.floor(new Date(h.at).getTime() / 1000);
        const icon = h.action === "done" ? "✅" : "⏳";
        return `${icon} **Ep. ${h.episode}** · **${h.role.toUpperCase()}** por <@${h.userId}> — <t:${ts}:R>`;
      });

      const botAvatar = interaction.client.user.displayAvatarURL();
      const embed = new EmbedBuilder()
        .setColor(0xa855f7)
        .setAuthor({ name: "KURUMI FANSUB", iconURL: botAvatar })
        .setTitle(`📜 Historial: ${series.name}`)
        .setDescription(
          lines.length > 0
            ? lines.join("\n")
            : "📭 Aún no hay actividad registrada.",
        )
        .setFooter({ text: "Kurumi Fansub • Historial", iconURL: botAvatar })
        .setTimestamp();

      if (series.coverImage) embed.setThumbnail(series.coverImage);
      await interaction.editReply({ embeds: [embed] });
      return;
    }

    if (subcommand === "delete") {
      if (!isAdmin(interaction.user.id, interaction.member?.roles)) {
        await interaction.editReply(
          "❌ Solo los administradores pueden eliminar proyectos.",
        );
        return;
      }
      const name = interaction.options.getString("nombre", true).trim();
      const deleted = await Series.findOneAndDelete({ guildId, name });
      if (!deleted) {
        await interaction.editReply(`❌ No se encontró la serie **${name}**.`);
        return;
      }

      await interaction.editReply(
        `🗑️ Se eliminó la serie **${name}** de la base de datos.`,
      );
    }
  },
  autocomplete: async (interaction) => {
    const subcommand = interaction.options.getSubcommand();
    const focusedOption = interaction.options.getFocused(true);
    const focused = String(focusedOption.value ?? "").trim();

    if (subcommand === "create") {
      if (!focused) {
        await interaction.respond([]);
        return;
      }

      const results = await searchAniListAnimeList(focused);
      const choices = results.map((media) => {
        const title = media.title.romaji ?? media.title.english ?? "Sin título";
        return {
          name: title.slice(0, 100),
          value: title.slice(0, 100),
        };
      });

      await interaction.respond(choices.slice(0, 25));
      return;
    }

    if (
      [
        "staff",
        "done",
        "undone",
        "release",
        "bulk",
        "pause",
        "drop",
        "unassign",
        "skip",
        "cover",
        "history",
        "blame",
        "edit",
        "delete",
      ].includes(subcommand) &&
      interaction.guildId &&
      mongoose.connection.readyState === 1
    ) {
      if (focusedOption.name === "rol") {
        if (
          subcommand === "done" ||
          subcommand === "undone" ||
          subcommand === "unassign"
        ) {
          const allRoles = Object.keys(ROLE_LABELS) as FansubRole[];
          const q = focused.toLowerCase();
          const choices = allRoles
            .filter(
              (r) =>
                !q ||
                r.toLowerCase().includes(q) ||
                ROLE_LABELS[r].toLowerCase().includes(q)
            )
            .map((r) => ({
              name: ROLE_LABELS[r],
              value: r,
            }));
          await interaction.respond(choices.slice(0, 25));
          return;
        }
        const allRoles: FansubRole[] = [
          "tl",
          "tlc",
          "enc",
          "ed",
          "ts",
          "qc",
          "qc2",
          "qc3",
          "qc4",
        ];
        const seriesName = interaction.options.getString("nombre")?.trim();
        const episode = interaction.options.getInteger("episodio");
        if (!seriesName || !episode) {
          const choices = allRoles.map((role) => ({
            name: getRoleLabel(role, null),
            value: role,
          }));
          await interaction.respond(choices.slice(0, 25));
          return;
        }

        const series = await Series.findOne({
          guildId: interaction.guildId,
          name: seriesName,
        });
        if (!series) {
          await interaction.respond([]);
          return;
        }

        const roles = allRoles.filter((role) => {
          if (episode < series.currentEpisode) return false;
          if (episode > series.currentEpisode) return true;
          if (subcommand === "progreso") return true;
          return !series.stages?.[role];
        });

        const q = focused.toLowerCase();
        const choices = roles
          .filter((role) => {
            if (!q) return true;
            const label = getRoleLabel(role, series);
            return (
              role.toLowerCase().includes(q) ||
              label.toLowerCase().includes(q) ||
              getRoleShortLabel(role, series).toLowerCase().includes(q)
            );
          })
          .map((role) => ({
            name: getRoleLabel(role, series),
            value: role,
          }));

        await interaction.respond(choices.slice(0, 25));
        return;
      }

      if (focusedOption.name === "episodio") {
        const seriesName = interaction.options.getString("nombre")?.trim();
        if (!seriesName) {
          await interaction.respond([]);
          return;
        }

        const series = await Series.findOne({
          guildId: interaction.guildId,
          name: seriesName,
        });
        if (!series) {
          await interaction.respond([]);
          return;
        }

        const q = focused ? Number(focused) : null;
        const episodes = Array.from(
          { length: series.totalEpisodes },
          (_, i) => i + 1,
        )
          .filter((ep) =>
            q && Number.isFinite(q)
              ? String(ep).startsWith(String(Math.trunc(q)))
              : true,
          )
          .slice(0, 25)
          .map((ep) => ({
            name:
              ep === series.currentEpisode
                ? `Episodio ${ep} (actual)`
                : `Episodio ${ep}`,
            value: ep,
          }));

        await interaction.respond(episodes);
        return;
      }

      const filter: Record<string, unknown> = { guildId: interaction.guildId };
      if (focused) {
        const escaped = focused.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.name = { $regex: escaped, $options: "i" };
      }

      const seriesList = await Series.find(filter).sort({ name: 1 }).limit(25);
      const choices = seriesList.map((s) => ({
        name: s.name.slice(0, 100),
        value: s.name.slice(0, 100),
      }));

      await interaction.respond(choices);
    }
  },
});
