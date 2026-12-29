import { Schema, model, Document } from "mongoose";

export type FansubRole =
  | "tl"
  | "tlc"
  | "enc"
  | "ed"
  | "ts"
  | "tm"
  | "stl"
  | "sed"
  | "kfx"
  | "stm"
  | "prep"
  | "spot"
  | "atlc"
  | "qc"
  | "qc2"
  | "qc3"
  | "qc4";

export interface ISeriesStages {
  tl: boolean; // Translation
  tlc: boolean; // Translation Check
  enc: boolean; // Encoding
  ed: boolean; // Editing
  ts: boolean; // Typesetting
  tm: boolean; // Timing
  stl: boolean; // Song Translation
  sed: boolean; // Song Editing
  kfx: boolean; // Karaokes / KFX
  stm: boolean; // Song Timing
  prep: boolean; // Preparation
  spot: boolean; // Spotting
  atlc: boolean; // Alt TLC
  qc: boolean; // Quality Check 1
  qc2: boolean; // Quality Check 2
  qc3: boolean; // Quality Check 3
  qc4: boolean; // Quality Check 4
}

export interface ISeriesStaff {
  tl?: string;
  tlc?: string;
  enc?: string;
  ed?: string;
  ts?: string;
  tm?: string;
  stl?: string;
  sed?: string;
  kfx?: string;
  stm?: string;
  prep?: string;
  spot?: string;
  atlc?: string;
  qc?: string;
  qc2?: string;
  qc3?: string;
  qc4?: string;
}

export type ProjectStatus = "active" | "paused" | "dropped";

export interface ISeriesHistoryEntry {
  episode: number;
  role: FansubRole;
  userId: string;
  action: "done" | "undone";
  at: Date;
}

export interface ISeries extends Document {
  guildId: string;
  name: string;
  totalEpisodes: number;
  currentEpisode: number;
  coverImage?: string;
  isPublic: boolean;
  qcCount: number;
  status: ProjectStatus;
  stages: ISeriesStages;
  staff: ISeriesStaff;
  history: ISeriesHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const seriesSchema = new Schema<ISeries>(
  {
    guildId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    totalEpisodes: { type: Number, required: true, min: 1 },
    currentEpisode: { type: Number, default: 1, min: 1 },
    coverImage: { type: String, required: false },
    isPublic: { type: Boolean, default: true },
    qcCount: { type: Number, default: 1, min: 1, max: 4 },
    status: {
      type: String,
      enum: ["active", "paused", "dropped"],
      default: "active",
    },
    stages: {
      tl: { type: Boolean, default: false },
      tlc: { type: Boolean, default: false },
      enc: { type: Boolean, default: false },
      ed: { type: Boolean, default: false },
      ts: { type: Boolean, default: false },
      tm: { type: Boolean, default: false },
      stl: { type: Boolean, default: false },
      sed: { type: Boolean, default: false },
      kfx: { type: Boolean, default: false },
      stm: { type: Boolean, default: false },
      prep: { type: Boolean, default: false },
      spot: { type: Boolean, default: false },
      atlc: { type: Boolean, default: false },
      qc: { type: Boolean, default: false },
      qc2: { type: Boolean, default: false },
      qc3: { type: Boolean, default: false },
      qc4: { type: Boolean, default: false },
    },
    staff: {
      tl: { type: String, required: false },
      tlc: { type: String, required: false },
      enc: { type: String, required: false },
      ed: { type: String, required: false },
      ts: { type: String, required: false },
      tm: { type: String, required: false },
      stl: { type: String, required: false },
      sed: { type: String, required: false },
      kfx: { type: String, required: false },
      stm: { type: String, required: false },
      prep: { type: String, required: false },
      spot: { type: String, required: false },
      atlc: { type: String, required: false },
      qc: { type: String, required: false },
      qc2: { type: String, required: false },
      qc3: { type: String, required: false },
      qc4: { type: String, required: false },
    },
    history: [
      {
        episode: { type: Number, required: true },
        role: { type: String, required: true },
        userId: { type: String, required: true },
        action: { type: String, enum: ["done", "undone"], required: true },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

seriesSchema.index({ guildId: 1, name: 1 }, { unique: true });

export const Series = model<ISeries>("Series", seriesSchema);
