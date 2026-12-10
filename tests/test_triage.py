
import pytest

from app.services.triage import (
    TriageResult,
    apply_priority_safeguards,
)


@pytest.mark.parametrize(
    "message",
    [
        "A person is unconscious.",
        "Someone is unresponsive after falling.",
        "The individual appears unconscious.",
    ],
)
def test_unconscious_person_gets_high_minimum_priority(message):
    result = TriageResult(
        suggested_priority="LOW",
        suggested_category="MEDICAL",
        explanation="The situation appears low priority.",
        confidence=0.6,
    )

    updated = apply_priority_safeguards(message, result)

    assert updated.suggested_priority == "HIGH"
    assert "minimum suggested priority of HIGH" in updated.explanation


def test_critical_priority_is_not_downgraded():
    result = TriageResult(
        suggested_priority="CRITICAL",
        suggested_category="MEDICAL",
        explanation="Critical situation.",
        confidence=0.9,
    )

    updated = apply_priority_safeguards(
        "A person is unconscious.",
        result,
    )

    assert updated.suggested_priority == "CRITICAL"


def test_unrelated_message_keeps_original_priority():
    result = TriageResult(
        suggested_priority="LOW",
        suggested_category="OTHER",
        explanation="No high-risk indicators.",
        confidence=0.8,
    )

    updated = apply_priority_safeguards(
        "A person reports a missing package.",
        result,
    )

    assert updated.suggested_priority == "LOW"


@pytest.mark.parametrize(
    "message",
    [
        "The person is not unconscious.",
        "The person is not unresponsive.",
    ],
)
def test_negated_indicators_do_not_trigger_safeguard(message):
    result = TriageResult(
        suggested_priority="LOW",
        suggested_category="MEDICAL",
        explanation="No unconsciousness reported.",
        confidence=0.8,
    )

    updated = apply_priority_safeguards(message, result)

    assert updated.suggested_priority == "LOW"
