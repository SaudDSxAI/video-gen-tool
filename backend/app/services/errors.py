"""Turns errors from OpenAI (and other services) into short, plain sentences."""
import openai


def friendly_error(exc: Exception) -> str:
    if isinstance(exc, openai.AuthenticationError):
        return "OpenAI didn't accept the API key on the server. Check OPENAI_API_KEY."
    if isinstance(exc, openai.RateLimitError):
        return "OpenAI says the limit was reached or the account has no credit left. Check billing at platform.openai.com."
    if isinstance(exc, openai.PermissionDeniedError):
        return "OpenAI says this account isn't allowed to use that model yet."
    if isinstance(exc, openai.BadRequestError):
        message = getattr(exc, "message", None) or str(exc)
        if "safety" in message.lower() or "content_policy" in message.lower():
            return "OpenAI refused one of the image descriptions for safety reasons. Try a different topic or wording."
        return f"OpenAI rejected the request: {message[:200]}"
    if isinstance(exc, (openai.APIConnectionError, openai.APITimeoutError)):
        return "Couldn't reach OpenAI. Check the internet connection and try again."
    if isinstance(exc, openai.APIStatusError):
        return f"OpenAI had a problem (error {exc.status_code}). Please try again in a moment."
    text = str(exc).strip()
    return text[:200] if text else "Something went wrong."
