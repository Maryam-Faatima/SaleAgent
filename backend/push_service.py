import requests


EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send"


def send_push_notifications(tokens: list[str], title: str, body: str) -> bool:
    valid_tokens = [
        t for t in (tokens or [])
        if isinstance(t, str) and (t.startswith("ExponentPushToken[") or t.startswith("ExpoPushToken[")) and len(t) <= 512
    ]
    if not valid_tokens:
        return False

    safe_title = str(title or "")[:150]
    safe_body = str(body or "")[:500]

    messages = [
        {
            "to": token,
            "sound": "default",
            "title": safe_title,
            "body": safe_body,
            "priority": "high",
            "channelId": "default",
        }
        for token in valid_tokens
    ]

    try:
        response = requests.post(
            EXPO_PUSH_ENDPOINT,
            json=messages,
            headers={"Content-Type": "application/json"},
            timeout=10,
        )
        if response.status_code not in (200, 201):
            print(f"[PushService] Expo push error {response.status_code}: {response.text}")
            return False
        return True
    except Exception as exc:
        print(f"[PushService] Failed to send push notification: {exc}")
        return False