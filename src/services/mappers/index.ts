import { Campaign } from "../../db/index.js";
export type CampaignDetailsResponse = Campaign;

export type CampaignRow = Omit<Campaign, "active"> & { status: string };

export interface ThreatActor {
  id: string;
  name: string;
  confidence: number;
}

export interface CampaignBase {
  id: string;
  name: string;
  active: boolean;
}

export interface RelatedIndicator {
  id: string;
  type: string;
  value: string;
  relationship: string;
}

export type IndicatorType = "ip" | "domain" | "url" | "hash";

export interface IndicatorDetailsResponse {
  id: string;
  type: IndicatorType;
  value: string;
  confidence: number;
  first_seen: string;
  last_seen: string;
  threat_actors: ThreatActor[];
  campaigns: CampaignBase[];
  related_indicators: RelatedIndicator[];
}

export type IndicatorBase = Pick<IndicatorDetailsResponse, "id" | "type" | "value" | "confidence" | "first_seen" | "last_seen">;

export type SearchIndicatorsResponse = {
  indicators: IndicatorBase[];
  pagination: {
      total: number;
      count: number;
      page: number;
      limit: number;
      has_next: boolean;
      has_previous: boolean;
  }
};


export type IndicatorTimelineItem = {
  id: string;
  type: IndicatorType;
  value: string;
};

export type TimelineCounts = {
  [K in IndicatorType]?: number;
};

export type TimelinePeriod = {
  period: string;
  indicators: IndicatorTimelineItem[];
  counts: TimelineCounts;
};

export type TimelineSummary = {
  total_indicators: number;
  unique_ips: number;
  unique_domains: number;
  unique_urls: number;
  unique_hashes: number;
  duration_days: number;
};

export type GetIndicatorsByCampaignResponse = {
  campaign: CampaignDetailsResponse;
  timeline: TimelinePeriod[];
  summary: TimelineSummary;
};

export type IndicatorsByCampaignResponse = {
  timeline: TimelinePeriod[];
  summary: TimelineSummary;
}

export type DashboardResponse = {
  time_range: "24h" | "7d" | "30d";
  new_indicators: IndicatorsDashboardResponse;
  active_campaigns: number;
  top_thread_actors: ThreatActorDashboardResponse[];
  indicator_distribution: IndicatorsDashboardResponse;
}

export type IndicatorsDashboardResponse = {
  ip: number;
  domain: number;
  url: number;
  hash: number;
}

export type ThreatActorDashboardResponse = {
  id: string;
  name: string;
  indicator_count: number;
}