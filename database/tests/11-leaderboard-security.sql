\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    test_record RECORD;
    actual_permission BOOLEAN;
    passed INTEGER := 0;
BEGIN
    FOR test_record IN
        SELECT *
        FROM (
            VALUES
                ('auth.users', 'id', 'SELECT', TRUE),
                ('auth.users', 'name', 'SELECT', TRUE),
                ('auth.users', 'email', 'SELECT', FALSE),
                ('auth.users', 'password_hash', 'SELECT', FALSE),

                ('session.sessions', 'id', 'SELECT', TRUE),
                ('session.sessions', 'title', 'SELECT', TRUE),
                ('session.sessions', 'host_id', 'SELECT', TRUE),
                ('session.sessions', 'status', 'SELECT', TRUE),

                ('session.polls', 'id', 'SELECT', TRUE),
                ('session.polls', 'session_id', 'SELECT', TRUE),
                ('session.polls', 'points', 'SELECT', TRUE),
                ('session.polls', 'is_quiz', 'SELECT', TRUE),
                ('session.polls', 'status', 'SELECT', TRUE),
                ('session.polls', 'opened_at', 'SELECT', TRUE),

                ('session.session_participants',
                    'participant_id', 'SELECT', TRUE),

                ('session.session_participants',
                    'session_id', 'SELECT', TRUE),

                ('auth.users', 'name', 'UPDATE', FALSE),
                ('session.sessions', 'title', 'UPDATE', FALSE),
                ('session.polls', 'points', 'UPDATE', FALSE),
                ('session.polls', 'status', 'UPDATE', FALSE)

        ) AS checks(
            table_name,
            column_name,
            privilege_name,
            expected_permission
        )
    LOOP
        actual_permission := has_column_privilege(
            'response_user',
            test_record.table_name,
            test_record.column_name,
            test_record.privilege_name
        );

        IF actual_permission IS DISTINCT FROM
            test_record.expected_permission
        THEN
            RAISE EXCEPTION
                'FAIL: %.% % | Expected: % | Actual: %',
                test_record.table_name,
                test_record.column_name,
                test_record.privilege_name,
                test_record.expected_permission,
                actual_permission;
        END IF;

        passed := passed + 1;

        RAISE NOTICE
            'PASS: %.% % = %',
            test_record.table_name,
            test_record.column_name,
            test_record.privilege_name,
            actual_permission;

    END LOOP;

    RAISE NOTICE '==============================';
    RAISE NOTICE 'Passed: %', passed;
    RAISE NOTICE 'Failed: 0';
    RAISE NOTICE 'ALL SECURITY CHECKS PASSED';
    RAISE NOTICE '==============================';

END $$;

ROLLBACK;