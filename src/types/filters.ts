export type SearchIndicatorsFilters = {
    type?: "ip" | "domain" | "url" | "hash";
    value?: string;
    thread_actor?: string;
    campaing?: string;
    first_seen_after?: string;
    last_seen_before?: string;
    page?: number;
    limit?: number;
  }
  
  export type GetIndicatorsByCampaignFilters = {
    group_by: "day" | "week";
    start_date?: string;
    end_date?: string;
  }
  
  export type GetDashboardFilters = {
    time_range: "24h" | "7d" | "30d" | "3months" // Aded 3 months to be able to test
  }