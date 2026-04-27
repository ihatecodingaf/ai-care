#!/bin/bash
# CareCompanion AI — Start Script
# Usage: ./start.sh

cd "$(dirname "$0")"

# Re-seed DB if it doesn't exist or is empty
if [ ! -f carecompanion.db ] || [ ! -s carecompanion.db ]; then
    echo "🌱 Seeding database..."
    python3 seed.py
fi

echo "🚀 Starting CareCompanion AI..."
python3 server.py
