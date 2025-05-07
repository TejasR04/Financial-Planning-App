import requests
import re
import time
import platform
import os
import copy
from dotenv import load_dotenv
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from bs4 import BeautifulSoup
from pymongo import MongoClient
from datetime import datetime

load_dotenv('client/.env')

if platform.system() == "Windows":
    chromedriver_path = "./chromedriver.exe"
else:
    chromedriver_path = "./chromedriver"
    
def init_mongo():
    client = MongoClient("mongodb://localhost:27017/")
    db = client["test"]
    collection = db["federal_taxes"]
    return collection

def data_exists(collection, year):
    return collection.find_one({"year":year}) is not None

def scrape_single_filer_tax_brackets(chromedriver_path):
    options = Options()
    options.add_argument("--headless")
    service = Service(chromedriver_path)
    driver = webdriver.Chrome(service=service, options=options)

    # Navigate to IRS page
    url = os.getenv("IRS_INCOME_TAX_URL")
    driver.get(url)
    time.sleep(5)  
    soup = BeautifulSoup(driver.page_source, "html.parser")
    driver.quit()

    print("Page loaded successfully.")

    tax_brackets = []

    table = soup.find("table")
    if not table:
        print("No table found on the page.")
        return []

    rows = table.find_all("tr")[1:]  # skip header
    for row in rows:
        cells = row.find_all("td")
        if len(cells) == 3:
            rate_str = cells[0].get_text(strip=True).replace("%", "")
            min_str = cells[1].get_text(strip=True)
            max_str = cells[2].get_text(strip=True)

            try:
                rate = float(rate_str)
                min_income = extract_income(min_str)
                max_income = extract_income(max_str)

                bracket = {"rate": rate}
                if min_income is not None:
                    bracket["min_income"] = min_income
                if max_income is not None:
                    bracket["max_income"] = max_income

                tax_brackets.append(bracket)
            except ValueError:
                continue

    return tax_brackets

def scrape_married_filer_tax_brackets(chromedriver_path):
    """
    Scrapes the IRS 'Married filing jointly or qualifying surviving spouse' brackets
    by locating the heading and then parsing the very next <table> in the static HTML.
    """

    # 1. Spin up headless Chrome
    options = Options()
    options.add_argument("--headless")
    service = Service(chromedriver_path)
    driver = webdriver.Chrome(service=service, options=options)

    # 2. Load the page
    url = os.getenv(
        "IRS_INCOME_TAX_URL",
        "https://www.irs.gov/filing/federal-income-tax-rates-and-brackets"
    )
    driver.get(url)
    time.sleep(3)   # give the page a moment to load its HTML

    # 3. Grab the HTML and quit
    soup = BeautifulSoup(driver.page_source, "html.parser")
    driver.quit()

    # 4. Locate the heading
    heading = soup.find(
        lambda tag: tag.name in ("h2", "h3", "h4", "h5")
        and "Married filing jointly or qualifying surviving spouse" in tag.get_text()
    )
    if not heading:
        raise RuntimeError("Could not find the 'Married filing jointly' section")  # sanity check

    # 5. Grab the very next <table>
    table = heading.find_next("table")
    if not table:
        raise RuntimeError("No <table> found after the 'Married filing jointly' heading")

    # 6. Parse it exactly like your single‐filer code
    brackets = []
    for tr in table.find_all("tr")[1:]:    # skip header row
        tds = [td.get_text(strip=True).replace("%", "") for td in tr.find_all("td")]
        if len(tds) != 3:
            continue

        rate_str, low_str, high_str = tds
        try:
            rate = float(rate_str)
            min_income = extract_income(low_str)
            max_income = extract_income(high_str)
        except ValueError:
            continue

        entry = {"rate": rate}
        if min_income is not None:
            entry["min_income"] = min_income
        if max_income is not None:
            entry["max_income"] = max_income

        brackets.append(entry)

    return brackets

def scrape_income_tax():
    url = os.getenv("IRS_INCOME_TAX_URL")
    response = requests.get(url)
    soup = BeautifulSoup(response.text, "html.parser")
    brackets = []

    # Try every table on the page
    for table in soup.find_all("table"):
        headers = table.find_all("th")
        header_text = [h.get_text(strip=True).lower() for h in headers]

        # Check if it's likely to be the income tax bracket table
        if "rate" in header_text and "single" in header_text:
            rows = table.find_all("tr")
            for row in rows:
                cols = [col.get_text(strip=True) for col in row.find_all(["td", "th"])]
                if cols:
                    brackets.append(cols)
            break  # stop after the first matching table
    
    print(soup.prettify()[:3000])  # Preview the HTML you're actually scraping
    return brackets

def insert_data(year, collection, brackets, standard_deductions, capital_gains):
    tax_doc = {
        "year": year,
        "income_tax_rates": brackets,
        "standard_deductions": standard_deductions,
        "capital_gains": capital_gains,
    }

    existing = collection.find_one({"year": year})
    if existing:
        print(f"Document for year {year} already exists. Updating it...")
        collection.replace_one({"year": year}, tax_doc, upsert=True)
    else:
        collection.replace_one({"year": year}, tax_doc, upsert=True)
        print(f"Inserted new tax doc for year {year}")

