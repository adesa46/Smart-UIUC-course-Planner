

"""
Rate My Professor Scraper
Scrapes professor ratings from RateMyProfessors.com for UIUC.

Anti-ban protections:
- Rotating User-Agent strings from a pool of real browsers
- Full realistic browser headers (Accept, Accept-Language, Referer, etc.)
- Increased delays between requests (5-10s with human-like variance)
- Periodic longer "browsing" pauses every 15-25 requests
- Exponential backoff on errors with retry logic
- Batch saves to prevent data loss on rate limiting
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

# Pool of real, modern User-Agent strings to rotate through
USER_AGENTS = [
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) "
        "Gecko/20100101 Firefox/127.0"
    ),
    (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/605.1.15 (KHTML, like Gecko) "
        "Version/17.5 Safari/605.1.15"
    ),
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0"
    ),
    (
        "Mozilla/5.0 (X11; Linux x86_64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    ),
]


def enable_browser_headers():
    """
    Monkey patches requests to look like a real browser.
    Rotates User-Agent on each request and adds realistic headers.
    """
    original_get = requests.get
    original_post = requests.post

    def patched_get(*args, **kwargs):
        kwargs.setdefault('headers', {})
        kwargs['headers'].update({
            'User-Agent': random.choice(USER_AGENTS),
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Referer': 'https://www.ratemyprofessors.com/',
        })
        kwargs.setdefault('timeout', 30)
        return original_get(*args, **kwargs)

    def patched_post(*args, **kwargs):
        kwargs.setdefault('headers', {})
        kwargs['headers'].update({
            'User-Agent': random.choice(USER_AGENTS),
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Origin': 'https://www.ratemyprofessors.com',
            'Referer': 'https://www.ratemyprofessors.com/',
        })
        kwargs.setdefault('timeout', 30)
        return original_post(*args, **kwargs)

    requests.get = patched_get
    requests.post = patched_post


def get_professor_stats(school, professor_name, max_retries=3):
    """
    Find a single professor and return their data as a dictionary.
    Includes retry logic with exponential backoff.

    Args:
        school: RateMyProfessor School object
        professor_name: Name to search for
        max_retries: Number of retry attempts

    Returns:
        Dictionary with professor data or not found marker
    """
    for attempt in range(max_retries):
        try:
            professors = ratemyprofessor.get_professors_by_school_and_name(
                school, professor_name)

            if professors:
                prof = professors[0]
                return {
                    "search_name": professor_name,
                    "name": prof.name,
                    "department": prof.department,
                    "rating": prof.rating,
                    "difficulty": prof.difficulty,
                    "num_ratings": prof.num_ratings,
                    "would_take_again": prof.would_take_again,
                    "found": True
                }
            return {"search_name": professor_name, "name": professor_name, "found": False}

        except Exception as e:
            if attempt < max_retries - 1:
                wait_time = (2 ** attempt) * 5 + random.uniform(3, 8)
                print(f"\n    ⚠ Error ({e}), retrying in {wait_time:.0f}s...", end=" ")
                time.sleep(wait_time)
            else:
                raise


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
    request_count = 0
    consecutive_errors = 0

    print(f"--- Starting scrape of {len(professor_names)} professors ---")

    for i, name in enumerate(professor_names):
        print(f"[{i+1}/{len(professor_names)}] Scraping: {name}...", end=" ")

        try:
            data = get_professor_stats(school, name)
            results.append(data)
            consecutive_errors = 0  # Reset on success

            if data["found"]:
                print(f"Found ({data['rating']}/5)")
            else:
                print("Not Found")
        except Exception as e:
            print(f"Error: {e}")
            results.append({"name": name, "found": False, "error": str(e)})
            consecutive_errors += 1

        request_count += 1

        # Rate limiting — human-like delays
        # Base delay: 5-10 seconds (much more conservative than 3-6)
        base_delay = random.uniform(5, 10)

        # Increase delay after consecutive errors (exponential backoff)
        if consecutive_errors > 0:
            error_multiplier = min(2 ** consecutive_errors, 8)
            base_delay *= error_multiplier
            print(f"    [Backing off: {base_delay:.0f}s delay due to errors]")

        # Every 15-25 requests, take a longer "browsing" break
        if request_count % random.randint(15, 25) == 0:
            pause = random.uniform(20, 40)
            print(f"    [Taking a {pause:.0f}s break to pace requests...]")
            time.sleep(pause)
        else:
            time.sleep(base_delay)

        # Batch save every 50 professors to prevent data loss
        if output_file and (i + 1) % 50 == 0:
            with open(output_file, "w") as f:
                json.dump(results, f, indent=4)
            print(f"    [Progress saved: {i+1}/{len(professor_names)}]")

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
                    prof["search_name"],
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
