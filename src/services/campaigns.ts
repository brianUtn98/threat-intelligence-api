import { Knex } from "knex";
import { Campaign } from "../db/index.js";
import { CampaignDetailsResponse } from "./mappers/index.js";


export class CampaignsService {
    constructor(private readonly db: Knex) {}

    async getCampaignDetails(id: string): Promise<CampaignDetailsResponse | null> {
        const campaign = await this.db<Campaign>("campaigns").where("id", id).first();
        if (!campaign) return null;
        return campaign;
    }

    async getActiveCampaignsCountInInterval(fromDate: Date, toDate: Date): Promise<number> {

        const fromStr = fromDate.toISOString();
        const toStr = toDate.toISOString();
        const campaigns = await this.db<Campaign>("campaigns")
            .where("status", "active")
            .where("first_seen", ">=", fromStr)
            .where("first_seen", "<=", toStr)
            .count("id as count")
            .first<{ count: number }>();
        return campaigns?.count ?? 0;
    }
}