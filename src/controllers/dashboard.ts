import { Request, Response, NextFunction } from "express";
import { GetDashboardFilters } from "../types/filters.js";
import { IndicatorsService } from "../services/indicators.js";
import { CampaignsService } from "../services/campaigns.js";
import { ThreatActorsService } from "../services/threat-actors.js";

export class DashboardController {
  constructor(private readonly indicatorsService: IndicatorsService, private readonly campaignsService: CampaignsService, private readonly threatActorsService: ThreatActorsService) {}

  async getDashboard(request: Request, response: Response, next: NextFunction) {
    const { time_range = "7d" } = request.query as GetDashboardFilters;

    try {
      const fromDate = this.getFromDate(time_range);
      const toDate = new Date();
      const new_indicators = await this.indicatorsService.getNewIndicatorsInInterval(fromDate, toDate);
      const indicator_distribution = await this.indicatorsService.getIndicatorDistribution();
      const active_campaigns = await this.campaignsService.getActiveCampaignsCountInInterval(fromDate, toDate);
      const top_thread_actors = await this.threatActorsService.getTopThreadActorsInInterval(fromDate, toDate);
  
      const result = {
        time_range,
        new_indicators,
        indicator_distribution,
        active_campaigns,
        top_thread_actors,
      };
  
      return response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  private getFromDate(time_range: "24h" | "7d" | "30d" | "3months"): Date {
    const now = new Date();
    if (time_range === "24h") {
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (time_range === "7d") {
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (time_range === "30d") {
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (time_range === "3months") {
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    throw new Error("Invalid time range");
  }
}