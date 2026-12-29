import { createCanvas, loadImage } from "@napi-rs/canvas";
import { FansubRole, ISeries } from "~/database/models/Series.ts";

const CARD_WIDTH = 860;
const CARD_HEIGHT = 440;

const ROLES: FansubRole[] = ["tl", "tlc", "enc", "ed", "ts", "qc"];

/**
 * Generates a Discord-card-style PNG for /proyecto estado matching the YashiroBot mockup.
 */
export async function generateProjectCard(
  series: ISeries,
  staffNames: Partial<Record<FansubRole, string>>
): Promise<Buffer> {
  const canvas = createCanvas(CARD_WIDTH, CARD_HEIGHT);
  const ctx = canvas.getContext("2d");

  // 1. Card background
  ctx.fillStyle = "#2b2d31";
  ctx.beginPath();
  ctx.roundRect(0, 0, CARD_WIDTH, CARD_HEIGHT, 16);
  ctx.fill();

  // 2. Left purple/crimson accent bar
  ctx.fillStyle = "#a855f7";
  ctx.beginPath();
  ctx.roundRect(0, 0, 8, CARD_HEIGHT, [16, 0, 0, 16]);
  ctx.fill();

  // 3. Cover image on the top-right
  const coverW = 165;
  const coverH = 225;
  const coverX = CARD_WIDTH - coverW - 28;
  const coverY = 26;

  if (series.coverImage) {
    try {
      const cover = await loadImage(series.coverImage);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(coverX, coverY, coverW, coverH, 12);
      ctx.clip();
      ctx.drawImage(cover, coverX, coverY, coverW, coverH);
      ctx.restore();
    } catch {
      // Ignore cover load failure
    }
  }

  // 4. Title
  const leftX = 32;
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px sans-serif";
  const title =
    series.name.length > 32 ? `${series.name.slice(0, 31)}…` : series.name;
  ctx.fillText(`🎬 ${title}`, leftX, 58);

  // 5. Colored pill badges for the 6 fansub stages
  let pillX = leftX;
  const pillY = 92;
  const pillH = 34;
  const pillGap = 10;

  ctx.font = "bold 15px sans-serif";
  for (const role of ROLES) {
    const done = series.stages[role];
    const label = `${done ? "✓" : "⏳"} ${role.toUpperCase()}`;
    const textW = ctx.measureText(label).width;
    const pillW = textW + 26;

    ctx.fillStyle = done ? "#16a34a" : "#4e5058";
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 17);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillText(label, pillX + 13, pillY + 22);

    pillX += pillW + pillGap;
  }

  // 6. Two-column metadata with purple vertical bars
  const col1X = leftX;
  const col2X = 320;
  const row1Y = 165;

  const drawField = (x: number, y: number, label: string, value: string) => {
    ctx.fillStyle = "#a855f7";
    ctx.fillRect(x, y, 4, 44);

    ctx.fillStyle = "#b5bac1";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(label, x + 14, y + 16);

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px sans-serif";
    ctx.fillText(value, x + 14, y + 40);
  };

  drawField(
    col1X,
    row1Y,
    "🌐 Visibilidad",
    series.isPublic ? "Público" : "Privado"
  );
  drawField(
    col2X,
    row1Y,
    "📺 Episodio",
    `${series.currentEpisode} / ${series.totalEpisodes}`
  );

  // 7. Staff section
  const staffY = 240;
  ctx.fillStyle = "#a855f7";
  ctx.fillRect(leftX, staffY, 4, 130);

  ctx.fillStyle = "#b5bac1";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("👥 Staff", leftX + 14, staffY + 16);

  ctx.fillStyle = "#ffffff";
  ctx.font = "16px sans-serif";
  ROLES.forEach((role, idx) => {
    const col = idx < 3 ? leftX + 14 : col2X;
    const row = staffY + 44 + (idx % 3) * 28;
    const memberName = staffNames[role] ?? "Sin asignar";
    ctx.fillText(`${role.toUpperCase()}: ${memberName}`, col, row);
  });

  // 8. Footer
  ctx.fillStyle = "#949ba4";
  ctx.font = "14px sans-serif";
  const now = new Date().toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
  ctx.fillText(`Kurumi Fansub • hoy a las ${now}`, leftX, CARD_HEIGHT - 20);

  return canvas.toBuffer("image/png");
}
