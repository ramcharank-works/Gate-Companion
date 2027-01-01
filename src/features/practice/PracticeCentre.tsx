import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";
import { getPyqReferences } from "./pyqReferences";
import { buildPracticeReviewSets } from "../../domain/practice/practiceReviewSets";

type Topic = { id: string; name: string; description: string | null; sort_order: number; status:"not_started"|"learning"|"completed"; confidence:number|null; subtopic_id?: string | null };
type QuestionOption = string | { label?: string; value: string };
type AssessmentQuestion = {
  id: string;
  topic_id: string;
  subtopic_id?: string | null;
  question_type: "single_choice" | "multi_select" | "numeric" | "short_text";
  prompt: string;
  options: QuestionOption[];
  source_type: "original" | "official_pyq" | "curated_practice";
  source_reference: string | null;
  source_url: string | null;
  marks: number;
  negative_marks: number;
  difficulty: "easy" | "medium" | "hard";
  answer_key_url: string | null;
  topics?: { name: string; description: string | null; sort_order: number } | { name: string; description: string | null; sort_order: number }[];
};
type AttemptHistory = { id: string; question_id: string; response: unknown; is_correct: boolean; marks_awarded: number; max_marks: number; answered_at: string; assessment_questions: { prompt: string } | { prompt: string }[] };
type Evaluation = {
  is_correct: boolean;
  correct_answer: unknown;
  explanation: string;
  marks_awarded: number;
  max_marks: number;
};
type Props = {
  topic: Topic | null;
  userId: string;
  timezone: string;
  onStudySession: (session: { id: string; task_id: string | null; topic_id: string | null; activity_type: "practice"; started_at: string; ended_at: string | null; duration_minutes: number; status: "completed"; notes: string | null }) => void;
  onAttemptSaved: () => void;
  onAddMistakeToRevision: (topic: Topic) => Promise<void> | void;
  mixedMode?: boolean;
  active?: boolean;
};

function optionParts(option: QuestionOption, index: number) {
  if (typeof option === "string") return { label: option, value: option || String(index) };
  return { label: option.label ?? option.value, value: option.value };
}

function formatAnswer(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (value && typeof value === "object") {
    const range = value as { min?: unknown; max?: unknown; value?: unknown };
    if (range.min !== undefined && range.max !== undefined) return String(range.min) === String(range.max) ? String(range.min) : String(range.min) + "–" + String(range.max);
    if (range.value !== undefined) return String(range.value);
  }
  return String(value ?? "No answer");
}
function correctOptionValues(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (value && typeof value === "object") {
    const answer = value as { answers?: unknown; answer?: unknown };
    if (Array.isArray(answer.answers)) return answer.answers.map(String);
    if (answer.answer !== undefined) return [String(answer.answer)];
  }
  return value == null ? [] : [String(value)];
}
function questionTypeLabel(type: AssessmentQuestion["question_type"]): string {
  if (type === "single_choice") return "MCQ";
  if (type === "multi_select") return "MSQ";
  if (type === "numeric") return "NAT";
  return "Short answer";
}

