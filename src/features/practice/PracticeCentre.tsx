import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type Topic = { id: string; name: string; description: string | null; status:"not_started"|"learning"|"completed"; confidence:number|null };
type QuestionOption = string | { label?: string; value: string };
type AssessmentQuestion = {
  id: string;
  topic_id: string;
  question_type: "single_choice" | "multi_select" | "numeric" | "short_text";
  prompt: string;
  options: QuestionOption[];
  source_type: "original" | "official_pyq" | "curated_practice";
  source_reference: string | null;
  source_url: string | null;
  version: number;
};
type Evaluation = { is_correct: boolean; correct_answer: unknown; explanation: string };
type Props = {
  topic: Topic | null;
  userId: string;
  onStudySession: (session: { id: string; task_id: string | null; topic_id: string | null; activity_type: "practice"; started_at: string; ended_at: string | null; duration_minutes: number; status: "completed"; notes: string | null }) => void;
  onAttemptSaved: () => void;
  onConfidenceSaved: (topicId:string,confidence:number) => void;
};

function optionParts(option: QuestionOption, index: number) {
  if (typeof option === "string") return { label: option, value: option || String(index) };
  return { label: option.label ?? option.value, value: option.value };
}

function formatAnswer(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value ?? "No answer");
}

export default function PracticeCentre({ topic, userId, onStudySession, onAttemptSaved, onConfidenceSaved }: Props) {
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [multiResponse, setMultiResponse] = useState<string[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [reflectionConfidence,setReflectionConfidence]=useState("3");
  const [savingReflection,setSavingReflection]=useState(false);

  useEffect(() => {
    let alive = true;
    setQuestions([]);
    setAttemptId(null);
    setQuestionIndex(0);
    setResponse("");
    setMultiResponse([]);
    setEvaluation(null);
    setFinished(false);
    setScore(0);
    setReflectionConfidence(topic?.confidence==null?"3":String(topic.confidence));
    setError("");
    if (!topic || !supabase) return () => { alive = false; };
    setLoading(true);
    void (async () => {
      const { data, error: queryError } = await supabase.from("assessment_questions")
        .select("id,topic_id,question_type,prompt,options,source_type,source_reference,source_url,version")
        .eq("topic_id", topic.id)
        .eq("review_status", "published")
        .order("created_at");
      if (!alive) return;
      if (queryError) setError(queryError.message);
      else setQuestions((data ?? []) as AssessmentQuestion[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [topic?.id]);

  useEffect(()=>{setReflectionConfidence(topic?.confidence==null?"3":String(topic.confidence));},[topic?.id,topic?.confidence]);

  const currentQuestion = questions[questionIndex];
  const currentOptions = useMemo(() => (currentQuestion?.options ?? []).map(optionParts), [currentQuestion]);

  async function saveReflection() {
    if(!supabase||!topic)return;
    const confidence=Number(reflectionConfidence);
    if(!Number.isInteger(confidence)||confidence<1||confidence>5)return;
    setSavingReflection(true);setError("");
    const {error:saveError}=await supabase.from("topic_progress").upsert({
      user_id:userId,topic_id:topic.id,status:topic.status,confidence,updated_at:new Date().toISOString(),
    },{onConflict:"user_id,topic_id"});
    if(saveError)setError(saveError.message);
    else onConfidenceSaved(topic.id,confidence);
    setSavingReflection(false);
  }

  async function startAttempt() {
    if (!supabase || !topic || !userId || questions.length === 0) return;
    setBusy(true);
    setError("");
    const { data, error: createError } = await supabase.from("assessment_attempts")
      .insert({ user_id: userId, assessment_type: "quick_check", status: "in_progress" })
      .select("id")
      .single();
    if (createError) setError(createError.message);
    else {
      setAttemptId(data.id);
      setStartedAt(Date.now());
      setQuestionIndex(0);
      setEvaluation(null);
      setResponse("");
      setMultiResponse([]);
      setScore(0);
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
    const { data, error: answerError } = await supabase.rpc("evaluate_assessment_question", {
      p_attempt_id: attemptId,
      p_question_id: currentQuestion.id,
      p_response: answer,
    });
    if (answerError) setError(answerError.message);
    else {
      const result = (data?.[0] ?? data) as Evaluation;
      setEvaluation(result);
      if (result.is_correct) setScore((value) => value + 1);
    }
    setBusy(false);
  }

  async function abandonAttempt() {
    if(!supabase||!attemptId)return;
    setBusy(true);
    const {error:abandonError}=await supabase.from("assessment_attempts")
      .update({status:"abandoned"}).eq("id",attemptId).eq("user_id",userId);
    if(abandonError)setError(abandonError.message);
    else{
      setAttemptId(null);
      setEvaluation(null);
      setResponse("");
      setMultiResponse([]);
      setQuestionIndex(0);
    }
    setBusy(false);
  }

  async function finishAttempt() {
    if (!supabase || !attemptId || !topic) return;
    setBusy(true);
    setError("");
    const { error: finishError } = await supabase.from("assessment_attempts")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", attemptId)
      .eq("user_id", userId);
    if (finishError) {
      setError(finishError.message);
      setBusy(false);
      return;
    }
    const duration = Math.max(1, Math.min(480, Math.ceil(((Date.now() - (startedAt ?? Date.now())) / 60000))));
    const { data: sessionData, error: sessionError } = await supabase.rpc("record_study_session", {
      p_task_id: null,
      p_topic_id: topic.id,
      p_activity_type: "practice",
      p_duration_minutes: duration,
      p_notes: "Completed a reviewed quick-check assessment.",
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
    setFinished(true);
    setAttemptId(null);
    onAttemptSaved();
    setBusy(false);
  }

  function nextQuestion() {
    if (questionIndex + 1 >= questions.length) {
      void finishAttempt();
      return;
    }
    setQuestionIndex((index) => index + 1);
    setResponse("");
    setMultiResponse([]);
    setEvaluation(null);
    setError("");
  }

  if (!topic) {
    return <div className="practice-empty"><h3>Choose a syllabus topic</h3><p>Practice checks are attached to individual topics so the feedback stays relevant.</p></div>;
  }

  return (
    <div className="practice-workspace">
      <div className="practice-workspace-heading">
        <div><span className="eyebrow">TOPIC CHECK</span><h3>{topic.name}</h3></div>
        <span className="practice-source-label">{questions.length} reviewed check{questions.length === 1 ? "" : "s"}</span>
      </div>
      {loading ? <p className="muted">Loading reviewed checks…</p> : error && <p className="form-message error-message" role="alert">{error}</p>}
      {finished ? (
        <div className="practice-result"><strong>{score} / {questions.length}</strong><p>Correct answers in this attempt. This is a short checkpoint, not a definitive mastery score.</p><button className="secondary-button" type="button" onClick={()=>{setFinished(false);setAttemptId(null);setQuestionIndex(0);setEvaluation(null);setScore(0);}}>Try again</button></div>
      ) : questions.length === 0 && !loading ? (
        <div className="practice-empty">
          <h3>No reviewed questions published for this topic yet</h3>
          <p>We won't invent a question or label an unchecked answer as verified. Use this short self-practice routine until a reviewed check is available:</p>
          <ol><li>Explain the central concept without looking at notes.</li><li>Solve one related example from your textbook or trusted course material.</li><li>Write down the step where you felt uncertain and add the topic to revision.</li></ol>
          <div className="practice-reflection"><strong>Reflection check · not scored</strong><p>After practising, how confident are you explaining this topic without notes?</p><select value={reflectionConfidence} onChange={event=>setReflectionConfidence(event.target.value)}><option value="1">1 · Not confident yet</option><option value="2">2 · A little confident</option><option value="3">3 · Somewhat confident</option><option value="4">4 · Confident</option><option value="5">5 · Very confident</option></select><button className="secondary-button" type="button" disabled={savingReflection} onClick={saveReflection}>{savingReflection?"Saving…":"Save reflection"}</button><small>This updates only your self-reported confidence. It does not change syllabus coverage or mastery.</small></div>
          <a className="source-link" href="https://gate2027.iitm.ac.in/mock_test_links" target="_blank" rel="noreferrer">Official GATE 2027 mock-test links ↗</a>
        </div>
      ) : !attemptId ? (
        <div className="practice-start"><p>Questions shown here are reviewed and source-labelled. Each attempt is saved separately from topic coverage.</p><button className="primary-button" type="button" disabled={busy || questions.length===0} onClick={startAttempt}>{busy ? "Starting…" : "Start quick check"}</button></div>
      ) : currentQuestion ? (
        <div className="practice-question">
          <div className="practice-question-meta"><span>Question {questionIndex+1} of {questions.length}</span><span>{currentQuestion.source_type === "official_pyq" ? "Official PYQ" : currentQuestion.source_type === "original" ? "Original practice" : "Curated practice"}{currentQuestion.source_reference ? " · "+currentQuestion.source_reference : ""} · v{currentQuestion.version}</span></div>
          <p className="practice-question-prompt">{currentQuestion.prompt}</p>
          {currentQuestion.question_type === "single_choice" && <div className="practice-options">{currentOptions.map(option=><label key={option.value}><input type="radio" name="practice-answer" value={option.value} checked={response===option.value} disabled={!!evaluation} onChange={()=>setResponse(option.value)}/><span>{option.label}</span></label>)}</div>}
          {currentQuestion.question_type === "multi_select" && <div className="practice-options">{currentOptions.map(option=><label key={option.value}><input type="checkbox" checked={multiResponse.includes(option.value)} disabled={!!evaluation} onChange={event=>setMultiResponse(current=>event.target.checked?[...current,option.value]:current.filter(value=>value!==option.value))}/><span>{option.label}</span></label>)}</div>}
          {(currentQuestion.question_type === "numeric" || currentQuestion.question_type === "short_text") && <label className="practice-answer-input">{currentQuestion.question_type==="numeric"?"Your numerical answer":"Your answer"}<input value={response} disabled={!!evaluation} onChange={event=>setResponse(event.target.value)} placeholder={currentQuestion.question_type==="numeric"?"Enter a number":"Enter your answer"}/></label>}
          {evaluation && <div className={evaluation.is_correct?"practice-feedback correct":"practice-feedback incorrect"}><strong>{evaluation.is_correct?"Correct":"Not quite"}</strong><p>Answer: {formatAnswer(evaluation.correct_answer)}</p><p>{evaluation.explanation}</p></div>}
          <>{currentQuestion.source_url && <a className="source-link" href={currentQuestion.source_url} target="_blank" rel="noreferrer">Open question source ↗</a>}<div className="practice-question-actions"><button className="secondary-button" type="button" disabled={busy} onClick={abandonAttempt}>Exit check</button>{!evaluation?<button className="primary-button" type="button" disabled={busy} onClick={submitAnswer}>{busy?"Checking…":"Check answer"}</button>:<button className="primary-button" type="button" disabled={busy} onClick={nextQuestion}>{questionIndex+1===questions.length?"Finish check":"Next question"}</button>}</div></>
        </div>
      ) : null}
    </div>
  );
}
