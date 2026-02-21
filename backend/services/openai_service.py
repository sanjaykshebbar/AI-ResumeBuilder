from openai import OpenAI
from concurrent.futures import ThreadPoolExecutor, as_completed

def get_client(api_key: str):
    return OpenAI(api_key=api_key)

def rewrite_bullet(bullet: str, api_key: str) -> str:
    """Rewrite a single bullet point to be ATS-friendly."""
    if not bullet.strip():
        return bullet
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
        print(f"[openai] Error rewriting bullet: {e}")
        return bullet  # Return original on failure


def optimize_resume(resume_data: dict, api_key: str) -> dict:
    """
    Rewrites ALL experience and project bullets concurrently using OpenAI.
    No bullet count limit enforced. Up to 10 parallel API calls.
    """
    # Build a flat task list: (section_key, item_index, bullet_index, bullet_text)
    tasks = []
    for i, exp in enumerate(resume_data.get("experience", [])):
        for j, bullet in enumerate(exp.get("highlights", [])):
            if bullet.strip():
                tasks.append(("experience", i, j, bullet))

    for i, proj in enumerate(resume_data.get("projects", [])):
        for j, bullet in enumerate(proj.get("highlights", [])):
            if bullet.strip():
                tasks.append(("projects", i, j, bullet))

    if not tasks:
        return resume_data

    # Run all rewrite calls concurrently (max 10 workers to respect OpenAI rate limits)
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = {
            executor.submit(rewrite_bullet, bullet, api_key): (section, i, j)
            for section, i, j, bullet in tasks
        }
        for future in as_completed(futures):
            section, i, j = futures[future]
            try:
                result = future.result()
                resume_data[section][i]["highlights"][j] = result
            except Exception as e:
                print(f"[openai] Bullet rewrite failed for {section}[{i}][{j}]: {e}")

    return resume_data


def parse_resume_text(text: str, api_key: str) -> dict:
    """Uses OpenAI to parse raw resume text into JSON format."""
    client = get_client(api_key)
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo", # Use GPT-4 if available for better parsing
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a parser that converts raw resume text into a structured JSON format. "
                        "The output MUST strictly follow this JSON schema: "
                        "{ \"basics\": { \"name\": \"\", \"label\": \"\", \"email\": \"\", \"phone\": \"\", \"url\": \"\", \"location\": { \"address\": \"\" } }, "
                        "\"skills\": [\"\"], \"experience\": [{ \"name\": \"\", \"position\": \"\", \"startDate\": \"\", \"endDate\": \"\", \"highlights\": [\"\"] }], "
                        "\"projects\": [{ \"name\": \"\", \"description\": \"\", \"startDate\": \"\", \"endDate\": \"\", \"url\": \"\", \"highlights\": [\"\"] }], "
                        "\"education\": [{ \"institution\": \"\", \"area\": \"\", \"studyType\": \"\", \"score\": \"\", \"startDate\": \"\", \"endDate\": \"\" }], "
                        "\"certifications\": [\"\"] } "
                        "Return ONLY the raw JSON string. If a field is missing, use an empty string or empty list as appropriate."
                    )
                },
                {"role": "user", "content": f"Parse the following resume text:\n\n{text}"}
            ],
            temperature=0,
            response_format={"type": "json_object"}
        )
        import json
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"[openai] Error parsing resume text: {e}")
        raise e
