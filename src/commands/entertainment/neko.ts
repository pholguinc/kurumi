import { createNekosCommand } from "~/services/nekos.ts";

export default createNekosCommand({
  name: "neko",
  description: "Imágenes y GIFs de nekos.",
  category: "neko",
  action: "le envió un neko a",
});
