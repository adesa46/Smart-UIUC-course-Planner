"""
Rate My Professor Scraper
Scrapes professor ratings from RateMyProfessors.com for UIUC.
"""
import requests
import ratemyprofessor
import json
import time
import random
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.database import Database

UIUC_SCHOOL_ID = 1112


def enable_browser_headers():
    """Monkey patches requests to look like a browser."""
    original_get = requests.get

    def patched_get(url, params=None, **kwargs):
        kwargs.setdefault('headers', {})
        kwargs['headers']['User-Agent'] = (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/91.0.4472.124 Safari/537.36"
        )
        return original_get(url, params=params, **kwargs)

    requests.get = patched_get


def get_professor_stats(school, professor_name):
    """
    Find a single professor and return their data as a dictionary.

    Args:
        school: RateMyProfessor School object
        professor_name: Name to search for

    Returns:
        Dictionary with professor data or not found marker
    """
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


def scrape_professors(professor_names, output_file=None, import_to_db=True):
    """
    Scrape ratings for a list of professors.

    Args:
        professor_names: List of professor names to scrape
        output_file: Optional path to save JSON output
        import_to_db: Whether to import into database

    Returns:
        List of professor rating dictionaries
    """
    enable_browser_headers()

    print("Connecting to UIUC...")
    try:
        school = ratemyprofessor.School(UIUC_SCHOOL_ID)
    except Exception as e:
        print(f"Error connecting: {e}")
        return []

    results = []
    print(f"--- Starting scrape of {len(professor_names)} professors ---")

    for i, name in enumerate(professor_names):
        print(f"[{i+1}/{len(professor_names)}] Scraping: {name}...", end=" ")

        try:
            data = get_professor_stats(school, name)
            results.append(data)

            if data["found"]:
                print(f"Found ({data['rating']}/5)")
            else:
                print("Not Found")
        except Exception as e:
            print(f"Error: {e}")

        # Rate limiting
        time.sleep(random.uniform(3, 6))

    # Save to JSON if output file specified
    if output_file:
        with open(output_file, "w") as f:
            json.dump(results, f, indent=4)
        print(f"\nSaved to {output_file}")

    # Import into database
    if import_to_db:
        print("Importing into database...")
        db = Database()
        count = 0
        for prof in results:
            if prof.get("found", False):
                professor_id = db.get_or_create_professor(
                    prof["name"],
                    prof.get("department")
                )
                db.add_professor_rating(
                    professor_id,
                    prof.get("rating"),
                    prof.get("difficulty"),
                    prof.get("num_ratings"),
                    prof.get("would_take_again")
                )
                count += 1
        print(f"Imported {count} professor ratings into database")

    return results


if __name__ == "__main__":
    # Read professors from file
    input_file = os.path.join(os.path.dirname(__file__), "..", "data", "professors.txt")

    if not os.path.exists(input_file):
        print(f"Error: {input_file} not found")
        print("Create a file with one professor name per line")
        exit(1)

    with open(input_file, "r") as f:
        professor_names = [line.strip() for line in f if line.strip()]

    print(f"Loaded {len(professor_names)} professors")

    output_path = os.path.join(os.path.dirname(__file__), "..", "data", "professor_ratings.json")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    scrape_professors(professor_names, output_file=output_path)
    print("Done!")
