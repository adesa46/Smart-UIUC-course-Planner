"""
Scrape Engine
Orchestrates all scrapers in the correct order and extracts professor names
from Course Explorer data for RMP scraping.
"""
import argparse
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.database import Database


def get_professors_from_db():
    """Get unique professor names from the database (from course sections)."""
    db = Database()
    with db._get_connection() as conn:
        cursor = conn.cursor()
        # Get instructors from meeting_instructors table
        cursor.execute("""
            SELECT DISTINCT p.name
            FROM professors p
            JOIN meeting_instructors mi ON p.id = mi.professor_id
            ORDER BY p.name
        """)
        return [row["name"] for row in cursor.fetchall()]


def get_professors_from_gpa():
    """Get unique professor names from GPA data."""
    db = Database()
    with db._get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT DISTINCT p.name
            FROM professors p
            JOIN course_gpa cg ON p.id = cg.professor_id
            ORDER BY p.name
        """)
        return [row["name"] for row in cursor.fetchall()]


def run_gpa_scraper():
    """Run the GPA scraper."""
    print("\n" + "="*60)
    print("STEP 1: Downloading GPA Data")
    print("="*60 + "\n")

    from scrapers.gpa_scraper import download_gpa_data
    download_gpa_data()


def run_course_scraper(year="2026", term="fall", subjects=None):
    """
    Run the Course Explorer scraper.

    Args:
        year: Year to scrape
        term: Term to scrape (spring, fall, summer, winter)
        subjects: List of subject codes to scrape, or None for all
    """
    print("\n" + "="*60)
    print(f"STEP 2: Scraping Course Explorer ({year} {term})")
    print("="*60 + "\n")

    from scrapers.course_scraper import CourseExplorerScraper
    scraper = CourseExplorerScraper(year=year, term=term)

    if subjects:
        # Scrape specific subjects
        for subject in subjects:
            print(f"\nScraping {subject}...")
            scraper.scrape_subject(subject)
    else:
        # Scrape all subjects
        scraper.scrape_all()


def run_rmp_scraper(professor_names=None, limit=None):
    """
    Run the Rate My Professor scraper.

    Args:
        professor_names: List of professor names to scrape, or None to get from DB
        limit: Maximum number of professors to scrape (for testing)
    """
    print("\n" + "="*60)
    print("STEP 3: Scraping Rate My Professor")
    print("="*60 + "\n")

    if professor_names is None:
        # Get professors from Course Explorer data first, then GPA data
        professor_names = get_professors_from_db()

        if not professor_names:
            print("No professors found in course sections, using GPA data...")
            professor_names = get_professors_from_gpa()

        if not professor_names:
            print("No professors found in database. Run course or GPA scraper first.")
            return

    # Convert "FirstName LastName" format for better RMP matching
    # RMP works better with "FirstName LastName" format
    formatted_names = []
    for name in professor_names:
        # Handle "Last, First" format from GPA data
        if ", " in name:
            parts = name.split(", ", 1)
            if len(parts) == 2:
                formatted_names.append(f"{parts[1]} {parts[0]}")
            else:
                formatted_names.append(name)
        else:
            formatted_names.append(name)

    # Remove duplicates and sort
    formatted_names = sorted(set(formatted_names))

    if limit:
        formatted_names = formatted_names[:limit]

    print(f"Found {len(formatted_names)} unique professors to scrape")

    from scrapers.rmp_scraper import scrape_professors
    scrape_professors(formatted_names)


def run_all(year="2026", term="fall", subjects=None, rmp_limit=None, skip_gpa=False, skip_courses=False, skip_rmp=False):
    """
    Run all scrapers in sequence.

    Args:
        year: Year to scrape for Course Explorer
        term: Term to scrape
        subjects: List of subject codes, or None for all
        rmp_limit: Maximum professors for RMP (for testing)
        skip_gpa: Skip GPA scraper
        skip_courses: Skip Course Explorer scraper
        skip_rmp: Skip RMP scraper
    """
    db = Database()

    print("\n" + "#"*60)
    print("# UIUC Course Data Scrape Engine")
    print("#"*60)

    # Step 1: GPA Data
    if not skip_gpa:
        run_gpa_scraper()
    else:
        print("\nSkipping GPA scraper...")

    # Step 2: Course Explorer
    if not skip_courses:
        run_course_scraper(year=year, term=term, subjects=subjects)
    else:
        print("\nSkipping Course Explorer scraper...")

    # Step 3: Rate My Professor (uses professors from Course Explorer)
    if not skip_rmp:
        run_rmp_scraper(limit=rmp_limit)
    else:
        print("\nSkipping RMP scraper...")

    # Final stats
    print("\n" + "="*60)
    print("COMPLETE - Database Statistics")
    print("="*60)

    stats = db.get_stats()
    for table, count in stats.items():
        print(f"  {table}: {count:,} records")

    print("\nDone!")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="UIUC Course Data Scrape Engine")

    parser.add_argument("--year", default="2026", help="Year to scrape (default: 2026)")
    parser.add_argument("--term", default="fall", help="Term to scrape (default: fall)")
    parser.add_argument("--subjects", nargs="*", default=None, help="Specific subjects to scrape (e.g., CS ECE). Leave blank for all.")
    parser.add_argument("--rmp-limit", type=int, help="Limit number of RMP professors (for testing)")
    parser.add_argument("--skip-gpa", action="store_true", help="Skip GPA scraper")
    parser.add_argument("--skip-courses", action="store_true", help="Skip Course Explorer scraper")
    parser.add_argument("--skip-rmp", action="store_true", help="Skip RMP scraper")

    # Individual scraper options
    parser.add_argument("--only-gpa", action="store_true", help="Only run GPA scraper")
    parser.add_argument("--only-courses", action="store_true", help="Only run Course Explorer scraper")
    parser.add_argument("--only-rmp", action="store_true", help="Only run RMP scraper")

    args = parser.parse_args()

    # Handle --only flags
    if args.only_gpa:
        run_gpa_scraper()
    elif args.only_courses:
        run_course_scraper(year=args.year, term=args.term, subjects=args.subjects)
    elif args.only_rmp:
        run_rmp_scraper(limit=args.rmp_limit)
    else:
        run_all(
            year=args.year,
            term=args.term,
            subjects=args.subjects,
            rmp_limit=args.rmp_limit,
            skip_gpa=args.skip_gpa,
            skip_courses=args.skip_courses,
            skip_rmp=args.skip_rmp
        )
