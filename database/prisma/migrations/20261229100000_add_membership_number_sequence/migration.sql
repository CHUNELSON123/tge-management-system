CREATE SEQUENCE IF NOT EXISTS member_membership_no_seq;

SELECT setval(
  'member_membership_no_seq',
  GREATEST(
    COALESCE((
      SELECT MAX((substring(membership_no FROM '^TGE-([0-9]+)$'))::bigint)
      FROM members
      WHERE membership_no ~ '^TGE-[0-9]+$'
    ), 0),
    1
  ),
  true
);

UPDATE members
SET membership_no = 'TGE-' || lpad(nextval('member_membership_no_seq')::text, 6, '0')
WHERE membership_no IS NULL;
