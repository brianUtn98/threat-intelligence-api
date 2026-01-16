# Augur - Threat Intelligence API

A RESTful API for querying threat intelligence data including indicators of compromise (IOCs), campaigns, and threat actors.

## Prerequisites

- **Node.js** 20.x or higher
- **Yarn 4** (via Corepack)
- **Python 3** and build tools (for `better-sqlite3` native compilation)

### macOS

```bash
# Install Xcode Command Line Tools (includes Python and build tools)
xcode-select --install

# Enable Corepack (comes with Node.js 16.10+)
corepack enable
```

### Linux (Debian/Ubuntu)

```bash
sudo apt update
sudo apt install python3 build-essential

# Enable Corepack
corepack enable
```

### Windows

```powershell
# Install Build Tools
npm install -g windows-build-tools

# Enable Corepack (run as Administrator)
corepack enable
```

## Installation (Local Development)

```bash

# Enable Corepack for Yarn 4
corepack enable

# Install dependencies
yarn install
```

## Running Locally

```bash
# Start the development server
yarn start
```

The server will start at `http://localhost:3000`.

- **API Base URL**: `http://localhost:3000/api/v1`
- **Swagger Documentation**: `http://localhost:3000/docs`
- **OpenAPI Spec (JSON)**: `http://localhost:3000/docs.json`

## Running with Docker

### Prerequisites

- Docker
- Docker Compose

### Build and Run

```bash
# Build and start the container
docker compose up -d --build

# View logs
docker compose logs -f

# Stop the container
docker compose down
```

The API will be available at `http://localhost:3000`.

## API Endpoints

### Health Check

```bash
curl http://localhost:3000/api/v1/health
```

### Search Indicators

Search for IOCs with optional filters. All parameters are optional.

```bash
curl "http://localhost:3000/api/v1/indicators/search?type=ip&value=192.168&threat_actor=ta-001&campaign=camp-001&first_seen_after=2024-01-01T00:00:00Z&last_seen_before=2025-01-01T00:00:00Z&page=1&limit=20"
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `type` | string | Filter by type: `ip`, `domain`, `url`, `hash` |
| `value` | string | Partial match on indicator value |
| `threat_actor` | string | Filter by threat actor ID |
| `campaign` | string | Filter by campaign ID |
| `first_seen_after` | datetime | Indicators first seen after this date (ISO 8601) |
| `last_seen_before` | datetime | Indicators last seen before this date (ISO 8601) |
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Results per page (default: 10, max: 100) |

### Get Indicator Details

Get detailed information about a specific indicator by its value.

```bash
curl "http://localhost:3000/api/v1/indicators/192.168.1.1"

curl "http://localhost:3000/api/v1/indicators/malware.example.com"
```

### Get Indicators by Campaign

Get indicators associated with a campaign, grouped by timeline.

```bash
# Group by day (default)
curl "http://localhost:3000/api/v1/campaigns/59d1a4d8-32c6-482e-87c8-00191334cbda/indicators"

# Group by week
curl "http://localhost:3000/api/v1/campaigns/59d1a4d8-32c6-482e-87c8-00191334cbda/indicators?period=week"
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `period` | string | Group by: `day` (default) or `week` |

### Dashboard Statistics

Get aggregated statistics for a time range.

```bash
# Last 24 hours (default)
curl "http://localhost:3000/api/v1/dashboard"

# Last 7 days
curl "http://localhost:3000/api/v1/dashboard?range=7d"

# Last 30 days
curl "http://localhost:3000/api/v1/dashboard?range=30d"
```

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `range` | string | Time range: `24h` (default), `7d`, or `30d` |

## Rate Limiting

The API implements rate limiting:
- **100 requests** per **1 minute** per IP address
- Exceeding the limit returns `429 Too Many Requests`

Rate limit headers are included in responses:
- `RateLimit-Limit`: Maximum requests allowed
- `RateLimit-Remaining`: Requests remaining in current window
- `RateLimit-Reset`: Seconds until the window resets

### Testing Rate Limiting

A test script is provided to verify rate limiting:

```bash
# Make the script executable
chmod +x scripts/test-rate-limit.sh

# Run the test (default: 10 requests to health endpoint)
./scripts/test-rate-limit.sh

# Custom endpoint and request count
./scripts/test-rate-limit.sh http://localhost:3000/api/v1/indicators/search 150
```

## Project Structure

