# RMP Wrapper API Webscraper

import requests
import ratemyprofessor
import json
import time
import random


# Tricks RMP into thinking that a human's using chrome, not a python script
def enable_browser_headers():
    """Monkey patches requests to look like a browser."""
    original_get = requests.get
# fake function, our disguise to look like a browser

    def patched_get(url, params=None, **kwargs):
        kwargs.setdefault('headers', {})
        kwargs['headers']['User-Agent'] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        return original_get(url, params=params, **kwargs)
    requests.get = patched_get

# helper function


def get_professor_stats(school, professor_name):
    """Finds a single professor and returns their data as a dictionary."""
    # FIX: Pass 'school' (the object), NOT 'school.id'
    professors = ratemyprofessor.get_professors_by_school_and_name(
        school, professor_name)

    if professors:
        prof = professors[0]
        return {
            "name": prof.name,
            "department": prof.department,
            "rating": prof.rating,
            "difficulty": prof.difficulty,
            "num_ratings": prof.num_ratings,
            "would_take_again": prof.would_take_again,
            "found": True
        }
    return {"name": professor_name, "found": False}


# MAIN SCRIPT
if __name__ == "__main__":
    enable_browser_headers()

    print("Connecting to UIUC...")
    try:
        school = ratemyprofessor.School(1112)
    except Exception as e:
        print(f"Error connecting: {e}")
        exit()

    # === CHANGE: READ FROM FILE INSTEAD OF HARDCODED LIST ===
    input_filename = "professors.txt"
    target_professors = []

    try:
        with open(input_filename, "r") as f:
            # Read lines and strip whitespace/newlines
            target_professors = [line.strip() for line in f if line.strip()]
        print(
            f"Loaded {len(target_professors)} professors from {input_filename}")
    except FileNotFoundError:
        print(
            f"Error: Could not find {input_filename}. Please create it first.")
        exit()

    results = []

    print(f"--- Starting scrape ---")

    for i, name in enumerate(target_professors):
        print(f"[{i+1}/{len(target_professors)}] Scraping: {name}...", end=" ")

        try:
            data = get_professor_stats(school, name)
            results.append(data)

            if data["found"]:
                print(f"✅ Found ({data['rating']}/5)")
            else:
                print("❌ Not Found")
        except Exception as e:
            print(f"⚠️ Error: {e}")

        # this is very import so our ip address's doesn't get banned
        time.sleep(random.uniform(3, 6))

    # === SAVE TO FILE ===
    filename = "professor_ratings.json"
    with open(filename, "w") as f:
        json.dump(results, f, indent=4)

    print(f"\n--- Done! Saved data to {filename} ---")
