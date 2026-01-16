#!/bin/bash

# Test Rate Limiting Script
# This script sends multiple requests to test the rate limiter

API_URL="${1:-http://localhost:3000/api/v1/health}"
REQUESTS="${2:-10}"

echo "🚀 Testing rate limit on: $API_URL"
echo "📊 Sending $REQUESTS requests..."
echo ""

for i in $(seq 1 $REQUESTS); do
    # Single request: get headers + body + status code
    response=$(curl -s -i -w "\n%{http_code}" "$API_URL")
    
    # Extract status code (last line)
    status_code=$(echo "$response" | tail -n1)
    
    # Extract RateLimit-Remaining header
    remaining=$(echo "$response" | grep -i "ratelimit-remaining" | cut -d: -f2 | tr -d ' \r')
    
    if [ "$status_code" = "429" ]; then
        echo "❌ Request $i: RATE LIMITED (429)"
        body=$(echo "$response" | sed -n '/^\r$/,$p' | tail -n +2 | head -n -1)
        echo "   Response: $body"
        break
    else
        echo "✅ Request $i: OK ($status_code) - Remaining: $remaining"
    fi
done

echo ""
echo "📈 Final rate limit status:"
curl -s -I "$API_URL" 2>/dev/null | grep -i "ratelimit"
