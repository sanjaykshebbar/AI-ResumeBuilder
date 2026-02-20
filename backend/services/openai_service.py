from openai import OpenAI

def get_client(api_key: str):
    return OpenAI(api_key=api_key)

def rewrite_bullet(bullet: str, api_key: str) -> str:
    """Rewrite a single bullet point to be ATS-friendly."""
    client = get_client(api_key)
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert resume writer. Rewrite the following bullet point to be "
                        "ATS-friendly: use a strong action verb, quantify impact where possible, "
                        "remove pronouns and filler words. Keep it under 22 words. "
                        "Return ONLY the rewritten bullet with no leading dash or asterisk."
                    )
                },
                {"role": "user", "content": bullet}
            ],
            temperature=0.7,
            max_tokens=60
        )
        return response.choices[0].message.content.strip().lstrip("-• ").strip()
    except Exception as e:
        print(f"Error rewriting bullet: {e}")
        return bullet  # Return original on failure


def optimize_resume(resume_data: dict, api_key: str) -> dict:
    """
    Rewrites all experience and project bullets using AI.
    No bullet count limit is enforced — all bullets are preserved and rewritten.
    """
    # Rewrite experience bullets (ALL bullets, no cap)
    for exp in resume_data.get("experience", []):
        if exp.get("highlights"):
            exp["highlights"] = [
                rewrite_bullet(b, api_key)
                for b in exp["highlights"]
                if b.strip()
            ]

    # Also rewrite project highlights
    for proj in resume_data.get("projects", []):
        if proj.get("highlights"):
            proj["highlights"] = [
                rewrite_bullet(b, api_key)
                for b in proj["highlights"]
                if b.strip()
            ]

    return resume_data
