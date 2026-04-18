#!/bin/bash

# Optima TUI Compliance Native Check
# Scans src directory for forbidden Tailwind/CSS classes that violate TUI guidelines.

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "🔍 Starting Optima TUI Compliance Check..."
EXIT_CODE=0

# Define forbidden patterns and their friendly error messages
# Format: "Pattern|Error Message"
CHECKS=(
    "shadow-|❌ FAILED: Shadows are forbidden (found 'shadow-'). TUI must be flat."
    "rounded-(?!none)|❌ FAILED: Rounded corners are forbidden (found 'rounded-'). Use square edges."
    "font-sans|❌ FAILED: Sans-serif fonts are forbidden (found 'font-sans'). Use 'font-mono' only."
    "bg-gradient|❌ FAILED: Gradients are forbidden (found 'bg-gradient'). Use solid colors."
)

for check in "${CHECKS[@]}"; do
    PATTERN="${check%%|*}"
    MESSAGE="${check#*|}"
    
    # Grep recursively in src, excluding hidden files. -n for line numbers.
    # We use -E for extended regex if needed, though simple grep works for these.
    # We ignore 'node_modules' just in case, though we target 'src'.
    INPUT_ERRORS=$(grep -r --include="*.tsx" --include="*.ts" --include="*.css" "$PATTERN" src)
    
    if [ ! -z "$INPUT_ERRORS" ]; then
        echo -e "${RED}$MESSAGE${NC}"
        echo "$INPUT_ERRORS"
        EXIT_CODE=1
    fi
done

if [ $EXIT_CODE -eq 0 ]; then
    echo -e "${GREEN}✅ TUI COMPLIANCE PASSED: No forbidden styles found.${NC}"
else
    echo -e "${RED}⚠️  TUI COMPLIANCE FAILED: Please fix the issues above.${NC}"
fi

exit $EXIT_CODE
