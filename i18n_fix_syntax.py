#!/usr/bin/env python3
"""Fix syntax errors in DeliveryManagement.tsx after i18n replacement"""
import re

FILE = '/workspace/project-management-system/src/components/DeliveryManagement.tsx'

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()

total_fixes = 0

# Fix 1: \${variable} inside t() params -> variable
# Match t("...", {key: ${expr}}) and others
# Strategy: find all t() calls and strip ${} from within their parameter lists
def fix_t_call(m):
    call = m.group(0)
    fixed = re.sub(r'\$\{([a-zA-Z_][a-zA-Z0-9_.\[\]]*)\}', r'\1', call)
    if fixed != call:
        global total_fixes
        total_fixes += 1
    return fixed

content = re.sub(r't\([^)]*\)', fix_t_call, content)
print(f"Fix 1: Stripped ${{}} from t() params")

# Fix 2: {key: {expr}} -> {key: expr}
# Pattern: {identifier: {expression}} -> {identifier: expression}
n2 = 0
content, n2 = re.subn(
    r'\{([a-zA-Z_][a-zA-Z0-9_]*):\s*\{([a-zA-Z_][a-zA-Z0-9_.]*)\}\}',
    r'{\1: \2}',
    content
)
print(f"Fix 2: Fixed {n2} double brace patterns")

# Fix 3: "{t(expr)}" -> t(expr)
cnt3 = 0
def fix_quoted_t(m):
    global cnt3
    cnt3 += 1
    return f't({m.group(1)})'

content, n = re.subn(r'"\{t\(([^)]*\))\}"', fix_quoted_t, content)
print(f"Fix 3: Fixed {n} quoted t() calls")

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done!")
