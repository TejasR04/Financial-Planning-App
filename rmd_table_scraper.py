import requests
from bs4 import BeautifulSoup
from pymongo import MongoClient
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv('client/.env')

def get_current_year():
    return datetime.now().year

def init_mongo():
    client = MongoClient("mongodb://localhost:27017/")
    db = client["test"]
    collection = db["rmd_tables"]
    return collection

def data_exists(collection, year):
    return collection.find_one({"year": year}) is not None

def scrape_uniform_lifetime_table():
    # using the link to the table directly
    url = os.getenv("IRS_RMD_TABLE_URL")
    response = requests.get(url)
    soup = BeautifulSoup(response.text, "html.parser")

    table = None
    for tag in soup.find_all(['caption', 'h2', 'h3', 'h4', 'p']):
        if tag.get_text(strip=True).lower().startswith("appendix b. uniform lifetime table"):
            next_table = tag.find_next("table")
            if next_table:
                table = next_table
                break
    if not table:
        raise Exception("Uniform Lifetime Table (Table III) not found on IRS page.")

    rmd_table = []
    rows = table.find_all("tr")[1:]
    for row in rows:
        cells = row.find_all("td")
        if len(cells) == 4:
            try:
                age1 = int(cells[0].get_text(strip=True))
                dist1 = float(cells[1].get_text(strip=True))
                rmd_table.append({"age": age1, "distribution_period": dist1})
            except Exception:
                pass
            try:
                age2 = int(cells[2].get_text(strip=True))
                dist2 = float(cells[3].get_text(strip=True))
                rmd_table.append({"age": age2, "distribution_period": dist2})
            except Exception:
                pass
        elif len(cells) == 2:
            try:
                age = int(cells[0].get_text(strip=True))
                dist = float(cells[1].get_text(strip=True))
                rmd_table.append({"age": age, "distribution_period": dist})
            except Exception:
                pass
    return rmd_table

def insert_rmd_table(year, collection, rmd_table):
    doc = {
        "year": year,
        "rmd_table": rmd_table
    }
    collection.insert_one(doc)
    print(f"Inserted new RMD table for year {year}")

def main():
    year = get_current_year()
    collection = init_mongo()
    if data_exists(collection, year):
        print(f"RMD table for {year} already exists in the database.")
        return
    print(f"Scraping Uniform Lifetime Table (Table III) for year {year}...")
    rmd_table = scrape_uniform_lifetime_table()
    rmd_table = sorted(rmd_table, key=lambda x: x["age"])
    insert_rmd_table(year, collection, rmd_table)
    print("Done.")

if __name__ == "__main__":
    main()