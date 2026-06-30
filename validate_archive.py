import json
import collections

with open("data/matches.json", "r") as f:
    matches = json.load(f)

print(f"Total imported matches: {len(matches)}")

# Check duplicates
ids = [m['id'] for m in matches]
duplicates = [id for id, count in collections.Counter(ids).items() if count > 1]
print(f"Duplicate IDs: {len(duplicates)}")
if duplicates:
    print(f"Example duplicates: {duplicates[:5]}")

# Breakdown by Year
by_year = collections.defaultdict(list)
for m in matches:
    by_year[m['year']].append(m)

for year in sorted(by_year.keys()):
    year_matches = by_year[year]
    teams = set()
    for m in year_matches:
        teams.add(m['home_team'])
        teams.add(m['away_team'])
    print(f"Year: {year} | Matches: {len(year_matches)} | Teams: {len(teams)}")
