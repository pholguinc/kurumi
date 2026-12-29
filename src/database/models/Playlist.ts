import { Schema, model, Document } from "mongoose";

export interface IPlaylistTrack {
  encoded?: string;
  title: string;
  author: string;
  uri: string;
  duration: number;
  sourceName?: string;
  artworkUrl?: string | null;
}

export interface IPlaylist extends Document {
  guildId: string;
  name: string;
  creatorId: string;
  tracks: IPlaylistTrack[];
  createdAt: Date;
  updatedAt: Date;
}

const playlistTrackSchema = new Schema<IPlaylistTrack>(
  {
    encoded: { type: String, required: false },
    title: { type: String, required: true },
    author: { type: String, required: true },
    uri: { type: String, required: true },
    duration: { type: Number, required: true },
    sourceName: { type: String, required: false },
    artworkUrl: { type: String, required: false },
  },
  { _id: false }
);

const playlistSchema = new Schema<IPlaylist>(
  {
    guildId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    creatorId: { type: String, required: true },
    tracks: { type: [playlistTrackSchema], default: [] },
  },
  { timestamps: true }
);

playlistSchema.index({ guildId: 1, name: 1 }, { unique: true });

export const Playlist = model<IPlaylist>("Playlist", playlistSchema);
