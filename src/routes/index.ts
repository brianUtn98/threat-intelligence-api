import { Router } from "express";
import { db, Indicator } from "../db/index.js";
import { IndicatorsController } from "../controllers/indicators.js";
import { IndicatorsService } from "../services/indicators.js";
import { CampaignsService } from "../services/campaigns.js";
import { DashboardController } from "../controllers/dashboard.js";
import { ThreatActorsService } from "../services/threat-actors.js";

const router = Router();

const indicatorsController = new IndicatorsController(new IndicatorsService(db), new CampaignsService(db));
const dashboardController = new DashboardController(new IndicatorsService(db), new CampaignsService(db), new ThreatActorsService(db));
/**
 * @openapi
 * /indicators/search:
 *   get:
 *     tags:
 *       - Indicators
 *     summary: Search indicators with filters
 *     description: Search for IOCs with optional filters for type, value, threat actor, campaign, and date ranges
 *     parameters:
 *       - name: type
 *         in: query
 *         required: false
 *         description: Filter by indicator type
 *         schema:
 *           type: string
 *           enum: [ip, domain, url, hash]
 *       - name: value
 *         in: query
 *         required: false
 *         description: Partial match on indicator value
 *         schema:
 *           type: string
 *         example: "192.168"
 *       - name: thread_actor
 *         in: query
 *         required: false
 *         description: Filter by threat actor ID
 *         schema:
 *           type: string
 *       - name: campaing
 *         in: query
 *         required: false
 *         description: Filter by campaign ID
 *         schema:
 *           type: string
 *       - name: first_seen_after
 *         in: query
 *         required: false
 *         description: Filter indicators first seen after this date
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2024-01-01T00:00:00Z"
 *       - name: last_seen_before
 *         in: query
 *         required: false
 *         description: Filter indicators last seen before this date
 *         schema:
 *           type: string
 *           format: date-time
 *         example: "2025-01-01T00:00:00Z"
 *       - name: page
 *         in: query
 *         required: false
 *         description: Page number for pagination
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - name: limit
 *         in: query
 *         required: false
 *         description: Number of results per page
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *     responses:
 *       200:
 *         description: Search results with pagination
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 indicators:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       type:
 *                         type: string
 *                         enum: [ip, domain, url, hash]
 *                       value:
 *                         type: string
 *                       confidence:
 *                         type: integer
 *                         minimum: 0
 *                         maximum: 100
 *                       first_seen:
 *                         type: string
 *                         format: date-time
 *                       last_seen:
 *                         type: string
 *                         format: date-time
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       description: Total number of matching indicators
 *                     count:
 *                       type: integer
 *                       description: Number of indicators in current page
 *                     page:
 *                       type: integer
 *                       description: Current page number
 *                     limit:
 *                       type: integer
 *                       description: Results per page
 *                     has_next:
 *                       type: boolean
 *                       description: Whether there are more pages
 *                     has_previous:
 *                       type: boolean
 *                       description: Whether there are previous pages
 */
router.get("/indicators/search", async(req, res, next) => await indicatorsController.searchIndicators(req, res, next));

/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Health check endpoint
 *     description: Returns the health status of the API
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 */
router.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * @openapi
 * /indicators:
 *   get:
 *     tags:
 *       - Indicators
 *     summary: Get all indicators (test endpoint)
 *     description: Returns all indicators from the database (limited to 20 for testing)
 *     responses:
 *       200:
 *         description: List of indicators
 */
router.get("/indicators", async (_req, res) => {
    try {
        const indicators = await db<Indicator>("indicators").select("*").limit(20);
        res.json({ count: indicators.length, data: indicators });
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({ error: "Database connection failed" });
    }
});

/**
 * @openapi
 * /indicators/{value}:
 *   get:
 *     tags:
 *       - Indicators
 *     summary: Lookup an indicator by value
 *     description: Search for an IOC (IP, domain, URL, or hash) and return associated threat intelligence
 *     parameters:
 *       - name: value
 *         in: path
 *         required: true
 *         description: The indicator value (IP, domain, URL, or hash)
 *         schema:
 *           type: string
 *         example: "192.168.1.100"
 *     responses:
 *       200:
 *         description: Indicator found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 type:
 *                   type: string
 *                   enum: [ip, domain, url, hash]
 *                 value:
 *                   type: string
 *                 confidence:
 *                   type: integer
 *                   minimum: 0
 *                   maximum: 100
 *                 first_seen:
 *                   type: string
 *                   format: date-time
 *                 last_seen:
 *                   type: string
 *                   format: date-time
 *                 campaigns:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *       404:
 *         description: Indicator not found
 */
