import requests


EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send"


def send_push_notifications(tokens: list[str], title: str, body: str) -> bool:
    if not tokens:
        return False

    messages = [
        {
            "to": token,
            "sound": "default",
            "title": title,
            "body": body,
            "priority": "high",
            "channelId": "default",
        }
        for token in tokens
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