export default function PracticeCentre({ topic, userId, timezone, onStudySession, onAttemptSaved, onAddMistakeToRevision, mixedMode = false, active = true }: Props) {
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [attemptQuestions, setAttemptQuestions] = useState<AssessmentQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [multiResponse, setMultiResponse] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedAttemptMilliseconds, setElapsedAttemptMilliseconds] = useState(0);
  const activeAttemptIdRef = useRef<string | null>(null);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [attemptHistory, setAttemptHistory] = useState<AttemptHistory[]>([]);
  const [reviewFilter, setReviewFilter] = useState<"all" | "incorrect" | "bookmarked">("all");
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [mistakeAdded, setMistakeAdded] = useState(false);
  const [responsesByQuestion, setResponsesByQuestion] = useState<Record<string, string | string[]>>({});
  const [evaluationsByQuestion, setEvaluationsByQuestion] = useState<Record<string, Evaluation>>({});
  const [answeredQuestionIds, setAnsweredQuestionIds] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    const abandonUnfinishedAttempt = () => {
      const unfinishedId = activeAttemptIdRef.current;
      if (unfinishedId && supabase) {
        activeAttemptIdRef.current = null;
        void supabase.rpc("close_assessment_attempt", {
          p_attempt_id: unfinishedId,
          p_status: "abandoned",
        });
      }
    };
    setQuestions([]);
    setAttemptQuestions([]);
    setAttemptId(null);
    setStartedAt(null);
    setElapsedAttemptMilliseconds(0);
    setQuestionIndex(0);
    setResponse("");
    setMultiResponse([]);
    setEvaluation(null);
    setFinished(false);
    setScore(0);
    setMistakeAdded(false);
    setAttemptHistory([]);
    setBookmarkedIds([]);
    setError("");
    if ((!topic && !mixedMode) || !supabase) return () => { alive = false; abandonUnfinishedAttempt(); };
    setLoading(true);
    void (async () => {
      let questionQuery = supabase.from("assessment_questions")
        .select("id,topic_id,subtopic_id,question_type,prompt,options,source_type,source_reference,source_url,answer_key_url,marks,negative_marks,difficulty,topics!assessment_questions_topic_id_fkey(name,description,sort_order)")
        .eq("review_status", "published")
        .order("created_at");
      if (topic) {
        questionQuery = questionQuery.eq("topic_id", topic.id);
        if (topic.subtopic_id) questionQuery = questionQuery.eq("subtopic_id", topic.subtopic_id);
      }
      const { data, error: queryError } = await questionQuery;
      if (!alive) return;
      if (queryError) setError(queryError.message);
      else setQuestions((data ?? []) as AssessmentQuestion[]);
      let historyQuery = supabase.from("question_attempts")
        .select("id,question_id,response,is_correct,marks_awarded,max_marks,answered_at,assessment_questions!inner(prompt,topic_id,subtopic_id)")
        .eq("user_id", userId)
        .order("answered_at", { ascending: false })
        .limit(100);
      if (topic) {
        historyQuery = historyQuery.eq("assessment_questions.topic_id", topic.id);
        if (topic.subtopic_id) historyQuery = historyQuery.eq("assessment_questions.subtopic_id", topic.subtopic_id);
      }
      const [bookmarkResult, historyResult] = await Promise.all([
        supabase.from("question_bookmarks").select("question_id").eq("user_id", userId),
        historyQuery,
      ]);
      if (!alive) return;
      if (bookmarkResult.error) setError(bookmarkResult.error.message);
      else setBookmarkedIds((bookmarkResult.data ?? []).map((row) => row.question_id));
      if (historyResult.error) setError(historyResult.error.message);
      else setAttemptHistory((historyResult.data ?? []) as unknown as AttemptHistory[]);
      setLoading(false);
    })();
    return () => {
      alive = false;
      abandonUnfinishedAttempt();
    };
  }, [topic?.id, topic?.subtopic_id, userId, mixedMode]);

  useEffect(() => {
    if (!attemptId) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [attemptId]);

  useEffect(() => {
    if (!attemptId) return;
    const updateActiveSegment = () => {
      const shouldCount = active && document.visibilityState !== "hidden" && document.hasFocus();
      if (!shouldCount && startedAt !== null) {
        setElapsedAttemptMilliseconds(value => value + Math.max(0, Date.now() - startedAt));
        setStartedAt(null);
      } else if (shouldCount && startedAt === null) {
        setStartedAt(Date.now());
      }
    };
    updateActiveSegment();
    document.addEventListener("visibilitychange", updateActiveSegment);
    window.addEventListener("blur", updateActiveSegment);
    window.addEventListener("focus", updateActiveSegment);
    return () => {
      document.removeEventListener("visibilitychange", updateActiveSegment);
      window.removeEventListener("blur", updateActiveSegment);
      window.removeEventListener("focus", updateActiveSegment);
    };
  }, [attemptId, active, startedAt]);

  const reviewSets = buildPracticeReviewSets(questions, attemptHistory, bookmarkedIds);
  const practiceQuestions = reviewFilter === "incorrect" ? reviewSets.incorrect : reviewFilter === "bookmarked" ? reviewSets.bookmarked : reviewSets.all;
  const activeQuestions = attemptId || finished ? attemptQuestions : practiceQuestions;
  const currentQuestion = activeQuestions[questionIndex];
  const topicPyqs = topic && !topic.subtopic_id ? getPyqReferences(topic.name) : [];
  const currentOptions = useMemo(() => (currentQuestion?.options ?? []).map(optionParts), [currentQuestion]);

  async function toggleBookmark(questionId: string) {
    if (!supabase || !userId || savingBookmark) return;
    setSavingBookmark(true);
    setError("");
    const exists = bookmarkedIds.includes(questionId);
    const result = exists
      ? await supabase.from("question_bookmarks").delete().eq("user_id", userId).eq("question_id", questionId)
      : await supabase.from("question_bookmarks").insert({ user_id: userId, question_id: questionId });
    if (result.error) setError(result.error.message);
    else setBookmarkedIds((current) => exists ? current.filter((id) => id !== questionId) : [...current, questionId]);
    setSavingBookmark(false);
  }

  async function addMistakeToRevision() {
    if (mistakeAdded || !currentQuestion) return;
    const relation = Array.isArray(currentQuestion.topics) ? currentQuestion.topics[0] : currentQuestion.topics;
    const targetTopic = topic ?? { id: currentQuestion.topic_id, name: relation?.name ?? "GATE topic", description: relation?.description ?? null, sort_order: relation?.sort_order ?? 0, status: "not_started" as const, confidence: null };
    await onAddMistakeToRevision(targetTopic);
    setMistakeAdded(true);
  }

  async function startAttempt() {
    if (!supabase || (!topic && !mixedMode) || !userId || practiceQuestions.length === 0) return;
    setBusy(true);
    setError("");
    const { data, error: createError } = await supabase.from("assessment_attempts")
      .insert({ user_id: userId, assessment_type: "quick_check", status: "in_progress" })
      .select("id")
      .single();
    if (createError) setError(createError.message);
    else {
      activeAttemptIdRef.current = data.id;
      setAttemptId(data.id);
      setAttemptQuestions(practiceQuestions);
      setElapsedAttemptMilliseconds(0);
      setStartedAt(active && document.visibilityState !== "hidden" ? Date.now() : null);
      setQuestionIndex(0);
      setEvaluation(null);
      setResponse("");
      setMultiResponse([]);
      setScore(0);
      setResponsesByQuestion({});
      setEvaluationsByQuestion({});
      setAnsweredQuestionIds([]);
    }
    setBusy(false);
  }

  async function submitAnswer() {
    if (!supabase || !attemptId || !currentQuestion || evaluation) return;
    let answer: unknown = response;
    if (currentQuestion.question_type === "multi_select") answer = [...multiResponse].sort();
    if (currentQuestion.question_type === "numeric") {
      if (!response.trim() || !Number.isFinite(Number(response))) {
        setError("Enter a valid number before checking your answer.");
        return;
      }
      answer = Number(response);
    }
    if (currentQuestion.question_type === "single_choice" && !response) {
      setError("Choose an answer before checking.");
      return;
    }
    if (currentQuestion.question_type === "multi_select" && multiResponse.length === 0) {
      setError("Choose an answer before checking.");
      return;
    }
    setBusy(true);
    setError("");
    const { data, error: answerError } = await supabase.rpc("evaluate_assessment_question_v2", {
      p_attempt_id: attemptId,
      p_question_id: currentQuestion.id,
      p_response: answer,
    });
    if (answerError) setError(answerError.message);
    else {
      const result = (data?.[0] ?? data) as Evaluation;
      setEvaluation(result);
      setEvaluationsByQuestion((current) => ({ ...current, [currentQuestion.id]: result }));
      setAnsweredQuestionIds((current) => current.includes(currentQuestion.id) ? current : [...current, currentQuestion.id]);
      setScore((value) => value + Number(result.marks_awarded ?? (result.is_correct ? currentQuestion.marks : 0)));
    }
    setBusy(false);
  }

  function selectQuestion(index: number) {
    const question = activeQuestions[index];
    if (!question) return;
    const saved = responsesByQuestion[question.id];
    setQuestionIndex(index);
    setResponse(typeof saved === "string" ? saved : "");
    setMultiResponse(Array.isArray(saved) ? saved : []);
    setEvaluation(evaluationsByQuestion[question.id] ?? null);
    setMistakeAdded(false);
    setError("");
  }

  function updateSingleResponse(value: string) {
    setResponse(value);
    if (currentQuestion) setResponsesByQuestion((current) => ({ ...current, [currentQuestion.id]: value }));
  }

  function updateMultiResponse(values: string[]) {
    setMultiResponse(values);
    if (currentQuestion) setResponsesByQuestion((current) => ({ ...current, [currentQuestion.id]: values }));
  }

  async function abandonAttempt() {
    if(!supabase||!attemptId)return;
    setBusy(true);
    const {error:abandonError}=await supabase.rpc("close_assessment_attempt",{
      p_attempt_id:attemptId,
      p_status:"abandoned",
    });
    if(abandonError)setError(abandonError.message);
    else{
      activeAttemptIdRef.current = null;
      setAttemptId(null);
      setAttemptQuestions([]);
      setStartedAt(null);
      setElapsedAttemptMilliseconds(0);
      setEvaluation(null);
      setResponse("");
      setMultiResponse([]);
      setQuestionIndex(0);
      setResponsesByQuestion({});
      setEvaluationsByQuestion({});
      setAnsweredQuestionIds([]);
    }
    setBusy(false);
  }

  async function finishAttempt() {
    if (!supabase || !attemptId) return;
    setBusy(true);
    setError("");
    const elapsedMilliseconds = elapsedAttemptMilliseconds + (startedAt === null ? 0 : Math.max(0, Date.now() - startedAt));
    const duration = Math.min(480, Math.floor(elapsedMilliseconds / 60000));
    const { error: finishError } = await supabase.rpc("close_assessment_attempt", {
      p_attempt_id: attemptId,
      p_status: "submitted",
    });
    if (finishError) {
      setError(finishError.message);
      setBusy(false);
      return;
    }
    activeAttemptIdRef.current = null;
    if (duration > 0) {
      const { data: sessionData, error: sessionError } = await supabase.rpc("record_study_session", {
        p_task_id: null,
        p_topic_id: topic?.id ?? null,
        p_activity_type: "practice",
        p_duration_minutes: duration,
        p_idempotency_key: attemptId,
        p_session_source: "practice_timer",
        p_notes: "Visible-tab practice attempt time; elapsed time only, not proof of attention.",
      });
      if (sessionError) setError(sessionError.message);
      else {
        const sessionId = sessionData?.[0]?.session_id;
        if (sessionId) {
          const { data: logged } = await supabase.from("study_sessions")
            .select("id,task_id,topic_id,activity_type,started_at,ended_at,duration_minutes,status,notes")
            .eq("id", sessionId).maybeSingle();
          if (logged) onStudySession(logged as Props["onStudySession"] extends (session: infer T) => void ? T : never);
        }
      }
    }
    let refreshedHistoryQuery = supabase.from("question_attempts")
      .select("id,question_id,response,is_correct,marks_awarded,max_marks,answered_at,assessment_questions!inner(prompt,topic_id,subtopic_id)")
      .eq("user_id", userId)
      .order("answered_at", { ascending: false })
      .limit(100);
    if (topic) {
      refreshedHistoryQuery = refreshedHistoryQuery.eq("assessment_questions.topic_id", topic.id);
      if (topic.subtopic_id) refreshedHistoryQuery = refreshedHistoryQuery.eq("assessment_questions.subtopic_id", topic.subtopic_id);
    }
    const { data: refreshedHistory, error: historyRefreshError } = await refreshedHistoryQuery;
    if (historyRefreshError) setError("Your attempt was submitted, but recent history could not refresh. Reopen Practice Centre to reload it.");
    else setAttemptHistory((refreshedHistory ?? []) as unknown as AttemptHistory[]);
    setFinished(true);
    setAttemptId(null);
    setStartedAt(null);
    setElapsedAttemptMilliseconds(0);
    onAttemptSaved();
    setBusy(false);
  }

  function nextQuestion() {
    if (questionIndex + 1 >= activeQuestions.length) {
      void finishAttempt();
      return;
    }
    selectQuestion(questionIndex + 1);
  }

  if (!topic && !mixedMode) {
    return <div className="practice-empty"><h3>Choose a syllabus topic</h3><p>Choose a topic from Learn or open Mixed Practice to work across published questions.</p></div>;
  }

  return (
    <div className="practice-workspace">
      <div className="practice-workspace-heading">
        <div><span className="eyebrow">{topic ? "TOPIC PRACTICE" : "MIXED PRACTICE"}</span><h3>{topic?.name ?? "Mixed practice"}</h3></div>
        <span className="practice-source-label">{practiceQuestions.length} reviewed check{practiceQuestions.length === 1 ? "" : "s"}</span>
      </div>
      {topic && <section className="pyq-library" aria-label="Official GATE paper source references">
        <div className="pyq-library-heading">
          <strong>Official GATE paper references</strong>
          <span>{topicPyqs.length} source reference{topicPyqs.length===1?"":"s"} · not scored in app</span>
        </div>
                  {topicPyqs.length > 0 ? (
                    <div className="pyq-reference-list">
                      {topicPyqs.map((item) => (
                        <article className="pyq-reference" key={item.id}>
                          <div className="pyq-reference-copy">
                            <strong>GATE {item.year} · {item.paper} · Q{item.questionNumber}</strong>
                            <small>{item.questionType} · {item.marks} mark{item.marks === 1 ? "" : "s"} · {item.concept}</small>
                          </div>
                          <div className="pyq-reference-links">
                            <a className="source-link" href={`${item.paperUrl}#page=${item.pdfPage}`} target="_blank" rel="noreferrer">Open question ↗</a>
                            <a className="source-link" href={item.answerKeyUrl} target="_blank" rel="noreferrer">Answer key ↗</a>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p>No subtopic-specific official question reference has been verified here. We will not guess a question number or attach an unrelated question.</p>
                  )}
                  <p className="pyq-source-note">These links open the original official papers and answer keys. They are source references only—not in-app questions, options or scored attempts. Topic mapping is an editorial guide, not a claim that every subtopic is covered.</p>
      </section>}
      {loading ? <p className="muted">Loading reviewed checks…</p> : error && <p className="form-message error-message" role="alert">{error}</p>}
      {finished ? (
        <div className="practice-result"><strong>{score.toFixed(2)} / {attemptQuestions.reduce((total, question) => total + Number(question.marks ?? 1), 0).toFixed(2)} marks</strong><p>Official GATE marking is applied to each checked answer, including MCQ negative marks. This is practice evidence, not a definitive mastery score.</p><button className="secondary-button" type="button" onClick={()=>{setFinished(false);setAttemptId(null);setAttemptQuestions([]);setQuestionIndex(0);setEvaluation(null);setScore(0);setResponsesByQuestion({});setEvaluationsByQuestion({});setAnsweredQuestionIds([]);setResponse("");setMultiResponse([]);}}>Try again</button></div>
      ) : questions.length === 0 && !loading ? (
        <div className="practice-empty">
          <h3>No in-app question set is published yet</h3>
          <p>{topic ? "No reviewed in-app questions are published for this topic yet. Official paper links above are source references only; they do not create an in-app question attempt." : "No reviewed in-app questions are published for mixed practice yet."}</p>
          <a className="source-link" href="https://gate2027.iitm.ac.in/download" target="_blank" rel="noreferrer">Open official GATE question-paper archive ↗</a>
        </div>
      ) : !attemptId ? (
        <div className="practice-start">
          <p>Questions shown here are reviewed and source-labelled. Each attempt is saved separately from topic coverage. Practice time counts only while this page is active and visible; it does not verify attention.</p>
          <div className="practice-question-tools" aria-label="Choose a practice set">
            <button className={reviewFilter === "all" ? "primary-button" : "secondary-button"} type="button" onClick={() => setReviewFilter("all")}>All questions ({questions.length})</button>
            <button className={reviewFilter === "incorrect" ? "primary-button" : "secondary-button"} type="button" onClick={() => setReviewFilter("incorrect")}>Review mistakes ({reviewSets.incorrect.length})</button>
            <button className={reviewFilter === "bookmarked" ? "primary-button" : "secondary-button"} type="button" onClick={() => setReviewFilter("bookmarked")}>Bookmarked ({questions.filter(question => bookmarkedIds.includes(question.id)).length})</button>
          </div>
          {practiceQuestions.length === 0 && reviewFilter !== "all" ? <p className="muted" role="status">{reviewFilter === "incorrect" ? "No previously incorrect questions in this set. New mistakes will appear here after you check answers." : "No bookmarked questions in this set yet. Bookmark a question to save it for later."}</p> : null}
          <button className="primary-button" type="button" disabled={busy || practiceQuestions.length===0} onClick={startAttempt}>{busy ? "Starting…" : reviewFilter === "incorrect" ? "Review mistakes" : reviewFilter === "bookmarked" ? "Practise bookmarks" : "Start quick check"}</button>
        </div>
      ) : currentQuestion ? (
        <div className="practice-question">
          <div className="practice-question-nav" aria-label="Question navigation">
             {activeQuestions.map((question,index)=><button key={question.id} type="button" className={index===questionIndex?"current":answeredQuestionIds.includes(question.id)?"answered":""} aria-current={index===questionIndex?"step":undefined} aria-label={`Question ${index+1}${answeredQuestionIds.includes(question.id)?" answered":""}`} disabled={busy} onClick={()=>selectQuestion(index)}>{index+1}{answeredQuestionIds.includes(question.id)?" ✓":""}</button>)}
           </div>
           <div className="practice-question-meta"><span>Question {questionIndex+1} of {activeQuestions.length} · {questionTypeLabel(currentQuestion.question_type)} · {currentQuestion.difficulty.toUpperCase()}</span><span>{currentQuestion.source_type === "official_pyq" ? "Official PYQ" : currentQuestion.source_type === "original" ? "Original practice" : "Curated practice"}{currentQuestion.source_type === "official_pyq" && currentQuestion.source_reference ? " · "+currentQuestion.source_reference : ""} · {currentQuestion.marks} mark{currentQuestion.marks === 1 ? "" : "s"}{currentQuestion.question_type === "single_choice" && currentQuestion.negative_marks > 0 ? " · −" + currentQuestion.negative_marks + " for wrong answer" : ""}</span></div>
          <div className="practice-question-tools"><button className="secondary-button" type="button" disabled={savingBookmark} onClick={() => void toggleBookmark(currentQuestion.id)}>{bookmarkedIds.includes(currentQuestion.id) ? "Bookmarked ✓" : "Bookmark question"}</button></div><p className="practice-question-prompt">{currentQuestion.prompt}</p>{currentQuestion.source_type === "official_pyq" && <p className="muted">The original question stays in the official paper. Open it, solve it, then record the option or numerical answer here.</p>}{currentQuestion.source_url && <a className="source-link" href={currentQuestion.source_url} target="_blank" rel="noreferrer">Open original question in official PDF ↗</a>}
          {currentQuestion.question_type === "single_choice" && <div className="practice-options">{currentOptions.map(option=><label key={option.value} className={evaluation && correctOptionValues(evaluation.correct_answer).includes(option.value) ? "is-correct-option" : ""}><input type="radio" name="practice-answer" value={option.value} checked={response===option.value} disabled={!!evaluation} onChange={()=>updateSingleResponse(option.value)}/><span><b>{option.value}.</b> {option.label}</span></label>)}</div>}
          {currentQuestion.question_type === "multi_select" && <div className="practice-options">{currentOptions.map(option=><label key={option.value} className={evaluation && correctOptionValues(evaluation.correct_answer).includes(option.value) ? "is-correct-option" : ""}><input type="checkbox" checked={multiResponse.includes(option.value)} disabled={!!evaluation} onChange={event=>updateMultiResponse(event.target.checked?[...multiResponse,option.value]:multiResponse.filter(value=>value!==option.value))}/><span><b>{option.value}.</b> {option.label}</span></label>)}</div>}
          {(currentQuestion.question_type === "numeric" || currentQuestion.question_type === "short_text") && <label className="practice-answer-input">{currentQuestion.question_type==="numeric"?"Your numerical answer":"Your answer"}<input value={response} disabled={!!evaluation} onChange={event=>updateSingleResponse(event.target.value)} placeholder={currentQuestion.question_type==="numeric"?"Enter a number":"Enter your answer"}/></label>}
          {evaluation && <div className={evaluation.is_correct?"practice-feedback correct":"practice-feedback incorrect"}><strong>{evaluation.is_correct?"Correct":"Not quite"} · {evaluation.marks_awarded > 0 ? "+" : ""}{Number(evaluation.marks_awarded).toFixed(2)} / {Number(evaluation.max_marks).toFixed(2)} marks</strong><p>Correct answer: {currentQuestion.question_type === "single_choice" || currentQuestion.question_type === "multi_select" ? correctOptionValues(evaluation.correct_answer).map(value => { const option = currentOptions.find(item => item.value === value); return option ? value + " — " + option.label : value; }).join(", ") : formatAnswer(evaluation.correct_answer)}</p><p>{evaluation.explanation}</p>{!evaluation.is_correct && <button className="secondary-button" type="button" disabled={mistakeAdded} onClick={() => void addMistakeToRevision()}>{mistakeAdded ? "Topic added to revision" : "Add this topic to revision"}</button>}{currentQuestion.answer_key_url && <a className="source-link" href={currentQuestion.answer_key_url} target="_blank" rel="noreferrer">Open official answer key ↗</a>}</div>}
          <><div className="practice-question-actions"><button className="secondary-button" type="button" disabled={busy} onClick={abandonAttempt}>Exit check</button>{!evaluation?<button className="primary-button" type="button" disabled={busy} onClick={submitAnswer}>{busy?"Checking…":"Check answer"}</button>:<button className="primary-button" type="button" disabled={busy} onClick={nextQuestion}>{questionIndex+1===activeQuestions.length?"Finish check":"Next question"}</button>}</div></>
        </div>
      ) : null}
      <section className="practice-history" aria-label="Recent practice attempts">
        <div className="pyq-library-heading"><strong>Recent attempts</strong><span>{attemptHistory.length} saved</span></div>
        {attemptHistory.length ? <div className="practice-history-list">{attemptHistory.map((item) => {
          const relation = Array.isArray(item.assessment_questions) ? item.assessment_questions[0] : item.assessment_questions;
          return <article className="practice-history-row" key={item.id}>
            <span className={item.is_correct ? "history-correct" : "history-incorrect"}>{item.is_correct ? "Correct" : "Incorrect"}</span>
            <span>{relation?.prompt ?? "Question attempt"}</span>
            <small>{Number(item.marks_awarded).toFixed(2)} / {Number(item.max_marks).toFixed(2)} · {new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:timezone}).format(new Date(item.answered_at))}</small>
          </article>;
        })}</div> : <p className="muted">Your saved attempts for this topic will appear here.</p>}
      </section>
    </div>
  );
}