```
Augur/
├── db/
│   ├── schema.sql          # Database schema
│   └── threat_intel.db     # SQLite database
├── src/
│   ├── app.ts              # Express app configuration
│   ├── index.ts            # Entry point
│   ├── controllers/        # Request handlers
│   ├── db/                 # Database connection & models
│   ├── docs/               # Swagger configuration
│   ├── middlewares/        # Express middlewares
│   ├── routes/             # API route definitions
│   ├── services/           # Business logic
│   └── types/              # TypeScript types
├── scripts/
│   └── test-rate-limit.sh  # Rate limit test script
├── Dockerfile
├── docker-compose.yml
├── package.json
└── tsconfig.json
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `0.0.0.0` | Server host |
| `PORT` | `3000` | Server port |
| `DB_PATH` | `./db/threat_intel.db` | Path to SQLite database |

## Testing

The project uses [Vitest](https://vitest.dev/) for unit testing.

```bash
# Run tests once
yarn test

# Run tests in watch mode
yarn test:watch

# Run tests with coverage report
yarn test:coverage
```

### Test Structure

```
tests/
├── mocks/
│   └── knex.ts              # Knex query builder mocks
└── services/
    └── indicators.test.ts   # IndicatorsService unit tests
```

### What's Tested

- **IndicatorsService**
  - `getIndicatorDetails` - Returns null for non-existent, returns related data
  - `searchIndicators` - Filtering, pagination, LIKE patterns
  - `getNewIndicatorsInInterval` - Counts by type with date range
  - `getIndicatorDistribution` - Counts all by type
  - `getIndicatorsByCampaignGroupByTimeline` - Day/week grouping, summary stats
  - `getISOWeekKey` - ISO 8601 week number calculation

### Coverage
------------------|---------|----------|---------|---------|------------------------
File              | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s      
------------------|---------|----------|---------|---------|------------------------
All files         |   76.23 |    66.66 |      75 |   79.34 |                        
 campaigns.ts     |       0 |        0 |       0 |       0 | 7-25                   
 indicators.ts    |   89.53 |       75 |    92.3 |    92.4 | 96,100,104,108,151,154 
 threat-actors.ts |       0 |      100 |       0 |       0 | 5-23                   
------------------|---------|----------|---------|---------|------------------------
This should be improved to a 70-80% at least.

## Database Query Examples

### 1. Paginated Search with Count

```sql
-- Count query (for pagination metadata)
SELECT COUNT(id) as total
FROM indicators
WHERE type = 'ip'
  AND value LIKE '%192.168%';

-- Data query (same filters, with pagination)
SELECT id, type, value, confidence, first_seen, last_seen
FROM indicators
WHERE type = 'ip'
  AND value LIKE '%192.168%'
ORDER BY first_seen DESC
LIMIT 10 OFFSET 0;
```

**Optimization:** Both queries share identical WHERE clauses. In the codebase, we use Knex's `clone()` to build the filter once and reuse it for count and data retrieval, ensuring consistency and avoiding duplicate filter logic.

### 2. Bidirectional Relationship Query with UNION

```sql
SELECT i.id, i.type, i.value, ir.relationship_type, ir.first_observed
FROM indicator_relationships ir
JOIN indicators i ON ir.target_indicator_id = i.id
WHERE ir.source_indicator_id = 'ind-001'

UNION

SELECT i.id, i.type, i.value, ir.relationship_type, ir.first_observed
FROM indicator_relationships ir
JOIN indicators i ON ir.source_indicator_id = i.id
WHERE ir.target_indicator_id = 'ind-001'

ORDER BY first_observed DESC
LIMIT 5;
```

**Optimization:** The `indicator_relationships` table stores directional relationships (source → target). Using `UNION` fetches related indicators from both directions in a single query, avoiding two separate queries and N+1 problems.

## Building for Production

```bash
# Compile TypeScript to JavaScript
yarn build

# Run compiled code
node dist/index.js
```

## Some decisions made
- Use Knex over DrizzleORM because its simpler and easier to use, also it matched the project requirements.
- Use vitest cause is faster than alternatives like mocha or jest.
- Use express-openapi-validator for request validation cause of time constraints.
- Avoid caching because of time constraints.

## Future improvements
- Type system has a lot of flaws, and is not really good structured.
- Use express-validator over express-openapi-validator for request validation.
- Some queries can be polished, though none of them has a notable performance issue.
- Migrate the database bootstrapping to a more robust solution, like a migration tool with a postgres database.
- Error handling is basic and could be improved, also it could be more specific to the error.
- Improve the tests coverage, and add more tests.
- Improve code architecture.
- Check if separation of concerns is matched correctly.

## 