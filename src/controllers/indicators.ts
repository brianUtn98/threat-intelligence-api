import { NextFunction, Request, Response } from "express";
import { IndicatorsService } from "../services/indicators.js";
import { SearchIndicatorsFilters, GetIndicatorsByCampaignFilters } from "../types/filters.js";
import { CampaignsService } from "../services/campaigns.js";

export class IndicatorsController {
  constructor(private readonly indicatorsService: IndicatorsService, private readonly campaignsService: CampaignsService) {}

  async getIndicatorDetails(
    request: Request,
    response: Response,
    next: NextFunction
  ) {
    try {
      const value = request.params.value;
      if (!value) {
        return response.status(400).json({ error: "Indicator ID is required" });
      }
      const indicators = await this.indicatorsService.getIndicatorDetails(
        value as string
      );
      if (!indicators) {
        return response.status(404).json({ message: "Indicator not found" });
      }
      return response.status(200).json(indicators);
    } catch (error) {
      next(error);
    }
  }

  async searchIndicators(request: Request, response: Response, next: NextFunction) { 
    const { ...filters } = request.query as SearchIndicatorsFilters;
    const page = parseInt(request.query.page as string ?? "1");
    const limit = parseInt(request.query.limit as string ?? "10");

    try {
      const indicators = await this.indicatorsService.searchIndicators(filters, page, limit);

      return response.status(200).json(indicators);
    } catch (error) {
      next(error);
    }
  }

  async getIndicatorsByCampaign(request: Request, response: Response, next: NextFunction) {
    const { campaign_id } = request.params;
    const { group_by = 'day', start_date, end_date } = request.query as GetIndicatorsByCampaignFilters;

    try{
      if (!campaign_id) {
        return response.status(400).json({ error: "Campaign ID is required" });
      }

      const campaign = await this.campaignsService.getCampaignDetails(campaign_id as string);
      if (!campaign) {
        return response.status(404).json({ message: "Campaign not found" });
      }
  
      const indicators = await this.indicatorsService.getIndicatorsByCampaignGroupByTimeline(campaign_id as string, { group_by, start_date, end_date });

      const result = {
        campaign,
        indicators,
      }
      return response.status(200).json(result);
    }catch(error){
      next(error);
    }
  }
}