def scrape_standard_deductions():
    url = os.getenv("IRS_PUBLICATIONS_URL")
    response = requests.get(url)
    soup = BeautifulSoup(response.text, "html.parser")

    standard_deductions = {}

    tables = soup.find_all("table")

    table = tables[60]
    # print(table.get_text())
    # print(table.prettify())

    for row in table.find_all("tr"):
        cells = row.find_all("td")
        if len(cells) != 2:
            continue  # skip rows that aren't data rows

        label = cells[0].get_text(strip=True).lower()
        amount_str = cells[1].get_text(strip=True).replace("$", "").replace(",", "")

        try:
            amount = int(amount_str)
        except ValueError:
            continue  # skip footnotes or malformed rows

        if "single" in label and "married filing separately" in label:
            standard_deductions["single"] = amount
            standard_deductions["married_filing_separately"] = amount
        elif "married filing jointly" in label or "qualifying surviving spouse" in label:
            standard_deductions["married_filing_jointly"] = amount
            standard_deductions["qualifying_surviving_spouse"] = amount
        elif "head of household" in label:
            standard_deductions["head_of_household"] = amount

    if not standard_deductions:
        print("No standard deductions extracted.")

    return standard_deductions

def scrape_capital_gains():
    url = os.getenv("IRS_TAX_TOPICS_URL")
    response = requests.get(url)
    soup = BeautifulSoup(response.text, "html.parser")
    text = soup.get_text(separator="\n")

    brackets = {
        "single": [],
        "married_filing_jointly": [],
    }

    # === Extract 0% thresholds ===
    zero_percent_pattern = r"\$([\d,]+) for single.*?\$([\d,]+) for married filing jointly"
    zero_match = re.search(zero_percent_pattern, text, re.IGNORECASE)
    if zero_match:
        brackets["single"].append({
            "rate": 0,
            "max_income": extract_income(zero_match.group(1))
        })
        brackets["married_filing_jointly"].append({
            "rate": 0,
            "max_income": extract_income(zero_match.group(2))
        })

    # === Extract 15% thresholds ===
    fifteen_percent_pattern = (
        r"more than \$([\d,]+) but less than or equal to \$([\d,]+) for single.*?"
        r"more than \$([\d,]+) but less than or equal to \$([\d,]+) for married filing jointly"
    )
    fifteen_match = re.search(fifteen_percent_pattern, text, re.IGNORECASE | re.DOTALL)
    if fifteen_match:
        brackets["single"].append({
            "rate": 15,
            "min_income": extract_income(fifteen_match.group(1)) + 1,
            "max_income": extract_income(fifteen_match.group(2))
        })
        brackets["married_filing_jointly"].append({
            "rate": 15,
            "min_income": extract_income(fifteen_match.group(3)) + 1,
            "max_income": extract_income(fifteen_match.group(4))
        })

    # === Add 20% catch-all brackets ===
    brackets["single"].append({
        "rate": 20,
        "min_income": brackets["single"][-1]["max_income"] + 1
    })
    brackets["married_filing_jointly"].append({
        "rate": 20,
        "min_income": brackets["married_filing_jointly"][-1]["max_income"] + 1
    })

    return brackets

def extract_income(value):
    return int(value.replace("$", "").replace(",", "").strip())

def adjust_for_inflation(value, inflation_rate, years=1):
    return int(round(value * ((1 + inflation_rate) ** years)))

def adjust_brackets_for_inflation(brackets, inflation_rate, years=1):
    new_brackets = []
    for bracket in brackets:
        new_bracket = bracket.copy()
        if "min_income" in new_bracket:
            new_bracket["min_income"] = adjust_for_inflation(new_bracket["min_income"], inflation_rate, years)
        if "max_income" in new_bracket:
            new_bracket["max_income"] = adjust_for_inflation(new_bracket["max_income"], inflation_rate, years)
        new_brackets.append(new_bracket)
    return new_brackets

def adjust_standard_deductions_for_inflation(deductions, inflation_rate, years=1):
    return {k: adjust_for_inflation(v, inflation_rate, years) for k, v in deductions.items()}

def adjust_capital_gains_for_inflation(cap_gains, inflation_rate, years=1):
    new_cap_gains = {}
    for status, brackets in cap_gains.items():
        new_cap_gains[status] = adjust_brackets_for_inflation(brackets, inflation_rate, years)
    return new_cap_gains

base_year = 2024
num_years = 100
# TO DO: adjust inflation rate to user input
inflation_rate = 0.03

collection = init_mongo()

brackets = {
    "single": scrape_single_filer_tax_brackets(chromedriver_path),
    "married_filing_jointly": scrape_married_filer_tax_brackets(chromedriver_path)
}
deductions = scrape_standard_deductions()
standard_deductions = { k: v for k, v in deductions.items() if k in ["single", "married_filing_jointly"]}
capital_gains_tax_rate = scrape_capital_gains()
insert_data(base_year, collection, brackets, standard_deductions, capital_gains_tax_rate)

for i in range(1, num_years + 1):
    year = base_year + i
    adj_brackets = { status: adjust_brackets_for_inflation(brackets[status], inflation_rate, i) for status in brackets}
    adj_deductions = adjust_standard_deductions_for_inflation(standard_deductions, inflation_rate, i)
    adj_cap_gains = adjust_capital_gains_for_inflation(capital_gains_tax_rate, inflation_rate, i)
    insert_data(year, collection, adj_brackets, adj_deductions, adj_cap_gains)

