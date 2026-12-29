import { createNekosCommand } from "~/services/nekos.ts";

export default createNekosCommand({
  name: "hug",
  description: "GIF de abrazos.",
  category: "hug",
  action: "abrazó a",
});
