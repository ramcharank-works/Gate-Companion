import { lazy, Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import TodayGuide from "./features/today/TodayGuide";
import StudyStreak from "./features/progress/StudyStreak";
import PreparationReports from "./features/progress/PreparationReports";
const PracticeCentre = lazy(() => import("./features/practice/PracticeCentre"));
const TopicSupport = lazy(() => import("./features/topics/TopicSupport"));
const RGUKTCurriculum = lazy(() => import("./features/topics/RGUKTCurriculum"));
const StudyMentor = lazy(() => import("./features/mentor/StudyMentor"));
import { buildSevenDayPlan } from "./domain/planning/sevenDayPlan";
import { transitionTask } from "./domain/planning/taskLifecycle";
import { FOCUS_SESSION_SECONDS, getElapsedFocusSeconds, getRecordableFocusMinutes, getRemainingFocusSeconds } from "./domain/learning/focusTimer";

type AuthMode = "login" | "signup" | "reset" | "update-password";
type TopicStatus = "not_started" | "learning" | "completed";
type Topic = { id: string; name: string; description: string | null; sort_order: number; status: TopicStatus; confidence: number | null; code?: string | null; parent_id?: string | null; node_type?: "topic" | "subtopic"; subtopics?: Topic[]; subtopic_id?: string | null; questionCount?: number };
type Subject = { id: string; name: string; sort_order: number; topics: Topic[] };
type Profile = { display_name: string | null; exam_year: number | null; branch_id: string | null; daily_available_minutes: number | null; timezone?: string };
type ExamBranch = { id: string; code: string; name: string };
type StudyTask = { id:string; title:string; topic_id:string|null; plan_id:string|null; scheduled_date:string; estimated_minutes:number|null; status:"pending"|"in_progress"|"paused"|"completed"|"cancelled"; completed_at:string|null; started_at:string|null; actual_minutes:number|null; origin:"manual"|"recommendation"|"weekly_plan"; generation_key:string|null; recommendation_reason:string|null; is_pinned:boolean; is_user_edited:boolean; updated_at:string };
type StudyPlan = { id:string; title:string; start_date:string|null; target_date:string|null; status:"active"|"paused"|"completed"|"archived" };
type PlannerTab = "today"|"overdue"|"upcoming"|"completed";
type WorkspacePage = "today" | "plan" | "learn" | "practice" | "revise" | "progress" | "settings" | "mentor";
type RevisionItem = { id:string; topic_id:string; due_at:string; interval_days:number; last_reviewed_at:string|null; review_count:number; status:"scheduled"|"completed" };
type RevisionEvent = { id:string; revision_item_id:string|null; topic_id:string; reviewed_at:string; quality:"again"|"hard"|"good"|"easy"; duration_minutes:number|null; notes:string|null };
type StudySession = { id:string; task_id:string|null; topic_id:string|null; activity_type:"learning"|"practice"|"revision"|"lecture"|"other"; started_at:string; ended_at:string|null; duration_minutes:number; status:"completed"|"interrupted"; notes:string|null };
type QuestionAttempt = { id:string; question_id:string; is_correct:boolean; answered_at:string; assessment_questions?:{topic_id:string}|{topic_id:string}[]|null };
type TopicPrerequisite = { topic_id:string; prerequisite_topic_id:string; relationship_type:"strong"|"recommended" };
const localDate = () => { const d=new Date(); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
const dateOffset = (baseDate:string, days:number) => { const [year,month,day]=baseDate.split("-").map(Number); return new Date(Date.UTC(year,month-1,day+days)).toISOString().slice(0,10); };
const zonedDateTimeToIso = (date:string,time:string,timezone:string) => { const [year,month,day]=date.split("-").map(Number); const [hour,minute]=time.split(":").map(Number); const target=Date.UTC(year,month-1,day,hour,minute); const parts=new Intl.DateTimeFormat("en-US",{timeZone:timezone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(target)); const values=Object.fromEntries(parts.map(part=>[part.type,part.value])); const represented=Date.UTC(Number(values.year),Number(values.month)-1,Number(values.day),Number(values.hour),Number(values.minute)); return new Date(target-(represented-target)).toISOString(); };
const dateInTimezone = (dateTime:string, timezone:string = "Asia/Kolkata") => new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(dateTime));
const formatDateInTimezone = (dateTime:string, timezone:string) => new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:timezone}).format(new Date(dateTime));
const formatDateOnly = (date:string) => new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"));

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
  const [branches, setBranches] = useState<ExamBranch[]>([]);
  const [onboardingName, setOnboardingName] = useState("");
  const [onboardingBranchId, setOnboardingBranchId] = useState("");
  const [onboardingExamYear, setOnboardingExamYear] = useState("2029");
  const [dailyAvailableMinutes, setDailyAvailableMinutes] = useState("120");
  const [savingProfile, setSavingProfile] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [syllabusVersionLabel, setSyllabusVersionLabel] = useState<string | null>(null);
  const [loadingSyllabus, setLoadingSyllabus] = useState(false);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [savingTopic, setSavingTopic] = useState<string | null>(null);
  const [tasks,setTasks]=useState<StudyTask[]>([]);
  const [activePlan,setActivePlan]=useState<StudyPlan|null>(null);
  const [generatingPlan,setGeneratingPlan]=useState(false);
  const [loadingTasks,setLoadingTasks]=useState(false);
  const [savingTask,setSavingTask]=useState(false);
  const [savingTaskSessionId,setSavingTaskSessionId]=useState<string|null>(null);
  const [plannerTab,setPlannerTab]=useState<PlannerTab>("today");
  const [taskTitle,setTaskTitle]=useState("");
  const [taskTopic,setTaskTopic]=useState("");
  const [taskDate,setTaskDate]=useState(localDate());
  const [taskMinutes,setTaskMinutes]=useState("45");
  const [editingTaskId,setEditingTaskId]=useState<string|null>(null);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [focusSeconds, setFocusSeconds] = useState(FOCUS_SESSION_SECONDS);
  const [focusElapsedSeconds, setFocusElapsedSeconds] = useState(0);
  const [focusRunning, setFocusRunning] = useState(false);
  const [savingFocusSession, setSavingFocusSession] = useState(false);
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [revisionEvents, setRevisionEvents] = useState<RevisionEvent[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [questionAttempts, setQuestionAttempts] = useState<QuestionAttempt[]>([]);
  const [topicPrerequisites, setTopicPrerequisites] = useState<TopicPrerequisite[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [focusStartedAt, setFocusStartedAt] = useState<string | null>(null);
  const [savingRevision, setSavingRevision] = useState<string|null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activePage, setActivePage] = useState<WorkspacePage>("today");
  const [studyReturnPage, setStudyReturnPage] = useState<WorkspacePage>("learn");
  const [practiceTopic, setPracticeTopic] = useState<Topic|null>(null);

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
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setMode("update-password");
        setPassword("");
        setError("");
        setMessage("");
      }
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
      setSyllabusVersionLabel(null);
      return;
    }
    let alive = true;
    async function loadStudentWorkspace() {
      setLoadingSyllabus(true);
      setError("");
      try {
        const [profileResult, branchResult] = await Promise.all([
          supabase!.from("student_profiles").select("display_name, exam_year, branch_id, daily_available_minutes, timezone").eq("id", session!.user.id).maybeSingle(),
          supabase!.from("exam_branches").select("id, code, name").order("name"),
        ]);
        if (profileResult.error) throw profileResult.error;
        if (branchResult.error) throw branchResult.error;
        const profileData = profileResult.data as Profile | null;
        const branchRows = (branchResult.data ?? []) as ExamBranch[];
        const activeBranch = branchRows.find((branch) => branch.id === profileData?.branch_id)
          ?? branchRows.find((branch) => branch.code === "CS")
          ?? branchRows[0];
        if (!activeBranch) throw new Error("No exam branch is available yet. Please try again later.");
        if (alive) {
          setProfile(profileData);
          setBranches(branchRows);
          setOnboardingName(profileData?.display_name ?? String(session!.user.user_metadata?.display_name ?? session!.user.email?.split("@")[0] ?? ""));
          setOnboardingBranchId(profileData?.branch_id ?? activeBranch.id);
          setOnboardingExamYear(String(profileData?.exam_year ?? 2029));
          setDailyAvailableMinutes(String(profileData?.daily_available_minutes ?? 120));
          setTaskDate(dateInTimezone(new Date().toISOString(),profileData?.timezone??Intl.DateTimeFormat().resolvedOptions().timeZone??"Asia/Kolkata"));
        }

        const versionResult = await supabase!
          .from("syllabus_versions")
          .select("id, version_label, effective_year")
          .eq("branch_id", activeBranch.id)
          .eq("review_status", "published")
          .lte("effective_year", profileData?.exam_year ?? 2029)
          .order("effective_year", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (versionResult.error) throw versionResult.error;
        if (!versionResult.data) {
          if (alive) { setSubjects([]); setSyllabusVersionLabel(null); }
          throw new Error("No published syllabus is available for this paper and target exam year yet. Choose a later target year or check back after a syllabus is reviewed.");
        }
        if (alive) setSyllabusVersionLabel(versionResult.data.version_label);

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

        const [topicResult, progressResult, questionResult] = await Promise.all([
          supabase!.from("topics").select("id, subject_id, parent_id, code, node_type, name, description, sort_order").in("subject_id", subjectIds).order("sort_order"),
          supabase!.from("topic_progress").select("topic_id, status, confidence").eq("user_id", session!.user.id),
          supabase!.from("assessment_questions").select("subtopic_id").eq("review_status", "published").not("subtopic_id", "is", null),
        ]);
        if (topicResult.error) throw topicResult.error;
        if (progressResult.error) throw progressResult.error;
        if (questionResult.error) throw questionResult.error;

        const progressByTopic = new Map<string, { status: TopicStatus; confidence: number | null }>(
          (progressResult.data ?? []).map((row: { topic_id: string; status: TopicStatus; confidence: number | null }) => [row.topic_id, { status: row.status, confidence: row.confidence }] as [string, { status: TopicStatus; confidence: number | null }]),
        );
        const questionCounts = new Map<string, number>();
        for (const row of questionResult.data ?? []) if (row.subtopic_id) questionCounts.set(row.subtopic_id, (questionCounts.get(row.subtopic_id) ?? 0) + 1);
        const rawTopics = topicResult.data ?? [];
        const childrenByParent = new Map<string, Topic[]>();
        for (const row of rawTopics) {
          if (!row.parent_id) continue;
          const list = childrenByParent.get(row.parent_id) ?? [];
          const progress = progressByTopic.get(row.id);
          list.push({ id: row.id, code: row.code, parent_id: row.parent_id, node_type: "subtopic", name: row.name, description: row.description, sort_order: row.sort_order, status: progress?.status ?? "not_started", confidence: progress?.confidence ?? null, subtopics: [], questionCount: questionCounts.get(row.id) ?? 0 });
          childrenByParent.set(row.parent_id, list);
        }
        const topicsBySubject = new Map<string, Topic[]>();
        for (const row of rawTopics.filter((item: { parent_id: string | null }) => item.parent_id === null)) {
          const list = topicsBySubject.get(row.subject_id) ?? [];
          const progress = progressByTopic.get(row.id);
          const subtopics = (childrenByParent.get(row.id) ?? []).sort((a,b) => a.sort_order-b.sort_order);
          const derivedStatus: TopicStatus = subtopics.length === 0 ? (progress?.status ?? "not_started") : subtopics.every(child => child.status === "completed") ? "completed" : subtopics.some(child => child.status !== "not_started") ? "learning" : "not_started";
          list.push({ id: row.id, code: row.code, parent_id: null, node_type: "topic", name: row.name, description: row.description, sort_order: row.sort_order, status: derivedStatus, confidence: progress?.confidence ?? null, subtopics, questionCount: subtopics.reduce((total, child) => total + (child.questionCount ?? 0), 0) });
          topicsBySubject.set(row.subject_id, list);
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

  useEffect(() => {
    if (!focusRunning || !focusStartedAt) return;
    const tick = () => {
      const remaining = getRemainingFocusSeconds(focusElapsedSeconds, focusStartedAt);
      setFocusSeconds(remaining);
      if (remaining === 0) {
        setFocusElapsedSeconds(FOCUS_SESSION_SECONDS);
        setFocusStartedAt(null);
        setFocusRunning(false);
      }
    };
    const pauseWhenHidden = () => {
      if (document.visibilityState !== "hidden" && document.hasFocus()) return;
      const elapsed = Math.min(FOCUS_SESSION_SECONDS, getElapsedFocusSeconds(focusElapsedSeconds, focusStartedAt));
      setFocusElapsedSeconds(elapsed);
      setFocusSeconds(Math.max(0, FOCUS_SESSION_SECONDS - elapsed));
      setFocusStartedAt(null);
      setFocusRunning(false);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", pauseWhenHidden);
    window.addEventListener("blur", pauseWhenHidden);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", pauseWhenHidden);
      window.removeEventListener("blur", pauseWhenHidden);
    };
  }, [focusRunning, focusStartedAt, focusElapsedSeconds]);

  useEffect(() => {
    if (!focusRunning && focusElapsedSeconds === 0) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [focusRunning, focusElapsedSeconds]);

  useEffect(() => {
    if (!session?.user || !supabase) { setTasks([]); return; }
    let alive=true;
    async function loadTasks() {
      setLoadingTasks(true);
      const [taskResult,planResult,revisionResult,sessionResult,eventResult,questionResult,prerequisiteResult]=await Promise.all([
        supabase!.from("study_tasks").select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").eq("user_id",session!.user.id).order("scheduled_date").order("created_at",{ascending:true}),
        supabase!.from("study_plans").select("id,title,start_date,target_date,status").eq("user_id",session!.user.id).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle(),
        supabase!.from("revision_items").select("id,topic_id,due_at,interval_days,last_reviewed_at,review_count,status").eq("user_id",session!.user.id).order("due_at"),
        supabase!.from("study_sessions").select("id,task_id,topic_id,activity_type,started_at,ended_at,duration_minutes,status,notes").eq("user_id",session!.user.id).order("started_at",{ascending:false}).limit(100),
        supabase!.from("revision_events").select("id,revision_item_id,topic_id,reviewed_at,quality,duration_minutes,notes").eq("user_id",session!.user.id).order("reviewed_at",{ascending:false}).limit(100),
        supabase!.from("question_attempts").select("id,question_id,is_correct,answered_at,assessment_questions(topic_id)").eq("user_id",session!.user.id).order("answered_at",{ascending:false}).limit(200),
        supabase!.from("topic_prerequisites").select("topic_id,prerequisite_topic_id,relationship_type").eq("review_status","published"),
      ]);
      if(!alive)return;
      if(taskResult.error)setError(taskResult.error.message); else setTasks((taskResult.data??[]) as StudyTask[]);
      if(planResult.error)setError(planResult.error.message); else setActivePlan(planResult.data as StudyPlan|null);
      if(revisionResult.error)setError(revisionResult.error.message); else setRevisionItems((revisionResult.data??[]) as RevisionItem[]);
      if(sessionResult.error)setError(sessionResult.error.message); else setStudySessions((sessionResult.data??[]) as StudySession[]);
      if(eventResult.error)setError(eventResult.error.message); else setRevisionEvents((eventResult.data??[]) as RevisionEvent[]);
      if(questionResult.error)setError(questionResult.error.message); else setQuestionAttempts((questionResult.data??[]) as QuestionAttempt[]);
      if(prerequisiteResult.error)setError(prerequisiteResult.error.message); else setTopicPrerequisites((prerequisiteResult.data??[]) as TopicPrerequisite[]);
      setLoadingTasks(false);
    }
    loadTasks();
    return()=>{alive=false;};
  },[session?.user.id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "update-password") {
        if (password.length < 8) throw new Error("Use at least 8 characters for your new password.");
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setPassword("");
        setMode("login");
        setMessage("Your password has been updated. You can continue your preparation.");
      } else if (mode === "signup") {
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
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
        if (authError) throw authError;
        setMessage("If an account exists for that email, a password-reset link has been sent.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function scheduleRevision(topic:Topic) {
    if(!supabase||!session?.user)return;
    setSavingRevision(topic.id);setError("");
    const nextDate=dateOffset(dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata"),1);
    const dueAt=zonedDateTimeToIso(nextDate,"09:00",profile?.timezone??"Asia/Kolkata");
    const result=await supabase.from("revision_items").upsert({user_id:session.user.id,topic_id:topic.id,due_at:dueAt,interval_days:1,status:"scheduled"},{onConflict:"user_id,topic_id"}).select("id,topic_id,due_at,interval_days,last_reviewed_at,review_count,status").single();
    if(result.error)setError(result.error.message);else setRevisionItems(current=>[...current.filter(item=>item.topic_id!==topic.id),result.data as RevisionItem]);
    setSavingRevision(null);
  }
  async function completeRevision(item:RevisionItem, quality:"again"|"hard"|"good"|"easy"="good") {
    if(!supabase)return;
    setSavingRevision(item.topic_id);setError("");
    const {error:err}=await supabase.rpc("record_revision_review",{
      p_revision_item_id:item.id,
      p_quality:quality,
      p_duration_minutes:null,
      p_notes:null,
    });
    if(err){setError(err.message);setSavingRevision(null);return;}
    const {data:updated,error:readError}=await supabase.from("revision_items")
      .select("id,topic_id,due_at,interval_days,last_reviewed_at,review_count,status")
      .eq("id",item.id).single();
    if(readError){setError(readError.message);setSavingRevision(null);return;}
    setRevisionItems(current=>current.map(row=>row.id===item.id?updated as RevisionItem:row));
    const {data:event,error:eventError}=await supabase.from("revision_events")
      .select("id,revision_item_id,topic_id,reviewed_at,quality,duration_minutes,notes")
      .eq("revision_item_id",item.id).order("reviewed_at",{ascending:false}).limit(1).maybeSingle();
    if(!eventError&&event)setRevisionEvents(current=>[event as RevisionEvent,...current.filter(row=>row.id!==event.id)].slice(0,100));
    setSavingRevision(null);
  }
  async function snoozeRevision(item:RevisionItem) {
    if(!supabase)return;
    setSavingRevision(item.topic_id);setError("");
    const timezone=profile?.timezone??"Asia/Kolkata";
    const tomorrow=dateOffset(dateInTimezone(new Date().toISOString(),timezone),1);
    const dueAt=zonedDateTimeToIso(tomorrow,"09:00",timezone);
    const {data,error:err}=await supabase.from("revision_items")
      .update({due_at:dueAt,status:"scheduled"}).eq("id",item.id)
      .select("id,topic_id,due_at,interval_days,last_reviewed_at,review_count,status").single();
    if(err)setError(err.message);
    else setRevisionItems(current=>current.map(row=>row.id===item.id?data as RevisionItem:row));
    setSavingRevision(null);
  }
  async function removeRevision(item:RevisionItem) {
    if(!supabase)return;const {error:err}=await supabase.from("revision_items").delete().eq("id",item.id);if(err)setError(err.message);else setRevisionItems(current=>current.filter(row=>row.id!==item.id));
  }
  async function saveProfileSettings(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!supabase||!session?.user)return;const minutes=Number(dailyAvailableMinutes);
    if(!onboardingName.trim()||!Number.isInteger(minutes)||minutes<30||minutes>600){setError("Enter a name and a daily target between 30 and 600 minutes.");return;}
    setSavingProfile(true);setError("");const {data,error:err}=await supabase.from("student_profiles").upsert({id:session.user.id,display_name:onboardingName.trim(),branch_id:onboardingBranchId,exam_year:Number(onboardingExamYear),daily_available_minutes:minutes,timezone:profile?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Kolkata",updated_at:new Date().toISOString()}).select("display_name,exam_year,branch_id,daily_available_minutes,timezone").single();
    if(err)setError(err.message);else{setProfile(data as Profile);setTaskDate(dateInTimezone(new Date().toISOString(),data.timezone??"Asia/Kolkata"));setSettingsOpen(false);}setSavingProfile(false);
  }

  function openTopicStudy(topic: Topic, taskId: string | null = null) {
    if (!selectedTopic) setStudyReturnPage(activePage);
    setActivePage("learn");
    setSelectedTopic(topic);
    setActiveTaskId(taskId);
    setFocusStartedAt(null);
    setFocusElapsedSeconds(0);
    setFocusRunning(false);
    setFocusSeconds(FOCUS_SESSION_SECONDS);
  }

  async function closeTopicStudy() {
    const elapsed = getElapsedFocusSeconds(focusElapsedSeconds, focusStartedAt);
    const minutes = Math.floor(elapsed / 60);
    if (minutes > 0) {
      const saved = await saveFocusSession();
      if (!saved) return;
    } else if (elapsed > 0) {
      const discard = window.confirm("Less than one full minute has elapsed. Close the study space without recording this partial minute?");
      if (!discard) return;
    }
    setFocusRunning(false);
    setFocusStartedAt(null);
    setFocusElapsedSeconds(0);
    setFocusSeconds(FOCUS_SESSION_SECONDS);
    setSelectedTopic(null);
    setActivePage(studyReturnPage);
  }

  function openPractice(topic: Topic) {
    setPracticeTopic(topic);
    setActivePage("practice");
  }

  function openSubtopicPractice(parent: Topic, subtopic: Topic) {
    setPracticeTopic({ ...subtopic, id: parent.id, parent_id: parent.id, node_type: "subtopic", subtopic_id: subtopic.id, subtopics: [] });
    setActivePage("practice");
  }

  async function refreshQuestionAttempts() {
    if(!supabase||!session?.user)return;
    const {data,error:readError}=await supabase.from("question_attempts")
      .select("id,question_id,is_correct,answered_at,assessment_questions(topic_id)")
      .eq("user_id",session.user.id).order("answered_at",{ascending:false}).limit(200);
    if(readError)setError(readError.message);
    else setQuestionAttempts((data??[]) as QuestionAttempt[]);
  }

  async function saveFocusSession(activityType:"learning"|"practice"|"revision"="learning"): Promise<boolean> {
    if(!supabase||!session?.user||!selectedTopic||savingFocusSession)return false;
    const durationMinutes=getRecordableFocusMinutes(focusElapsedSeconds,focusStartedAt);
    if(durationMinutes<1){
      setError("Record at least one complete minute before saving a focus session.");
      return false;
    }
    const elapsedSeconds = getElapsedFocusSeconds(focusElapsedSeconds, focusStartedAt);
    setFocusRunning(false);
    setFocusStartedAt(null);
    setFocusElapsedSeconds(elapsedSeconds);
    setFocusSeconds(Math.max(0, FOCUS_SESSION_SECONDS - elapsedSeconds));
    setSavingFocusSession(true);
    setError("");
    const task=activeTaskId?tasks.find(item=>item.id===activeTaskId):undefined;
    const {data,error:saveError}=await supabase.rpc("record_study_session",{
      p_task_id:task?.id??null,
      p_topic_id:selectedTopic.id,
      p_activity_type:activityType,
      p_duration_minutes:durationMinutes,
      p_notes:"Focus timer record; elapsed time only, not proof of attention.",
    });
    if(saveError){
      setError(saveError.message);
      setSavingFocusSession(false);
      return false;
    }
    const sessionId=data?.[0]?.session_id;
    if(sessionId){
      const {data:logged}=await supabase.from("study_sessions")
        .select("id,task_id,topic_id,activity_type,started_at,ended_at,duration_minutes,status,notes")
        .eq("id",sessionId).maybeSingle();
      if(logged)setStudySessions(current=>[logged as StudySession,...current].slice(0,100));
    }
    if(task){
      const {data:updated,error:readError}=await supabase.from("study_tasks")
        .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at")
        .eq("id",task.id).single();
      if(readError)setError(readError.message);
      else setTasks(current=>current.map(item=>item.id===task.id?updated as StudyTask:item));
    }
    setFocusRunning(false);
    setFocusStartedAt(null);
    setFocusElapsedSeconds(0);
    setFocusSeconds(FOCUS_SESSION_SECONDS);
    setSavingFocusSession(false);
    return true;
  }

  function toggleFocusTimer() {
    if (focusRunning && focusStartedAt) {
      const elapsed = Math.min(FOCUS_SESSION_SECONDS, getElapsedFocusSeconds(focusElapsedSeconds, focusStartedAt));
      setFocusElapsedSeconds(elapsed);
      setFocusSeconds(Math.max(0, FOCUS_SESSION_SECONDS - elapsed));
      setFocusStartedAt(null);
      setFocusRunning(false);
      return;
    }
    if (focusSeconds > 0) {
      setFocusStartedAt(new Date().toISOString());
      setFocusRunning(true);
    }
  }

  async function addTopicToPlanner() {
    if (!selectedTopic) return;
    const elapsed = getElapsedFocusSeconds(focusElapsedSeconds, focusStartedAt);
    if (Math.floor(elapsed / 60) > 0) {
      const saved = await saveFocusSession();
      if (!saved) return;
    } else if (elapsed > 0) {
      const discard = window.confirm("Less than one full minute has elapsed. Continue without recording this partial minute?");
      if (!discard) return;
    }
    setFocusRunning(false);
    setFocusStartedAt(null);
    setFocusElapsedSeconds(0);
    setFocusSeconds(FOCUS_SESSION_SECONDS);
    setTaskTitle(`Study: ${selectedTopic.name}`);
    setTaskTopic(selectedTopic.id);
    setTaskDate(dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata"));
    setTaskMinutes("25");
    setEditingTaskId(null);
    setSelectedTopic(null);
    setActivePage("plan");
  }

  const formatFocusTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  async function updateTopicStatus(topic: Topic, nextStatus: TopicStatus) {
    if (!supabase || !session?.user) return;
    setSavingTopic(topic.id);
    setError("");
    const childIds = (topic.subtopics ?? []).map(child => child.id);
    const affectedIds = childIds.length ? childIds : [topic.id];
    const rows = affectedIds.map(topicId => ({ user_id: session.user.id, topic_id: topicId, status: nextStatus, updated_at: new Date().toISOString() }));
    const { error: saveError } = await supabase.from("topic_progress").upsert(rows, { onConflict: "user_id,topic_id" });
    if (saveError) {
      setError(saveError.message);
    } else {
      setSubjects(current => current.map(subject => ({
        ...subject,
        topics: subject.topics.map(parent => {
          if (parent.id === topic.id && childIds.length) {
            const subtopics = (parent.subtopics ?? []).map(child => ({ ...child, status: nextStatus }));
            return { ...parent, subtopics, status: subtopics.every(child => child.status === "completed") ? "completed" : subtopics.some(child => child.status !== "not_started") ? "learning" : "not_started" };
          }
          if (parent.subtopics?.some(child => child.id === topic.id)) {
            const subtopics = parent.subtopics.map(child => child.id === topic.id ? { ...child, status: nextStatus } : child);
            return { ...parent, subtopics, status: subtopics.every(child => child.status === "completed") ? "completed" : subtopics.some(child => child.status !== "not_started") ? "learning" : "not_started" };
          }
          return parent;
        }),
      })));
      setSelectedTopic(current => {
        if (!current) return current;
        if (current.id === topic.id && childIds.length) {
          const subtopics = (current.subtopics ?? []).map(child => ({ ...child, status: nextStatus }));
          return { ...current, subtopics, status: subtopics.every(child => child.status === "completed") ? "completed" : subtopics.some(child => child.status !== "not_started") ? "learning" : "not_started" };
        }
        if (current.subtopics?.some(child => child.id === topic.id)) {
          const subtopics = current.subtopics.map(child => child.id === topic.id ? { ...child, status: nextStatus } : child);
          return { ...current, subtopics, status: subtopics.every(child => child.status === "completed") ? "completed" : subtopics.some(child => child.status !== "not_started") ? "learning" : "not_started" };
        }
        return current.id === topic.id ? { ...current, status: nextStatus } : current;
      });
      setPracticeTopic(current => current?.id === topic.id ? { ...current, status: nextStatus } : current);
    }
    setSavingTopic(null);
  }
  async function updateTopicConfidence(topic: Topic, confidence: number | null) {
    if (!supabase || !session?.user) return;
    setSavingTopic(topic.id);
    setError("");
    const { error: saveError } = await supabase.from("topic_progress").upsert({
      user_id: session.user.id,
      topic_id: topic.id,
      status: topic.status,
      confidence,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,topic_id" });
    if (saveError) {
      setError(saveError.message);
    } else {
      setSelectedTopic((current) => current?.id === topic.id ? { ...current, confidence } : current);
      setPracticeTopic((current) => current?.id === topic.id ? { ...current, confidence } : current);
      setSubjects((current) => current.map((subject) => ({
        ...subject,
        topics: subject.topics.map((item) => item.id === topic.id ? { ...item, confidence } : { ...item, subtopics: (item.subtopics ?? []).map((child) => child.id === topic.id ? { ...child, confidence } : child) }),
      })));
    }
    setSavingTopic(null);
  }

  function resetTaskForm(){setTaskTitle("");setTaskTopic("");setTaskDate(dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata"));setTaskMinutes("45");setEditingTaskId(null);}
  function beginEditTask(task:StudyTask){setTaskTitle(task.title);setTaskTopic(task.topic_id??"");setTaskDate(task.scheduled_date);setTaskMinutes(String(task.estimated_minutes??45));setEditingTaskId(task.id);setPlannerTab(task.scheduled_date<dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")&&task.status!=="completed"?"overdue":task.scheduled_date>dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")&&task.status!=="completed"?"upcoming":task.status==="completed"?"completed":"today");setActivePage("plan");window.setTimeout(()=>document.getElementById("planner-form")?.scrollIntoView({behavior:"smooth",block:"center"}),0);}
  async function saveTask(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase||!session?.user)return;
    const minutes=Number(taskMinutes);
    if(!taskTitle.trim()||!taskDate||!Number.isInteger(minutes)||minutes<5||minutes>480){setError("Enter a task title and duration between 5 and 480 minutes.");return;}
    setSavingTask(true);setError("");
    const payload={title:taskTitle.trim(),topic_id:taskTopic||null,scheduled_date:taskDate,estimated_minutes:minutes,user_id:session.user.id,updated_at:new Date().toISOString()};
    const result=editingTaskId
      ?await supabase.from("study_tasks").update({...payload,is_user_edited:true}).eq("id",editingTaskId).select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single()
      :await supabase.from("study_tasks").insert({...payload,origin:"manual"}).select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single();
    if(result.error)setError(result.error.message);else{const saved=result.data as StudyTask;setTasks(current=>editingTaskId?current.map(t=>t.id===saved.id?saved:t):[saved,...current]);resetTaskForm();setPlannerTab(saved.scheduled_date<dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")?"overdue":saved.scheduled_date>dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")?"upcoming":"today");}
    setSavingTask(false);
  }
  async function setTaskLifecycle(task:StudyTask, action:"start"|"pause"|"resume"|"complete"|"cancel"|"reopen") {
    if(!supabase)return;
    const status=transitionTask(task.status,action);
    if(!status)return;
    const now=new Date().toISOString();
    const patch={
      status,
      started_at:action==="start"||action==="resume"?(task.started_at??now):task.started_at,
      completed_at:status==="completed"?now:null,
      updated_at:now,
      is_user_edited:true,
    };
    const {data,error:err}=await supabase.from("study_tasks").update(patch).eq("id",task.id).select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single();
    if(err){setError(err.message);return;}
    setTasks(current=>current.map(t=>t.id===task.id?data as StudyTask:t));
    if(action==="start"||action==="resume"){
      setActiveTaskId(task.id);
      const topic=subjects.flatMap(subject=>subject.topics).find(item=>item.id===task.topic_id);
      if(topic)openTopicStudy(topic,task.id);
    }
  }
  async function toggleTask(task:StudyTask){
    await setTaskLifecycle(task,task.status==="completed"?"reopen":"complete");
  }
  async function cancelTask(task:StudyTask){
    await setTaskLifecycle(task,"cancel");
  }
  async function recordTaskSession(task:StudyTask,durationMinutes:number,activityType:"learning"|"practice"|"revision"|"lecture"|"other"="learning"){
    if(!supabase||!session?.user||savingTaskSessionId===task.id)return;
    setSavingTaskSessionId(task.id);
    const {data,error:err}=await supabase.rpc("record_study_session",{
      p_task_id:task.id,p_topic_id:task.topic_id,p_activity_type:activityType,
      p_duration_minutes:durationMinutes,p_notes:"Student-entered time record; not independently verified.",
    });
    if(err){
      setError(err.message);
      setSavingTaskSessionId(null);
      return;
    }
    const {data:updated,error:readError}=await supabase.from("study_tasks").select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").eq("id",task.id).single();
    if(readError)setError(readError.message);
    else setTasks(current=>current.map(item=>item.id===task.id?updated as StudyTask:item));
    const {data:latest}=await supabase.from("study_sessions").select("id,task_id,topic_id,activity_type,started_at,ended_at,duration_minutes,status,notes").eq("id",data[0]?.session_id).maybeSingle();
    if(latest)setStudySessions(current=>[latest as StudySession,...current].slice(0,100));
    setSavingTaskSessionId(null);
  }
  async function deleteTask(task:StudyTask){if(!supabase||!window.confirm(`Permanently delete "${task.title}" from your planner? This cannot be undone.`))return;const {error:err}=await supabase.from("study_tasks").delete().eq("id",task.id);if(err)setError(err.message);else{setTasks(current=>current.filter(t=>t.id!==task.id));if(editingTaskId===task.id)resetTaskForm();}}
  async function toggleTaskPin(task:StudyTask){
    if(!supabase)return;
    const {data,error:err}=await supabase.from("study_tasks")
      .update({is_pinned:!task.is_pinned,is_user_edited:true,updated_at:new Date().toISOString()})
      .eq("id",task.id)
      .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single();
    if(err)setError(err.message);
    else setTasks(current=>current.map(item=>item.id===task.id?data as StudyTask:item));
  }
async function moveTaskToTomorrow(task:StudyTask){if(!supabase)return;const next=dateOffset(dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata"),1);const {data,error:err}=await supabase.from("study_tasks").update({scheduled_date:next,is_user_edited:true,updated_at:new Date().toISOString()}).eq("id",task.id).select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single();if(err)setError(err.message);else setTasks(current=>current.map(t=>t.id===task.id?data as StudyTask:t));}

  async function addRecommendationTask(topic:Topic,minutes:number,reason:string,scheduledDate:string,title:string) {
    if(!supabase||!session?.user)return;
    const safeMinutes=Math.max(5,Math.min(480,Math.floor(minutes||15)));
    const generationKey="recommendation:"+scheduledDate+":"+topic.id+":"+title.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-");
    setSavingTask(true);setError("");
    const {data,error:saveError}=await supabase.from("study_tasks").upsert({
      user_id:session.user.id,topic_id:topic.id,title:title.trim(),scheduled_date:scheduledDate,
      estimated_minutes:safeMinutes,origin:"recommendation",generation_key:generationKey,
      recommendation_reason:reason,is_user_edited:false,
    },{onConflict:"user_id,generation_key",ignoreDuplicates:true})
      .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at");
    if(saveError){setError(saveError.message);setSavingTask(false);return;}
    if(data&&data.length>0){
      setTasks(current=>[...data as StudyTask[],...current]);
      setPlannerTab(scheduledDate<dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")?"overdue":scheduledDate>dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata")?"upcoming":"today");
    }else{
      const {data:existing}=await supabase.from("study_tasks")
        .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at")
        .eq("user_id",session.user.id).eq("generation_key",generationKey).maybeSingle();
      if(existing)setTasks(current=>current.some(task=>task.id===existing.id)?current:[existing as StudyTask,...current]);
    }
    setSavingTask(false);
    setActivePage("plan");
  }

  async function shortenTask(taskId:string,minutes:number): Promise<number | null> {
    if(!supabase||!session?.user)return null;
    const {data,error:err}=await supabase.from("study_tasks")
      .update({estimated_minutes:Math.max(minutes,tasks.find(task=>task.id===taskId)?.actual_minutes??0),is_user_edited:true,updated_at:new Date().toISOString()})
      .eq("id",taskId).eq("user_id",session.user.id)
      .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at").single();
    if(err){setError(err.message);return null;}
    setTasks(current=>current.map(task=>task.id===taskId?data as StudyTask:task));
    return Number(data.estimated_minutes);
  }
  async function generateSevenDayPlan() {
    if (!supabase || !session?.user || !profile || subjects.length === 0) return;
    const existingPlanTasks = tasks.filter((task) => task.plan_id === activePlan?.id && task.status !== "cancelled");
    if (activePlan && (!existingPlanTasks.length || existingPlanTasks.some((task) => task.status !== "completed"))) {
      setError("Finish the current 7-day plan before starting another one. You can still edit your tasks in the Study Planner.");
      return;
    }
    setGeneratingPlan(true);
    setError("");
    const startDate = dateInTimezone(new Date().toISOString(),profile.timezone??"Asia/Kolkata");
    const endDate = dateOffset(startDate,6);
    const { data: planData, error: planError } = await supabase.from("study_plans").insert({
      user_id: session.user.id,
      title: `7-day GATE ${profile.exam_year ?? 2029} focus plan`,
      start_date: startDate,
      target_date: endDate,
      status: "active",
    }).select("id,title,start_date,target_date,status").single();
    if (planError || !planData) {
      setError(planError?.message ?? "Could not create your study plan.");
      setGeneratingPlan(false);
      return;
    }
    const dailyMinutes = profile.daily_available_minutes ?? 120;
    const schedule = buildSevenDayPlan({
      startDate,
      dailyAvailableMinutes: dailyMinutes,
      timezone: profile.timezone ?? "Asia/Kolkata",
      topics: subjects.flatMap((subject) => subject.topics.map((topic) => ({
        id: topic.id,
        name: topic.name,
        status: topic.status,
      }))),
      revisions: revisionItems.map((item) => ({
        id: item.id,
        topicId: item.topic_id,
        dueAt: item.due_at,
        status: item.status,
      })),
      prerequisites: topicPrerequisites.map((item) => ({
        topicId: item.topic_id,
        prerequisiteTopicId: item.prerequisite_topic_id,
        relationshipType: item.relationship_type,
      })),
      existingTasks: tasks.map((task) => ({
        topicId: task.topic_id,
        scheduledDate: task.scheduled_date,
        estimatedMinutes: task.estimated_minutes,
        actualMinutes: task.actual_minutes,
        status: task.status,
      })),
    });
    const generatedTasks = schedule.map((task) => ({
      user_id: session.user.id,
      plan_id: planData.id,
      topic_id: task.topicId,
      title: task.title,
      scheduled_date: task.scheduledDate,
      estimated_minutes: task.estimatedMinutes,
      origin: "weekly_plan",
      generation_key: `${planData.id}:${task.generationKey}`,
      recommendation_reason: task.recommendationReason,
    }));
    if (generatedTasks.length === 0) {
      await supabase.from("study_plans").delete().eq("id", planData.id).eq("user_id", session.user.id);
      setError("You have completed every topic currently in this syllabus. Great work — add or review syllabus content before creating another plan.");
      setGeneratingPlan(false);
      return;
    }
    const { data: insertedTasks, error: taskError } = await supabase.from("study_tasks")
      .upsert(generatedTasks,{onConflict:"user_id,generation_key",ignoreDuplicates:true})
      .select("id,title,topic_id,plan_id,scheduled_date,estimated_minutes,status,completed_at,started_at,actual_minutes,origin,generation_key,recommendation_reason,is_pinned,is_user_edited,updated_at");
    if (taskError) {
      await supabase.from("study_plans").delete().eq("id", planData.id).eq("user_id", session.user.id);
      setError(taskError.message);
      setGeneratingPlan(false);
      return;
    }
    if (activePlan) {
      const { error: closeError } = await supabase.from("study_plans")
        .update({ status: "completed" })
        .eq("id", activePlan.id)
        .eq("user_id", session.user.id);
      if (closeError) {
        await supabase.from("study_plans").delete().eq("id", planData.id).eq("user_id", session.user.id);
        setError(closeError.message);
        setGeneratingPlan(false);
        return;
      }
    }
    setActivePlan(planData as StudyPlan);
    setTasks((current) => [...current, ...((insertedTasks ?? []) as StudyTask[])]);
    setPlannerTab("today");
    setGeneratingPlan(false);
  }

  async function saveOnboarding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session?.user) return;
    const examYear = Number(onboardingExamYear);
    const availableMinutes = Number(dailyAvailableMinutes);
    if (!onboardingName.trim() || !onboardingBranchId || !Number.isInteger(examYear) || examYear < 2027 || examYear > 2032 || !Number.isInteger(availableMinutes) || availableMinutes < 30 || availableMinutes > 600) {
      setError("Please check your name, exam year, branch and daily study time.");
      return;
    }
    setSavingProfile(true);
    setError("");
    const { error: saveError } = await supabase.from("student_profiles").upsert({
      id: session.user.id,
      display_name: onboardingName.trim(),
      branch_id: onboardingBranchId,
      exam_year: examYear,
      daily_available_minutes: availableMinutes,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    if (saveError) {
      setError(saveError.message);
      setSavingProfile(false);
      return;
    }
    window.location.reload();
  }

  async function handleSignOut() {
    if (!supabase) return;
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
  }

  const totalTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.length, 0), [subjects]);
  const totalSubtopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.reduce((n, topic) => n + (topic.subtopics ?? []).length, 0), 0), [subjects]);
  const completedSubtopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.reduce((n, topic) => n + (topic.subtopics ?? []).filter((subtopic) => subtopic.status === "completed").length, 0), 0), [subjects]);
  const completedTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.filter((topic) => topic.status === "completed").length, 0), [subjects]);
  const learningTopics = useMemo(() => subjects.reduce((sum, subject) => sum + subject.topics.filter((topic) => topic.status === "learning").length, 0), [subjects]);
  const percentComplete = totalTopics ? Math.round((completedTopics / totalTopics) * 100) : 0;
  const today=dateInTimezone(new Date().toISOString(),profile?.timezone??"Asia/Kolkata");
  const weeklyPlanTasks=tasks.filter((task) => task.plan_id === activePlan?.id && task.status !== "cancelled");
  const completedPlanTasks=weeklyPlanTasks.filter((task) => task.status === "completed").length;
  const planIsComplete=weeklyPlanTasks.length > 0 && completedPlanTasks === weeklyPlanTasks.length;
  const taskSequence=(task:StudyTask)=>task.title.startsWith("Review and recall:")?0:task.title.startsWith("Learn and understand:")?1:task.title.startsWith("Practise and recall:")?2:3;
  const visibleTasks=tasks.filter(t=>t.status!=="cancelled"&&(plannerTab==="completed"?t.status==="completed":t.status!=="completed"&&(plannerTab==="overdue"?t.scheduled_date<today:plannerTab==="upcoming"?t.scheduled_date>today:t.scheduled_date===today))).sort((a,b)=>a.scheduled_date.localeCompare(b.scheduled_date)||taskSequence(a)-taskSequence(b));
  const todayTasks=tasks.filter(t=>t.scheduled_date===today&&t.status!=="cancelled");
  const plannedMinutes=todayTasks.reduce((n,t)=>n+(t.estimated_minutes??0),0);
  const dailyBudget=profile?.daily_available_minutes??120;
  const overBudgetDays=useMemo(()=>{const totals=new Map<string,number>();for(const task of tasks){if(task.status==="cancelled")continue;totals.set(task.scheduled_date,(totals.get(task.scheduled_date)??0)+(task.estimated_minutes??0));}return [...totals.entries()].filter(([,minutes])=>minutes>dailyBudget).sort(([a],[b])=>a.localeCompare(b));},[tasks,dailyBudget]);
  const completedMinutes=todayTasks.reduce((n,t)=>n+(t.actual_minutes??0),0);
  const dailyPercent=plannedMinutes?Math.min(100,Math.round(completedMinutes/plannedMinutes*100)):0;
  const title = mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : mode === "update-password" ? "Choose a new password" : "Welcome back";
  const submitLabel = mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : mode === "update-password" ? "Update password" : "Sign in";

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
      ) : session && mode !== "update-password" && (!profile || !profile.branch_id || profile.exam_year == null || profile.daily_available_minutes == null) ? (
        <section className="onboarding-panel">
          <span className="eyebrow"><span className="status-dot" /> YOUR PREPARATION STARTS HERE</span>
          <h1>Let's set up<br /><span>your GATE plan.</span></h1>
          <p className="setup-copy">A few details help Gate Companion organise the right syllabus and make your daily study plan realistic. You can update these later.</p>
          <form className="onboarding-form" onSubmit={saveOnboarding}>
            <label>Your name<input value={onboardingName} onChange={(event) => setOnboardingName(event.target.value)} placeholder="What should we call you?" maxLength={80} required /></label>
            <label>GATE paper / branch
              <select value={onboardingBranchId} onChange={(event) => setOnboardingBranchId(event.target.value)} required>
                {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}
              </select>
              <small>Only branches with a syllabus in Gate Companion can be selected.</small>
            </label>
            <label>Target GATE exam year
              <select value={onboardingExamYear} onChange={(event) => setOnboardingExamYear(event.target.value)}>
                <option value="2027">GATE 2027</option>
                <option value="2028">GATE 2028</option>
                <option value="2029">GATE 2029</option>
                <option value="2030">GATE 2030</option>
                <option value="2031">GATE 2031</option>
                <option value="2032">GATE 2032</option>
              </select>
              <small>Your target year is separate from the syllabus version. Gate Companion uses the latest published syllabus available for your paper and target year.</small>
            </label>
            <label>How much time can you study daily?
              <div className="onboarding-minutes"><input type="number" min="30" max="600" step="15" value={dailyAvailableMinutes} onChange={(event) => setDailyAvailableMinutes(event.target.value)} required /><span>minutes / day</span></div>
              <small>Choose a realistic target. You can change it whenever your schedule changes.</small>
            </label>
            {error && <p className="form-message error-message" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={savingProfile || branches.length === 0}>{savingProfile ? "Saving your setup…" : "Build my preparation space"}</button>
          </form>
        </section>
      ) : session && mode !== "update-password" ? (
        <section className="dashboard-panel" id="overview" data-active-page={activePage}>
          <nav className="workspace-nav" aria-label="Preparation pages">
            {([
              ["today","Today"],["plan","Plan"],["learn","Learn"],["practice","Practice"],["revise","Revise"],["progress","Progress"],["settings","Settings"],["mentor","Mentor"],
            ] as [WorkspacePage,string][]).map(([page,label]) => (
              <button key={page} type="button" className={activePage===page?"active":""} aria-current={activePage===page?"page":undefined} onClick={()=>setActivePage(page)}>{label}</button>
            ))}
          </nav>
          <div className="page-view" data-page="today">
          <div className="today-welcome">
            <span className="eyebrow"><span className="status-dot" /> GATE {profile?.exam_year ?? 2029}{syllabusVersionLabel ? ` · ${syllabusVersionLabel}` : ""}</span>
            <h1>Welcome back{profile?.display_name ? `, ${profile.display_name.split(" ")[0]}` : ""}.</h1>
            <p>{profile?.daily_available_minutes ?? 120}-minute daily target · Your progress is saved.</p>
          </div>
          <TodayGuide subjects={subjects} revisions={revisionItems} tasks={tasks} prerequisites={topicPrerequisites.map(item=>({topicId:item.topic_id,prerequisiteTopicId:item.prerequisite_topic_id,relationshipType:item.relationship_type}))} weakTopicIds={Array.from(questionAttempts.slice(0,20).reduce((map,attempt)=>{const questionRelation=attempt.assessment_questions;const topicId=Array.isArray(questionRelation)?questionRelation[0]?.topic_id:questionRelation?.topic_id;if(!topicId)return map;const current=map.get(topicId)??{total:0,correct:0};current.total+=1;if(attempt.is_correct)current.correct+=1;map.set(topicId,current);return map;},new Map<string,{total:number;correct:number}>())).filter(([,stats])=>stats.total>=2&&stats.correct/stats.total<0.5).map(([topicId])=>topicId)} today={today} dailyMinutes={profile?.daily_available_minutes ?? 120} timezone={profile?.timezone ?? "Asia/Kolkata"} onOpenTopic={openTopicStudy} onStartTask={(taskId)=>{const task=tasks.find(item=>item.id===taskId);if(!task)return;if(task.status==="in_progress"){const topic=subjects.flatMap(subject=>subject.topics).find(item=>item.id===task.topic_id);if(topic)openTopicStudy(topic,task.id);else{setActiveTaskId(task.id);setActivePage("plan");}}else void setTaskLifecycle(task,task.status==="paused"?"resume":"start");}} onAddRecommendation={addRecommendationTask} onShortenTask={shortenTask} onDeferTask={(taskId)=>{const task=tasks.find(item=>item.id===taskId);if(task)moveTaskToTomorrow(task);}} onEditTask={(taskId)=>{const task=tasks.find(item=>item.id===taskId);if(task)beginEditTask(task);}} onGoToPractice={()=>setActivePage("practice")} />
           <StudyStreak timezone={profile?.timezone ?? "Asia/Kolkata"} />
          </div>
          <div className="page-view" data-page="mentor">
            <Suspense fallback={<p className="muted">Loading your study mentor…</p>}>
              <StudyMentor
                aiEnabled={import.meta.env.VITE_AI_MENTOR_ENABLED === "true"}
                accessToken={session.access_token}
                examYear={profile?.exam_year ?? 2029}
                syllabusVersion={syllabusVersionLabel ?? "Published syllabus"}
                dailyMinutes={profile?.daily_available_minutes ?? 120}
                timezone={profile?.timezone ?? "Asia/Kolkata"}
                today={today}
                topics={subjects.flatMap(subject => subject.topics.flatMap(topic => [
                  { id: topic.id, name: topic.name, subjectName: subject.name, status: topic.status, confidence: topic.confidence },
                  ...(topic.subtopics ?? []).map(child => ({ id: child.id, name: child.name, subjectName: subject.name, status: child.status, confidence: child.confidence })),
                ]))}
                attempts={questionAttempts.flatMap(attempt => {
                  const relation = attempt.assessment_questions;
                  const topicId = Array.isArray(relation) ? relation[0]?.topic_id : relation?.topic_id;
                  return topicId ? [{ questionId: attempt.question_id, topicId, isCorrect: attempt.is_correct, answeredAt: attempt.answered_at }] : [];
                })}
                revisions={revisionItems.map(item => ({ topicId: item.topic_id, dueDate: dateInTimezone(item.due_at, profile?.timezone ?? "Asia/Kolkata"), reviewCount: item.review_count, status: item.status }))}
                tasks={tasks.map(task => ({ topicId: task.topic_id, title: task.title, scheduledDate: task.scheduled_date, status: task.status, estimatedMinutes: task.estimated_minutes, actualMinutes: task.actual_minutes }))}
                prerequisites={topicPrerequisites.map(item => ({ topicId: item.topic_id, prerequisiteTopicId: item.prerequisite_topic_id, relationshipType: item.relationship_type }))}
                studySessions={studySessions.map(item => ({ activityType: item.activity_type, durationMinutes: item.duration_minutes, date: dateInTimezone(item.started_at, profile?.timezone ?? "Asia/Kolkata") }))}
                onOpenTopic={(topicId) => { const topic = subjects.flatMap(subject => subject.topics).find(item => item.id === topicId); if (topic) openTopicStudy(topic); }}
                onAddTask={(topicId, minutes, reason, date, title) => { const topic = subjects.flatMap(subject => subject.topics).find(item => item.id === topicId); if (topic) void addRecommendationTask(topic, minutes, reason, date, title); }}
              />
            </Suspense>
          </div>
          <div className="page-view" data-page="plan">
          <section className="weekly-plan" id="roadmap">
            <div className="section-heading"><div><span className="eyebrow">YOUR PERSONAL ROADMAP</span><h2>Next 7 days</h2></div><span className="section-count">{activePlan ? `${completedPlanTasks}/${weeklyPlanTasks.length} tasks done` : "Ready to build"}</span></div>
            {!activePlan ? (
              <div className="weekly-plan-empty"><div><h3>Turn your study target into a real plan.</h3><p>We will fit due reviews and your existing commitments first, continue topics you are already learning, then split realistic study time between learning and practice.</p></div><button className="primary-button" type="button" onClick={generateSevenDayPlan} disabled={generatingPlan || loadingSyllabus || loadingTasks || subjects.length === 0}>{generatingPlan ? "Building your week…" : "Build my 7-day plan"}</button></div>
            ) : (
              <div className="weekly-plan-card"><div className="weekly-plan-top"><div><strong>{activePlan.title}</strong><small>{activePlan.start_date ? formatDateOnly(activePlan.start_date) : "Start date pending"} — {activePlan.target_date ? formatDateOnly(activePlan.target_date) : "End date pending"} · {profile?.daily_available_minutes ?? 120} min/day target</small></div><span className="weekly-plan-progress">{weeklyPlanTasks.length ? Math.round(completedPlanTasks / weeklyPlanTasks.length * 100) : 0}%</span></div><div className="progress-track"><span style={{ width: `${weeklyPlanTasks.length ? completedPlanTasks / weeklyPlanTasks.length * 100 : 0}%` }} /></div><div className="weekly-plan-days">{Array.from({ length: 7 }, (_, dayIndex) => { const dayDate = dateOffset(activePlan.start_date ?? localDate(), dayIndex); const dayTasks = weeklyPlanTasks.filter((task) => task.scheduled_date === dayDate).sort((a,b)=>taskSequence(a)-taskSequence(b)); return <div className="weekly-plan-day" key={dayDate}><div className="weekly-plan-day-heading"><strong>Day {dayIndex + 1}</strong><span>{new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: profile?.timezone ?? "Asia/Kolkata" }).format(new Date(`${dayDate}T12:00:00Z`))}</span></div>{dayTasks.length ? dayTasks.map((task) => { const linkedTopic = subjects.flatMap((subject) => subject.topics).find((topic) => topic.id === task.topic_id); return <div className="weekly-plan-task" key={task.id}><button className={`task-check ${task.status === "completed" ? "checked" : ""}`} type="button" aria-label={task.status === "completed" ? "Mark task incomplete" : "Mark task complete (self-reported)"} onClick={() => toggleTask(task)}>{task.status === "completed" ? "✓" : ""}</button><div className="weekly-plan-task-copy"><strong className={task.status === "completed" ? "task-done" : ""}>{task.title}</strong><small>{linkedTopic?.name ?? "Syllabus topic"} · {task.estimated_minutes} min planned · {task.actual_minutes??0} min recorded{task.status==="completed"?" · marked complete":""}</small><button className="weekly-plan-edit" type="button" onClick={() => beginEditTask(task)}>Edit task</button></div></div>; }) : <p className="weekly-plan-rest">No new topic scheduled for this day.</p>}</div>; })}</div>{planIsComplete && <div className="weekly-plan-finish"><p>Week complete. Your next set of unfinished topics is ready.</p><button className="primary-button" type="button" onClick={generateSevenDayPlan} disabled={generatingPlan}>{generatingPlan ? "Building…" : "Build next 7 days"}</button></div>}</div>
            )}
          </section>

          </div>
          <div className="page-view" data-page="progress">
          <div className="progress-overview" id="progress">
            <div className="progress-heading"><div><span className="eyebrow">YOUR SYLLABUS</span><h2>Syllabus coverage</h2></div><strong>{percentComplete}%</strong></div>
            <p className="section-help">Based on topics you have marked as studied. This is coverage tracking, not a measure of mastery.</p>
            <div className="progress-track"><span style={{ width: `${percentComplete}%` }} /></div>
            <div className="progress-stats"><span>{completedTopics} studied</span><span>{learningTopics} learning</span><span>{totalTopics} topics</span></div>
          </div>

          </div>
          <div className="page-view" data-page="revise">
          <section className="planner-section" id="revision"><div className="section-heading"><div><span className="eyebrow">SPACED REVIEW</span><h2>Revision Centre</h2></div><span className="section-count">{revisionItems.length} saved topics</span></div><p className="section-help">Save topics to revisit. Each review schedules the next one further out.</p><div className="revision-list">{revisionItems.length===0?<div className="empty-state"><h3>Your revision list is empty</h3><p>Use “Add to revision” on any syllabus topic to build your review queue.</p></div>:revisionItems.map(item=>{const topic=subjects.flatMap(subject=>subject.topics).find(row=>row.id===item.topic_id);const due=dateInTimezone(item.due_at,profile?.timezone??"Asia/Kolkata")<=today;return <article className="revision-card" key={item.id}><div className="revision-main"><strong>{topic?.name??"Syllabus topic"}</strong><small>{due?"Due now":"Next review"} · {formatDateInTimezone(item.due_at,profile?.timezone??"Asia/Kolkata")} · Reviewed {item.review_count} time{item.review_count===1?"":"s"} · {item.interval_days}-day interval</small></div><div className="revision-actions"><div className="revision-quality-actions"><button type="button" disabled={savingRevision===item.topic_id} onClick={()=>completeRevision(item,"again")}>Again</button><button type="button" disabled={savingRevision===item.topic_id} onClick={()=>completeRevision(item,"hard")}>Hard</button><button type="button" disabled={savingRevision===item.topic_id} onClick={()=>completeRevision(item,"good")}>Good</button><button type="button" disabled={savingRevision===item.topic_id} onClick={()=>completeRevision(item,"easy")}>Easy</button></div><button className="secondary-button" type="button" disabled={savingRevision===item.topic_id} onClick={()=>snoozeRevision(item)}>Tomorrow</button><button className="secondary-button" type="button" onClick={()=>removeRevision(item)}>Remove</button></div></article>})}</div>{revisionEvents.length>0&&<div className="revision-history"><h3>Recent review history</h3>{revisionEvents.slice(0,6).map(event=>{const topic=subjects.flatMap(subject=>subject.topics).find(row=>row.id===event.topic_id);return <div className="revision-history-row" key={event.id}><strong>{topic?.name??"Syllabus topic"}</strong><span>{event.quality} · {formatDateInTimezone(event.reviewed_at,profile?.timezone??"Asia/Kolkata")}</span></div>;})}</div>}</section>
          </div>
          <div className="page-view" data-page="practice">
          <section className="planner-section" id="practice">
            <div className="section-heading"><div><span className="eyebrow">TOPIC PRACTICE</span><h2>Practice Centre</h2></div><span className="section-count">Topic-linked checks</span></div>
            <p className="section-help">Work through reviewed in-app questions for the selected syllabus topic. Official paper links are source references only, not scored in-app questions.</p>
            <div className="practice-picker"><label>Choose a topic<select value={practiceTopic?.id??""} onChange={event=>setPracticeTopic(subjects.flatMap(subject=>subject.topics).find(topic=>topic.id===event.target.value)??null)}><option value="">Select a syllabus topic</option>{subjects.map(subject=><optgroup key={subject.id} label={subject.name}>{subject.topics.map(topic=><option key={topic.id} value={topic.id}>{topic.name}</option>)}</optgroup>)}</select></label></div>
            <Suspense fallback={<p className="muted">Loading practice centre…</p>}><PracticeCentre topic={practiceTopic} userId={session.user.id} timezone={profile?.timezone ?? "Asia/Kolkata"} onStudySession={(logged)=>setStudySessions(current=>[logged as StudySession,...current.filter(item=>item.id!==logged.id)].slice(0,100))} onAttemptSaved={refreshQuestionAttempts} onAddMistakeToRevision={scheduleRevision} mixedMode={!practiceTopic} active={activePage==="practice"}/></Suspense>
          </section>
          </div>
          <div className="page-view" data-page="progress">
          <PreparationReports userId={session.user.id} timezone={profile?.timezone ?? "Asia/Kolkata"} subjects={subjects} variant="weekly" />
           <PreparationReports userId={session.user.id} timezone={profile?.timezone ?? "Asia/Kolkata"} subjects={subjects} variant="monthly" />
          <section className="planner-section" id="insights"><div className="section-heading"><div><span className="eyebrow">YOUR PREPARATION DATA</span><h2>Performance Insights</h2></div><span className="section-count">Based on saved activity</span></div><div className="insights-grid"><article><span>SYLLABUS COVERAGE</span><strong>{percentComplete}%</strong><small>{completedTopics} of {totalTopics} topics completed</small></article><article><span>STUDY TASKS</span><strong>{tasks.filter(task=>task.status==="completed").length}</strong><small>of {tasks.filter(task=>task.status!=="cancelled").length} active tasks</small></article><article><span>RECORDED MINUTES</span><strong>{studySessions.reduce((sum,session)=>sum+session.duration_minutes,0)}</strong><small>Saved duration in your recent 100 sessions; attention is not verified</small></article><article><span>REVISION REVIEWS</span><strong>{revisionEvents.length}</strong><small>recent review events</small></article><article><span>CHECKPOINT ACCURACY</span><strong>{questionAttempts.length?Math.round(questionAttempts.filter(attempt=>attempt.is_correct).length/questionAttempts.length*100)+"%":"—"}</strong><small>{questionAttempts.length?questionAttempts.filter(attempt=>attempt.is_correct).length+" correct of "+questionAttempts.length+" recent checked answers":"No checked answers yet"}</small></article></div><div className="insight-subjects">{subjects.map(subject=>{const done=subject.topics.filter(topic=>topic.status==="completed").length;const count=subject.topics.length;return <div key={subject.id}><div><strong>{subject.name}</strong><small>{done}/{count} complete</small></div><div className="progress-track"><span style={{width:`${count?done/count*100:0}%`}}/></div></div>})}</div></section>
          </div>
          <div className="page-view" data-page="settings">
          <section className="planner-section" id="settings"><div className="section-heading"><div><span className="eyebrow">YOUR ACCOUNT</span><h2>Student Settings</h2></div><button className="secondary-button" type="button" onClick={()=>setSettingsOpen(!settingsOpen)}>{settingsOpen?"Close":"Edit preferences"}</button></div><div className="settings-summary"><div><span>Name</span><strong>{profile?.display_name??"Student"}</strong></div><div><span>Exam</span><strong>GATE {profile?.exam_year??2027} · {branches.find(branch=>branch.id===profile?.branch_id)?.code??"CS"}</strong></div><div><span>Daily target</span><strong>{profile?.daily_available_minutes??120} minutes</strong></div><div><span>Account</span><strong>{session.user.email}</strong></div></div>{settingsOpen&&<form className="onboarding-form settings-form" onSubmit={saveProfileSettings}><label>Your name<input value={onboardingName} onChange={event=>setOnboardingName(event.target.value)} maxLength={80} required/></label><label>GATE paper<select value={onboardingBranchId} onChange={event=>setOnboardingBranchId(event.target.value)}>{branches.map(branch=><option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}</select></label><label>Exam year<select value={onboardingExamYear} onChange={event=>setOnboardingExamYear(event.target.value)}><option value="2027">GATE 2027</option>
                <option value="2028">GATE 2028</option>
                <option value="2029">GATE 2029</option>
                <option value="2030">GATE 2030</option>
                <option value="2031">GATE 2031</option>
                <option value="2032">GATE 2032</option></select></label><label>Daily study target<div className="onboarding-minutes"><input type="number" min="30" max="600" step="15" value={dailyAvailableMinutes} onChange={event=>setDailyAvailableMinutes(event.target.value)}/><span>minutes / day</span></div></label><button className="primary-button" type="submit" disabled={savingProfile}>{savingProfile?"Saving…":"Save preferences"}</button></form>}</section>

          </div>
          <div className="page-view" data-page="learn">
          <div className="section-heading" id="syllabus"><div><span className="eyebrow">OFFICIAL SYLLABUS</span><h2>GATE {branches.find((branch) => branch.id === profile?.branch_id)?.code ?? "CS"} · Target {profile?.exam_year ?? 2029}</h2><p className="section-help">Using the latest published syllabus: {syllabusVersionLabel ?? "not available"}. {completedSubtopics}/{totalSubtopics} official subtopics completed.</p></div><span className="section-count">{subjects.length} subjects</span></div>
          {loadingSyllabus ? <p className="muted">Loading your syllabus…</p> : subjects.length === 0 ? (
            <div className="empty-state"><h3>Syllabus is not available yet</h3><p>A published syllabus for GATE {profile?.exam_year ?? 2029} is not available for this paper yet. Your profile and study preferences are saved.</p></div>
          ) : (
            <div className="subject-list">
              {subjects.map((subject, index) => {
                const done = subject.topics.filter((topic) => topic.status === "completed").length;
                const isExpanded = expandedSubject === subject.id;
                return (
                  <article className="subject-card" key={subject.id}>
                    <button className="subject-toggle" type="button" aria-expanded={isExpanded} onClick={() => setExpandedSubject(isExpanded ? null : subject.id)}>
                      <span className="subject-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="subject-main"><strong>{subject.name}</strong><small>{done}/{subject.topics.length} topics studied · {subject.topics.reduce((n, topic) => n + (topic.subtopics ?? []).filter((subtopic) => subtopic.status === "completed").length, 0)}/{subject.topics.reduce((n, topic) => n + (topic.subtopics ?? []).length, 0)} subtopics completed</small></span>
                      <span className="subject-chevron">{isExpanded ? "−" : "+"}</span>
                    </button>
                    {isExpanded && <div className="topic-list">
                      {subject.topics.map((topic) => (
                        <div className="topic-topic-group" key={topic.id}><div className="topic-row">
                          <div className="topic-copy"><strong>{topic.name}</strong>{topic.description && <p>{topic.description}</p>}<div className="topic-inline-actions"><button className="topic-study-link" type="button" onClick={() => openTopicStudy(topic)}>Open study space ↗</button><button className="topic-study-link" type="button" disabled={savingRevision===topic.id || revisionItems.some(item=>item.topic_id===topic.id)} onClick={() => scheduleRevision(topic)}>{revisionItems.some(item=>item.topic_id===topic.id)?"Saved for revision":"Add to revision +"}</button><button className="topic-study-link" type="button" onClick={() => openPractice(topic)}>Practise ↗</button></div></div>
                          <select aria-label={`Progress for ${topic.name}`} value={topic.status} disabled={savingTopic === topic.id} onChange={(event) => updateTopicStatus(topic, event.target.value as TopicStatus)}>
                            <option value="not_started">Not started</option>
                            <option value="learning">Learning</option>
                            <option value="completed">Studied</option>
                          </select>
                        </div>
                        {(topic.subtopics ?? []).length > 0 && <div className="topic-subtopic-list" aria-label={`Subtopics under ${topic.name}`}>
                          <div className="topic-subtopic-heading">Official syllabus subtopics</div>
                          {(topic.subtopics ?? []).map((subtopic) => <div className="topic-subtopic-row" key={subtopic.id}>
                            <span>{subtopic.name}<small className="subtopic-question-count">{subtopic.questionCount ?? 0}/5 in-app questions</small></span>
                            <button className="topic-study-link" type="button" onClick={() => openSubtopicPractice(topic, subtopic)}>Practise</button>
                            <select aria-label={`Progress for ${subtopic.name}`} value={subtopic.status} disabled={savingTopic === subtopic.id} onChange={(event) => updateTopicStatus(subtopic, event.target.value as TopicStatus)}>
                              <option value="not_started">Not started</option>
                              <option value="learning">Learning</option>
                              <option value="completed">Studied</option>
                            </select>
                          </div>)}
                        </div>}</div>
                      ))}
                    </div>}
                  </article>
                );
              })}
            </div>
          )}
          <Suspense fallback={<p className="muted">Loading RGUKT curriculum…</p>}><RGUKTCurriculum userId={session.user.id}/></Suspense>
          </div>
          <div className="page-view" data-page="plan">
          <section className="planner-section" id="planner">
            <div className="section-heading"><div><span className="eyebrow">TURN PLANS INTO ACTION</span><h2>Study Planner</h2></div><span className="section-count">{tasks.filter(task=>task.status!=="cancelled").length} active tasks</span></div>
            {overBudgetDays.length>0&&<div className="form-message error-message" role="status"><strong>Some days exceed your daily time budget.</strong><p>{overBudgetDays.slice(0,5).map(([date,minutes])=>formatDateOnly(date)+" · "+minutes+" / "+dailyBudget+" min").join(" · ")}</p>Adjust or move tasks to bring each day within your available time.</div>}
             <div className="planner-summary"><div className="planner-summary-top"><div><span className="eyebrow">STUDY TIME LOGGED TODAY</span><strong>{completedMinutes} <small>/ {plannedMinutes} min</small></strong></div><span className="planner-percent">{dailyPercent}%</span></div><div className="progress-track"><span style={{width:`${dailyPercent}%`}}/></div><p>{plannedMinutes?Math.max(0,plannedMinutes-completedMinutes)+" minutes remaining from today's plan":"Add your first task to build today's plan."}</p></div>
            <form id="planner-form" className="task-form" onSubmit={saveTask}>
              <div className="task-form-heading"><strong>{editingTaskId?"Edit study task":"Quick add a task"}</strong><span>5–480 minutes</span></div>
              <label>Task title<input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="e.g. Practise linked list problems" maxLength={120} required/></label>
              <div className="task-form-grid">
                <label>Syllabus topic<select value={taskTopic} onChange={e=>setTaskTopic(e.target.value)}><option value="">No topic linked</option>{subjects.map(s=><optgroup key={s.id} label={s.name}>{s.topics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select></label>
                <label>Study date<input type="date" value={taskDate} onChange={e=>setTaskDate(e.target.value)} required/></label>
                <label>Minutes<input type="number" min="5" max="480" step="5" value={taskMinutes} onChange={e=>setTaskMinutes(e.target.value)} required/></label>
              </div>
              <div className="task-form-actions"><button className="primary-button" type="submit" disabled={savingTask}>{savingTask?"Saving…":editingTaskId?"Save changes":"Add task"}</button>{editingTaskId&&<button className="secondary-button" type="button" onClick={resetTaskForm}>Cancel edit</button>}</div>
            </form>
            <div className="planner-tabs" role="tablist" aria-label="Study task filters">{(["today","overdue","upcoming","completed"] as PlannerTab[]).map(tab=><button key={tab} type="button" role="tab" aria-selected={plannerTab===tab} className={plannerTab===tab?"active":""} onClick={()=>setPlannerTab(tab)}>{tab[0].toUpperCase()+tab.slice(1)} <span>{tasks.filter(t=>t.status!=="cancelled"&&(tab==="completed"?t.status==="completed":t.status!=="completed"&&(tab==="today"?t.scheduled_date===today:tab==="overdue"?t.scheduled_date<today:t.scheduled_date>today))).length}</span></button>)}</div>
            <div className="task-list">{loadingTasks?<p className="muted">Loading your study tasks…</p>:visibleTasks.length===0?<div className="empty-state"><h3>Nothing here yet</h3><p>{plannerTab==="today"?"Add a task above to give your study session direction.":`No ${plannerTab} tasks right now.`}</p></div>:visibleTasks.map(task=>{const linked=subjects.flatMap(s=>s.topics).find(t=>t.id===task.topic_id);return <article className={`task-card ${task.scheduled_date<today&&task.status!=="completed"?"task-overdue":""}`} key={task.id}><button className={`task-check ${task.status==="completed"?"checked":""}`} type="button" aria-label={task.status==="completed"?"Mark task incomplete":"Mark task complete (self-reported)"} onClick={()=>toggleTask(task)}>{task.status==="completed"?"✓":""}</button><div className="task-card-main"><strong className={task.status==="completed"?"task-done":""}>{task.title}</strong><small>{linked?.name??"Independent study"} · {task.estimated_minutes??"—"} min planned{task.actual_minutes!=null?" · "+task.actual_minutes+" min logged":""} · {formatDateOnly(task.scheduled_date)}</small><span className={"task-status task-status-"+task.status}>{task.status==="completed"?"Marked complete":task.status.replace("_"," ")}</span>{task.status==="completed"&&(task.actual_minutes??0)===0&&<small className="task-edited-note">Self-marked complete · no study time recorded</small>}{task.recommendation_reason&&<small className="task-reason">Why: {task.recommendation_reason}</small>}{task.is_user_edited&&<small className="task-edited-note">Edited by you</small>}</div><div className="task-card-actions"><button type="button" onClick={()=>toggleTaskPin(task)}>{task.is_pinned?"Unpin":"Pin"}</button>{task.status==="pending"&&<button type="button" onClick={()=>setTaskLifecycle(task,"start")}>Start</button>}{task.status==="in_progress"&&<button type="button" onClick={()=>setTaskLifecycle(task,"pause")}>Pause</button>}{task.status==="paused"&&<button type="button" onClick={()=>setTaskLifecycle(task,"resume")}>Resume</button>}{(task.status==="in_progress"||task.status==="paused")&&<button type="button" disabled={savingTaskSessionId===task.id} title="Student-entered time record; do not duplicate minutes already saved by the focus timer." onClick={()=>{if(window.confirm("Record 25 minutes of study time for this task? Only log time you actually spent, and do not repeat time already saved by the focus timer."))void recordTaskSession(task,25);}}>{savingTaskSessionId===task.id?"Saving…":"Log 25 min"}</button>}<button type="button" onClick={()=>beginEditTask(task)}>Edit</button>{task.scheduled_date<=today&&task.status==="pending"&&<button type="button" onClick={()=>moveTaskToTomorrow(task)}>Tomorrow</button>}{task.status!=="completed"&&task.status!=="cancelled"&&<button type="button" onClick={()=>cancelTask(task)}>Cancel task</button>}<button type="button" className="task-delete" onClick={()=>deleteTask(task)}>Delete permanently</button></div></article>;})}</div>
          </section>
          </div>
          {selectedTopic && (
            <div className="study-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingFocusSession) void closeTopicStudy(); }}>
              <section className="study-modal" role="dialog" aria-modal="true" aria-labelledby="study-modal-title">
                <div className="study-modal-top"><div><span className="eyebrow">FOCUSED LEARNING SPACE</span><h2 id="study-modal-title">{selectedTopic.name}</h2></div><button className="study-close" type="button" disabled={savingFocusSession} onClick={() => void closeTopicStudy()} aria-label="Close study space">×</button></div>
                <p className="study-description">{selectedTopic.description || "Work through this syllabus topic deliberately. Start with the core idea, practise it, then test whether you can explain it without looking."}</p>
                <div className="study-steps">
                  <article><span>01 · UNDERSTAND</span><strong>Build the concept</strong><p>Read your class notes or textbook. Write the central idea in your own words and note any terms you cannot explain yet.</p></article>
                  <article><span>02 · APPLY</span><strong>Work through examples</strong><p>Study one solved example, then attempt a similar problem yourself before checking the method.</p></article>
                  <article><span>03 · RECALL</span><strong>Check your understanding</strong><p>Close your notes. Explain the idea from memory, list the key steps, and mark what needs another review.</p></article>
                </div>
                <Suspense fallback={<p className="muted">Loading learning support…</p>}><TopicSupport topicId={selectedTopic.id} topicName={selectedTopic.name} onOpenTopic={(topicId)=>{const topic=subjects.flatMap(subject=>subject.topics).find(item=>item.id===topicId);if(topic)openTopicStudy(topic);}} /></Suspense>
                <div className="focus-panel">
                  <div><span className="eyebrow">25-MINUTE FOCUS TIMER</span><strong className={focusSeconds===0?"focus-finished":""}>{focusSeconds===0?"Focus block finished":formatFocusTime(focusSeconds)}</strong><small>{focusSeconds===0?"You can save the recorded time or take a break.":"A short focus block. The timer pauses when this tab is hidden."}</small></div>
                  <div className="focus-actions"><button className="primary-button" type="button" disabled={focusSeconds===0||savingFocusSession} onClick={toggleFocusTimer}>{focusRunning?"Pause":focusSeconds===0?"Focus block finished":focusElapsedSeconds>0?"Resume focus":"Start focus"}</button><button className="secondary-button" type="button" disabled={savingFocusSession} onClick={() => { const elapsed=getElapsedFocusSeconds(focusElapsedSeconds,focusStartedAt); if(elapsed>0&&!window.confirm(`Reset and discard ${Math.floor(elapsed/60)} full minutes of unsaved focus time?`))return; setFocusRunning(false); setFocusSeconds(FOCUS_SESSION_SECONDS); setFocusStartedAt(null); setFocusElapsedSeconds(0); }}>Reset</button>{getRecordableFocusMinutes(focusElapsedSeconds,focusStartedAt)>0&&<button className="secondary-button" type="button" disabled={savingFocusSession} onClick={()=>void saveFocusSession()}>{savingFocusSession?"Saving…":`Log ${getRecordableFocusMinutes(focusElapsedSeconds,focusStartedAt)} min`}</button>}</div>
                  <p className="study-confidence-note">Saved minutes are elapsed timer time, not proof of attention. Only complete minutes are recorded. Closing this space saves full minutes automatically.</p>
                </div>
                <div className="study-modal-footer"><label>Topic coverage<select value={selectedTopic.status} disabled={savingTopic===selectedTopic.id} onChange={(event) => updateTopicStatus(selectedTopic,event.target.value as TopicStatus)}><option value="not_started">Not started</option><option value="learning">Learning</option><option value="completed">Studied</option></select></label><label>Self-reported confidence<select value={selectedTopic.confidence == null ? "" : String(selectedTopic.confidence)} disabled={savingTopic===selectedTopic.id} onChange={(event) => updateTopicConfidence(selectedTopic,event.target.value ? Number(event.target.value) : null)}><option value="">Not rated</option><option value="1">1 · Not confident yet</option><option value="2">2 · A little confident</option><option value="3">3 · Somewhat confident</option><option value="4">4 · Confident</option><option value="5">5 · Very confident</option></select></label><button className="primary-button" type="button" disabled={savingFocusSession} onClick={() => void addTopicToPlanner()}>Add a 25-min task to planner</button></div><p className="study-confidence-note">Confidence is your own reflection, not a test result or mastery score.</p>
              </section>
            </div>
          )}
          <div className="page-view" data-page="settings">
          <div className="dashboard-actions"><a className="source-link" href="https://gate2027.iitm.ac.in/exam_papers_and_syllabus" target="_blank" rel="noreferrer">Official IIT Madras syllabus ↗</a><button className="secondary-button signout-button" onClick={handleSignOut}>Sign out</button></div>
          </div>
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
            <div className="auth-panel-heading"><span className="eyebrow">STUDENT ACCOUNT</span><h2>{title}</h2><p>{mode === "signup" ? "Start building a preparation routine that works for you." : mode === "reset" ? "Enter your account email and we'll send a reset link." : mode === "update-password" ? "Choose a new password for your Gate Companion account." : "Continue your preparation from where you left off."}</p></div>
            <form onSubmit={handleSubmit} className="auth-form">
              {mode === "signup" && <label><span>Your name</span><input autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Enter your name" required maxLength={80} /></label>}
              {mode !== "update-password" && <label><span>Email address</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>}
              {mode !== "reset" && <label><span>{mode === "update-password" ? "New password" : "Password"}</span><input type="password" autoComplete={mode === "signup" || mode === "update-password" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" minLength={8} required /></label>}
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
