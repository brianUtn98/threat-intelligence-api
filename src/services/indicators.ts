import { Knex } from "knex";
import {
    IndicatorDetailsResponse,
    ThreatActor,
    RelatedIndicator,
    IndicatorBase,
    SearchIndicatorsResponse,
    IndicatorsByCampaignResponse,
    TimelineSummary,
    IndicatorTimelineItem,
    TimelineCounts,
    TimelinePeriod,
    CampaignRow,
    CampaignBase,
    IndicatorsDashboardResponse,
} from "./mappers/index.js";
import { GetIndicatorsByCampaignFilters, SearchIndicatorsFilters } from "../types/filters.js";

export class IndicatorsService {
    constructor(private readonly db: Knex) {}

    async getIndicatorDetails(value: string): Promise<IndicatorDetailsResponse | null> {
        const indicator = await this.db<IndicatorBase>("indicators")
            .select("id", "type", "value", "confidence", "first_seen", "last_seen")
            .where("value", value)
            .first();

        if (!indicator) return null;

        const campaignRows = await this.db<CampaignRow>("campaign_indicators as ci")
            .join("campaigns as c", "ci.campaign_id", "c.id")
            .where("ci.indicator_id", indicator.id)
            .select("c.id as id", "c.name as name", "c.status as status");

        const threat_actors = await this.db<ThreatActor>("campaign_indicators as ci")
            .join("actor_campaigns as ac", "ci.campaign_id", "ac.campaign_id")
            .join("threat_actors as ta", "ac.threat_actor_id", "ta.id")
            .where("ci.indicator_id", indicator.id)
            .groupBy("ta.id")
            .select("ta.id as id", "ta.name as name", "ac.confidence as confidence");

        const asSource = this.db("indicator_relationships as ir")
            .join("indicators as i", "ir.target_indicator_id", "i.id")
            .where("ir.source_indicator_id", indicator.id)
            .select(
                "i.id as id",
                "i.type as type",
                "i.value as value",
                "ir.relationship_type as relationship",
                "ir.first_observed"
            );

        const asTarget = this.db("indicator_relationships as ir")
            .join("indicators as i", "ir.source_indicator_id", "i.id")
            .where("ir.target_indicator_id", indicator.id)
            .select(
                "i.id as id",
                "i.type as type",
                "i.value as value",
                "ir.relationship_type as relationship",
                "ir.first_observed"
            );

        const related_indicators = await asSource
            .union(asTarget)
            .orderBy("first_observed", "desc")
            .limit(5) as RelatedIndicator[];

        const campaigns: CampaignBase[] = campaignRows.map(c => ({
            id: c.id,
            name: c.name,
            active: c.status === "active",
        }));

        return {
            ...indicator,
            threat_actors,
            campaigns,
            related_indicators,
        };
    }

    async searchIndicators(filters: SearchIndicatorsFilters, page: number, limit: number): Promise<SearchIndicatorsResponse> {
        const baseQuery = this.db("indicators");

        if (filters.type) {
            baseQuery.where("type", filters.type);
        }
        
        if (filters.value) {
            baseQuery.where("value", "like", `%${filters.value}%`);
        }

        if (filters.thread_actor) {
            baseQuery.where("thread_actor", filters.thread_actor);
        }
        
        if (filters.campaing) {
            baseQuery.where("campaing", filters.campaing);
        }

        if (filters.first_seen_after) {
            baseQuery.where("first_seen", ">=", filters.first_seen_after);
        }
        
        if (filters.last_seen_before) {
            baseQuery.where("last_seen", "<=", filters.last_seen_before);
        }

        const countResult = await baseQuery.clone().count("id as total").first<{ total: number }>();
        const total = countResult?.total ?? 0;

        const indicators = await baseQuery
            .clone()
            .select<IndicatorBase[]>("id", "type", "value", "confidence", "first_seen", "last_seen")
            .orderBy("first_seen", "desc")
            .limit(limit)
            .offset((page - 1) * limit);

        return {
            indicators,
            pagination: {
                total,
                count: indicators.length,
                page,
                limit,
                has_next: page * limit < total,
                has_previous: page > 1,
            },
        };
    }

