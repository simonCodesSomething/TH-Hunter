
export type CarType = "TH" | "STH";

export interface Car {
  id: string;
  name: string;
  type: CarType;
  series: string;
  caseLetter: string;
  imageKey: string;
  imageLoose?: string | null;
  idTips: string;
  year: number;
  ebaySearchQuery?: string | null;
}

export interface CheatSheetSection {
  title: string;
  color: string;
  points: string[];
}

export interface AffiliateConfig {
  provider: string;
  enabled: boolean;
  show_links: boolean;
  campaign_id: string;
  marketplace_url: string;
  mkcid: string;
  mkrid: string;
  siteid: string;
  toolid: string;
  mkevt: string;
  updated_at: string;
}
