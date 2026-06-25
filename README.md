# BigQuery Release Notes Explorer & Share

A premium, modern web application that fetches, parses, and displays Google Cloud BigQuery release notes. It breaks down daily release entries into granular, individual updates, allows live searching and category filtering, and provides a customizable, character-limit-aware share interface to post updates directly to X (formerly Twitter).

---

## Key Features

- **Granular Update Extraction**: Instead of displaying an entire day's worth of release notes as a single block, the backend parses the Atom feed's HTML content and splits it by `<h3>` headings. This isolates individual **Features**, **Announcements**, **Issues**, and **Deprecations** into distinct interactive cards.
- **Modern Responsive UI/UX**: Designed with a high-fidelity glassmorphic aesthetic using vanilla CSS. Supports a sleek, dark mode by default, and a clean light mode. Transitions are smooth, and subtle micro-animations occur on hover.
- **Dynamic Search & Filtering**: Offers instant, client-side search across dates, categories, and text content. Filter chips let you quickly isolate specific types of updates (e.g., only Features or only Issues).
- **Social Sharing Integration (X / Twitter)**: Selecting an update opens a custom modal showing a preview and an interactive text area. It features a character counter (0/280) that uses a custom algorithm matching Twitter's URL-shortening rules (which count any link as exactly 23 characters). A one-click button posts directly via Twitter Web Intent.
- **Smart Performance Caching**: Implements an in-memory caching mechanism in the Flask backend. It loads feeds instantly on initial request and only refetches from Google when the user clicks the "Refresh" button (which features a spinning loading indicator and skeleton screens).

---

## Project Structure

```text
agy-cli-projects/
├── app.py                   # Flask backend server (XML parser, caching, API routes)
├── requirements.txt         # Project dependencies
├── README.md                # Project documentation
├── templates/
│   └── index.html           # Main HTML structure, grid placeholders, and modal
└── static/
    ├── css/
    │   └── style.css        # Premium styles (variables, glassmorphic themes, animations)
    └── js/
        └── script.js        # Frontend state, event handling, search, and tweet composer
```

---

## Setup and Running Instructions

Follow these steps to run the application locally:

### 1. Prerequisite
Ensure you have **Python 3.8+** installed on your system.

### 2. Clone or Navigate to the Directory
Open your terminal or command prompt and navigate to the project directory:
```bash
cd C:\Users\32089\agy-cli-projects
```

### 3. Create a Virtual Environment (Recommended)
Create an isolated environment to manage dependencies:
```bash
python -m venv venv
```

### 4. Activate the Virtual Environment
- **On Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **On Windows (Command Prompt)**:
  ```cmd
  .\venv\Scripts\activate.bat
  ```
- **On macOS/Linux**:
  ```bash
  source venv/bin/activate
  ```

### 5. Install Dependencies
Install the required packages (Flask):
```bash
pip install -r requirements.txt
```

### 6. Run the Application
Start the Flask development server:
```bash
python app.py
```

### 7. Open in Your Browser
Once the server starts, open your web browser and navigate to:
```text
http://127.0.0.1:5000
```