    async getIndicatorsByCampaignGroupByTimeline(campaign_id: string, filters: GetIndicatorsByCampaignFilters): Promise<IndicatorsByCampaignResponse> {
        const { start_date, end_date } = filters;
        const query = this.db<IndicatorBase>("indicators")
            .select(
                "indicators.id",
                "indicators.type",
                "indicators.value",
                "indicators.confidence",
                "indicators.first_seen",
                "indicators.last_seen"
            )
            .join("campaign_indicators as ci", "indicators.id", "ci.indicator_id")
            .where("ci.campaign_id", campaign_id);

        if (start_date) {
            query.where("indicators.first_seen", ">=", start_date);
        }
        if (end_date) {
            query.where("indicators.last_seen", "<=", end_date);
        }

        const indicators = await query;
        const timeline = this.getPeriodsForIndicators(indicators, filters.group_by);
        const summary = this.getSummaryForIndicators(indicators);
        return { timeline, summary };
    }

    async getNewIndicatorsInInterval(fromDate: Date, toDate: Date): Promise<IndicatorsDashboardResponse> {
        return this.getIndicatorCountsByType({ fromDate, toDate });
    }

    async getIndicatorDistribution(): Promise<IndicatorsDashboardResponse> {
        return this.getIndicatorCountsByType();
    }

    private async getIndicatorCountsByType(
        dateRange?: { fromDate: Date; toDate: Date }
    ): Promise<IndicatorsDashboardResponse> {
        const query = this.db<IndicatorBase>("indicators")
            .select("type", "value")
            .groupBy("type", "value");

        if (dateRange) {
            // Convert Date to ISO string for SQLite comparison
            const fromStr = dateRange.fromDate.toISOString();
            const toStr = dateRange.toDate.toISOString();
            query
                .where("first_seen", ">=", fromStr)
                .where("first_seen", "<=", toStr);
        }

        const indicators = await query;

        return {
            ip: indicators.filter(i => i.type === "ip").length,
            domain: indicators.filter(i => i.type === "domain").length,
            url: indicators.filter(i => i.type === "url").length,
            hash: indicators.filter(i => i.type === "hash").length,
        };
    }

    private getSummaryForIndicators(indicators: IndicatorBase[]): TimelineSummary {
        return {
            total_indicators: indicators.length,
            unique_ips: new Set(indicators.filter(i => i.type === "ip").map(i => i.value)).size,
            unique_domains: new Set(indicators.filter(i => i.type === "domain").map(i => i.value)).size,
            unique_urls: new Set(indicators.filter(i => i.type === "url").map(i => i.value)).size,
            unique_hashes: new Set(indicators.filter(i => i.type === "hash").map(i => i.value)).size,
            duration_days: new Date(indicators[indicators.length - 1].last_seen).getTime() - new Date(indicators[0].first_seen).getTime(),
        };
    }

    private getPeriodForIndicator(indicator: IndicatorBase, period: "day" | "week"): string {
        if (!indicator.first_seen) return "";
        const date = new Date(indicator.first_seen);
        return this.getPeriodKey(date, period);
    }

    private getPeriodKey(date: Date, period: "day" | "week"): string {
        if (period === "day") {
            return date.toISOString().split('T')[0];
        } else {
            return this.getISOWeekKey(date);
        }
    }

    private getPeriodsForIndicators(indicators: IndicatorBase[], period: "day" | "week"): TimelinePeriod[] {
        const periods = new Map<string, IndicatorTimelineItem[]>();
        for (const indicator of indicators) {
            const periodKey = this.getPeriodForIndicator(indicator, period);
            if (!periods.has(periodKey)) {
                periods.set(periodKey, []);
            }
            periods.get(periodKey)!.push(indicator);
        }
        return Array.from(periods.entries()).map(([period, periodIndicators]) => {
            const counts: TimelineCounts = {};
            for (const ind of periodIndicators) {
                counts[ind.type] = (counts[ind.type] || 0) + 1;
            }
            return { period, indicators: periodIndicators, counts };
        });
    }

    private getISOWeekKey(date: Date): string {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));

        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);

        const year = d.getUTCFullYear();

        const jan1 = new Date(Date.UTC(year, 0, 1));
        const weekNum = Math.ceil((((d.getTime() - jan1.getTime()) / 86400000) + 1) / 7);

        return `${year}-W${String(weekNum).padStart(2, "0")}`;
    }
}