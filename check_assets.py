import re
import json

with open('index.html', 'r') as f:
    html = f.read()

# Extract data-src
data_srcs = re.findall(r'data-src="([^"]+)"', html)

# Extract ASSETS array
assets_match = re.search(r'const assets = (\[.*?\]);', html)
if assets_match:
    assets_str = assets_match.group(1)
    assets = json.loads(assets_str)
    
    for ds in data_srcs:
        if ds not in assets:
            print(f"Missing in ASSETS: {ds}")
