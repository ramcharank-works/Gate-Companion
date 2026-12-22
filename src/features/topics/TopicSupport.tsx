import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type TopicResource = {
  id: string;
  title: string;
  url: string;
  resource_type: string;
  provider: string | null;
  language: string;
  description: string | null;
  source_label: string;
  source_url: string;
  last_checked_at: string | null;
};
type Prerequisite = {
  prerequisite_topic_id: string;
  relationship_type: "strong" | "recommended";
  source_label: string;
  source_url: string;
  topicName: string;
};
type CourseUnit = {
  id:string; university:string; programme:string; course_name:string; semester:number|null;
  unit_name:string; learning_outcomes:string[]; source_label:string; source_url:string;
};
type CourseMapping = {
  id:string; course_unit_id:string; relationship_type:"direct"|"partial"|"gate_only";
  mapping_note:string; source_label:string; source_url:string; courseUnit?:CourseUnit;
};
type Props = { topicId: string; topicName: string; onOpenTopic: (topicId: string) => void };

export default function TopicSupport({ topicId, topicName, onOpenTopic }: Props) {
  const [resources,setResources]=useState<TopicResource[]>([]);
  const [prerequisites,setPrerequisites]=useState<Prerequisite[]>([]);
  const [courseMappings,setCourseMappings]=useState<CourseMapping[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    let alive=true;
    setLoading(true);
    setError("");
    void (async()=>{
      if(!supabase){if(alive)setLoading(false);return;}
      const [resourceResult,prerequisiteResult,mappingResult]=await Promise.all([
        supabase.from("learning_resources")
          .select("id,title,url,resource_type,provider,language,description,source_label,source_url,last_checked_at")
          .eq("topic_id",topicId).eq("review_status","published").order("created_at"),
        supabase.from("topic_prerequisites")
          .select("prerequisite_topic_id,relationship_type,source_label,source_url")
          .eq("topic_id",topicId).eq("review_status","published"),
        supabase.from("course_topic_mappings")
          .select("id,course_unit_id,relationship_type,mapping_note,source_label,source_url")
          .eq("topic_id",topicId).eq("review_status","published"),
      ]);
      if(!alive)return;
      if(resourceResult.error)setError(resourceResult.error.message);
      else setResources((resourceResult.data??[]) as TopicResource[]);
      if(prerequisiteResult.error)setError(prerequisiteResult.error.message);
      else{
        const rows=prerequisiteResult.data??[];
        const ids=rows.map(row=>row.prerequisite_topic_id);
        const {data:topicRows,error:topicError}=ids.length
          ?await supabase.from("topics").select("id,name").in("id",ids)
          :{data:[],error:null};
        if(topicError)setError(topicError.message);
        const names=new Map((topicRows??[]).map(row=>[row.id,row.name]));
        setPrerequisites(rows.map(row=>({...row,topicName:names.get(row.prerequisite_topic_id)??"Syllabus topic"})) as Prerequisite[]);
      }
      if(mappingResult.error)setError(mappingResult.error.message);
      else{
        const rows=(mappingResult.data??[]) as Omit<CourseMapping,"courseUnit">[];
        const ids=rows.map(row=>row.course_unit_id);
        const {data:units,error:unitError}=ids.length
          ?await supabase.from("course_units").select("id,university,programme,course_name,semester,unit_name,learning_outcomes,source_label,source_url").in("id",ids)
          :{data:[],error:null};
        if(unitError)setError(unitError.message);
        const unitById=new Map((units??[]).map(unit=>[unit.id,unit as CourseUnit]));
        setCourseMappings(rows.map(row=>({...row,courseUnit:unitById.get(row.course_unit_id)})).filter(row=>row.courseUnit) as CourseMapping[]);
      }
      setLoading(false);
    })();
    return()=>{alive=false;};
  },[topicId]);

  return (
    <section className="topic-support">
      <div className="topic-support-heading"><div><span className="eyebrow">LEARNING SUPPORT</span><h3>Resources and foundations for {topicName}</h3></div></div>
      {loading?<p className="muted">Checking reviewed resources…</p>:error?<p className="form-message error-message">{error}</p>:null}
      <div className="topic-support-grid">
        <div className="topic-support-column">
          <strong>Reviewed resources</strong>
          {resources.length>0?resources.map(resource=><article className="topic-resource" key={resource.id}>
            <div><span>{resource.provider??resource.source_label} · {resource.resource_type}</span><strong>{resource.title}</strong>{resource.description&&<p>{resource.description}</p>}<small>{resource.language}{resource.last_checked_at?" · checked "+new Date(resource.last_checked_at).toLocaleDateString("en-IN"):""}</small></div>
            <a href={resource.url} target="_blank" rel="noreferrer">Open ↗</a>
            <a className="topic-resource-source" href={resource.source_url} target="_blank" rel="noreferrer">Source</a>
          </article>):<div className="topic-support-empty"><p>No reviewed resource has been attached to this topic yet.</p><a href="https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf" target="_blank" rel="noreferrer">Official GATE CS syllabus ↗</a></div>}
        </div>
        <div className="topic-support-column">
          <strong>Helpful foundations</strong>
          {prerequisites.length>0?prerequisites.map(item=><article className="topic-prerequisite" key={item.prerequisite_topic_id}>
            <div><span>{item.relationship_type==="strong"?"Strong foundation":"Recommended foundation"}</span><strong>{item.topicName}</strong><small>Source checked · {item.source_label}</small></div>
            <button type="button" onClick={()=>onOpenTopic(item.prerequisite_topic_id)}>Open topic</button>
          </article>):<div className="topic-support-empty"><p>No reviewed prerequisite relationship is mapped for this topic. These are guidance links, never hard blockers.</p></div>}
        </div>
        <div className="topic-support-column">
          <strong>College-course connection</strong>
          {courseMappings.length>0?courseMappings.map(item=><article className="topic-prerequisite" key={item.id}>
            <div><span>{item.courseUnit?.university} · {item.courseUnit?.semester ? "Semester "+item.courseUnit.semester : "Course map"}</span><strong>{item.courseUnit?.course_name} · {item.courseUnit?.unit_name}</strong><p>{item.mapping_note}</p><small>{item.relationship_type==="gate_only"?"GATE-only gap":item.relationship_type==="partial"?"Partial overlap":"Direct topic overlap"} · {item.source_label}</small></div>
            <a href={item.source_url} target="_blank" rel="noreferrer">Source ↗</a>
          </article>):<div className="topic-support-empty"><p>No verified college-course mapping is published for this topic yet. We only add a mapping after checking an official curriculum source.</p></div>}
        </div>
      </div>
    </section>
  );
}
