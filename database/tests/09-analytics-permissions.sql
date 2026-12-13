WITH required_permissions (
    schema_name,
    table_name,
    column_name
) AS (
    VALUES
        ('auth', 'users', 'id'),
        ('auth', 'users', 'name'),

        ('session', 'sessions', 'id'),
        ('session', 'sessions', 'host_id'),
        ('session', 'sessions', 'title'),
        ('session', 'sessions', 'status'),

        ('session', 'polls', 'id'),
        ('session', 'polls', 'session_id'),
        ('session', 'polls', 'question'),
        ('session', 'polls', 'type'),
        ('session', 'polls', 'status'),
        ('session', 'polls', 'position'),
        ('session', 'polls', 'is_quiz'),
        ('session', 'polls', 'points'),
        ('session', 'polls', 'rating_min'),
        ('session', 'polls', 'rating_max'),
        ('session', 'polls', 'opened_at'),
        ('session', 'polls', 'closed_at'),

        ('session', 'options', 'id'),
        ('session', 'options', 'poll_id'),
        ('session', 'options', 'text'),
        ('session', 'options', 'position'),

        ('session', 'session_participants', 'session_id'),
        ('session', 'session_participants', 'participant_id'),
        ('session', 'session_participants', 'joined_at')
)
SELECT
    schema_name,
    table_name,
    column_name,
    CASE
        WHEN has_column_privilege(
            'response_user',
            format('%I.%I', schema_name, table_name),
            column_name,
            'SELECT'
        )
        THEN 'GRANTED'
        ELSE 'MISSING'
    END AS permission_status
FROM required_permissions
ORDER BY schema_name, table_name, column_name;