\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    test_case RECORD;
    actual_constraint TEXT;
    invalid_id UUID :=
        '99999999-0000-4000-8000-999999999999';

    seed_user_id UUID :=
        '00000000-0000-4000-8000-000000000004';

    seed_session_id UUID :=
        '00000001-0000-4000-8000-000000000001';

    seed_poll_id UUID :=
        '00000002-0000-4000-8000-000000000001';

    seed_option_id UUID :=
        '00000003-0000-4000-8000-000000000001';

    seed_response_id UUID :=
        '00000005-0000-4000-8000-000000000001';

    affected_rows INTEGER;

BEGIN

    -- Safety guard

    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: tests aborted';
    END IF;


    -- FK-01: Verify all nine expected relationships

    IF (
        SELECT COUNT(*)
        FROM pg_constraint
        WHERE contype = 'f'
        AND conrelid IN (
            'session.sessions'::regclass,
            'session.polls'::regclass,
            'session.options'::regclass,
            'session.session_participants'::regclass,
            'response.responses'::regclass,
            'response.response_options'::regclass
        )
    ) <> 9 THEN
        RAISE EXCEPTION
            'FK-01 FAIL: Incorrect foreign key count';
    END IF;

    RAISE NOTICE
        'FK-01 PASS: Nine foreign keys exist';


    -- FK-02 to FK-10: Invalid foreign key tests

    FOR test_case IN
        SELECT *
        FROM (
            VALUES
                (
                    'FK-02',
                    'session.sessions',
                    'host_id',
                    'id',
                    seed_session_id,
                    'FK_sessions_host'
                ),
                (
                    'FK-03',
                    'session.polls',
                    'session_id',
                    'id',
                    seed_poll_id,
                    'FK_polls_session'
                ),
                (
                    'FK-04',
                    'session.options',
                    'poll_id',
                    'id',
                    seed_option_id,
                    'FK_options_poll'
                ),
                (
                    'FK-05',
                    'session.session_participants',
                    'session_id',
                    'id',
                    '00000004-0000-4000-8000-000000000001'::UUID,
                    'FK_session_participants_session'
                ),
                (
                    'FK-06',
                    'session.session_participants',
                    'participant_id',
                    'id',
                    '00000004-0000-4000-8000-000000000001'::UUID,
                    'FK_session_participants_user'
                ),
                (
                    'FK-07',
                    'response.responses',
                    'poll_id',
                    'id',
                    seed_response_id,
                    'FK_responses_poll'
                ),
                (
                    'FK-08',
                    'response.responses',
                    'participant_id',
                    'id',
                    seed_response_id,
                    'FK_responses_participant'
                ),
                (
                    'FK-09',
                    'response.response_options',
                    'response_id',
                    'response_id',
                    seed_response_id,
                    'FK_response_options_response'
                ),
                (
                    'FK-10',
                    'response.response_options',
                    'option_id',
                    'response_id',
                    seed_response_id,
                    'FK_response_options_option'
                )
        ) AS cases (
            test_id,
            table_name,
            column_name,
            lookup_column,
            lookup_id,
            constraint_name
        )
    LOOP

        BEGIN

            EXECUTE format(
                'UPDATE %s SET %I = $1 WHERE %I = $2',
                test_case.table_name::regclass,
                test_case.column_name,
                test_case.lookup_column
            )
            USING invalid_id, test_case.lookup_id;

            GET DIAGNOSTICS affected_rows = ROW_COUNT;

            IF affected_rows = 0 THEN
                RAISE EXCEPTION
                    '% FAIL: Seed fixture missing',
                    test_case.test_id;
            END IF;

            RAISE EXCEPTION
                '% FAIL: Invalid reference accepted',
                test_case.test_id;

        EXCEPTION
            WHEN foreign_key_violation THEN

                GET STACKED DIAGNOSTICS
                    actual_constraint = CONSTRAINT_NAME;

                IF actual_constraint <>
                    test_case.constraint_name
                THEN
                    RAISE EXCEPTION
                        '% FAIL: Wrong constraint: %',
                        test_case.test_id,
                        actual_constraint;
                END IF;

                RAISE NOTICE
                    '% PASS: % rejected invalid reference',
                    test_case.test_id,
                    actual_constraint;

        END;

    END LOOP;


    -- FK-11: Restrict deletion of referenced user

    BEGIN

        DELETE FROM auth.users
        WHERE id = seed_user_id;

        RAISE EXCEPTION
            'FK-11 FAIL: Referenced user deleted';

    EXCEPTION
        WHEN foreign_key_violation THEN

            RAISE NOTICE
                'FK-11 PASS: User deletion restricted';

    END;


    -- FK-12: Restrict deletion of referenced session

    BEGIN

        DELETE FROM session.sessions
        WHERE id = seed_session_id;

        RAISE EXCEPTION
            'FK-12 FAIL: Referenced session deleted';

    EXCEPTION
        WHEN foreign_key_violation THEN

            RAISE NOTICE
                'FK-12 PASS: Session deletion restricted';

    END;


    -- FK-13: Restrict deletion of referenced poll

    BEGIN

        DELETE FROM session.polls
        WHERE id = seed_poll_id;

        RAISE EXCEPTION
            'FK-13 FAIL: Referenced poll deleted';

    EXCEPTION
        WHEN foreign_key_violation THEN

            RAISE NOTICE
                'FK-13 PASS: Poll deletion restricted';

    END;


    -- FK-14: Restrict deletion of selected option

    BEGIN

        DELETE FROM session.options
        WHERE id = seed_option_id;

        RAISE EXCEPTION
            'FK-14 FAIL: Referenced option deleted';

    EXCEPTION
        WHEN foreign_key_violation THEN

            RAISE NOTICE
                'FK-14 PASS: Option deletion restricted';

    END;


    -- FK-15: Cascade response option deletion

    IF NOT EXISTS (
        SELECT 1
        FROM response.response_options
        WHERE response_id = seed_response_id
    ) THEN
        RAISE EXCEPTION
            'FK-15 FAIL: Seed response options missing';
    END IF;

    DELETE FROM response.responses
    WHERE id = seed_response_id;

    GET DIAGNOSTICS affected_rows = ROW_COUNT;

    IF affected_rows <> 1 THEN
        RAISE EXCEPTION
            'FK-15 FAIL: Response not deleted';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM response.response_options
        WHERE response_id = seed_response_id
    ) THEN
        RAISE EXCEPTION
            'FK-15 FAIL: Cascade deletion failed';
    END IF;

    RAISE NOTICE
        'FK-15 PASS: Response options deleted automatically';

END $$;

ROLLBACK;

SELECT 'All 15 foreign key tests passed' AS result;