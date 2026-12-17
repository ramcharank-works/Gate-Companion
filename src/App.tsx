import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type AuthMode = "login" | "signup" | "reset";
type TopicStatus = "not_started" | "learning" | "completed";
type Topic = { id: string; name: string; description: string | null; sort_order: number; status: TopicStatus };
type Subject = { id: string; name: string; sort_order: number; topics: Topic[] };
type Profile = { display_name: string | null; exam_year: number | null };

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loadingSyllabus, setLoadingSyllabus] = useState(false);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [savingTopic, setSavingTopic] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setCheckingSession(false);
      return;
    }
    let alive = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setCheckingSession(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session?.user || !supabase) {
      setProfile(null);
      setSubjects([]);
      return;
    }
    let alive = true;
    async function loadStudentWorkspace() {
      setLoadingSyllabus(true);
      setError("");
      try {
        const [profileResult, branchResult] = await Promise.all([
          supabase!.from("student_profiles").select("display_name, exam_year").eq("id", session!.user.id).maybeSingle(),
          supabase!.from("exam_branches").select("id").eq("code", "CS").single(),
        ]);
        if (profileResult.error) throw profileResult.error;
        if (branchResult.error) throw branchResult.error;
        if (alive) setProfile(profileResult.data as Profile | null);

        const versionResult = await supabase!
          .from("syllabus_versions")
          .select("id")
          .eq("branch_id", branchResult.data.id)
          .eq("version_label", "GATE 2027")
          .eq("review_status", "published")
          .single();
        if (versionResult.error) throw versionResult.error;

        const subjectResult = await supabase!
          .from("subjects")
          .select("id, name, sort_order")
          .eq("syllabus_version_id", versionResult.data.id)
          .order("sort_order");
        if (subjectResult.error) throw subjectResult.error;
        const subjectRows = subjectResult.data ?? [];
        const subjectIds = subjectRows.map((subject: { id: string }) => subject.id);

        if (subjectIds.length === 0) {
          if (alive) setSubjects([]);
          return;
        }

        const [topicResult, progressResult] = await Promise.all([
          supabase!.from("topics").select("id, subject_id, name, description, sort_order").in("subject_id", subjectIds).order("sort_order"),
          supabase!.from("topic_progress").select("topic_id, status").eq("user_id", session!.user.id),
        ]);
        if (topicResult.error) throw topicResult.error;
        if (progressResult.error) throw progressResult.error;

        const statusByTopic = new Map<string, TopicStatus>(
          (progressResult.data ?? []).map((row: { topic_id: string; status: TopicStatus }) => [row.topic_id, row.status] as [string, TopicStatus]),
        );
        const topicsBySubject = new Map<string, Topic[]>();
        for (const topic of topicResult.data ?? []) {
          const list = topicsBySubject.get(topic.subject_id) ?? [];
          list.push({
            id: topic.id,
            name: topic.name,
            description: topic.description,
            sort_order: topic.sort_order,
            status: statusByTopic.get(topic.id) ?? "not_started",
          });
          topicsBySubject.set(topic.subject_id, list);
        }
        const hydrated = subjectRows.map((subject: { id: string; name: string; sort_order: number }) => ({
          ...subject,
          topics: topicsBySubject.get(subject.id) ?? [],
        }));
        if (alive) setSubjects(hydrated);
      } catch (caught) {
        if (alive) setError(caught instanceof Error ? caught.message : "Could not load your student workspace.");
      } finally {
        if (alive) setLoadingSyllabus(false);
      }
    }
    loadStudentWorkspace();
    return () => { alive = false; };
  }, [session?.user.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (authError) throw authError;
        setMessage(data.session
          ? "Your account is ready. Welcome to Gate Companion."
          : "Account request received. Check your email to verify your address, then sign in.");
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        setMessage("Signed in successfully.");
      } else {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (authError) throw authError;
        setMessage("If an account exists for that email, a password-reset link has been sent.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function updateTopicStatus(topic: Topic, nextStatus: TopicStatus) {
    if (!supabase || !session?.user) return;
    setSavingTopic(topic.id);
    setError("");
    const { error: saveError } = await supabase.from("topic_progress").upsert({
      user_id: session.user.id,
      topic_id: topic.id,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,topic_id" });
    if (saveError) {
      setError(saveError.message);
    } else {
      setSubjects((current) => current.map((subject) => ({
        ...subject,
        topics: subject.topics.map((item) => item.id === topic.id ? { ...item, status: nextStatus } : item),
      })));
    }
    setSavingTopic(null);
  }

  async function handleSignOut() {
    if (!supabase) return;
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  const totalTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.length, 0), [subjects]);
  const completedTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.filter((topic) => topic.status === "completed").length, 0), [subjects]);
  const learningTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.filter((topic) => topic.status === "learning").length, 0), [subjects]);
  const percentComplete = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const title = mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Welcome back";
  const submitLabel = mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in";

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="Gate Companion home">
          <span className="brand-mark">G</span>
          <span>GATE<span className="brand-light">COMPANION</span></span>
        </a>
        <span className="header-caption">YOUR PREPARATION, WITH DIRECTION</span>
      </header>

      {!isSupabaseConfigured ? (
        <section className="setup-panel">
          <span className="eyebrow"><span className="status-dot" /> FOUNDATION BUILD · AUTH SETUP</span>
          <h1>One system.<br /><span>One step at a time.</span></h1>
          <p className="setup-copy">The application is ready for its Supabase connection. Add the two public project settings to the deployment environment to activate student accounts.</p>
          <div className="setup-code"><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code></div>
          <p className="setup-note">Use the Supabase Project URL and publishable/anon key only. Never use the service-role or secret key in the browser.</p>
        </section>
      ) : checkingSession ? (
        <section className="auth-panel"><p className="muted">Checking your session…</p></section>
      ) : session ? (
        <section className="dashboard-panel">
          <span className="eyebrow"><span className="status-dot" /> STUDENT SPACE · GATE 2027</span>
          <h1>{profile?.display_name ? `Welcome, ${profile.display_name.split(" ")[0]}.` : "Your preparation"}<br /><span>starts here.</span></h1>
          <p className="setup-copy">Signed in as <strong>{session.user.email}</strong>. Your syllabus progress is saved to your account.</p>
          <div className="progress-overview">
            <div className="progress-heading"><div><span className="eyebrow">YOUR SYLLABUS</span><h2>Preparation progress</h2></div><strong>{percentComplete}%</strong></div>
            <div className="progress-track"><span style={{ width: `${percentComplete}%` }} /></div>
            <div className="progress-stats"><span>{completedTopics} completed</span><span>{learningTopics} learning</span><span>{totalTopics} topics</span></div>
          </div>

          <div className="section-heading"><div><span className="eyebrow">OFFICIAL SYLLABUS</span><h2>GATE CS · 2027</h2></div><span className="section-count">{subjects.length} subjects</span></div>
          {loadingSyllabus ? <p className="muted">Loading your syllabus…</p> : subjects.length === 0 ? (
            <div className="empty-state"><h3>Syllabus is not available yet</h3><p>We couldn't find the published GATE 2027 syllabus. Check that migration 004 has been run in Supabase.</p></div>
          ) : (
            <div className="subject-list">
              {subjects.map((subject, index) => {
                const done = subject.topics.filter((topic) => topic.status === "completed").length;
                const isExpanded = expandedSubject === subject.id;
                return (
                  <article className="subject-card" key={subject.id}>
                    <button className="subject-toggle" type="button" aria-expanded={isExpanded} onClick={() => setExpandedSubject(isExpanded ? null : subject.id)}>
                      <span className="subject-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="subject-main"><strong>{subject.name}</strong><small>{done}/{subject.topics.length} topics completed</small></span>
                      <span className="subject-chevron">{isExpanded ? "−" : "+"}</span>
                    </button>
                    {isExpanded && <div className="topic-list">
                      {subject.topics.map((topic) => (
                        <div className="topic-row" key={topic.id}>
                          <div className="topic-copy"><strong>{topic.name}</strong>{topic.description && <p>{topic.description}</p>}</div>
                          <select aria-label={`Progress for ${topic.name}`} value={topic.status} disabled={savingTopic === topic.id} onChange={(event) => updateTopicStatus(topic, event.target.value as TopicStatus)}>
                            <option value="not_started">Not started</option>
                            <option value="learning">Learning</option>
                            <option value="completed">Completed</option>
                          </select>
                        </div>
                      ))}
                    </div>}
                  </article>
                );
              })}
            </div>
          )}
          <div className="dashboard-actions"><a className="source-link" href="https://gate2027.iitm.ac.in/exam_papers_and_syllabus" target="_blank" rel="noreferrer">Official IIT Madras syllabus ↗</a><button className="secondary-button signout-button" onClick={handleSignOut}>Sign out</button></div>
        </section>
      ) : (
        <section className="auth-layout">
          <div className="auth-intro">
            <span className="eyebrow"><span className="status-dot" /> BUILT FOR THE LONG GAME</span>
            <h1>Make every<br /><span>study session count.</span></h1>
            <p className="setup-copy">A focused preparation companion for GATE CSE aspirants. Understand your syllabus, plan your time, and keep moving forward.</p>
            <div className="auth-points"><span>01 · Know your syllabus</span><span>02 · Plan your preparation</span><span>03 · Track real progress</span></div>
          </div>
          <div className="auth-panel">
            <div className="auth-panel-heading"><span className="eyebrow">STUDENT ACCOUNT</span><h2>{title}</h2><p>{mode === "signup" ? "Start building a preparation routine that works for you." : mode === "reset" ? "Enter your account email and we'll send a reset link." : "Continue your preparation from where you left off."}</p></div>
            <form onSubmit={handleSubmit} className="auth-form">
              {mode === "signup" && <label><span>Your name</span><input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Enter your name" required maxLength={80} /></label>}
              <label><span>Email address</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
              {mode !== "reset" && <label><span>Password</span><input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>}
              {error && <p className="form-message error-message" role="alert">{error}</p>}
              {message && <p className="form-message success-message" role="status">{message}</p>}
              <button className="primary-button" type="submit" disabled={busy}>{busy ? "Please wait…" : submitLabel}</button>
            </form>
            <div className="auth-switches">{mode === "login" ? <><button type="button" onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Create an account</button><button type="button" onClick={() => { setMode("reset"); setError(""); setMessage(""); }}>Forgot password?</button></> : <button type="button" onClick={() => { setMode("login"); setError(""); setMessage(""); }}>Back to sign in</button>}</div>
          </div>
        </section>
      )}
      {error && session && <p className="form-message error-message dashboard-error" role="alert">{error}</p>}
      <footer className="app-footer"><span>GATE COMPANION</span><span>PREPARATION IS A PROCESS. MAKE IT COUNT.</span></footer>
    </main>
  );
}
