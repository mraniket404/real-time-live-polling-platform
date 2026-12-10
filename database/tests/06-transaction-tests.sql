\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE

    test_response_id UUID :=
        '99999999-0000-4000-8000-000000000101';

    test_event_id UUID :=
        '99999999-0000-4000-8000-000000000102';

    poll_id_value UUID :=
        '00000002-0000-4000-8000-000000000001';

    participant_id_value UUID :=
        '00000000-0000-4000-8000-000000000010';

    valid_option_id UUID :=
        '00000003-0000-4000-8000-000000000001';

    invalid_option_id UUID :=
        '99999999-0000-4000-8000-999999999999';

    original_points INTEGER;
    actual_constraint TEXT;

BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- TX-01: Valid response and option insertion

    INSERT INTO response.responses (
        id,
        event_id,
        poll_id,
        participant_id,
        score,
        submitted_at
    )
    VALUES (
        test_response_id,
        test_event_id,
        poll_id_value,
        participant_id_value,
        0,
        CURRENT_TIMESTAMP
    );

    INSERT INTO response.response_options (
        response_id,
        option_id
    )
    VALUES (
        test_response_id,
        valid_option_id
    );

    IF NOT EXISTS (
        SELECT 1
        FROM response.responses r
        JOIN response.response_options ro
            ON ro.response_id = r.id
        WHERE r.id = test_response_id
        AND ro.option_id = valid_option_id
    ) THEN
        RAISE EXCEPTION
            'TX-01 FAIL: Valid response insertion failed';
    END IF;

    RAISE NOTICE
        'TX-01 PASS: Response and option inserted';

    DELETE FROM response.responses
    WHERE id = test_response_id;


    -- TX-02: Atomic rollback after invalid option

    BEGIN

        INSERT INTO response.responses (
            id,
            event_id,
            poll_id,
            participant_id,
            score,
            submitted_at
        )
        VALUES (
            test_response_id,
            test_event_id,
            poll_id_value,
            participant_id_value,
            0,
            CURRENT_TIMESTAMP
        );

        INSERT INTO response.response_options (
            response_id,
            option_id
        )
        VALUES (
            test_response_id,
            invalid_option_id
        );

        RAISE EXCEPTION
            'TX-02 FAIL: Invalid option accepted';

    EXCEPTION
        WHEN foreign_key_violation THEN

            GET STACKED DIAGNOSTICS
                actual_constraint = CONSTRAINT_NAME;

            IF actual_constraint <>
                'FK_response_options_option'
            THEN
                RAISE EXCEPTION
                    'TX-02 FAIL: Wrong constraint triggered';
            END IF;

    END;

    IF EXISTS (
        SELECT 1
        FROM response.responses
        WHERE id = test_response_id
    ) THEN
        RAISE EXCEPTION
            'TX-02 FAIL: Partial response persisted';
    END IF;

    RAISE NOTICE
        'TX-02 PASS: Partial response rolled back';


    -- TX-03: Duplicate event transaction failure

    BEGIN

        INSERT INTO response.responses (
            id,
            event_id,
            poll_id,
            participant_id,
            score,
            submitted_at
        )
        VALUES (
            test_response_id,
            '00000006-0000-4000-8000-000000000001',
            poll_id_value,
            participant_id_value,
            0,
            CURRENT_TIMESTAMP
        );

        RAISE EXCEPTION
            'TX-03 FAIL: Duplicate event accepted';

    EXCEPTION
        WHEN unique_violation THEN

            GET STACKED DIAGNOSTICS
                actual_constraint = CONSTRAINT_NAME;

            IF actual_constraint <>
                'UQ_responses_event_id'
            THEN
                RAISE EXCEPTION
                    'TX-03 FAIL: Wrong constraint triggered';
            END IF;

    END;

    IF EXISTS (
        SELECT 1
        FROM response.responses
        WHERE id = test_response_id
    ) THEN
        RAISE EXCEPTION
            'TX-03 FAIL: Duplicate event persisted';
    END IF;

    RAISE NOTICE
        'TX-03 PASS: Duplicate event rejected';


    -- TX-04: Multiple operations followed by failure

    SELECT points
    INTO STRICT original_points
    FROM session.polls
    WHERE id =
        '00000002-0000-4000-8000-000000000004';

    BEGIN

        UPDATE session.polls
        SET points = 50
        WHERE id =
            '00000002-0000-4000-8000-000000000004';

        INSERT INTO response.responses (
            id,
            event_id,
            poll_id,
            participant_id,
            score,
            submitted_at
        )
        VALUES (
            test_response_id,
            test_event_id,
            poll_id_value,
            participant_id_value,
            0,
            CURRENT_TIMESTAMP
        );

        INSERT INTO response.response_options (
            response_id,
            option_id
        )
        VALUES (
            test_response_id,
            valid_option_id
        );

        -- Simulated unexpected application failure

        RAISE EXCEPTION USING
            ERRCODE = 'P9001',
            MESSAGE = 'Simulated transaction failure';

    EXCEPTION
        WHEN SQLSTATE 'P9001' THEN
            NULL;

    END;

    IF EXISTS (
        SELECT 1
        FROM response.responses
        WHERE id = test_response_id
    )
    OR EXISTS (
        SELECT 1
        FROM response.response_options
        WHERE response_id = test_response_id
    )
    OR (
        SELECT points
        FROM session.polls
        WHERE id =
            '00000002-0000-4000-8000-000000000004'
    ) IS DISTINCT FROM original_points
    THEN
        RAISE EXCEPTION
            'TX-04 FAIL: Transaction partially persisted';
    END IF;

    RAISE NOTICE
        'TX-04 PASS: All failed operations rolled back';

END $$;


-- TX-05: Savepoint recovery

UPDATE session.polls
SET points = 25
WHERE id =
    '00000002-0000-4000-8000-000000000004';

SAVEPOINT before_second_update;

UPDATE session.polls
SET points = 40
WHERE id =
    '00000002-0000-4000-8000-000000000004';

ROLLBACK TO SAVEPOINT before_second_update;

DO $$
BEGIN

    IF (
        SELECT points
        FROM session.polls
        WHERE id =
            '00000002-0000-4000-8000-000000000004'
    ) IS DISTINCT FROM 25
    THEN
        RAISE EXCEPTION
            'TX-05 FAIL: Savepoint recovery failed';
    END IF;

    RAISE NOTICE
        'TX-05 PASS: Earlier operation preserved';

END $$;

RELEASE SAVEPOINT before_second_update;

ROLLBACK;


-- TX-06: Verify final rollback

DO $$
BEGIN

    IF (
        SELECT COUNT(*)
        FROM response.responses
    ) <> 30
    OR (
        SELECT COUNT(*)
        FROM response.response_options
    ) <> 24
    OR (
        SELECT points
        FROM session.polls
        WHERE id =
            '00000002-0000-4000-8000-000000000004'
    ) IS DISTINCT FROM 10
    THEN
        RAISE EXCEPTION
            'TX-06 FAIL: Original seed state changed';
    END IF;

    RAISE NOTICE
        'TX-06 PASS: Original seed state restored';

END $$;

SELECT 'All six transaction tests passed' AS result;