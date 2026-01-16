import swaggerJSDoc from "swagger-jsdoc";
import fs from "fs";

const useSrc = fs.existsSync("./src/routes");
const basePath = useSrc ? "./src" : "./dist";
const ext = useSrc ? "ts" : "js";

const options: swaggerJSDoc.Options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Augur - Threat Intelligence API",
            version: "1.0.0",
            description: "API for querying threat intelligence data including indicators, campaigns, and threat actors",
        },
        servers: [
            {
                url: "/api/v1",
                description: "API v1",
            },
        ],
        tags: [
            { name: "Indicators", description: "IOC (Indicators of Compromise) endpoints" },
            { name: "Campaigns", description: "Threat campaign endpoints" },
            { name: "Health", description: "Health check endpoints" },
        ],
    },
    apis: [`${basePath}/routes/*.${ext}`, `${basePath}/app.${ext}`],
};

export const swaggerSpec = swaggerJSDoc(options);

