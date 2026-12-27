begin;

with v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
),
courses(course_code,course_name,semester,source_pages) as (values
  ('26CS2203','Web Technologies',4,'66–68'),
  ('26CS2204','AI Tools and Foundations of Cyber Security',4,'69–70'),
  ('26CS3101','Computer Networks',5,'83–84; semester listing page 12'),
  ('26HS3110','Introduction to Operations Research',5,'81–82'),
  ('26CS3202','Quantum Computing',6,'98–99')
)
insert into public.course_units(
  university,programme,course_code,course_name,semester,unit_name,
  learning_outcomes,source_label,source_url,review_status,curriculum_version_id
)
select
  'Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh',
  'B.Tech CSE',c.course_code,c.course_name,c.semester,'Full theory course outline',
  array[]::text[],
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory content only. Detailed syllabus pages '||c.source_pages||'.',
  'https://rgukt.in/','published',v.id
from courses c cross join v
on conflict (curriculum_version_id,course_code,unit_name) where course_code is not null
do update set course_name=excluded.course_name,semester=excluded.semester,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with topic_data(course_code,name,description,sort_order) as (values
  ('26CS2203','Unit I — HTML5, CSS3 and JavaScript','Web application structure; HTML5 semantic tags, links, lists, tables, images, forms, media and canvas; CSS selectors, box model, Flexbox, Grid and responsive design; JavaScript variables, types, operators, functions, arrays, objects, control flow, ES6, browser objects, DOM manipulation, events and form validation.',1),
  ('26CS2203','Unit II — Front-end frameworks and client-side libraries','Bootstrap responsive design, grid system, navigation, forms, buttons, cards, modals and utilities; jQuery selectors, DOM manipulation, events, effects, traversal and AJAX; single-page applications, component-based UI and overview of React, Angular and Vue.',2),
  ('26CS2203','Unit III — Server-side programming with PHP','PHP syntax, variables, constants, data types, operators, strings, arrays, control structures and functions; GET/POST, form handling, sessions, cookies, file operations, JSON, error handling, database connectivity, authentication and registration concepts.',3),
  ('26CS2203','Unit IV — SQL, NoSQL databases and APIs','MySQL database and table creation; SQL CREATE, INSERT, UPDATE, DELETE and SELECT operations, joins and prepared statements; NoSQL concepts, database types and MongoDB collections, documents and CRUD; API fundamentals, REST architecture, HTTP methods, JSON exchange and API testing.',4),
  ('26CS2203','Unit V — Node.js and Express.js','Node.js runtime, environment setup, REPL, NPM, modules and file-system module; Express framework, routing, middleware, request/response objects, REST API development and database connectivity.',5),
  ('26CS2203','Unit VI — Full-stack tools and deployment','Git and GitHub, version control, core commands, branching, merging and collaboration; NPM scripts, package management, client-server architecture, MVC overview, front-end/back-end communication, hosting and deployment using GitHub Pages, Netlify, Render and cloud platforms.',6),

  ('26CS2204','Unit I — AI foundations and generative AI','AI fundamentals, types and applications, responsible use and ethics; generative AI concepts, large language models, prompt design techniques, limitations and risks. Practical lab exercises are intentionally excluded from this theory outline.',1),
  ('26CS2204','Unit II — Machine learning basics','Supervised and unsupervised learning, model training and evaluation, and the AI project lifecycle. Practical dataset and tool exercises are excluded.',2),
  ('26CS2204','Unit III — Cybersecurity fundamentals','Information security principles, cyber threats and attacks, risk management and security best practices. Practical vulnerability-assessment exercises are excluded.',3),
  ('26CS2204','Unit IV — Network and system security','Networking basics, firewalls, intrusion detection and prevention systems, authentication, access control and secure communication. Practical traffic-analysis exercises are excluded.',4),
  ('26CS2204','Unit V — Cryptography, data protection and web security','Encryption techniques, hashing, digital signatures and data privacy; ethical hacking concepts, vulnerability assessment, penetration-testing concepts, OWASP Top 10, common web attacks and mitigation. Practical testing exercises are excluded.',5),
  ('26CS2204','Unit VI — Emerging technologies and cyber laws','Cloud and IoT security, AI in cybersecurity, cyber laws and ethics, incident response and threat-analysis concepts. Practical labs and capstone activities are excluded.',6),

  ('26CS3101','Unit I — Computer network foundations','Network evolution, hardware and software, topologies, transmission modes, circuit and packet switching, OSI and TCP/IP models, guided and unguided media, hubs, switches, routers, bridges, gateways and Internet architecture.',1),
  ('26CS3101','Unit II — Data link layer and medium access control','Data-link design, framing, error detection and correction, flow control, elementary and sliding-window protocols, channel allocation, multiple-access protocols, Ethernet, switched and fast Ethernet, wireless LAN basics and IEEE 802 standards.',2),
  ('26CS3101','Unit III — Network layer and IP services','Network-layer design, IPv4/IPv6 addressing, subnetting and CIDR, ARP, RARP, ICMP, routing and congestion-control algorithms, intra- and inter-domain routing including BGP, NAT, DHCP, DORA, scopes, leases, relay agents and network management.',3),
  ('26CS3101','Unit IV — Transport layer','Transport services and functions, protocol elements, connection establishment and termination, transport primitives, UDP, TCP, TCP header and features, reliable data transfer, flow control, congestion control, QoS and socket-programming basics.',4),
  ('26CS3101','Unit V — Application layer','Application protocols and services, DNS, HTTP/HTTPS, email, FTP/TFTP, SNMP, multimedia networking, web services, cloud-based network applications and peer-to-peer communication.',5),
  ('26CS3101','Unit VI — Network security','Network threats and attacks, cryptography principles, symmetric and public-key algorithms, digital signatures, authentication, firewalls, SSL, VPNs, wireless-network security and secure network services.',6),

  ('26HS3110','Unit I — Operations Research foundations','Decision-making, development and scope of Operations Research, and applications of Operations Research.',1),
  ('26HS3110','Unit II — Linear programming','Linear programming formulation, graphical solution, simplex method, unboundedness, multiple optimum solutions, degeneracy and cycling problems.',2),
  ('26HS3110','Unit III — Artificial variables, sensitivity and duality','Big-M method, sensitivity analysis, duality problems, economic interpretation of the simplex tableau and computer software for solving linear programming problems.',3),
  ('26HS3110','Unit IV — Transportation and assignment models','Formulation of transportation problems, sensitivity analysis in transportation problems and assignment problems.',4),
  ('26HS3110','Unit V — Queuing models','Elements of queuing models, Poisson arrivals, exponential service-time distributions, M/M/1 queues, finite-population models, queuing-cost models and applications.',5),
  ('26HS3110','Unit VI — Cost models','Introduction to costs and deterministic and stochastic models.',6),

  ('26CS3202','Unit I — Quantum computing fundamentals','Complex numbers, linear algebra, matrices and operators, postulates of quantum mechanics, quantum bits, qubit representations and superposition.',1),
  ('26CS3202','Unit II — Quantum gates and circuits','Universal logic gates, single- and multiple-qubit gates, circuit development and quantum error correction.',2),
  ('26CS3202','Unit III — Quantum algorithms','Quantum parallelism, Deutsch and Deutsch–Jozsa algorithms, quantum Fourier transform and applications, and Grover search.',3),
  ('26CS3202','Unit IV — Quantum information theory','Data compression, Shannon’s noiseless channel coding theorem, Schumacher’s quantum noiseless channel coding theorem and classical information over noisy quantum channels.',4),
  ('26CS3202','Unit V — Quantum cryptography','Classical cryptography foundations, private-key cryptography, Shor factoring algorithm, quantum key distribution, BB84 and Ekert 91.',5),
  ('26CS3202','Unit VI — Applications and future of quantum computing','Quantum computing in AI, cryptography, optimization and simulation; quantum hardware challenges and future trends.',6)
),
v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
)
insert into public.course_topics(
  course_unit_id,name,description,sort_order,source_label,source_url,review_status
)
select cu.id,t.name,t.description,t.sort_order,
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; theory topics transcribed and condensed from the detailed course units.',
  'https://rgukt.in/','published'
