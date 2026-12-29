import { Schema, model, Document } from "mongoose";

export type NekosAction = "neko" | "kiss" | "hug" | "slap" | "pat";

export const ACTION_LABELS: Record<NekosAction, string> = {
  neko: "recibió un neko",
  kiss: "recibió un beso",
  hug: "recibió un abrazo",
  slap: "recibió una bofetada",
  pat: "recibió una caricia",
};

export interface INekosInteractionCount extends Document {
  guildId: string;
  targetId: string;
  action: NekosAction;
  count: number;
  updatedAt: Date;
}

const nekOSInteractionCountSchema = new Schema<INekosInteractionCount>(
  {
    guildId: { type: String, required: true, index: true },
    targetId: { type: String, required: true, index: true },
    action: {
      type: String,
      required: true,
      enum: Object.keys(ACTION_LABELS),
    },
    count: { type: Number, default: 0, min: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

nekOSInteractionCountSchema.index(
  { guildId: 1, targetId: 1, action: 1 },
  { unique: true }
);

export const NekosInteractionCount = model<INekosInteractionCount>(
  "NekosInteractionCount",
  nekOSInteractionCountSchema
);