router.get("/indicators/:value", async(req, res, next) => await indicatorsController.getIndicatorDetails(req, res, next));

/**
 * @openapi
 * /campaigns/{campaign_id}/indicators:
 *   get:
 *     tags:
 *       - Campaigns
 *     summary: Get indicators for a campaign grouped by timeline
 *     description: Returns all indicators associated with a campaign, grouped by time period with counts by type
 *     parameters:
 *       - name: campaign_id
 *         in: path
 *         required: true
 *         description: The campaign ID
 *         schema:
 *           type: string
 *       - name: group_by
 *         in: query
 *         required: false
 *         description: Time period grouping
 *         schema:
 *           type: string
 *           enum: [day, week]
 *           default: week
 *       - name: start_date
 *         in: query
 *         required: false
 *         description: Filter indicators first seen after this date
 *         schema:
 *           type: string
 *           format: date-time
 *       - name: end_date
 *         in: query
 *         required: false
 *         description: Filter indicators last seen before this date
 *         schema:
 *           type: string
 *           format: date-time
 *     responses:
 *       200:
 *         description: Campaign indicators grouped by timeline
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 campaign:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     description:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [active, dormant, completed]
 *                     first_seen:
 *                       type: string
 *                       format: date-time
 *                     last_seen:
 *                       type: string
 *                       format: date-time
 *                 timeline:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       period:
 *                         type: string
 *                         description: Time period key (e.g., "2025-01" or "2025-W03")
 *                       indicators:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             type:
 *                               type: string
 *                               enum: [ip, domain, url, hash]
 *                             value:
 *                               type: string
 *                       counts:
 *                         type: object
 *                         properties:
 *                           ip:
 *                             type: integer
 *                           domain:
 *                             type: integer
 *                           url:
 *                             type: integer
 *                           hash:
 *                             type: integer
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total_indicators:
 *                       type: integer
 *                     unique_ips:
 *                       type: integer
 *                     unique_domains:
 *                       type: integer
 *                     unique_urls:
 *                       type: integer
 *                     unique_hashes:
 *                       type: integer
 *                     duration_days:
 *                       type: integer
 *       404:
 *         description: Campaign not found
 */
router.get("/campaigns/:campaign_id/indicators", async(req, res, next) => await indicatorsController.getIndicatorsByCampaign(req, res, next));

/**
 * @openapi
 * /dashboard:
 *   get:
 *     tags:
 *       - Dashboard
 *     summary: Get threat intelligence dashboard data
 *     description: Returns aggregated statistics for the dashboard including new indicators, active campaigns, and top threat actors
 *     parameters:
 *       - name: time_range
 *         in: query
 *         required: false
 *         description: Time range for dashboard data
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 3months]
 *           default: 7d
 *     responses:
 *       200:
 *         description: Dashboard data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 time_range:
 *                   type: string
 *                   enum: [24h, 7d, 30d, 3months]
 *                   description: Selected time range
 *                 new_indicators:
 *                   type: object
 *                   description: Count of new indicators by type in the time range
 *                   properties:
 *                     ip:
 *                       type: integer
 *                     domain:
 *                       type: integer
 *                     url:
 *                       type: integer
 *                     hash:
 *                       type: integer
 *                 indicator_distribution:
 *                   type: object
 *                   description: Total count of all indicators by type
 *                   properties:
 *                     ip:
 *                       type: integer
 *                     domain:
 *                       type: integer
 *                     url:
 *                       type: integer
 *                     hash:
 *                       type: integer
 *                 active_campaigns:
 *                   type: integer
 *                   description: Number of active campaigns in the time range
 *                 top_thread_actors:
 *                   type: array
 *                   description: Top 5 most active threat actors
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       indicator_count:
 *                         type: integer
 *                         description: Number of campaigns associated with this actor
 */
router.get("/dashboard", async(req, res, next) => await dashboardController.getDashboard(req, res, next));
export default router;


