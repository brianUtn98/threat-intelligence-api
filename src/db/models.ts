export interface ThreatActor {
    id: string;
    name: string;
    description: string | null;
    country_origin: string | null;
    first_seen: string | null;
    last_seen: string | null;
    sophistication_level: "low" | "medium" | "high" | "advanced" | null;
    created_at: string;
}

export interface Campaign {
    id: string;
    name: string;
    description: string | null;
    first_seen: string | null;
    last_seen: string | null;
    status: "active" | "dormant" | "completed" | null;
    target_sectors: string | null;
    target_regions: string | null;
    created_at: string;
}

export interface Indicator {
    id: string;
    type: "ip" | "domain" | "url" | "hash";
    value: string;
    confidence: number | null;
    first_seen: string | null;
    last_seen: string | null;
    tags: string | null;
    created_at: string;
}

export interface ActorCampaign {
    threat_actor_id: string;
    campaign_id: string;
    confidence: number | null;
}

export interface CampaignIndicator {
    campaign_id: string;
    indicator_id: string;
    observed_at: string | null;
}

export interface IndicatorRelationship {
    source_indicator_id: string;
    target_indicator_id: string;
    relationship_type: "same_campaign" | "same_infrastructure" | "co_occurring";
    confidence: number | null;
    first_observed: string | null;
}

export interface Observation {
    id: string;
    indicator_id: string;
    observed_at: string | null;
    source: string | null;
    notes: string | null;
}
