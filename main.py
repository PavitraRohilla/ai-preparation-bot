from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import os
from dotenv import load_dotenv
load_dotenv()

app = FastAPI(title="Interview Prep Bot API")

# Allow frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, replace with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "your-api-key-here")
ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"

QUESTIONS = {
    "Behavioral": [
        {"q": "Tell me about a time you handled a difficult team conflict.", "a": "Use STAR: describe a specific disagreement, your mediating actions, the resolution, and what you learned. Focus on listening and empathy."},
        {"q": "Describe a situation where you failed. What did you learn?", "a": "Be honest, own the mistake, highlight the lesson, and mention how you applied it afterward. Avoid blaming others."},
        {"q": "Give an example of when you went above and beyond your role.", "a": "Show initiative: pick a concrete story where your extra effort had measurable impact beyond your job description."},
        {"q": "Tell me about a time you had to work with someone very different from you.", "a": "Emphasize adaptability, empathy, and finding common ground. Show you value diverse perspectives."},
    ],
    "System Design": [
        {"q": "How would you design a URL shortener like bit.ly?", "a": "Cover: requirements, DB schema (id→url mapping), hashing strategy (base62), caching (Redis), load balancer, scaling reads vs writes."},
        {"q": "Design a notification system for a social media app.", "a": "Discuss: fan-out on write vs read, message queues (Kafka), push/pull delivery, deduplication, and retry logic."},
        {"q": "How would you scale a relational database to handle millions of requests?", "a": "Cover: read replicas, horizontal sharding, connection pooling, caching layer, query optimization, and eventual consistency trade-offs."},
        {"q": "Design a rate limiter for an API gateway.", "a": "Token bucket or sliding window algorithm, Redis for distributed state, per-user and global limits, 429 responses with Retry-After headers."},
    ],
    "Leadership": [
        {"q": "Tell me about a time you led without formal authority.", "a": "Show influence through expertise and trust. Describe how you aligned stakeholders, communicated a vision, and drove results without a title."},
        {"q": "How do you prioritize when everything feels urgent?", "a": "Mention frameworks (ICE, RICE, Eisenhower Matrix), stakeholder alignment, and being transparent about trade-offs."},
        {"q": "Describe how you've developed someone on your team.", "a": "Give specifics: their gap, your coaching approach, the outcome. Emphasize listening, autonomy, and consistent feedback."},
    ],
    "Problem Solving": [
        {"q": "Walk me through how you'd debug a production outage.", "a": "Triage fast, check monitors/logs, narrow scope, communicate status, fix with minimal blast radius, post-mortem after."},
        {"q": "How do you approach a problem you've never seen before?", "a": "Break it down, seek analogies, ask clarifying questions, timebox research, prototype fast, and validate assumptions early."},
        {"q": "Tell me about a time you had to make a decision with incomplete information.", "a": "Show structured thinking: what you knew, your assumptions, your risk tolerance, the decision made, and how you course-corrected."},
    ],
    "Culture Fit": [
        {"q": "What kind of work environment do you thrive in?", "a": "Be genuine. Mention things like collaboration, autonomy, feedback culture — and briefly tie it to the company's known values."},
        {"q": "Why do you want to work here specifically?", "a": "Research the company deeply. Name specific products, missions, or team traits. Avoid generic answers — show you chose them, not just any job."},
        {"q": "How do you handle feedback you disagree with?", "a": "Show openness: listen fully, ask clarifying questions, share your perspective respectfully, and ultimately align with the team decision."},
    ],
}


class FeedbackRequest(BaseModel):
    topic: str
    question: str
    user_answer: str


class QuestionsRequest(BaseModel):
    topic: str


@app.get("/")
def root():
    return {"message": "Interview Prep Bot API is running"}


@app.get("/topics")
def get_topics():
    """Return all available topics."""
    return {"topics": list(QUESTIONS.keys())}


@app.get("/questions/{topic}")
def get_questions(topic: str):
    """Return all questions for a given topic."""
    if topic not in QUESTIONS:
        raise HTTPException(status_code=404, detail=f"Topic '{topic}' not found")
    return {"topic": topic, "questions": QUESTIONS[topic]}


@app.post("/feedback")
async def get_feedback(req: FeedbackRequest):
    """
    Send the user's answer to Claude and return AI coaching feedback.
    """
    if req.topic not in QUESTIONS:
        raise HTTPException(status_code=400, detail="Invalid topic")

    if not req.user_answer.strip():
        raise HTTPException(status_code=400, detail="Answer cannot be empty")

    system_prompt = (
        "You are an expert career coach reviewing job interview answers. "
        "Give concise, actionable feedback in 3-4 sentences. "
        "Point out one specific strength and one concrete improvement. "
        "Be encouraging but honest. Do not use markdown formatting."
    )

    user_message = (
        f"Interview question: \"{req.question}\"\n\n"
        f"Candidate's answer: \"{req.user_answer}\"\n\n"
        "Please give brief, specific coaching feedback."
    )

    headers = {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
    }

    payload = {
        "model": "claude-sonnet-4-20250514",
        "max_tokens": 300,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_message}],
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        try:
            response = await client.post(ANTHROPIC_URL, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            feedback_text = data["content"][0]["text"]
            return {"feedback": feedback_text}
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=502, detail=f"Anthropic API error: {e.response.text}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))
