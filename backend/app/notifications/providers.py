"""Versand-Adapter für E-Mails.

Wie bei der Sprach-KI kennt die Anwendung nur die Schnittstelle ``EmailProvider``.

Implementiert:
* ``BrevoEmailProvider`` – Brevo Transactional Email API
  (``POST https://api.brevo.com/v3/smtp/email``, Header ``api-key``, Antwort 201 mit ``messageId``;
  https://developers.brevo.com/reference/sendtransacemail)
* ``DemoEmailProvider`` – verschickt nichts; der Versand wird nur protokolliert (Status „simuliert“)

SMS ist vorbereitet (``NotificationChannel.SMS``), aber an keinen Anbieter angebunden.
"""

from dataclasses import dataclass
from typing import Protocol

import httpx

from app.core.config import Settings

BREVO_SEND_URL = "https://api.brevo.com/v3/smtp/email"


@dataclass(frozen=True)
class SendResult:
    """Ergebnis eines Versands: simuliert oder echt, mit Nachrichten-ID des Anbieters."""

    simulated: bool
    message_id: str | None = None


class NotificationSendError(Exception):
    """Versand fehlgeschlagen (Anbieter nicht erreichbar oder Anfrage abgelehnt)."""


class EmailProvider(Protocol):
    """Schnittstelle für E-Mail-Anbieter; so lässt sich Brevo austauschen oder im Test simulieren."""

    name: str

    def send(self, to_email: str, to_name: str, subject: str, text: str) -> SendResult:
        """Verschickt eine Text-E-Mail; wirft ``NotificationSendError``, wenn der Versand scheitert."""
        ...


class DemoEmailProvider:
    """Demo-Modus: kein Versand, nur Protokoll."""

    name = "demo"

    def send(self, to_email: str, to_name: str, subject: str, text: str) -> SendResult:
        """Verschickt nichts und meldet den Versand als simuliert."""
        return SendResult(simulated=True)


class BrevoEmailProvider:
    """Versand über die Brevo-API (transaktionale E-Mails). Fehler werden als ``NotificationSendError`` gemeldet."""

    name = "brevo"

    def __init__(self, api_key: str, sender_email: str, sender_name: str, client: httpx.Client | None = None):
        """API-Schlüssel und Absender; ``client`` kann in Tests durch einen simulierten ersetzt werden."""
        self._api_key = api_key
        self._sender = {"email": sender_email, "name": sender_name[:70]}
        self._client = client

    def send(self, to_email: str, to_name: str, subject: str, text: str) -> SendResult:
        """Schickt die E-Mail über die Brevo-API und liefert die Nachrichten-ID zurück."""
        payload = {
            "sender": self._sender,
            "to": [{"email": to_email, "name": to_name[:70]}],
            "subject": subject,
            "textContent": text,
            "tags": ["terminbenachrichtigung"],
        }
        headers = {"api-key": self._api_key, "accept": "application/json"}
        client = self._client or httpx.Client(timeout=15)
        try:
            response = client.post(BREVO_SEND_URL, json=payload, headers=headers)
        except httpx.HTTPError as exc:
            raise NotificationSendError("E-Mail-Dienst nicht erreichbar.") from exc
        finally:
            if self._client is None:
                client.close()

        if response.status_code not in (200, 201, 202):
            try:
                detail = response.json().get("message") or response.text
            except ValueError:
                detail = response.text
            raise NotificationSendError(
                f"Brevo hat den Versand abgelehnt (HTTP {response.status_code}): {detail[:300]}"
            )
        return SendResult(simulated=False, message_id=(response.json() or {}).get("messageId"))


def get_email_provider(settings: Settings) -> EmailProvider:
    """Brevo, wenn Key und Absender eingerichtet sind – sonst Demo-Modus."""
    if settings.brevo_api_key and settings.notify_sender_email:
        return BrevoEmailProvider(settings.brevo_api_key, settings.notify_sender_email, settings.notify_sender_name)
    return DemoEmailProvider()
