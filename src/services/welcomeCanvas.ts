import { createCanvas, loadImage } from "@napi-rs/canvas";
import { User } from "discord.js";
import path from "node:path";

export type CardType = "welcome" | "farewell";

interface CardOptions {
  user: User;
  guildName: string;
  memberCount?: number;
  type: CardType;
}

const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 512;
const TEMPLATE_PATH = path.join(
  process.cwd(),
  "assets",
  "kurumi-template.jpg"
);

/**
 * Generates a Kurumi Tokisaki themed welcome or farewell card as a PNG buffer.
 */
export async function generateGreetingCard({
  user,
  guildName,
  memberCount,
  type,
}: CardOptions): Promise<Buffer> {
  const canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  const ctx = canvas.getContext("2d");

  // 1. Draw background template
  const background = await loadImage(TEMPLATE_PATH);
  ctx.drawImage(background, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 2. Subtle dark gradient on the left for text contrast
  const gradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH * 0.72, 0);
  gradient.addColorStop(0, "rgba(10, 5, 10, 0.82)");
  gradient.addColorStop(0.6, "rgba(15, 5, 12, 0.55)");
  gradient.addColorStop(1, "rgba(15, 5, 12, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 3. Avatar position & glowing ring
  const avatarSize = 180;
  const avatarX = 160;
  const avatarY = CANVAS_HEIGHT / 2 - 20;
  const radius = avatarSize / 2;

  ctx.save();
  ctx.shadowColor = type === "welcome" ? "#e11d48" : "#d97706";
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, radius + 6, 0, Math.PI * 2);
  ctx.strokeStyle = type === "welcome" ? "#f43f5e" : "#f59e0b";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // 4. Draw circular user avatar
  const avatarUrl = user.displayAvatarURL({ extension: "png", size: 256 });
  const avatar = await loadImage(avatarUrl);

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(
    avatar,
    avatarX - radius,
    avatarY - radius,
    avatarSize,
    avatarSize
  );
  ctx.restore();

  // 5. Text styling
  const textX = 290;
  ctx.textAlign = "left";
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 10;

  // Title (BIENVENIDO/A or HASTA PRONTO)
  ctx.font = "bold 46px sans-serif";
  ctx.fillStyle = type === "welcome" ? "#fb7185" : "#fbbf24";
  const title = type === "welcome" ? "BIENVENIDO/A" : "HASTA PRONTO";
  ctx.fillText(title, textX, 195);

  // Username
  ctx.font = "bold 36px sans-serif";
  ctx.fillStyle = "#ffffff";
  const displayName =
    user.username.length > 20
      ? `${user.username.slice(0, 19)}…`
      : user.username;
  ctx.fillText(displayName, textX, 250);

  // Subtitle
  ctx.font = "22px sans-serif";
  ctx.fillStyle = "#e2e8f0";
  const subtitle =
    type === "welcome"
      ? `¡Disfruta tu estadía en ${guildName}!`
      : `Esperamos volver a verte en ${guildName}.`;
  ctx.fillText(subtitle, textX, 295, 420);

  // Member count badge
  if (memberCount !== undefined) {
    ctx.font = "bold 18px sans-serif";
    ctx.fillStyle = "#fda4af";
    ctx.fillText(`Miembro #${memberCount}`, textX, 340);
  }

  return canvas.toBuffer("image/png");
}
