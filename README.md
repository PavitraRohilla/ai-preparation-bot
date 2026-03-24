# AI Interview Prep Bot

A full-stack AI-powered job interview preparation app.
- **Backend**: Python + FastAPI
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **AI**: Claude (Anthropic API) for coaching feedback

---

## Project Structure

```
interview-prep/
├── backend/
│   ├── main.py            # FastAPI app
│   └── requirements.txt   # Python dependencies
└── frontend/
    ├── index.html         # App markup
    ├── style.css          # Styles
    └── app.js             # Client-side logic
```

---

## Backend Setup

### 1. Install dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Set your Anthropic API key
Either export it as an environment variable:
```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Or create a `.env` file in the `backend/` folder:
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

Then update `main.py` to load it with python-dotenv:
```python
from dotenv import load_dotenv
load_dotenv()
```

### 3. Run the server
```bash
uvicorn main:app --reload --port 8000
```

API will be available at: `http://localhost:8000`
Interactive docs at: `http://localhost:8000/docs`

---

## Frontend Setup

No build step needed — it's plain HTML/CSS/JS.

### Option A: Open directly
Just open `frontend/index.html` in your browser.

### Option B: Serve with Python
```bash
cd frontend
python -m http.server 5500
```
Then open `http://localhost:5500`

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/topics` | List all available topics |
| GET | `/questions/{topic}` | Get questions for a topic |
| POST | `/feedback` | Get AI coaching feedback |

### POST /feedback — Request body
```json
{
  "topic": "Behavioral",
  "question": "Tell me about a time you failed.",
  "user_answer": "Once I missed a deadline because..."
}
```

### POST /feedback — Response
```json
{
  "feedback": "Your answer shows good self-awareness by acknowledging the failure directly..."
}
```

---

## Customizing Questions

Edit the `QUESTIONS` dictionary in `backend/main.py` to add your own topics and questions:

```python
QUESTIONS = {
  "Your Topic": [
    {"q": "Your question here?", "a": "Key points to mention..."},
  ]
}
```

---

## Deploying to Production

- **Backend**: Deploy to Railway, Render, or any VPS. Set `ANTHROPIC_API_KEY` as an environment variable.
- **Frontend**: Deploy to Vercel, Netlify, or GitHub Pages. Update `API_BASE` in `app.js` to your deployed backend URL.
- **CORS**: In `main.py`, replace `allow_origins=["*"]` with your frontend's exact URL.