from topic_data t
join public.course_units cu on cu.course_code=t.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
on conflict(course_unit_id,name) do update set
  description=excluded.description,sort_order=excluded.sort_order,
  source_label=excluded.source_label,source_url=excluded.source_url,review_status='published';

with mapping_data(course_code,topic_name,gate_code,relationship_type,note) as (values
  ('26CS2203','Unit IV — SQL, NoSQL databases and APIs','GATE.CS.DB.T01','partial','SQL database and relational query content overlaps partially; NoSQL and web API material is additional university content.'),
  ('26CS2203','Unit V — Node.js and Express.js','GATE.CS.CN.T06','partial','HTTP-facing application services have partial conceptual overlap; Node.js and Express framework material is university-specific.'),
  ('26CS3101','Unit I — Computer network foundations','GATE.CS.CN.T01','partial','Network models and circuit/packet switching overlap; media, topologies and device details extend beyond the mapped GATE topic.'),
  ('26CS3101','Unit II — Data link layer and medium access control','GATE.CS.CN.T02','partial','Error detection, MAC and Ethernet overlap; framing, flow control and wireless LAN coverage extend beyond the mapped GATE topic.'),
  ('26CS3101','Unit III — Network layer and IP services','GATE.CS.CN.T03','partial','Routing concepts overlap with GATE routing; the RGUKT unit also includes additional IP services and protocols.'),
  ('26CS3101','Unit III — Network layer and IP services','GATE.CS.CN.T04','partial','IPv4 addressing, subnetting, CIDR and NAT overlap; IPv6 and other network services are additional coverage.'),
  ('26CS3101','Unit IV — Transport layer','GATE.CS.CN.T05','partial','TCP flow control, congestion control and sockets overlap; the RGUKT unit includes broader transport-layer coverage.'),
  ('26CS3101','Unit V — Application layer','GATE.CS.CN.T06','partial','DNS and HTTP overlap with the official GATE application-layer topics; other application protocols are additional.'),
  ('26CS3101','Unit VI — Network security','', 'university_only','Network security and cryptography are not explicit topics in the official GATE CS syllabus.'),
  ('26CS2204','Unit I — AI foundations and generative AI','', 'university_only','AI, generative AI and prompt engineering are not explicit topics in the official GATE CS syllabus.'),
  ('26CS2204','Unit II — Machine learning basics','', 'university_only','Machine learning is not an explicit topic in the official GATE CS syllabus.'),
  ('26CS2204','Unit III — Cybersecurity fundamentals','', 'university_only','Cybersecurity fundamentals are not explicit topics in the official GATE CS syllabus.'),
  ('26CS2204','Unit IV — Network and system security','', 'university_only','Network and system security are not explicit topics in the official GATE CS syllabus.'),
  ('26CS2204','Unit V — Cryptography, data protection and web security','', 'university_only','The security and cryptography content is not explicit in the official GATE CS syllabus.'),
  ('26CS2204','Unit VI — Emerging technologies and cyber laws','', 'university_only','Cloud/IoT security, AI security and cyber laws are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit I — Operations Research foundations','', 'university_only','Operations Research foundations are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit II — Linear programming','', 'university_only','Linear programming and simplex methods are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit III — Artificial variables, sensitivity and duality','', 'university_only','Operations Research sensitivity and duality methods are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit IV — Transportation and assignment models','', 'university_only','Transportation and assignment models are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit V — Queuing models','', 'university_only','Operations Research queuing models are not explicit topics in the official GATE CS syllabus.'),
  ('26HS3110','Unit VI — Cost models','', 'university_only','Operations Research cost models are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3202','Unit I — Quantum computing fundamentals','', 'university_only','Quantum computing is not an explicit topic in the official GATE CS syllabus.'),
  ('26CS3202','Unit II — Quantum gates and circuits','', 'university_only','Quantum gates and circuits are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3202','Unit III — Quantum algorithms','', 'university_only','Quantum algorithms are not explicit topics in the official GATE CS syllabus.'),
  ('26CS3202','Unit IV — Quantum information theory','', 'university_only','Quantum information theory is not an explicit topic in the official GATE CS syllabus.'),
  ('26CS3202','Unit V — Quantum cryptography','', 'university_only','Quantum cryptography is not an explicit topic in the official GATE CS syllabus.'),
  ('26CS3202','Unit VI — Applications and future of quantum computing','', 'university_only','Quantum computing applications are not explicit topics in the official GATE CS syllabus.')
),
v as (
  select id from public.curriculum_versions
  where institution='Rajiv Gandhi University of Knowledge Technologies, Andhra Pradesh'
    and programme='B.Tech Computer Science and Engineering'
    and academic_year='2026-27'
)
insert into public.academic_topic_mappings(
  course_topic_id,gate_topic_id,relationship_type,mapping_note,source_label,source_url,review_status
)
select ct.id,gt.id,m.relationship_type,m.note,
  'RGUKT B.Tech CSE AY 2026-27 Structure and Syllabus PDF (22 June 2026), user-supplied source; compared with official GATE 2027 CS syllabus.',
  'https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf',
  'published'
from mapping_data m
join public.course_units cu on cu.course_code=m.course_code
  and cu.unit_name='Full theory course outline'
  and cu.curriculum_version_id=(select id from v)
join public.course_topics ct on ct.course_unit_id=cu.id and ct.name=m.topic_name
left join public.topics gt on gt.code=nullif(m.gate_code,'')
where (m.relationship_type='university_only' and m.gate_code='')
   or (m.relationship_type='partial' and gt.id is not null)
on conflict do nothing;

commit;