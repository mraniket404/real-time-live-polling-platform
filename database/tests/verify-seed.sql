\set ON_ERROR_STOP on

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

DO $$
BEGIN

    -- SD-01: Record counts

    IF (SELECT COUNT(*) FROM auth.users) <> 13
        OR (SELECT COUNT(*) FROM session.sessions) <> 3
        OR (SELECT COUNT(*) FROM session.polls) <> 6
        OR (SELECT COUNT(*) FROM session.options) <> 16
        OR (SELECT COUNT(*) FROM session.session_participants) <> 20
        OR (SELECT COUNT(*) FROM response.responses) <> 30
        OR (SELECT COUNT(*) FROM response.response_options) <> 24
    THEN
        RAISE EXCEPTION 'SD-01 FAIL: Incorrect record counts';
    END IF;

    RAISE NOTICE 'SD-01 PASS: Record counts';


    -- SD-02: Valid host roles

    IF EXISTS (
        SELECT 1
        FROM session.sessions s
        LEFT JOIN auth.users u ON u.id = s.host_id
        WHERE u.id IS NULL OR u.role <> 'HOST'
    ) THEN
        RAISE EXCEPTION 'SD-02 FAIL: Invalid host';
    END IF;

    RAISE NOTICE 'SD-02 PASS: Host roles';


    -- SD-03: Valid participant roles

    IF EXISTS (
        SELECT 1
        FROM session.session_participants sp
        LEFT JOIN auth.users u
            ON u.id = sp.participant_id
        WHERE u.id IS NULL OR u.role <> 'PARTICIPANT'
    ) THEN
        RAISE EXCEPTION 'SD-03 FAIL: Invalid participant';
    END IF;

    RAISE NOTICE 'SD-03 PASS: Participant roles';


    -- SD-04: Response participant membership

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        LEFT JOIN session.session_participants sp
            ON sp.session_id = p.session_id
            AND sp.participant_id = r.participant_id
        WHERE sp.id IS NULL
    ) THEN
        RAISE EXCEPTION 'SD-04 FAIL: Missing membership';
    END IF;

    RAISE NOTICE 'SD-04 PASS: Session membership';


    -- SD-05: Selected options belong to correct poll

    IF EXISTS (
        SELECT 1
        FROM response.response_options ro
        JOIN response.responses r
            ON r.id = ro.response_id
        JOIN session.options o
            ON o.id = ro.option_id
        WHERE o.poll_id <> r.poll_id
    ) THEN
        RAISE EXCEPTION 'SD-05 FAIL: Invalid poll option';
    END IF;

    RAISE NOTICE 'SD-05 PASS: Selected options';


    -- SD-06: No responses for draft polls

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        WHERE p.status = 'DRAFT'
    ) THEN
        RAISE EXCEPTION 'SD-06 FAIL: Draft poll response';
    END IF;

    RAISE NOTICE 'SD-06 PASS: Draft poll validation';


    -- SD-07: Rating range validation

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        WHERE p.type = 'RATING'
        AND (
            r.rating_value IS NULL
            OR p.rating_min IS NULL
            OR p.rating_max IS NULL
            OR r.rating_value < p.rating_min
            OR r.rating_value > p.rating_max
        )
    ) THEN
        RAISE EXCEPTION 'SD-07 FAIL: Invalid rating';
    END IF;

    RAISE NOTICE 'SD-07 PASS: Rating validation';


    -- SD-08: Response timestamp validation

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        WHERE p.opened_at IS NULL
        OR r.submitted_at < p.opened_at
        OR (
            p.closed_at IS NOT NULL
            AND r.submitted_at >= p.closed_at
        )
        OR r.submitted_at > CURRENT_TIMESTAMP
        OR r.processed_at < r.submitted_at
    ) THEN
        RAISE EXCEPTION 'SD-08 FAIL: Invalid timestamp';
    END IF;

    RAISE NOTICE 'SD-08 PASS: Response timestamps';


    -- SD-09: Quiz scoring validation
    -- Assumption: All-or-nothing scoring

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        WHERE r.score <> CASE
            WHEN p.is_quiz
            AND EXISTS (
                SELECT 1
                FROM session.options o
                WHERE o.poll_id = p.id
                AND o.is_correct = true
            )
            AND NOT EXISTS (
                SELECT 1
                FROM response.response_options ro
                JOIN session.options o
                    ON o.id = ro.option_id
                WHERE ro.response_id = r.id
                AND o.is_correct = false
            )
            AND NOT EXISTS (
                SELECT 1
                FROM session.options o
                WHERE o.poll_id = p.id
                AND o.is_correct = true
                AND NOT EXISTS (
                    SELECT 1
                    FROM response.response_options ro
                    WHERE ro.response_id = r.id
                    AND ro.option_id = o.id
                )
            )
            THEN p.points
            ELSE 0
        END
    ) THEN
        RAISE EXCEPTION 'SD-09 FAIL: Incorrect score';
    END IF;

    RAISE NOTICE 'SD-09 PASS: Quiz scoring';


    -- SD-10: Answer format validation

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN session.polls p ON p.id = r.poll_id
        WHERE CASE p.type

            WHEN 'SINGLE_CHOICE' THEN
                r.text_answer IS NOT NULL
                OR r.rating_value IS NOT NULL
                OR (
                    SELECT COUNT(*)
                    FROM response.response_options ro
                    WHERE ro.response_id = r.id
                ) <> 1

            WHEN 'MULTIPLE_CHOICE' THEN
                r.text_answer IS NOT NULL
                OR r.rating_value IS NOT NULL
                OR NOT EXISTS (
                    SELECT 1
                    FROM response.response_options ro
                    WHERE ro.response_id = r.id
                )

            WHEN 'RATING' THEN
                r.rating_value IS NULL
                OR r.text_answer IS NOT NULL
                OR EXISTS (
                    SELECT 1
                    FROM response.response_options ro
                    WHERE ro.response_id = r.id
                )

            WHEN 'SHORT_TEXT' THEN
                r.text_answer IS NULL
                OR TRIM(r.text_answer) = ''
                OR r.rating_value IS NOT NULL
                OR EXISTS (
                    SELECT 1
                    FROM response.response_options ro
                    WHERE ro.response_id = r.id
                )

            ELSE true
        END
    ) THEN
        RAISE EXCEPTION 'SD-10 FAIL: Invalid answer format';
    END IF;

    RAISE NOTICE 'SD-10 PASS: Answer format';

END $$;

COMMIT;

SELECT 'All 10 seed integrity checks passed' AS result;