import sys
import os
import argparse

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from scrapers.course_scraper import CourseExplorerScraper

def main():
    parser = argparse.ArgumentParser(description="Scrape specific terms from UIUC Course Explorer")
    parser.add_argument("--years", nargs="+", default=["2025", "2026", "2027"], help="Years to scrape")
    parser.add_argument("--terms", nargs="+", default=["summer", "winter"], help="Terms to scrape")
    args = parser.parse_args()

    print(f"Starting scrape for years: {args.years} and terms: {args.terms}")
    
    terms_to_scrape = []
    for year in args.years:
        for term in args.terms:
            terms_to_scrape.append((year, term))

    scraper = CourseExplorerScraper()
    scraper.scrape_multiple_terms(terms_to_scrape)
    print("Scraping completed!")

if __name__ == "__main__":
    main()
