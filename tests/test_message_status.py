from app.api.dependencies import get_current_operator

def test_operator_can_update_message_status(client):
    """An authenticated operator can update a message's status."""
    create_response = client.post(
        "/api/messages",
        json={"content": "Caller reports a vehicle accident."},
    )
    assert create_response.status_code == 201

    message_id = create_response.json()["id"]

    response = client.patch(
        f"/api/messages/{message_id}/status",
        json={
            "status": "IN_REVIEW",
            "reason": "Operator began reviewing the report.",
        },
    )

    assert response.status_code == 200
    assert response.json()["id"] == message_id
    assert response.json()["status"] == "IN_REVIEW"


def test_status_update_creates_audit_event(client):
    """A status update records the old/new values and actor."""
    create_response = client.post(
        "/api/messages",
        json={"content": "Caller reports a fire."},
    )
    assert create_response.status_code == 201

    message_id = create_response.json()["id"]

    update_response = client.patch(
        f"/api/messages/{message_id}/status",
        json={
            "status": "IN_PROGRESS",
            "reason": "Emergency response is underway.",
        },
    )
    assert update_response.status_code == 200

    events_response = client.get(
        f"/api/messages/{message_id}/events"
    )
    assert events_response.status_code == 200

    events = events_response.json()
    status_events = [
        event for event in events
        if event["event_type"] == "STATUS_UPDATED"
    ]

    assert len(status_events) == 1

    event = status_events[0]
    assert event["old_value"] == "NEW"
    assert event["new_value"] == "IN_PROGRESS"
    assert event["details"] == "Emergency response is underway."
    assert event["actor_id"] is not None


def test_invalid_status_is_rejected(client):
    """Statuses outside the allowed values return HTTP 422."""
    create_response = client.post(
        "/api/messages",
        json={"content": "Caller reports a medical emergency."},
    )
    assert create_response.status_code == 201

    message_id = create_response.json()["id"]

    response = client.patch(
        f"/api/messages/{message_id}/status",
        json={"status": "INVALID_STATUS"},
    )

    assert response.status_code == 422


def test_status_update_returns_404_for_missing_message(client):
    """Updating a nonexistent message returns HTTP 404."""
    response = client.patch(
        "/api/messages/999999/status",
        json={"status": "IN_REVIEW"},
    )

    assert response.status_code == 404


def test_status_update_requires_authentication(client):
    """An unauthenticated request returns HTTP 401."""
    # Create a message using the authenticated test client first.
    create_response = client.post(
        "/api/messages",
        json={"content": "Caller reports an accident."},
    )
    assert create_response.status_code == 201

    message_id = create_response.json()["id"]

    # Remove the authorization header for this request.
    response = client.patch(
        f"/api/messages/{message_id}/status",
        json={"status": "IN_REVIEW"},
        headers={"Authorization": ""},
    )

    assert response.status_code == 401


def test_unchanged_status_does_not_create_duplicate_event(client):
    """Submitting the existing status does not create another audit event."""
    create_response = client.post(
        "/api/messages",
        json={"content": "Caller reports a hazardous condition."},
    )
    assert create_response.status_code == 201

    message_id = create_response.json()["id"]

    # The default status is NEW, so submitting NEW should be a no-op.
    response = client.patch(
        f"/api/messages/{message_id}/status",
        json={"status": "NEW"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "NEW"

    events_response = client.get(
        f"/api/messages/{message_id}/events"
    )
    assert events_response.status_code == 200

    status_events = [
        event for event in events_response.json()
        if event["event_type"] == "STATUS_UPDATED"
    ]

    assert status_events == []

def test_public_client_can_submit_message_without_authentication(client):
    """Public clients can submit messages without operator authentication."""
    response = client.post(
        "/api/messages",
        json={
            "content": "Synthetic report of a vehicle accident.",
            "location_text": "123 Main Street, Columbus, OH",
        },
        headers={"Authorization": ""},
    )

    assert response.status_code == 201

    message = response.json()

    assert message["id"] is not None
    assert message["content"] == "Synthetic report of a vehicle accident."
    assert message["status"] == "NEW"
    assert message["priority"] == "UNCLASSIFIED"

    # Explicitly remove the default authorization header.
    unauthenticated_response = client.get(
        f"/api/messages/{message['id']}/events",
        headers={"Authorization": ""},
    )

    assert unauthenticated_response.status_code == 401

