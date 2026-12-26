-- The legacy evaluator is no longer called by the client.
-- It returns the private answer key after an attempt and is superseded by
-- evaluate_assessment_question_v2, which applies official GATE marking rules.
-- Remove the authenticated execute grant to prevent clients bypassing the
-- intended scored-practice workflow and enumerating published answer keys.
revoke execute on function public.evaluate_assessment_question(uuid, uuid, jsonb)
  from authenticated;
