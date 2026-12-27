import test from "node:test";
import assert from "node:assert/strict";
import { addDays, getReportPeriods, summarizeReportPeriod } from "../.test-build/domain/learning/preparationReports.js";

test("weekly reports use only the most recently completed Monday-to-Sunday period",()=>{
  const p=getReportPeriods("2026-12-26");
  assert.deepEqual(p.week,{start:"2026-12-14",end:"2026-12-21"});
  assert.deepEqual(p.previousWeek,{start:"2026-12-07",end:"2026-12-14"});
  const monday=getReportPeriods("2026-12-28");
  assert.deepEqual(monday.week,{start:"2026-12-21",end:"2026-12-28"});
  assert.deepEqual(monday.previousWeek,{start:"2026-12-14",end:"2026-12-21"});
  assert.deepEqual(p.month,{start:"2026-12-01",end:"2026-12-27"});
  assert.deepEqual(p.previousMonth,{start:"2026-11-01",end:"2026-11-27"});
  assert.equal(addDays("2027-01-01",-1),"2026-12-31");
});

test("report summaries count completed sessions, unique active days and actual answer accuracy",()=>{
  const result=summarizeReportPeriod({
    timezone:"Asia/Kolkata",period:{start:"2026-12-14",end:"2026-12-21"},
    sessions:[{started_at:"2026-12-14T08:00:00Z",duration_minutes:40,status:"completed",topic_id:"t1"},{started_at:"2026-12-14T10:00:00Z",duration_minutes:20,status:"interrupted",topic_id:"t2"}],
    attempts:[{answered_at:"2026-12-15T08:00:00Z",is_correct:true,assessment_questions:{topic_id:"t1"}},{answered_at:"2026-12-15T09:00:00Z",is_correct:false,assessment_questions:{topic_id:"t2"}}],
    revisions:[{reviewed_at:"2026-12-16T08:00:00Z",topic_id:"t1"}],
  });
  assert.equal(result.studyDays,3);
  assert.equal(result.focusMinutes,40);
  assert.equal(result.questionsAttempted,2);
  assert.equal(result.accuracy,50);
  assert.equal(result.revisions,1);
  assert.deepEqual(result.topicIds.sort(),["t1","t2"]);
});

test("empty periods do not invent accuracy or topic coverage",()=>{
  const result=summarizeReportPeriod({timezone:"Asia/Kolkata",period:{start:"2026-12-21",end:"2026-12-28"},sessions:[],attempts:[],revisions:[]});
  assert.equal(result.accuracy,null);
  assert.equal(result.questionsAttempted,0);
  assert.equal(result.studyDays,0);
  assert.deepEqual(result.topicIds,[]);
});
