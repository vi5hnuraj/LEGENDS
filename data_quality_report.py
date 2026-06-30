import json
import collections

def generate_quality_report():
    with open("data/matches.json", "r") as f:
        matches = json.load(f)
        
    total_matches = len(matches)
    
    missing_stadiums = 0
    missing_referees = 0
    missing_lineups = 0
    missing_events = 0
    missing_stats = 0
    
    teams = collections.Counter()
    
    for m in matches:
        if not m.get('stadium'):
            missing_stadiums += 1
        # In our base dataset, these are missing for Tier 1
        if not m.get('referee'):
            missing_referees += 1
        if not m.get('lineups'):
            missing_lineups += 1
        if not m.get('timeline'):
            missing_events += 1
        if not m.get('statistics'):
            missing_stats += 1
            
        teams[m['home_team']] += 1
        teams[m['away_team']] += 1

    print(f"--- Data Quality Report ---")
    print(f"Total Matches Checked: {total_matches}")
    print(f"Missing Stadiums: {missing_stadiums} ({(missing_stadiums/total_matches)*100:.1f}%)")
    print(f"Missing Referees: {missing_referees} ({(missing_referees/total_matches)*100:.1f}%)")
    print(f"Missing Lineups: {missing_lineups} ({(missing_lineups/total_matches)*100:.1f}%)")
    print(f"Missing Event Timelines: {missing_events} ({(missing_events/total_matches)*100:.1f}%)")
    print(f"Missing Statistics: {missing_stats} ({(missing_stats/total_matches)*100:.1f}%)")
    
    print("\n--- Team Names Frequency (Check for inconsistencies) ---")
    for team, count in teams.most_common(15):
        print(f"{team}: {count}")

if __name__ == "__main__":
    generate_quality_report()
