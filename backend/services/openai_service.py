from openai import OpenAI
import json
from typing import List, Dict
from models import Resume, Experience
import heapq

def get_client(api_key: str):
    return OpenAI(api_key=api_key)

def rewrite_bullet(bullet: str, api_key: str) -> str:
    client = get_client(api_key)
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are an expert resume writer. Rewrite the following bullet point to be ATS-friendly, use strong action verbs, add measurable impact if possible, remove formatting/pronouns, and keep it under 22 words. Return ONLY the rewritten bullet."},
                {"role": "user", "content": bullet}
            ],
            temperature=0.7,
            max_tokens=60
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"Error rewriting bullet: {e}")
        return bullet

def optimize_resume(resume_data: dict, api_key: str) -> dict:
    """
    Orchestrates the optimization:
    1. Rewrite bullets
    2. Compress if needed
    """
    # 1. Rewrite bullets
    if 'experience' in resume_data:
        for exp in resume_data['experience']:
            if 'highlights' in exp:
                exp['highlights'] = [rewrite_bullet(b, api_key) for b in exp['highlights']]
    
    # 2. Compress (Simple logic as requested)
    # - Limit max 4 bullets per job
    if 'experience' in resume_data:
        for exp in resume_data['experience']:
            if 'highlights' in exp and len(exp['highlights']) > 4:
                # Keep top 4 longest bullets (assuming length = detail/impact)
                # "Remove weakest bullets (rank by length)" -> Interpret as keeping longest
                exp['highlights'].sort(key=len, reverse=True)
                exp['highlights'] = exp['highlights'][:4]

    return resume_data
