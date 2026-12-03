# Quran Encyclopedia (موسوعة القرآن الكريم)

**COM4381: Web Services Technologies — Project 1 (Consuming RESTful Web Service APIs)**

## Group members

| Name | Student ID |
|------|-----------|
|Amna Saqer |1230632|
|Ruba Katout |1220706|

## Description

A React single-page application (Arabic, RTL) that provides an interactive Quran encyclopedia by consuming external RESTful APIs.

The application uses the **AlQuran Cloud API** to retrieve Quranic text and related information, and the **Quran Foundation Quran Reflect API** to retrieve published reflections associated with Quranic verses.

### Features

| Feature | What it does | API / Data source |
|---------|--------------|-------------------|
| **Quran Browser** | Browse Quranic surahs and verses, read the Quranic text, listen to recitations, and select individual verses. | AlQuran Cloud API |
| **Word Search** | Search for a word and display the verses containing it, with highlighted results. | `GET /search/{word}/all/quran-simple` |
| **Dictionary** | Display the meanings and roots of selected Arabic words using a small manually prepared dictionary. | Local dictionary data |
| **Saved Ayahs — استوقفتني آية** | Save selected verses, add personal notes, and access saved verses later. The saved data is stored in the browser's `localStorage`. | AlQuran Cloud API + localStorage |
| **Tadabbur — تدبّر هذه الآية** | View published reflections associated with a selected verse. Users can also open the Tadabbur page directly to explore a verse that has an available reflection. | Quran Foundation Quran Reflect API |
| **Navigation** | Navigate between application pages and return to the previously selected surah and verse where applicable. | React state and browser history |

## APIs and Technologies

### 1. AlQuran Cloud API

- Documentation: [https://alquran.cloud/api](https://alquran.cloud/api)
- Base URL: `https://api.alquran.cloud/v1`
- No API key required.
- Requests are made using the JavaScript Fetch API.

Endpoints used include:

| Purpose | Endpoint |
|---------|----------|
| Get all surahs | `GET /surah` |
| Get a complete surah | `GET /surah/{number}/quran-uthmani` |
| Get a specific verse | `GET /ayah/{surah}:{ayah}/quran-uthmani` |
| Get verse with tafsir | `GET /ayah/{surah}:{ayah}/editions/quran-uthmani,ar.muyassar` |
| Search for a word | `GET /search/{word}/all/quran-simple` |

### 2. Quran Foundation — Quran Reflect API

- Used to retrieve publicly available reflections associated with Quranic verses.
- Authentication is handled through a Node.js backend using OAuth 2.0 Client Credentials.
- API credentials are stored in environment variables and are not exposed in the React frontend.
- The backend provides endpoints for retrieving reflections for a specific verse and retrieving available reflection posts.

## Technologies Used

- **Frontend:** React, JavaScript, HTML, CSS
- **Build Tool:** Vite
- **Backend:** Node.js, Express.js
- **API Communication:** Fetch API
- **Data Storage:** Browser localStorage
- **External APIs:** AlQuran Cloud API and Quran Foundation Quran Reflect API

## Notes and Limitations

- AlQuran Cloud does not provide Arabic word roots. Therefore, the dictionary contains a limited set of manually prepared entries.
- Word search is based on matching words in Quranic text; it does not perform root-based morphological search.
- Tadabbur content is retrieved from published Quran Reflect posts. Not every Quranic verse necessarily has an available published reflection.
- Quran Foundation API credentials must be configured in the backend environment file (`.env`).
- Saved verses and personal notes are stored locally in the browser and are not synchronized across devices.

## Project Structure

```text
project-main/
├── index.html
├── package.json
├── vite.config.js
├── .env
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── App.css
│   ├── data.js
│   ├── api/
│   │   ├── quranApi.js
│   │   └── tadabburApi.js
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── Footer.jsx
│   │   └── Icon.jsx
│   ├── features/
│   │   ├── dictionary/
│   │   ├── saved-ayahs/
│   │   ├── quran-browser/
│   │   └── tadabbur/
│   └── utils/
│       └── arabic.js
└── server/
    └── server.js
```

## How to Run

### Requirements

- Node.js 18 or later
- npm
- Internet connection

### 1. Install dependencies

From the project root directory:

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root directory and add your Quran Foundation API credentials:

```env
QURAN_CLIENT_ID=your_client_id
QURAN_CLIENT_SECRET=your_client_secret
```

Do not share or commit this file.

### 3. Start the backend server

Open a terminal in the project root and run:

```bash
node server/server.js
```

The backend runs at:

```text
http://localhost:3000
```

### 4. Start the frontend

Open another terminal in the project root and run:

```bash
npm run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173
```

Keep both the frontend and backend servers running while using the application.

### Production Build

To create a production build:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

## Testing the AlQuran Cloud API

The following requests can be tested using Postman:

| Request | Example |
|---------|---------|
| API root | `https://api.alquran.cloud/v1` |
| One verse | `https://api.alquran.cloud/v1/ayah/2:255/quran-uthmani` |
| Verse with tafsir | `https://api.alquran.cloud/v1/ayah/2:255/editions/quran-uthmani,ar.muyassar` |
| English translation | `https://api.alquran.cloud/v1/ayah/2:255/en.asad` |
| List of surahs | `https://api.alquran.cloud/v1/surah` |
| Complete surah | `https://api.alquran.cloud/v1/surah/112/quran-uthmani` |
| Search for a word | `https://api.alquran.cloud/v1/search/رحمة/all/quran-simple` |
