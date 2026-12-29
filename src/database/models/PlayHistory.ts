import { Schema, model, Document } from "mongoose";

export interface IPlayHistory extends Document {
  guildId: string;
  title: string;
  author: string;
  uri: string;
  duration: number;
  playedBy: string;
  playedAt: Date;
}

const playHistorySchema = new Schema<IPlayHistory>(
  {
    guildId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    author: { type: String, required: true },
    uri: { type: String, required: true },
    duration: { type: Number, required: true },
    playedBy: { type: String, required: true },
    playedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

export const PlayHistory = model<IPlayHistory>(
  "PlayHistory",
  playHistorySchema
);
