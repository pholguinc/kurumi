import { createNekosCommand } from "~/services/nekos.ts";

export default createNekosCommand({
  name: "kiss",
  description: "GIF de besos.",
  category: "kiss",
  action: "besó a",
});
