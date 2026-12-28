import { useMemo, useState, type FormEvent } from "react";
import { buildStudyDiagnosis, type MentorAttempt, type MentorPrerequisite, type MentorRevision, type MentorTask, type MentorTopic } from "../../domain/learning/studyMentor";

type Message = { role: "user" | "assistant"; content: string; sources?: { title: string; url: string; provider?: string; topicName?: string; coverageScope?: string }[] };
type Props = {
  accessToken: string;
  examYear: number;
  syllabusVersion: string;
  dailyMinutes: number;
  timezone: string;
  today: string;
  topics: MentorTopic[];
  attempts: MentorAttempt[];
  revisions: MentorRevision[];
  tasks: MentorTask[];
  prerequisites: MentorPrerequisite[];
  studySessions: { activityType: string; durationMinutes: number; date: string }[];
  onOpenTopic: (topicId: string) => void;
  onAddTask: (topicId: string, minutes: number, reason: string, date: string, title: string) => void;
};
const quickPrompts = [
  "Explain a GATE CS concept from first principles.",
  "Help me understand why I am getting questions wrong.",
  "Teach me a topic using an example, then test my understanding.",
];

export default function StudyMentor(props: Props) {
  const diagnosis = useMemo(() => buildStudyDiagnosis({
    today: props.today,
    dailyMinutes: props.dailyMinutes,
    topics: props.topics,
    attempts: props.attempts,
    revisions: props.revisions,
    tasks: props.tasks,
    prerequisites: props.prerequisites,
  }), [props.today, props.dailyMinutes, props.topics, props.attempts, props.revisions, props.tasks, props.prerequisites]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"tutor" | "diagnose" | "plan">("tutor");
  const [notice, setNotice] = useState("");
  const topicName = (id: string) => props.topics.find(topic => topic.id === id)?.name ?? "Syllabus topic";
  const context = useMemo(() => ({
    examYear: props.examYear,
    syllabusVersion: props.syllabusVersion,
    dailyAvailableMinutes: diagnosis.availableMinutes,
    timezone: props.timezone,
    today: props.today,
    topicCount: props.topics.length,
    topicCatalog: props.topics.slice(0, 50).map(topic => ({ id: topic.id, name: topic.name, subject: topic.subjectName })),
    topics: diagnosis.nextActions.slice(0, 12).map(item => ({
      id: item.topic.id, name: item.topic.name, subject: item.topic.subjectName, status: item.topic.status,
      confidence: item.topic.confidence, recentCheckedAnswers: item.attempts,
      recentCorrectAnswers: item.correct, accuracy: item.accuracy,
      revisionDue: item.dueRevision, recommendationReason: item.reason,
    })),
    weakTopics: diagnosis.weakTopics.slice(0, 8).map(item => ({
      name: item.topic.name, subject: item.topic.subjectName,
      correct: item.correct, attempts: item.attempts, accuracy: item.accuracy,
    })),
    dueRevisions: diagnosis.dueTopics.slice(0, 8).map(item => item.topic.name),
    recentTaskCount: props.tasks.slice(0, 10).length,
    recentStudyMinutes: props.studySessions.slice(0, 30).reduce((sum, item) => sum + item.durationMinutes, 0),
    proposedPlan: diagnosis.plan.map(item => ({ topic: topicName(item.topicId), minutes: item.minutes, reason: item.reason })),
    evidenceNote: "Only recent saved checked attempts, saved revision dates, and student-reported topic status are represented. This is not a mastery or exam-rank prediction.",
  }), [props.examYear, props.syllabusVersion, props.dailyMinutes, props.timezone, props.today, props.topics, props.tasks, props.studySessions, diagnosis]);
  async function sendMessage(event?: FormEvent, preset?: string) {
    event?.preventDefault();
    const text = (preset ?? draft).trim();
    if (!text || busy) return;
    const nextMessages = [...messages, { role: "user" as const, content: text }].slice(-10);
    setMessages(nextMessages);
    setDraft("");
    setNotice("");
    setBusy(true);
    try {
      const response = await fetch("/api/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${props.accessToken}` },
        body: JSON.stringify({ mode, messages: nextMessages.slice(-8), context }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = typeof payload.error === "string" ? payload.error : "The mentor could not respond right now.";
        setNotice(detail);
        return;
      }
      if (typeof payload.reply !== "string" || !payload.reply.trim()) throw new Error("The mentor returned an empty response. Please try again.");
      const sources = Array.isArray(payload.sources) ? payload.sources.filter((source: unknown) => source && typeof source === "object" && typeof (source as { title?: unknown }).title === "string" && typeof (source as { url?: unknown }).url === "string" && (source as { url: string }).url.startsWith("https://")).slice(0, 6) : [];
      setMessages(current => [...current, { role: "assistant" as const, content: payload.reply.slice(0, 7000), sources }].slice(-12));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Connection failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mentor-page" aria-labelledby="mentor-title">
      <div className="mentor-intro">
        <span className="eyebrow"><span className="status-dot" /> PERSONAL STUDY GUIDANCE</span>
        <h1 id="mentor-title">Your study<br /><span>mentor.</span></h1>
        <p>Understand concepts, learn from your practice evidence, and decide what to study next. Your saved progress stays under your control.</p>
      </div>

      <section className="mentor-diagnosis" aria-labelledby="diagnosis-title">
        <div className="section-heading"><div><span className="eyebrow">PHASE 2 · LEARNING DIAGNOSIS</span><h2 id="diagnosis-title">What your recent activity suggests</h2></div><span className="section-count">{diagnosis.checkedAnswers} checked answers analysed</span></div>
        <p className="section-help">This diagnosis uses up to 200 recent saved attempts, counts only the latest answer per question, and checks scheduled revision dates. Small samples are not treated as proof of mastery.</p>
        <div className="mentor-metrics">
          <article><span>WEAK TOPICS</span><strong>{diagnosis.weakTopics.length}</strong><small>At least 3 recent attempts and 2 incorrect answers</small></article>
          <article><span>REVISION DUE</span><strong>{diagnosis.dueTopics.length}</strong><small>Saved reviews due today or earlier</small></article>
          <article><span>AVAILABLE TODAY</span><strong>{diagnosis.availableMinutes} min</strong><small>After existing commitments and completed work</small></article>
        </div>
        <div className="mentor-evidence-list">
          {diagnosis.weakTopics.length ? diagnosis.weakTopics.slice(0, 4).map(item => (
            <article key={item.topic.id}>
              <div><strong>{item.topic.name}</strong><small>{item.topic.subjectName} · {item.correct}/{item.attempts} recent checked answers correct</small></div>
              <span className="mentor-evidence-low">{Math.round((item.accuracy ?? 0) * 100)}% recent accuracy</span>
              <button type="button" className="secondary-button" onClick={() => props.onOpenTopic(item.topic.id)}>Study topic</button>
            </article>
          )) : <div className="mentor-empty"><strong>No reliable weak-topic signal yet.</strong><p>Keep practising. A topic appears here only after enough saved attempts exist to make the signal useful.</p></div>}
          {diagnosis.dueTopics.length > 0 && <p className="mentor-inline-note">You also have {diagnosis.dueTopics.length} due revision topic{diagnosis.dueTopics.length === 1 ? "" : "s"} in your saved queue.</p>}
        </div>
      </section>

      <section className="mentor-plan" aria-labelledby="adaptive-plan-title">
        <div className="section-heading"><div><span className="eyebrow">PHASE 3 · ADAPTIVE NEXT STEPS</span><h2 id="adaptive-plan-title">A realistic next session plan</h2></div><span className="section-count">Up to {diagnosis.availableMinutes} min</span></div>
        <p className="section-help">Priority order: due revision, repeated practice difficulty, continuing an active topic, then new coverage. Existing tasks are not duplicated. Nothing is saved until you choose to add it.</p>
        {diagnosis.plan.length ? <div className="mentor-plan-list">{diagnosis.plan.map((item, index) => (
          <article key={item.topicId}>
            <div className="mentor-plan-number">{String(index + 1).padStart(2, "0")}</div>
            <div className="mentor-plan-copy"><strong>{item.title}</strong><small>{item.reason}</small><span>{item.minutes} minutes · {topicName(item.topicId)}</span></div>
            <div className="mentor-plan-actions">
              <button type="button" className="secondary-button" onClick={() => props.onOpenTopic(item.topicId)}>Open topic</button>
              <button type="button" className="primary-button" onClick={() => props.onAddTask(item.topicId, item.minutes, item.reason, props.today, item.title)}>Add to plan</button>
            </div>
          </article>
        ))}</div> : <div className="mentor-empty"><strong>Your current plan already covers the suggested topics, or no study time is available.</strong><p>Review your planner or adjust your daily availability if your schedule has changed.</p></div>}
        <p className="mentor-budget-note">{diagnosis.remainingMinutes} minutes left unallocated. The system deliberately avoids filling every minute just to make a plan look busy.</p>
      </section>

      <section className="mentor-chat" aria-labelledby="mentor-chat-title">
        <div className="section-heading"><div><span className="eyebrow">PHASE 1 · AI CONCEPT TUTOR</span><h2 id="mentor-chat-title">Ask your mentor</h2></div><span className="section-count">Private session · Not saved</span></div>
        <p className="section-help">Ask for a beginner-friendly explanation, a worked example, a misconception check or a guided study session. The mentor receives a limited learning snapshot and can surface reviewed resource links, not your account credentials or chat history.</p>
        <div className="mentor-mode-switch" role="group" aria-label="Mentor mode">
          <button type="button" className={mode === "tutor" ? "active" : ""} onClick={() => setMode("tutor")}>Teach me</button>
          <button type="button" className={mode === "diagnose" ? "active" : ""} onClick={() => setMode("diagnose")}>Analyse my progress</button>
          <button type="button" className={mode === "plan" ? "active" : ""} onClick={() => setMode("plan")}>Plan my study</button>
        </div>
        <div className="mentor-chat-window" aria-live="polite">
          {messages.length === 0 ? <div className="mentor-chat-welcome"><span className="mentor-spark">✳</span><strong>Let's make a difficult topic clearer.</strong><p>Try one of these starting points:</p><div className="mentor-quick-prompts">{quickPrompts.map(prompt => <button type="button" key={prompt} disabled={busy} onClick={() => void sendMessage(undefined, prompt)}>{prompt}</button>)}</div></div> : messages.map((message, index) => <article className={`mentor-message ${message.role}`} key={index}><span>{message.role === "assistant" ? "MENTOR" : "YOU"}</span><p>{message.content}</p>{message.sources?.length ? <div className="mentor-message-sources"><strong>Related reviewed resources</strong>{message.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer"><span>{source.title}</span><small>{source.provider ?? source.topicName ?? "Learning resource"}{source.coverageScope === "supplementary" ? " · Additional learning" : " · Topic support"}</small></a>)}</div> : null}</article>)}
          {busy && <div className="mentor-thinking" role="status">Thinking through your question…</div>}
        </div>
        {notice && <p className="form-message error-message" role="alert">{notice}</p>}
        <form className="mentor-compose" onSubmit={sendMessage}>
          <label htmlFor="mentor-question">Your question</label>
          <textarea id="mentor-question" value={draft} onChange={event => setDraft(event.target.value)} maxLength={1600} rows={3} placeholder="e.g. Explain deadlock detection with a small example…" disabled={busy} />
          <div><small>{draft.length}/1600 · Avoid sharing personal or account information.</small><button type="submit" className="primary-button" disabled={busy || !draft.trim()}>{busy ? "Thinking…" : "Ask mentor"}</button></div>
        </form>
        <p className="mentor-disclaimer">AI can make mistakes. Verify important formulas, definitions and exam claims against reviewed learning resources and official GATE material. AI explanations are not official GATE answers.</p>
      </section>
    </section>
  );
}
