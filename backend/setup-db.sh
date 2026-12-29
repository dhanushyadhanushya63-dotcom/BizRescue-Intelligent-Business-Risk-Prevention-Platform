#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCHEMA_SQL="$SCRIPT_DIR/src/main/resources/schema.sql"
SEED_SQL="$SCRIPT_DIR/src/main/resources/seed.sql"

echo "Setting up BizRescue MySQL database..."
(cat "$SCHEMA_SQL"; echo; cat "$SEED_SQL"; echo; echo "USE bizrescue; SHOW TABLES;") | mysql -u root -p
echo "SUCCESS! BizRescue MySQL database & tables are ready."
