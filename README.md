# Satisfeed - Data Collection & Dashboard

## Description  
In Spring 2025, Team Satisfeed partnered with the nonprofit Satisfeed, which provides hunger relief for families in and around Gwinnett County through food co-ops and weekend programs. Their mission is to fight food insecurity, reduce waste, and connect communities. The team created a data-driven dashboard using Google Colab and Power BI to visualize client demographics and service usage, giving the organization insights for program planning and resource allocation.

### Updates Fall 2025
This semester’s work expands the original dashboard by integrating a new dashboard section with an interactive map. The goal is to help Satisfeed identify trends in food insecurity around Georgia's schools / libraries in relation to food distribution geographical data to improve distribution planning.

### Updates Fall 2026
This semester work expends the orginal dashboard by creating a new section for pantries around Gerogia. Another way the dashboard was expanded by adding and reducing information for schools, libary, and pantry. Satisfeed implement an admin and user allowance access so regular do not change the firebase data unless they are admin.

## Project Documentation:
[Project Demo](https://app.powerbi.com/view?r=eyJrIjoiMGViYzE1YzktZmEzNi00OTJhLThhNWQtZDRkMjczOTZlNzAxIiwidCI6ImNmOTU1MmRiLTY2MGEtNGE5MS05YmQ2LTY1YzIzMDBmOWNiMSIsImMiOjF9)\
[Project Website](https://satisfeeddashboardproject.carrd.co)\
[Project Poster](archive/docs-Spr2025/ITEC%204230%20Project%20Poster%20-%20Satisfeed.pdf)\
[Final Report](https://github.com/user-attachments/files/20028096/Final_Report-_Team_Satisfeed.docx)

### Updates Fall 2025
[Project Demo Vlog](https://youtu.be/BCJqnT96kgE)\
[Project Poster](archive/docs-Fall2025/Satisfeed-flyer.pdf)\
[Final Report](archive/docs-Fall2025/Satisfeed%20Dashboard%20Final%20Report.pdf)

### Updates Fall 2026
[Project Demo Vlog](https://youtu.be/d2-rGP5RyPs)\
[Project Poster](docs-Fall2026/SatisfeedFlyer.pdf)\
[Final Report](docs-Fall2026/FinalReport-SoftwareDev2.pdf)

## Technologies
- Next.js
- Firebase
- Python

### Updates Fall 2025
- MapLibre GL JS - https://maplibre.org/maplibre-gl-js/docs/  

### Updates Fall 2026
- TypeDoc - https://typedoc.org/

## Working Features
- Dashboard Login
- Select Dashboard Data Version
- Data visualization by:
   - Race
   - Income
   - Education
   - Employment Status
   - Food Distribution by County
   - Food Distribution by ZIP Code
   - Total Families Reached
   - Total People Helped
- Upload Raw Data
- Manage Data Versions

### Working Features Developed Fall 2025
- Dashboard Insights Tab  
New section of the Satisfeed dashboard focused on interactive layered maps enabling Satisfeed to view food distribution around GA, statistical information, and locations of schools / libraries.

- School Data Integration  
Interactive map overlay showing Georgia schools, allowing Satisfeed to view distribution geographically in relation to schools.
Involved integrating scripts to parse school data from public APIs and saving data to firebase. This allowed users to access said data when interacting with the maps in Dashboard Insights' Schools tab.

- Food Distribution Data Integration  
Dashboard now highlights total families served allowing deeper insight into which communities need the most assistance. 
Involved integrating a backend endpoint to safely parse CSV file of dirstibution data, and save (approximate) address coordinates with LocationIQ api as a persistant file. This allowed users to safely view distribution data on the map.

- Library Data Integration  
Interactive map overlay showing Georgia Libraries, allowing Satisfeed to view distribution geographically in relation to libraries.
Involved integrating scripts to parse library data from public APIs and saving data to firebase. This allowed users to access said data when interacting with the maps in Dashboard Insights' Libraries tab.

- County / ZIP Statistics  
Dashboard integrates relevant statisitcs per county / ZIP code selected while also showcasing location on maps.
Involved working with exisiting GEOJson data which allows users to select needed County / ZIP to be presented with relevant information.


### Working Features Developed Fall 2026
- Dashboard Pantry Tab
New section of the dashboard insights page that display all of the pantry across georgia.

- Pantry Data Integration
Internative map overlay showing Georgia pantries, allowing Satisfeed to view distribution geographic in relation to libaries.
Involved integrating scripts to parse pantry data from public apis and saving data to firebase.

- Povery Data Integration
Inveractive map overlay showing schools, now allow to see the poverty rate around the area of a school. Involved integrating scripts to parse Poverty data from public APIs and saving data to firebase. This allowed users to access said data when interacting with the maps in Dashboard Insights' Schools tab.

- Free Lunch Data Integration
Inveractive map overlay showing schools, now allow to see the free lunch eligablity rate around the area of a school. Involved integrating scripts to parse free lunch data from public APIs and saving data to firebase. This allowed users to access said data when interacting with the maps in Dashboard Insights' Schools tab.


---

## Run locally

1. Clone this repository and open a terminal at its root.
2. Run `npm ci`.
3. Put the Firebase configuration and any required `NEXT_PUBLIC_MAPTILER_KEY` and `LOCATIONIQ_KEY` values in a root `.env` file. Keep local credentials out of Git.
4. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000).

For admin access, create an account, verify your email, and ask a superadmin to grant access.

- [Docker setup](docker/README.md)
- [Tests](test/README.md)
- [Manage Admins and server credentials](src/app/manage-admins/README.md)

## Public map data

Schools, libraries, and pantries load from JSON files to avoid
reading their Firestore collections whenever someone uses the map.

After changing location data in Firestore, run this from the repository root:

```bash
npx tsx scripts/export-public-data.ts
```

The script requires the approved `serviceaccountkey.json`.
It reads Firestore once per export and updates the three JSON files
in public/data: libraries, pantries, and schools. Review and commit the updated files.

Visitors do not need credentials. Refresh the page to load updated data.

## Import Georgia food pantries

The pantry importer follows the same workflow as the school and library
importers: it downloads every Georgia `food_pantry` page from FeedAM's bulk
API, transforms each row into the shape used by the pantry dashboard, and
upserts it into the Firestore `pantries` collection.

1. Put the Firebase Admin service-account JSON at
   `serviceaccountkey.json` (the file is gitignored).
2. From the repository root, run:

```bash
npm run fetch:pantries
```

Firestore document IDs use the stable form `feedam_<resource id>`, so reruns
update records instead of duplicating them. The import preserves FeedAM's
upstream source and last-verification date. Data attribution: Data from Feed
America, [feedam.org](https://feedam.org), EIN 92-1761881 (CC BY 4.0).

## Import NCES school lunch statistics

Export a school-level ELSi CSV or ZIP containing the 12-digit NCES school ID,
free-lunch eligible students, reduced-price eligible students, and the combined
free/reduced count. First run the importer without `--commit` to verify the
source rows and Firestore ID matches:

```bash
npm run import:school-lunch -- ELSIexport.csv
```

After reviewing the summary, apply the supplemental fields:

```bash
npm run import:school-lunch -- ELSIexport.csv --commit
```

The importer updates only `lunchStats.*` on existing documents in the
`schools` collection. It does not write `enrollment`, create incomplete school
documents, or replace the rest of a school document. Rows containing NCES
missing/data-quality symbols or non-reconciling totals are skipped.

## Spring 2025 Team
Caleb Cedeno - Project Manager & Visualizations 
Elizabeth Doss - Data analyzer & Client Liason 
Damaris Montecinos - Data modeler, Project Documenter

## Fall 2025 Team
Sam Keller - Code Architecture / Lead programmer, UI/UX designer, Client liaison <br>
Dylan Long - Testing lead / Team manager 🦉  
Ewura Ama Awere - Data Modeler, Documentation Lead 

## Fall 2026 Team - Frenzy Farmers
Clark Newell - Project Manager, Testing Lead
<br>
Carlos Matos - UI/UX designer, Documentation Lead
<br>
Hugo Padilla - Lead Programmer, Client Liaison 
<br>
<br>
<img width="480" height="360" alt="Satisfeed" src="https://github.com/user-attachments/assets/883e7014-a84b-45a9-8f1f-369d0b5b6eec" />



## Outreach Activities
1. Poster was presented at Georgia Gwinnett College's Student Talent and Research Showcase (STARS) 4/17/2025
2. Dashboard demo was given at Georgia Gwinnett College's CREATE Symposium 4/24/2025
3. Expanded Dashboard demo was given at Georgia Gwinnett College's CREATE Symposium 11/21/2025
4. Expaned Dashboard demo was given at Georgia Gwinnett College's CREATE Symposium 11/13/2026

---

## Technologies and Usage

Data was analyzed and visualized using Google Collab, a cloud version of the Python-based Jupyter Notebook. Project management was conducted using Jira. Dashboard
layout was created in Power BI for later implementation in Javascript by Thanh Tran. The final project will include a database and password-protected site where the 
dashboard can be viewed by Satisfeed employees.

## Spring 2025 Project Progress
Disclaimer: The notebook, dataset, and PBIX file cannot be displayed, as they contain personal information of Satisfeed customers including full names, addresses, and phone numbers. Therefore, all displayed metrics and stats are a high-level overview of the analysis without specific data points displayed.

### Analysis Methods
PCA and linear regression were attempted on the data set, but failed due to a lack of numerical data and numerous gaps in client reporting. As a result, most of the 
statistics are simple descriptive ones.

One of the key findings related to a possible motivation for clients using Satisfeed. Of clients who answered demographic questions, 30% reported being unemployed or 
employed only part time. Additionally, the most common income bracket for Satisfeed clients was in the 0-25k range. This suggests that many clients come to Satisfeed 
because they are experiencing financial difficulties.

![image](https://github.com/user-attachments/assets/e4c9e069-d946-4a56-89da-ae47d1f9da80)

![image](https://github.com/user-attachments/assets/08eda490-98dd-49db-bcc2-87bc438ee648)

Another key finding was the background of Satisfeed clients. Of clients who answered, almost 80% were Hispanic or Latino. This may indicate a need for Satisfeed to 
develop bilingual programming, in order to reach those among their client base more confident in Spanish than English.

![image](https://github.com/user-attachments/assets/91d3c0d2-ee81-4221-aaa0-cd337eb5fbde)


### Remaining Scope
It would be optimal to pull data to the dashboard straight from Satisfeeds database, for which plug-in compatibility with PowerBI would have to be researched. The 
client would also like the "lbs of food served" card to be real time where they can live update the data. As of now the card pulls static data from a hypothetical table 
and is used as a placeholder.

---

## License
This project is licensed under the [MIT License](LICENSE).  
© 2026 Georgia Gwinnett College
