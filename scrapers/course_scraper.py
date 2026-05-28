"""
Course Explorer Scraper
Scrapes course data from the UIUC Course Explorer XML API.

Anti-ban protections:
- Rotating User-Agent strings from a pool of real browsers
- Realistic browser headers (Accept, Accept-Language, Referer)
- Increased delays between requests (1.5-4.0s default)
- Exponential backoff on errors (doubles wait time on failure)
- 429/503 detection with automatic extended cooldown
- Longer pause between subjects to mimic human behavior
"""
import requests
import xml.etree.ElementTree as ET
import json
import time
import random
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.database import Database

BASE_URL = "https://courses.illinois.edu/cisapp/explorer/schedule"

# Pool of real, modern User-Agent strings to rotate through
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
]


class CourseExplorerScraper:
    def __init__(self, year="2026", term="fall"):
        self.year = year
        self.term = term
        self.session = requests.Session()
        self._rotate_user_agent()
        self.session.headers.update({
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Referer": "https://courses.illinois.edu/",
        })
        self._request_count = 0
        self._consecutive_errors = 0

    def _rotate_user_agent(self):
        """Randomly pick a new User-Agent from the pool."""
        ua = random.choice(USER_AGENTS)
        self.session.headers["User-Agent"] = ua

    def _smart_delay(self, base_min=1.5, base_max=4.0):
        """
        Adaptive delay between requests.
        Increases delay after consecutive errors to back off gracefully.
        Adds periodic longer pauses to mimic human browsing patterns.
        """
        # Every 25-40 requests, take a longer "reading" break
        self._request_count += 1
        if self._request_count % random.randint(25, 40) == 0:
            pause = random.uniform(8, 15)
            print(f"    [Pausing {pause:.1f}s to pace requests...]")
            time.sleep(pause)
            self._rotate_user_agent()  # Switch UA periodically
            return

        # Scale delay up if we've had recent errors
        error_multiplier = min(2 ** self._consecutive_errors, 8)
        delay = random.uniform(base_min, base_max) * error_multiplier
        time.sleep(delay)

    def get_available_years(self):
        """Get all available years from the API."""
        url = f"{BASE_URL}.xml"
        print(f"Fetching available years from {url}")
        root = self._fetch_xml(url)

        years = []
        for year in root.findall(".//calendarYear"):
            years.append(year.get("id"))

        print(f"Found {len(years)} years: {years[0]} to {years[-1]}")
        return years

    def get_available_terms(self, year):
        """Get all available terms for a given year."""
        url = f"{BASE_URL}/{year}.xml"
        root = self._fetch_xml(url)

        terms = []
        for term in root.findall(".//term"):
            terms.append({
                "id": term.get("id"),
                "name": term.text.strip() if term.text else None,
                "href": term.get("href")
            })

        return terms

    def _fetch_xml(self, url, max_retries=3):
        """
        Fetch and parse XML from URL with retry and backoff.
        Handles 429 (rate limited) and 503 (service unavailable) gracefully.
        """
        for attempt in range(max_retries):
            try:
                response = self.session.get(url, timeout=30)

                # Handle rate limiting
                if response.status_code == 429:
                    retry_after = int(response.headers.get("Retry-After", 60))
                    wait_time = retry_after + random.uniform(5, 15)
                    print(f"    ⚠ Rate limited (429). Waiting {wait_time:.0f}s...")
                    time.sleep(wait_time)
                    self._rotate_user_agent()
                    self._consecutive_errors += 1
                    continue

                # Handle server overload
                if response.status_code == 503:
                    wait_time = (2 ** attempt) * 10 + random.uniform(5, 15)
                    print(f"    ⚠ Server unavailable (503). Waiting {wait_time:.0f}s...")
                    time.sleep(wait_time)
                    self._consecutive_errors += 1
                    continue

                response.raise_for_status()
                self._consecutive_errors = 0  # Reset on success
                return ET.fromstring(response.content)

            except requests.RequestException as e:
                self._consecutive_errors += 1
                if attempt < max_retries - 1:
                    wait_time = (2 ** attempt) * 3 + random.uniform(2, 5)
                    print(f"    Request failed ({e}), retrying in {wait_time:.1f}s...")
                    time.sleep(wait_time)
                    self._rotate_user_agent()
                else:
                    raise

    def _get_text(self, element, tag):
        """Safely get text from an XML element."""
        el = element.find(tag)
        return el.text.strip() if el is not None and el.text else None

    def get_subjects(self):
        """Get all subject codes for the term."""
        url = f"{BASE_URL}/{self.year}/{self.term}.xml"
        print(f"Fetching subjects from {url}")
        root = self._fetch_xml(url)

        subjects = []
        for subject in root.findall(".//subject"):
            subjects.append({
                "code": subject.get("id"),
                "name": subject.text.strip() if subject.text else None,
                "href": subject.get("href")
            })

        print(f"Found {len(subjects)} subjects")
        return subjects

    def get_courses_for_subject(self, subject_code):
        """Get all course numbers for a subject."""
        url = f"{BASE_URL}/{self.year}/{self.term}/{subject_code}.xml"
        root = self._fetch_xml(url)

        subject_info = {
            "code": subject_code,
            "name": self._get_text(root, "label"),
            "collegeCode": self._get_text(root, "collegeCode"),
            "departmentCode": self._get_text(root, "departmentCode"),
            "departmentHead": self._get_text(root, "contactName"),
            "address": self._get_text(root, "addressLine1"),
            "phone": self._get_text(root, "contactPhone"),
            "website": self._get_text(root, "webSiteURL"),
            "courses": []
        }

        for course in root.findall(".//course"):
            subject_info["courses"].append({
                "number": course.get("id"),
                "name": course.text.strip() if course.text else None,
                "href": course.get("href")
            })

        return subject_info

    def get_course_detail(self, subject_code, course_number):
        """Get detailed information for a specific course."""
        url = f"{BASE_URL}/{self.year}/{self.term}/{subject_code}/{course_number}.xml?mode=detail"
        root = self._fetch_xml(url)

        course_info = {
            "subject": subject_code,
            "number": course_number,
            "title": self._get_text(root, "label"),
            "description": self._get_text(root, "description"),
            "creditHours": self._get_text(root, "creditHours"),
            "degreeAttributes": self._get_text(root, "sectionDegreeAttributes"),
            "genEdCategories": [],
            "sections": []
        }

        # Parse general education categories
        for category in root.findall(".//genEdCategories/category"):
            cat_info = {
                "id": category.get("id"),
                "description": self._get_text(category, "description"),
                "attributes": []
            }
            for attr in category.findall(".//genEdAttribute"):
                cat_info["attributes"].append({
                    "code": attr.get("code"),
                    "description": attr.text.strip() if attr.text else None
                })
            course_info["genEdCategories"].append(cat_info)

        # Parse sections
        for section in root.findall(".//detailedSections/detailedSection"):
            section_info = {
                "crn": section.get("id"),
                "sectionNumber": self._get_text(section, "sectionNumber"),
                "statusCode": self._get_text(section, "statusCode"),
                "partOfTerm": self._get_text(section, "partOfTerm"),
                "enrollmentStatus": self._get_text(section, "enrollmentStatus"),
                "startDate": self._get_text(section, "startDate"),
                "endDate": self._get_text(section, "endDate"),
                "sectionText": self._get_text(section, "sectionText"),
                "meetings": []
            }

            # Parse meetings
            for meeting in section.findall(".//meeting"):
                type_el = meeting.find("type")
                meeting_info = {
                    "type": type_el.text.strip() if type_el is not None and type_el.text else None,
                    "typeCode": type_el.get("code") if type_el is not None else None,
                    "start": self._get_text(meeting, "start"),
                    "end": self._get_text(meeting, "end"),
                    "daysOfWeek": self._get_text(meeting, "daysOfTheWeek"),
                    "buildingName": self._get_text(meeting, "buildingName"),
                    "roomNumber": self._get_text(meeting, "roomNumber"),
                    "instructors": []
                }

                # Parse instructors
                for instructor in meeting.findall(".//instructor"):
                    meeting_info["instructors"].append({
                        "firstName": instructor.get("firstName"),
                        "lastName": instructor.get("lastName")
                    })

                section_info["meetings"].append(meeting_info)

            course_info["sections"].append(section_info)

        return course_info

    def scrape_all(self, output_file="course_data.json", delay_range=(1.5, 4.0), import_to_db=True):
        """Scrape all courses and save to JSON file."""
        all_data = {
            "year": self.year,
            "term": self.term,
            "subjects": []
        }

        subjects = self.get_subjects()

        for i, subject in enumerate(subjects):
            subject_code = subject["code"]
            print(f"[{i+1}/{len(subjects)}] Scraping {subject_code} - {subject['name']}")

            try:
                subject_data = self.get_courses_for_subject(subject_code)
                self._smart_delay(*delay_range)

                for j, course in enumerate(subject_data["courses"]):
                    course_number = course["number"]
                    try:
                        course_detail = self.get_course_detail(subject_code, course_number)
                        subject_data["courses"][j] = course_detail
                        print(f"    [{j+1}/{len(subject_data['courses'])}] {subject_code} {course_number}")
                    except Exception as e:
                        print(f"    Error fetching {subject_code} {course_number}: {e}")
                        subject_data["courses"][j]["error"] = str(e)

                    self._smart_delay(*delay_range)

                all_data["subjects"].append(subject_data)

                # Longer pause between subjects to look more human
                between_subject_pause = random.uniform(3, 7)
                time.sleep(between_subject_pause)

            except Exception as e:
                print(f"Error fetching subject {subject_code}: {e}")
                all_data["subjects"].append({
                    "code": subject_code,
                    "name": subject["name"],
                    "error": str(e)
                })

            # Save progress periodically
            if (i + 1) % 10 == 0:
                self._save_json(all_data, output_file)
                print(f"Progress saved ({i+1}/{len(subjects)} subjects)")

        self._save_json(all_data, output_file)
        print(f"Scraping complete! Data saved to {output_file}")

        if import_to_db:
            print("Importing into database...")
            db = Database()
            db.import_course_data_direct(all_data)
            print("Course data imported into database")

        return all_data

    def scrape_subject(self, subject_code, output_file=None, import_to_db=True):
        """Scrape a single subject with all its courses."""
        print(f"Scraping subject: {subject_code}")

        subject_data = self.get_courses_for_subject(subject_code)

        for j, course in enumerate(subject_data["courses"]):
            course_number = course["number"]
            try:
                course_detail = self.get_course_detail(subject_code, course_number)
                subject_data["courses"][j] = course_detail
                print(f"  [{j+1}/{len(subject_data['courses'])}] {subject_code} {course_number} - {course_detail['title']}")
            except Exception as e:
                print(f"  Error fetching {subject_code} {course_number}: {e}")
                subject_data["courses"][j]["error"] = str(e)

            self._smart_delay(1.5, 3.5)

        wrapped_data = {
            "year": self.year,
            "term": self.term,
            "subjects": [subject_data]
        }

        if output_file:
            self._save_json(wrapped_data, output_file)
            print(f"Data saved to {output_file}")

        if import_to_db:
            print("Importing into database...")
            db = Database()
            db.import_course_data_direct(wrapped_data)
            print("Course data imported into database")

        return subject_data

    def _save_json(self, data, filename):
        """Save data to JSON file."""
        if os.path.isabs(filename):
            output_path = filename
        else:
            output_path = os.path.join(os.path.dirname(__file__), "..", "data", filename)
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w") as f:
            json.dump(data, f, indent=2)

    def scrape_term(self, year, term, output_file=None, delay_range=(1.5, 4.0), import_to_db=True):
        """Scrape all courses for a specific year/term."""
        self.year = year
        self.term = term
        return self.scrape_all(
            output_file=output_file or f"course_data_{year}_{term}.json",
            delay_range=delay_range,
            import_to_db=import_to_db
        )

    def scrape_multiple_terms(self, year_terms, output_dir="course_data", delay_range=(1.5, 4.0), import_to_db=True):
        """
        Scrape multiple year/term combinations.

        Args:
            year_terms: List of (year, term) tuples, or "all" for all available
            output_dir: Directory to save output files
            import_to_db: Whether to import into database
        """
        output_path = os.path.join(os.path.dirname(__file__), "..", "data", output_dir)
        os.makedirs(output_path, exist_ok=True)

        if year_terms == "all":
            years = self.get_available_years()
            year_terms = []
            for year in years:
                terms = self.get_available_terms(year)
                for term in terms:
                    term_name = term["href"].split("/")[-1].replace(".xml", "")
                    year_terms.append((year, term_name))
            print(f"Will scrape {len(year_terms)} year/term combinations")

        all_results = []
        for i, (year, term) in enumerate(year_terms):
            print(f"\n{'='*60}")
            print(f"[{i+1}/{len(year_terms)}] Scraping {year} {term}")
            print(f"{'='*60}")

            self.year = year
            self.term = term
            output_file = os.path.join(output_path, f"course_data_{year}_{term}.json")

            try:
                data = self.scrape_all(output_file=output_file, delay_range=delay_range, import_to_db=import_to_db)
                all_results.append({
                    "year": year,
                    "term": term,
                    "file": output_file,
                    "subjects": len(data["subjects"]),
                    "status": "success"
                })
            except Exception as e:
                print(f"Error scraping {year} {term}: {e}")
                all_results.append({
                    "year": year,
                    "term": term,
                    "status": "error",
                    "error": str(e)
                })

            # Long pause between terms to be extra safe
            if i < len(year_terms) - 1:
                between_term_pause = random.uniform(15, 30)
                print(f"\n[Pausing {between_term_pause:.0f}s between terms...]")
                time.sleep(between_term_pause)

        summary_file = os.path.join(output_path, "scrape_summary.json")
        with open(summary_file, "w") as f:
            json.dump(all_results, f, indent=2)
        print(f"\nSummary saved to {summary_file}")

        return all_results


if __name__ == "__main__":
    scraper = CourseExplorerScraper(year="2026", term="fall")

    # Example: Scrape a single subject
    # scraper.scrape_subject("CS")

    # Example: Scrape specific terms
    # scraper.scrape_multiple_terms([("2024", "fall"), ("2025", "spring")])

    # Default: scrape current term
    scraper.scrape_all()
