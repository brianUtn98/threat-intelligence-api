import { Knex } from "knex";
import { ThreatActorDashboardResponse } from "./mappers/index.js";

export class ThreatActorsService {
    constructor(private readonly db: Knex) {}   

    async getTopThreadActorsInInterval(fromDate: Date, toDate: Date): Promise<ThreatActorDashboardResponse[]> {
        const fromStr = fromDate.toISOString();
        const toStr = toDate.toISOString();

        const threat_actors = await this.db("threat_actors as ta")
            .join("actor_campaigns as ac", "ta.id", "ac.threat_actor_id")
            .join("campaigns as c", "ac.campaign_id", "c.id")
            .where("c.first_seen", ">=", fromStr)
            .where("c.first_seen", "<=", toStr)
            .groupBy("ta.id")
            .select(
                "ta.id as id",
                "ta.name as name",
                this.db.raw("COUNT(ac.campaign_id) as indicator_count")
            ).limit(5);
        return threat_actors.map(ta => ({
            id: ta.id,
            name: ta.name,
            indicator_count: Number(ta.indicator_count),
        }));
    }
}
