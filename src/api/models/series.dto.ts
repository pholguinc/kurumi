import { FansubRole } from "~/database/models/Series.ts";

export interface CreateSeriesDto {
  guildId?: string;
  name?: string;
  totalEpisodes?: number;
  qcCount?: number;
}

export interface UpdateProgressDto {
  role?: FansubRole;
  completed?: boolean;
  currentEpisode?: number;
}
