"""UT-ISO: Die Testumgebung ist von echten externen Diensten getrennt (Regressionstest für DEF-015)."""

from app.core.config import get_settings
from app.notifications.providers import DemoEmailProvider, get_email_provider
from app.voice.providers import get_voice_provider


def test_no_external_credentials_in_tests() -> None:
    """UT-ISO-01: Auch wenn die lokale .env echte Schlüssel enthält, sehen die Tests keine."""
    s = get_settings()
    assert s.database_url == "sqlite://"
    assert not (s.brevo_api_key or s.notify_sender_email or s.elevenlabs_api_key or s.openai_api_key)
    assert isinstance(get_email_provider(s), DemoEmailProvider)
    assert get_voice_provider(s).is_configured() is False
