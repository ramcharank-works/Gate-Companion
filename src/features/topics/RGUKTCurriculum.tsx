import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type CourseUnit = { course_code: string | null; course_name: string; semester: number | null };
type CourseTopic = {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  course_unit_id: string;
  course_units: CourseUnit | CourseUnit[];
};
type Mapping = {
  course_topic_id: string | null;
  gate_topic_id: string | null;
  relationship_type: "direct" | "partial" | "university_only" | "supplement_required";
  mapping_note: string;
};
type Progress = { course_topic_id: string; status: "not_started" | "learning" | "completed" };
type GateTopic = { id: string; name: string; code: string | null };

type Props = { userId: string };

function unitOf(topic: CourseTopic): CourseUnit {
  return Array.isArray(topic.course_units) ? topic.course_units[0] : topic.course_units;
}

export default function RGUKTCurriculum({ userId }: Props) {
  const [topics, setTopics] = useState<CourseTopic[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [gateTopics, setGateTopics] = useState<GateTopic[]>([]);
  const [progress, setProgress] = useState<Record<string, Progress["status"]>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    void (async () => {
      if (!supabase) { if (alive) setLoading(false); return; }
      const [courseResult, mappingResult, supplementResult, progressResult] = await Promise.all([
        supabase.from("course_topics")
          .select("id,name,description,sort_order,course_unit_id,course_units!inner(course_code,course_name,semester)")
          .eq("review_status", "published")
          .eq("course_units.review_status", "published")
          .order("sort_order"),
        supabase.from("academic_topic_mappings")
          .select("course_topic_id,gate_topic_id,relationship_type,mapping_note")
          .eq("review_status", "published"),
        supabase.from("academic_topic_mappings")
          .select("gate_topic_id")
          .eq("review_status", "published")
          .eq("relationship_type", "supplement_required"),
        supabase.from("course_topic_progress")
          .select("course_topic_id,status")
          .eq("user_id", userId),
      ]);
      if (!alive) return;
      if (courseResult.error) setError(courseResult.error.message);
      else setTopics((courseResult.data ?? []) as unknown as CourseTopic[]);
      if (mappingResult.error) setError(mappingResult.error.message);
      else setMappings((mappingResult.data ?? []) as Mapping[]);
      if (progressResult.error) setError(progressResult.error.message);
      else setProgress(Object.fromEntries((progressResult.data ?? []).map((row) => [row.course_topic_id, row.status as Progress["status"]])));
      const gateIds = Array.from(new Set([
        ...(mappingResult.data ?? []).map((row) => row.gate_topic_id).filter((id): id is string => Boolean(id)),
        ...(supplementResult.data ?? []).map((row) => row.gate_topic_id).filter((id): id is string => Boolean(id)),
      ]));
      const gateResult = gateIds.length
        ? await supabase.from("topics").select("id,name,code").in("id", gateIds)
        : { data: [], error: null };
      if (!alive) return;
      if (gateResult.error) setError(gateResult.error.message);
      else setGateTopics((gateResult.data ?? []) as GateTopic[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [userId]);

  const grouped = useMemo(() => {
    const groups = new Map<string, { unit: CourseUnit; topics: CourseTopic[] }>();
    for (const topic of topics) {
      const unit = unitOf(topic);
      const current = groups.get(topic.course_unit_id) ?? { unit, topics: [] };
      current.topics.push(topic);
      groups.set(topic.course_unit_id, current);
    }
    return Array.from(groups.entries()).map(([id, value]) => ({ id, ...value }))
      .sort((a, b) => (a.unit.semester ?? 99) - (b.unit.semester ?? 99) || a.unit.course_name.localeCompare(b.unit.course_name));
  }, [topics]);

  const gateName = new Map(gateTopics.map((topic) => [topic.id, topic.name]));
  const mappingByCourseTopic = new Map<string, Mapping[]>();
  for (const mapping of mappings) {
    if (!mapping.course_topic_id) continue;
    const list = mappingByCourseTopic.get(mapping.course_topic_id) ?? [];
    list.push(mapping);
    mappingByCourseTopic.set(mapping.course_topic_id, list);
  }
  const universityOnly = topics.filter((topic) => (mappingByCourseTopic.get(topic.id) ?? []).some((mapping) => mapping.relationship_type === "university_only"));
  const supplementRows = mappings.filter((mapping) => mapping.relationship_type === "supplement_required" && mapping.gate_topic_id);
  const completed = topics.filter((topic) => progress[topic.id] === "completed").length;
  const learning = topics.filter((topic) => progress[topic.id] === "learning").length;

  async function updateProgress(topicId: string, status: Progress["status"]) {
    if (!supabase || !userId || savingId) return;
    setSavingId(topicId);
    setError("");
    const { error: saveError } = await supabase.from("course_topic_progress").upsert(
      { user_id: userId, course_topic_id: topicId, status, updated_at: new Date().toISOString() },
      { onConflict: "user_id,course_topic_id" },
    );
    if (saveError) setError(saveError.message);
    else setProgress((current) => ({ ...current, [topicId]: status }));
    setSavingId(null);
  }

  return (
    <section className="rgukt-curriculum">
      <div className="rgukt-curriculum-heading">
        <div><span className="eyebrow">RGUKT · 2026–27 · THEORY COURSES</span><h3>College syllabus connection</h3></div>
        <span className="rgukt-progress-count">{completed}/{topics.length} completed</span>
      </div>
      <p className="section-help">This is your university-course progress. It is stored separately from GATE syllabus completion and never changes your GATE progress.</p>
      <div className="rgukt-summary-stats">
        <span><strong>{grouped.length}</strong> courses imported</span>
        <span><strong>{topics.length}</strong> course topics</span>
        <span><strong>{learning}</strong> in progress</span>
        <span><strong>{universityOnly.length}</strong> university-only units</span>
        <span><strong>{supplementRows.length}</strong> GATE topics need separate preparation</span>
      </div>
      {loading ? <p className="muted">Loading the verified RGUKT course map…</p> : error ? <p className="form-message error-message" role="alert">{error}</p> : (
        <>
          <div className="rgukt-course-list">
            {grouped.map((group) => {
              const done = group.topics.filter((topic) => progress[topic.id] === "completed").length;
              return <details className="rgukt-course" key={group.id}>
                <summary>
                  <span><strong>{group.unit.course_name}</strong><small>{group.unit.course_code ?? "Course code unavailable"} · Semester {group.unit.semester ?? "—"}</small></span>
                  <span className="rgukt-course-count">{done}/{group.topics.length}</span>
                </summary>
                <div className="rgukt-course-topics">
                  {group.topics.map((topic) => {
                    const links = mappingByCourseTopic.get(topic.id) ?? [];
                    const linked = links.filter((mapping) => mapping.relationship_type === "direct" || mapping.relationship_type === "partial");
                    const universityOnlyItem = links.some((mapping) => mapping.relationship_type === "university_only");
                    return <article className="rgukt-course-topic" key={topic.id}>
                      <div className="rgukt-course-topic-copy">
                        <strong>{topic.name}</strong>
                        {topic.description && <p className="rgukt-course-topic-description">{topic.description}</p>}
                        <small>{linked.length ? linked.map((mapping) => `${mapping.relationship_type === "direct" ? "Direct" : "Partial"} · ${gateName.get(mapping.gate_topic_id ?? "") ?? "GATE topic"}`).join(" · ") : universityOnlyItem ? "University-only content · no direct GATE CSE match" : "No verified GATE mapping"}</small>
                        {links.some((mapping) => mapping.mapping_note) && <p className="rgukt-course-topic-mapping-note">{links.map((mapping) => mapping.mapping_note).filter(Boolean).join(" ")}</p>}
                      </div>
                      <select aria-label={`RGUKT progress for ${topic.name}`} value={progress[topic.id] ?? "not_started"} disabled={savingId === topic.id} onChange={(event) => void updateProgress(topic.id, event.target.value as Progress["status"])}>
                        <option value="not_started">Not started</option>
                        <option value="learning">Learning</option>
                        <option value="completed">Completed</option>
                      </select>
                    </article>;
                  })}
                </div>
              </details>;
            })}
          </div>
          <div className="rgukt-unmatched-grid">
            <section>
              <h4>RGUKT topics outside the GATE CSE syllabus</h4>
              {universityOnly.length ? <ul>{universityOnly.map((topic) => <li key={topic.id}>{unitOf(topic).course_name} — {topic.name.replace(/^Unit [IVX]+ — /, "")}</li>)}</ul> : <p className="muted">No verified university-only topics in the imported courses.</p>}
            </section>
            <section>
              <h4>GATE topics needing separate preparation</h4>
              {supplementRows.length ? <ul>{supplementRows.map((mapping) => <li key={mapping.gate_topic_id}>{gateName.get(mapping.gate_topic_id ?? "") ?? "GATE topic"}</li>)}</ul> : <p className="muted">All imported GATE topic groups have a verified RGUKT connection.</p>}
            </section>
          </div>
        </>
      )}
      <p className="rgukt-source-note">Source: RGUKT B.Tech CSE AY 2026–27 curriculum PDF supplied for this project. Laboratory-only courses are excluded. The catalogue is being expanded from verified theory units; topics without a confirmed GATE match remain clearly marked as university-only instead of being forced into the GATE syllabus.</p>
    </section>
  );
}
