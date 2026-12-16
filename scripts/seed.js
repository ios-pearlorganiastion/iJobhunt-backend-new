require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cloudinary = require('../src/config/cloudinary');
const connectDB = require('../src/config/database');
const models = require('../src/models');
const { User } = models;

const ids = {
  seeker: '660000000000000000000001',
  employer: '660000000000000000000002',
  company: '660000000000000000000003',
  profile: '660000000000000000000004',
  jobs: [
    '660000000000000000000010',
    '660000000000000000000011',
    ...Array.from({ length: 40 }, (_, index) => `66000000000000000000${(0x1000 + index).toString(16).padStart(4, '0')}`)
  ],
  applications: ['660000000000000000000020'],
  savedFilters: ['660000000000000000000030'],
  taxonomies: [
    '660000000000000000000040', '660000000000000000000041', '660000000000000000000042',
    '660000000000000000000043', '660000000000000000000044', '660000000000000000000045',
    '660000000000000000000046', '660000000000000000000047'
  ],
  filterSettings: [
    '660000000000000000000050', '660000000000000000000051', '660000000000000000000052'
  ],
  plans: ['660000000000000000000060', '660000000000000000000061'],
  order: '660000000000000000000070',
  creditLedgers: ['660000000000000000000071'],
  profileView: '660000000000000000000080',
  notifications: ['660000000000000000000090', '660000000000000000000091'],
  report: '660000000000000000000100',
  auditLog: '660000000000000000000110',
  searchLogs: ['660000000000000000000120', '660000000000000000000121'],
  settings: ['660000000000000000000130', '660000000000000000000131']
};

const seedEmail = (name, envName) => process.env[envName] || `seed.${name}@example.test`;

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  name.copy(chunk, 4);
  data.copy(chunk, 8);

  chunk.writeUInt32BE(crc32(Buffer.concat([name, data])), data.length + 8);
  return chunk;
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createDummyLogo() {
  const width = 64;
  const height = 64;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;

  const pixels = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    pixels[row] = 0;
    for (let x = 0; x < width; x++) {
      const pixel = row + 1 + x * 4;
      pixels[pixel] = 37;
      pixels[pixel + 1] = 99;
      pixels[pixel + 2] = 235;
      pixels[pixel + 3] = 255;
    }
  }

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', require('node:zlib').deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function createDummyResumeDocx() {
  const entries = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Sample Seed Resume</w:t></w:r></w:p><w:p><w:r><w:t>Backend developer with Node.js and MongoDB experience.</w:t></w:r></w:p><w:p><w:r><w:t>This synthetic document is for local development and testing.</w:t></w:r></w:p><w:sectPr/></w:body></w:document>']
  ];
  const localRecords = [];
  const centralRecords = [];
  let localOffset = 0;

  for (const [fileName, text] of entries) {
    const name = Buffer.from(fileName, 'utf8');
    const data = Buffer.from(text, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    localRecords.push(local, name, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0x21, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(localOffset, 42);
    centralRecords.push(central, name);

    localOffset += local.length + name.length + data.length;
  }

  const centralDirectory = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([Buffer.concat(localRecords), centralDirectory, end]);
}

function uploadSeedAsset(buffer, { folder, publicId, resourceType, format, type = 'upload', name }) {
  return new Promise((resolve, reject) => {
    const options = {
      folder: `jobportal/seed/${folder}`,
      public_id: publicId,
      resource_type: resourceType,
      type,
      overwrite: true,
      invalidate: true
    };
    if (resourceType === 'image') options.format = format;

    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      if (!result?.secure_url || !result.public_id) return reject(new Error(`Cloudinary did not return an uploaded asset for ${name}`));
      resolve({
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        type,
        format: result.format || format || publicId.split('.').pop(),
        name
      });
    });
    stream.end(buffer);
  });
}

async function bulkUpsert(Model, documents, keyFields = ['_id']) {
  if (!documents.length) return;
  await Promise.all(documents.map(document => new Model(document).validate()));
  await Model.bulkWrite(documents.map(document => {
    const { _id, ...fields } = document;
    const filter = Object.fromEntries(keyFields.map(key => [key, document[key]]));
    const update = { $set: fields };
    if (!keyFields.includes('_id')) update.$setOnInsert = { _id };
    return {
      updateOne: {
        filter,
        update,
        upsert: true
      }
    };
  }));
}

async function upsertDocument(Model, filter, document) {
  await new Model(document).validate();
  const { _id, ...fields } = document;
  return Model.findOneAndUpdate(
    filter,
    { $set: fields, $setOnInsert: { _id } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function upsertDemoUser(email, name, role, passwordHash, id) {
  return User.findOneAndUpdate(
    { email },
    {
      $set: { name, email, role, status: 'active', verified: true, isEmailVerified: true, passwordHash },
      $setOnInsert: { _id: new mongoose.Types.ObjectId(id) }
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

const REAL_COMPANIES = [
  { key: 'tcs', name: 'Tata Consultancy Services', website: 'https://www.tcs.com', about: 'Global IT services, consulting, and business solutions organization.', industry: 'IT Services & Consulting', size: '1000+', companyType: 'corporate', city: 'Mumbai' },
  { key: 'wipro', name: 'Wipro', website: 'https://www.wipro.com', about: 'Leading technology services and consulting company building digital enterprise platforms.', industry: 'IT Services & Consulting', size: '1000+', companyType: 'corporate', city: 'Bengaluru' },
  { key: 'ibm', name: 'IBM', website: 'https://www.ibm.com', about: 'Hybrid cloud, enterprise AI, and consulting solutions provider.', industry: 'Technology & Cloud', size: '1000+', companyType: 'mnc', city: 'Bengaluru' },
  { key: 'infosys', name: 'Infosys', website: 'https://www.infosys.com', about: 'Next-generation digital services and consulting across cloud, AI, and engineering.', industry: 'IT Services & Consulting', size: '1000+', companyType: 'corporate', city: 'Bengaluru' },
  { key: 'hcltech', name: 'HCLTech', website: 'https://www.hcltech.com', about: 'Global technology company delivering digital, engineering, cloud, and AI capabilities.', industry: 'IT Services & Consulting', size: '1000+', companyType: 'corporate', city: 'Noida' },
  { key: 'accenture', name: 'Accenture', website: 'https://www.accenture.com', about: 'Global professional services company with leading capabilities in digital, cloud, and security.', industry: 'Consulting & Technology', size: '1000+', companyType: 'mnc', city: 'Mumbai' },
  { key: 'cognizant', name: 'Cognizant', website: 'https://www.cognizant.com', about: 'Modernizing technology, reimagining processes, and transforming experiences for global enterprises.', industry: 'IT Services & Consulting', size: '1000+', companyType: 'mnc', city: 'Chennai' },
  { key: 'capgemini', name: 'Capgemini', website: 'https://www.capgemini.com', about: 'Global business and technology transformation partner specializing in cloud, data, and engineering.', industry: 'Consulting & Technology', size: '1000+', companyType: 'mnc', city: 'Pune' },
  { key: 'techm', name: 'Tech Mahindra', website: 'https://www.techmahindra.com', about: 'Connected enterprise solutions, telecom engineering, and digital transformation services.', industry: 'IT Services & Telecom', size: '1000+', companyType: 'corporate', city: 'Hyderabad' },
  { key: 'zoho', name: 'Zoho Corporation', website: 'https://www.zoho.com', about: 'SaaS product company building cloud software suites for global businesses.', industry: 'SaaS & Enterprise Software', size: '1000+', companyType: 'corporate', city: 'Chennai' },
  { key: 'razorpay', name: 'Razorpay', website: 'https://razorpay.com', about: 'Full-stack payments and business banking platform powering digital commerce in India.', industry: 'Fintech', size: '1000+', companyType: 'startup', city: 'Bengaluru' },
  { key: 'flipkart', name: 'Flipkart', website: 'https://www.flipkart.com', about: 'India e-commerce marketplace running high-scale distributed systems and logistics tech.', industry: 'E-Commerce', size: '1000+', companyType: 'corporate', city: 'Bengaluru' },
  { key: 'swiggy', name: 'Swiggy', website: 'https://www.swiggy.com', about: 'On-demand food delivery and quick-commerce platform built on real-time logistics.', industry: 'Consumer Tech', size: '1000+', companyType: 'startup', city: 'Bengaluru' },
  { key: 'oracle', name: 'Oracle India', website: 'https://www.oracle.com', about: 'Enterprise cloud infrastructure, autonomous databases, and business applications.', industry: 'Cloud & Enterprise Software', size: '1000+', companyType: 'mnc', city: 'Hyderabad' },
  { key: 'deloitte', name: 'Deloitte India', website: 'https://www.deloitte.com', about: 'Technology consulting, cyber risk, and enterprise cloud advisory services.', industry: 'Consulting & Cyber Risk', size: '1000+', companyType: 'mnc', city: 'Gurgaon' },
  { key: 'freshworks', name: 'Freshworks', website: 'https://www.freshworks.com', about: 'Modern CRM, ITSM, and customer engagement SaaS products.', industry: 'SaaS & Enterprise Software', size: '1000+', companyType: 'corporate', city: 'Chennai' }
];

const REAL_JOBS = [
  { company: 'tcs', title: 'Backend Node.js Developer', designation: 'backend developer', department: 'engineering', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 800000, salaryMax: 1500000, skills: ['node.js', 'express', 'mongodb', 'javascript'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['node.js', 'backend', 'enterprise'], description: 'Build and maintain high-throughput REST APIs and microservices using Node.js, Express, and MongoDB for enterprise banking clients. Collaborate with architecture and QA teams on code reviews, indexing, and production observability.' },
  { company: 'wipro', title: 'Java Spring Boot Microservices Engineer', designation: 'java developer', department: 'engineering', industry: 'technology', city: 'hyderabad', state: 'Telangana', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 7, salaryMin: 1100000, salaryMax: 1900000, skills: ['java', 'spring boot', 'microservices', 'postgresql'], education: ['B.Tech', 'B.E'], easyApply: true, tags: ['java', 'spring-boot', 'microservices'], description: 'Design, develop, and deploy Spring Boot microservices deployed on Kubernetes clusters. Responsibilities include API contract design, database query optimization, and integrating distributed messaging with Kafka.' },
  { company: 'ibm', title: 'Full Stack MERN Developer', designation: 'full stack developer', department: 'engineering', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'remote', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 1000000, salaryMax: 1850000, skills: ['javascript', 'react', 'node.js', 'mongodb'], education: ['B.Tech', 'M.Tech'], easyApply: true, tags: ['mern', 'full-stack', 'cloud'], description: 'Develop end-to-end web applications for IBM Hybrid Cloud delivery teams using React, TypeScript, Node.js, and MongoDB. Work in agile squads to ship accessible UI workflows and resilient backend services.' },
  { company: 'infosys', title: 'Senior React.js Frontend Engineer', designation: 'frontend developer', department: 'engineering', industry: 'technology', city: 'pune', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 6, salaryMin: 1100000, salaryMax: 1800000, skills: ['react', 'typescript', 'javascript', 'redux'], education: ['B.Tech', 'BCA'], easyApply: true, tags: ['react', 'frontend', 'typescript'], description: 'Architect modular frontend interfaces in React 18 and TypeScript for global retail and financial portals. Focus on Core Web Vitals, reusable component libraries, and automated UI testing.' },
  { company: 'hcltech', title: 'Cloud DevOps Engineer (AWS & Kubernetes)', designation: 'devops engineer', department: 'infrastructure', industry: 'technology', city: 'noida', state: 'Uttar Pradesh', workMode: 'hybrid', jobType: 'fulltime', shift: 'rotational', expMin: 3, expMax: 7, salaryMin: 1200000, salaryMax: 2100000, skills: ['aws', 'kubernetes', 'docker', 'terraform'], education: ['B.Tech', 'B.E'], easyApply: true, tags: ['devops', 'aws', 'kubernetes'], description: 'Automate infrastructure provisioning with Terraform and operate production EKS clusters on AWS. Maintain GitHub Actions CI/CD pipelines, monitoring alerts, and zero-downtime release workflows.' },
  { company: 'accenture', title: 'Data Engineer (PySpark & Snowflake)', designation: 'data engineer', department: 'data', industry: 'analytics', city: 'mumbai', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 1050000, salaryMax: 1950000, skills: ['python', 'pyspark', 'sql', 'snowflake'], education: ['B.Tech', 'M.Sc'], easyApply: false, tags: ['data-engineering', 'pyspark', 'snowflake'], description: 'Build scalable ETL/ELT data pipelines ingesting multi-terabyte datasets into Snowflake using PySpark and Airflow. Partner with analytics teams to ensure data quality, lineage, and SLA compliance.' },
  { company: 'cognizant', title: 'QA Automation Engineer (Playwright & Selenium)', designation: 'qa engineer', department: 'quality', industry: 'technology', city: 'chennai', state: 'Tamil Nadu', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 650000, salaryMax: 1250000, skills: ['javascript', 'playwright', 'selenium', 'rest api'], education: ['B.Tech', 'B.Sc'], easyApply: true, tags: ['qa', 'automation', 'playwright'], description: 'Build and maintain automated regression suites for web and REST API platforms using Playwright and Selenium. Integrate test execution into nightly CI builds and triage release defects.' },
  { company: 'capgemini', title: 'Python Django Backend Developer', designation: 'python developer', department: 'engineering', industry: 'technology', city: 'pune', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 850000, salaryMax: 1550000, skills: ['python', 'django', 'postgresql', 'docker'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['python', 'django', 'backend'], description: 'Develop secure REST APIs and asynchronous Celery tasks using Python, Django REST Framework, and PostgreSQL. Write clean unit tests and collaborate with product stakeholders across European time zones.' },
  { company: 'techm', title: 'SAP S/4HANA ABAP Consultant', designation: 'sap consultant', department: 'erp', industry: 'consulting', city: 'hyderabad', state: 'Telangana', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 4, expMax: 8, salaryMin: 1300000, salaryMax: 2300000, skills: ['sap abap', 's4hana', 'odata', 'cds views'], education: ['B.Tech', 'MBA'], easyApply: false, tags: ['sap', 'abap', 'enterprise'], description: 'Deliver S/4HANA implementation and migration projects including CDS views, OData services, and Fiori enhancements. Work directly with enterprise manufacturing clients on functional specifications.' },
  { company: 'zoho', title: 'Member Technical Staff (Java & PostgreSQL)', designation: 'software engineer', department: 'engineering', industry: 'saas', city: 'chennai', state: 'Tamil Nadu', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 1, expMax: 4, salaryMin: 800000, salaryMax: 1600000, skills: ['java', 'postgresql', 'javascript', 'data structures'], education: ['B.Tech', 'B.E'], easyApply: true, tags: ['saas', 'java', 'product'], description: 'Work on core modules of Zoho enterprise SaaS applications serving millions of business users globally. Emphasis on clean object-oriented design, SQL tuning, and low-latency request handling.' },
  { company: 'razorpay', title: 'Senior Backend Engineer - Payments Core', designation: 'senior backend engineer', department: 'engineering', industry: 'fintech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 4, expMax: 8, salaryMin: 2400000, salaryMax: 3800000, skills: ['golang', 'java', 'mysql', 'kafka'], education: ['B.Tech'], easyApply: true, tags: ['fintech', 'payments', 'high-scale'], description: 'Architect fault-tolerant payment processing and settlement services handling thousands of transactions per second. Own reliability, idempotency, and sub-second latency across core payment flows.' },
  { company: 'flipkart', title: 'Software Development Engineer II (SDE-2)', designation: 'software engineer', department: 'engineering', industry: 'ecommerce', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 6, salaryMin: 2200000, salaryMax: 3500000, skills: ['java', 'distributed systems', 'kafka', 'redis'], education: ['B.Tech', 'M.Tech'], easyApply: true, tags: ['sde-2', 'distributed-systems', 'ecommerce'], description: 'Design and scale catalog, pricing, and order fulfillment services supporting Big Billion Days traffic spikes. Mentor junior engineers and drive high-bar engineering reviews.' },
  { company: 'swiggy', title: 'Android Kotlin Developer', designation: 'android developer', department: 'mobile', industry: 'consumer tech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 1600000, salaryMax: 2600000, skills: ['kotlin', 'android', 'jetpack compose', 'coroutines'], education: ['B.Tech'], easyApply: true, tags: ['android', 'kotlin', 'mobile'], description: 'Build smooth, low-crash consumer features in Kotlin and Jetpack Compose for Swiggy delivery and Instamart flows. Optimize app startup time, offline caching, and real-time order tracking.' },
  { company: 'oracle', title: 'Oracle Cloud Infrastructure (OCI) Architect', designation: 'cloud architect', department: 'cloud', industry: 'technology', city: 'hyderabad', state: 'Telangana', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 6, expMax: 12, salaryMin: 2500000, salaryMax: 4000000, skills: ['oci', 'cloud architecture', 'terraform', 'kubernetes'], education: ['B.Tech', 'M.Tech'], easyApply: false, tags: ['cloud', 'oracle', 'architecture'], description: 'Lead enterprise workload migrations onto Oracle Cloud Infrastructure including Autonomous Database, networking, and HA/DR topologies. Advise Fortune 500 engineering leaders on cloud modernization.' },
  { company: 'deloitte', title: 'Cybersecurity & SOC Analyst', designation: 'security analyst', department: 'security', industry: 'cybersecurity', city: 'gurgaon', state: 'Haryana', workMode: 'hybrid', jobType: 'fulltime', shift: 'rotational', expMin: 2, expMax: 5, salaryMin: 950000, salaryMax: 1700000, skills: ['siem', 'splunk', 'networking', 'incident response'], education: ['B.Tech', 'B.Sc'], easyApply: true, tags: ['cybersecurity', 'soc', 'siem'], description: 'Monitor enterprise security telemetry in Splunk and Microsoft Sentinel, triage threat alerts, and lead incident containment playbooks. Conduct vulnerability assessments across cloud workloads.' },
  { company: 'wipro', title: 'Angular & TypeScript UI Developer', designation: 'frontend developer', department: 'engineering', industry: 'technology', city: 'pune', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 750000, salaryMax: 1350000, skills: ['angular', 'typescript', 'rxjs', 'html5'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['angular', 'frontend', 'enterprise'], description: 'Develop enterprise financial dashboards and workflow portals using Angular, RxJS, and TypeScript. Collaborate with backend API teams and follow WCAG accessibility standards.' },
  { company: 'ibm', title: 'Site Reliability Engineer (SRE)', designation: 'sre', department: 'infrastructure', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'rotational', expMin: 3, expMax: 7, salaryMin: 1400000, salaryMax: 2400000, skills: ['linux', 'kubernetes', 'prometheus', 'python'], education: ['B.Tech'], easyApply: true, tags: ['sre', 'kubernetes', 'observability'], description: 'Ensure 99.99% availability for mission-critical IBM Cloud services. Build automated remediation runbooks, SLO dashboards in Grafana/Prometheus, and participate in blameless postmortems.' },
  { company: 'tcs', title: 'Business Intelligence & Power BI Analyst', designation: 'data analyst', department: 'analytics', industry: 'analytics', city: 'mumbai', state: 'Maharashtra', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 650000, salaryMax: 1200000, skills: ['power bi', 'sql', 'dax', 'excel'], education: ['B.Tech', 'B.Com', 'MBA'], easyApply: true, tags: ['power-bi', 'sql', 'analytics'], description: 'Design interactive Power BI executive dashboards and semantic data models for BFSI clients. Write complex SQL transformations and automate recurring KPI reporting.' },
  { company: 'infosys', title: 'Machine Learning Engineer (NLP & Python)', designation: 'ml engineer', department: 'ai', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 1300000, salaryMax: 2300000, skills: ['python', 'pytorch', 'nlp', 'fastapi'], education: ['B.Tech', 'M.Tech'], easyApply: true, tags: ['ai', 'ml', 'python'], description: 'Fine-tune and serve transformer-based NLP and document extraction models using PyTorch and FastAPI. Build evaluation benchmarks and deploy inference endpoints on GPU clusters.' },
  { company: 'accenture', title: 'Salesforce CRM Developer', designation: 'salesforce developer', department: 'crm', industry: 'consulting', city: 'hyderabad', state: 'Telangana', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 900000, salaryMax: 1750000, skills: ['salesforce', 'apex', 'lwc', 'soql'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['salesforce', 'lwc', 'crm'], description: 'Customize Salesforce Sales and Service Cloud implementations using Apex triggers, Lightning Web Components (LWC), and REST integrations for global enterprise rollouts.' },
  { company: 'hcltech', title: '.NET Core & Azure Backend Developer', designation: 'dotnet developer', department: 'engineering', industry: 'technology', city: 'chennai', state: 'Tamil Nadu', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 7, salaryMin: 950000, salaryMax: 1750000, skills: ['c#', '.net core', 'azure', 'sql server'], education: ['B.Tech', 'B.E'], easyApply: true, tags: ['dotnet', 'azure', 'backend'], description: 'Build cloud-native backend APIs in .NET 8 and C# hosted on Azure App Services and Service Bus. Modernize legacy enterprise applications with clean architecture and automated tests.' },
  { company: 'razorpay', title: 'Senior UI/UX Product Designer', designation: 'product designer', department: 'design', industry: 'fintech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 6, salaryMin: 1800000, salaryMax: 2900000, skills: ['figma', 'design systems', 'user research', 'prototyping'], education: ['B.Des', 'Any Graduate'], easyApply: true, tags: ['ui-ux', 'figma', 'fintech'], description: 'Craft intuitive merchant onboarding, checkout, and payout experiences across web and mobile. Partner closely with PMs and frontend engineers to evolve Razorpay design systems.' },
  { company: 'swiggy', title: 'iOS Swift Mobile Developer', designation: 'ios developer', department: 'mobile', industry: 'consumer tech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 1600000, salaryMax: 2600000, skills: ['swift', 'ios', 'uikit', 'swiftui'], education: ['B.Tech'], easyApply: true, tags: ['ios', 'swift', 'mobile'], description: 'Build high-performance iOS app modules using Swift, UIKit, and SwiftUI for real-time ordering and live tracking. Improve frame rates, memory footprint, and modular test coverage.' },
  { company: 'cognizant', title: 'Database Administrator (PostgreSQL & MongoDB)', designation: 'database administrator', department: 'infrastructure', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'office', jobType: 'fulltime', shift: 'rotational', expMin: 3, expMax: 7, salaryMin: 1000000, salaryMax: 1800000, skills: ['postgresql', 'mongodb', 'sql', 'linux'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['dba', 'postgresql', 'mongodb'], description: 'Administer production PostgreSQL and MongoDB clusters including replication, backup automation, query plan tuning, and schema migration reviews.' },
  { company: 'techm', title: 'Network & Firewall Security Engineer', designation: 'network engineer', department: 'security', industry: 'telecom', city: 'pune', state: 'Maharashtra', workMode: 'office', jobType: 'fulltime', shift: 'rotational', expMin: 3, expMax: 6, salaryMin: 850000, salaryMax: 1500000, skills: ['networking', 'palo alto', 'bgp', 'vpn'], education: ['B.Tech', 'B.E'], easyApply: false, tags: ['networking', 'firewall', 'security'], description: 'Configure and troubleshoot enterprise Palo Alto firewalls, SD-WAN links, BGP routing, and site-to-site IPsec VPNs for telecom and banking customers.' },
  { company: 'freshworks', title: 'Technical Support & Escalation Engineer', designation: 'support engineer', department: 'operations', industry: 'saas', city: 'chennai', state: 'Tamil Nadu', workMode: 'hybrid', jobType: 'fulltime', shift: 'night', expMin: 1, expMax: 4, salaryMin: 550000, salaryMax: 950000, skills: ['rest api', 'sql', 'javascript', 'troubleshooting'], education: ['B.Tech', 'BCA'], easyApply: true, tags: ['saas', 'support', 'apis'], description: 'Resolve Tier-2/Tier-3 customer escalations around webhooks, SSO/SAML integrations, and REST APIs. Reproduce bugs with engineering teams and author knowledge base guides.' },
  { company: 'wipro', title: 'Graduate Engineer Trainee (Software Development)', designation: 'graduate engineer trainee', department: 'engineering', industry: 'technology', city: 'bengaluru', state: 'Karnataka', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 0, expMax: 1, salaryMin: 400000, salaryMax: 550000, skills: ['java', 'sql', 'javascript', 'git'], education: ['B.Tech', 'B.E', 'BCA'], easyApply: true, tags: ['fresher', 'trainee', 'java'], description: 'Entry-level engineering program with structured training across full-stack Java, cloud fundamentals, and agile software delivery for live enterprise accounts.' },
  { company: 'tcs', title: 'Systems Engineer - Linux & Ansible', designation: 'systems engineer', department: 'infrastructure', industry: 'technology', city: 'delhi', state: 'Delhi', workMode: 'hybrid', jobType: 'fulltime', shift: 'rotational', expMin: 1, expMax: 4, salaryMin: 500000, salaryMax: 950000, skills: ['linux', 'ansible', 'bash', 'docker'], education: ['B.Tech', 'B.Sc'], easyApply: true, tags: ['linux', 'ansible', 'systems'], description: 'Automate RHEL/Ubuntu server patching, fleet configuration with Ansible playbooks, and incident triage across hybrid data-center environments.' },
  { company: 'razorpay', title: 'Frontend Next.js & TypeScript Engineer', designation: 'frontend developer', department: 'engineering', industry: 'fintech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 1500000, salaryMax: 2500000, skills: ['next.js', 'react', 'typescript', 'tailwind css'], education: ['B.Tech'], easyApply: true, tags: ['next.js', 'react', 'fintech'], description: 'Build fast, accessible merchant dashboards and checkout web experiences using Next.js, React, and TypeScript with strict performance budgets.' },
  { company: 'ibm', title: 'Generative AI & RAG Application Engineer', designation: 'ai engineer', department: 'ai', industry: 'technology', city: 'hyderabad', state: 'Telangana', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 1400000, salaryMax: 2400000, skills: ['python', 'llm', 'vector databases', 'fastapi'], education: ['B.Tech', 'M.Tech'], easyApply: true, tags: ['genai', 'python', 'llm'], description: 'Develop enterprise retrieval-augmented generation (RAG) assistants, prompt evaluation pipelines, and Python microservices integrated with IBM watsonx.' },
  { company: 'swiggy', title: 'Backend Golang Microservices Engineer', designation: 'backend engineer', department: 'engineering', industry: 'consumer tech', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 1800000, salaryMax: 3000000, skills: ['golang', 'kafka', 'redis', 'postgresql'], education: ['B.Tech'], easyApply: true, tags: ['golang', 'microservices', 'backend'], description: 'Build low-latency dispatch, pricing, and real-time order state services in Go handling peak city-wide concurrency.' },
  { company: 'capgemini', title: 'Performance & Load Testing Engineer (JMeter)', designation: 'performance engineer', department: 'quality', industry: 'technology', city: 'mumbai', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 800000, salaryMax: 1450000, skills: ['jmeter', 'k6', 'java', 'apm'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['performance', 'jmeter', 'qa'], description: 'Design realistic load, stress, and soak test scenarios using JMeter and k6. Profile JVM/Node bottlenecks using Dynatrace and New Relic before production go-lives.' },
  { company: 'infosys', title: 'Scrum Master & Agile Delivery Lead', designation: 'scrum master', department: 'delivery', industry: 'consulting', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 5, expMax: 10, salaryMin: 1500000, salaryMax: 2400000, skills: ['agile', 'scrum', 'jira', 'stakeholder management'], education: ['B.Tech', 'MBA'], easyApply: false, tags: ['agile', 'scrum', 'delivery'], description: 'Facilitate sprint ceremonies, remove cross-team blockers, and drive predictable delivery metrics across multi-squad digital transformation engagements.' },
  { company: 'zoho', title: 'Product Manager - B2B SaaS', designation: 'product manager', department: 'product', industry: 'saas', city: 'chennai', state: 'Tamil Nadu', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 7, salaryMin: 1500000, salaryMax: 2600000, skills: ['product management', 'sql', 'user research', 'roadmapping'], education: ['B.Tech', 'MBA'], easyApply: true, tags: ['product', 'saas', 'b2b'], description: 'Own end-to-end feature discovery, customer interviews, PRDs, and adoption metrics for B2B workflow automation products.' },
  { company: 'tcs', title: 'ETL & Informatica Data Warehouse Developer', designation: 'etl developer', department: 'data', industry: 'analytics', city: 'pune', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 6, salaryMin: 850000, salaryMax: 1500000, skills: ['informatica', 'sql', 'oracle', 'unix'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['etl', 'informatica', 'data'], description: 'Build and optimize Informatica PowerCenter mappings, Oracle PL/SQL stored procedures, and batch reconciliation jobs for insurance analytics.' },
  { company: 'deloitte', title: 'Cloud Security Architect (AWS & Azure)', designation: 'security architect', department: 'security', industry: 'cybersecurity', city: 'mumbai', state: 'Maharashtra', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 6, expMax: 11, salaryMin: 2400000, salaryMax: 3800000, skills: ['cloud security', 'aws', 'azure', 'iam'], education: ['B.Tech', 'M.Tech'], easyApply: false, tags: ['security', 'cloud', 'architecture'], description: 'Define zero-trust IAM architectures, KMS encryption controls, and cloud security posture guardrails across regulated financial institutions.' },
  { company: 'flipkart', title: 'Frontend Performance & React Engineer', designation: 'frontend engineer', department: 'engineering', industry: 'ecommerce', city: 'bengaluru', state: 'Karnataka', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 5, salaryMin: 1700000, salaryMax: 2700000, skills: ['react', 'javascript', 'web performance', 'webpack'], education: ['B.Tech'], easyApply: true, tags: ['react', 'performance', 'ecommerce'], description: 'Optimize mobile-web and desktop storefront experiences for millions of daily shoppers, focusing on bundle splitting, SSR hydration, and smooth interactions on low-end devices.' },
  { company: 'hcltech', title: 'Embedded C++ Software Engineer', designation: 'embedded engineer', department: 'engineering', industry: 'automotive', city: 'noida', state: 'Uttar Pradesh', workMode: 'office', jobType: 'fulltime', shift: 'day', expMin: 2, expMax: 6, salaryMin: 900000, salaryMax: 1650000, skills: ['c++', 'embedded linux', 'rtos', 'can'], education: ['B.Tech', 'B.E'], easyApply: true, tags: ['cpp', 'embedded', 'automotive'], description: 'Develop real-time middleware and diagnostics firmware in Modern C++ (C++17) for automotive infotainment and ADAS ECUs.' },
  { company: 'freshworks', title: 'Software Engineering Intern (Backend)', designation: 'software intern', department: 'engineering', industry: 'saas', city: 'chennai', state: 'Tamil Nadu', workMode: 'office', jobType: 'internship', shift: 'day', expMin: 0, expMax: 1, salaryMin: 300000, salaryMax: 480000, skills: ['java', 'node.js', 'sql', 'git'], education: ['B.Tech', 'B.E', 'MCA'], easyApply: true, tags: ['internship', 'backend', 'saas'], description: '6-month engineering internship working alongside product teams on REST APIs, database migrations, and automated test coverage with conversion opportunity.' },
  { company: 'ibm', title: 'Associate Technical Consultant', designation: 'technical consultant', department: 'consulting', industry: 'consulting', city: 'gurgaon', state: 'Haryana', workMode: 'hybrid', jobType: 'fulltime', shift: 'day', expMin: 1, expMax: 3, salaryMin: 650000, salaryMax: 1100000, skills: ['java', 'python', 'sql', 'cloud'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['consulting', 'ibm', 'cloud'], description: 'Work with client engineering teams to integrate enterprise APIs, migrate legacy workloads to containers, and prepare technical solution documentation.' },
  { company: 'accenture', title: 'Platform Reliability & Terraform Engineer', designation: 'cloud engineer', department: 'infrastructure', industry: 'technology', city: 'dehradun', state: 'Uttarakhand', workMode: 'remote', jobType: 'fulltime', shift: 'day', expMin: 3, expMax: 6, salaryMin: 1100000, salaryMax: 1900000, skills: ['terraform', 'aws', 'github actions', 'docker'], education: ['B.Tech'], easyApply: true, tags: ['terraform', 'remote', 'cloud'], description: 'Build reusable Terraform modules, policy-as-code checks, and self-service developer platforms across multi-account AWS environments.' },
  { company: 'cognizant', title: 'Java Full Stack Developer (Angular + Spring)', designation: 'full stack developer', department: 'engineering', industry: 'technology', city: 'pune', state: 'Maharashtra', workMode: 'hybrid', jobType: 'contract', shift: 'day', expMin: 3, expMax: 7, salaryMin: 1100000, salaryMax: 1950000, skills: ['java', 'spring boot', 'angular', 'mysql'], education: ['B.Tech', 'MCA'], easyApply: true, tags: ['java', 'angular', 'full-stack'], description: 'Deliver end-to-end features across Spring Boot microservices and Angular frontends for healthcare claims processing platforms.' }
];

function buildSeedJobs(companyByKey, jobIds) {
  const baseTime = Date.now();
  return jobIds.map((_id, index) => {
    const item = REAL_JOBS[index];
    const company = companyByKey[item.company];
    return {
      _id,
      companyId: company._id,
      companyName: company.name,
      companyVerified: true,
      companyType: company.companyType,
      companySize: company.size,
      title: item.title,
      description: item.description,
      skills: item.skills,
      expMin: item.expMin,
      expMax: item.expMax,
      salaryMin: item.salaryMin,
      salaryMax: item.salaryMax,
      location: { city: item.city, state: item.state },
      workMode: item.workMode,
      jobType: item.jobType,
      shift: item.shift,
      industry: item.industry,
      department: item.department,
      questions: index % 4 === 1 ? ['How soon can you join and what is your current notice period?'] : [],
      designation: item.designation,
      education: item.education,
      easyApply: item.easyApply,
      tags: item.tags,
      status: 'live',
      postedAt: new Date(baseTime - index * 10 * 60 * 60 * 1000)
    };
  });
}

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error('Refusing to seed production. Set ALLOW_PRODUCTION_SEED=true only if this is intentional.');
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD, SEED_DEMO_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  if (!SEED_DEMO_PASSWORD || SEED_DEMO_PASSWORD.length < 8) {
    throw new Error('Set SEED_DEMO_PASSWORD to a password with at least 8 characters');
  }
  const uploadAssets = process.env.SEED_UPLOAD_ASSETS === 'true';
  if (uploadAssets) {
    for (const key of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
      if (!process.env[key]) throw new Error(`Missing env ${key}; SEED_UPLOAD_ASSETS=true requires Cloudinary credentials`);
    }
  }

  const seekerEmail = seedEmail('seeker', 'SEED_SEEKER_EMAIL').toLowerCase();
  const employerEmail = seedEmail('employer', 'SEED_EMPLOYER_EMAIL').toLowerCase();
  const adminEmail = ADMIN_EMAIL.toLowerCase();
  if ([seekerEmail, employerEmail, adminEmail].some((email, index, list) => list.indexOf(email) !== index)) {
    throw new Error('Admin, seeker, and employer seed emails must be different');
  }

  try {
    await connectDB();
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin && existingAdmin.role !== 'admin') {
      throw new Error(`ADMIN_EMAIL belongs to a non-admin account: ${adminEmail}`);
    }
    const admin = existingAdmin || await User.create({
      name: 'Seed Admin',
      email: adminEmail,
      role: 'admin',
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      status: 'active',
      verified: true,
      isEmailVerified: true
    });

    const demoPasswordHash = await bcrypt.hash(SEED_DEMO_PASSWORD, 12);
    const seeker = await upsertDemoUser(seekerEmail, 'Seed Seeker', 'seeker', demoPasswordHash, ids.seeker);
    const employer = await upsertDemoUser(employerEmail, 'Seed Employer', 'employer', demoPasswordHash, ids.employer);

    const [dummyResume, dummyVerificationDocument, dummyLogo] = uploadAssets
      ? await Promise.all([
        uploadSeedAsset(createDummyResumeDocx(), {
          folder: 'resumes',
          publicId: 'seed-resume.docx',
          resourceType: 'raw',
          type: 'authenticated',
          name: 'sample-seed-resume.docx'
        }),
        uploadSeedAsset(createDummyResumeDocx(), {
          folder: 'company-documents',
          publicId: 'seed-company-verification.docx',
          resourceType: 'raw',
          type: 'authenticated',
          name: 'sample-company-verification.docx'
        }),
        uploadSeedAsset(createDummyLogo(), {
          folder: 'company-logos',
          publicId: 'seed-company-logo',
          resourceType: 'image',
          format: 'png',
          name: 'sample-company-logo.png'
        })
      ])
      : [null, null, null];

    const companyIdSeed = new mongoose.Types.ObjectId(ids.company);
    const profileIdSeed = new mongoose.Types.ObjectId(ids.profile);
    const jobIds = ids.jobs.map(id => new mongoose.Types.ObjectId(id));
    const applicationId = new mongoose.Types.ObjectId(ids.applications[0]);
    const planIds = ids.plans.map(id => new mongoose.Types.ObjectId(id));

    const primaryCompanyMeta = REAL_COMPANIES[0];
    const company = await upsertDocument(models.Company, { ownerUserId: employer._id }, {
      _id: companyIdSeed,
      ownerUserId: employer._id,
      name: primaryCompanyMeta.name,
      website: primaryCompanyMeta.website,
      about: primaryCompanyMeta.about,
      industry: primaryCompanyMeta.industry,
      size: primaryCompanyMeta.size,
      companyType: primaryCompanyMeta.companyType,
      city: primaryCompanyMeta.city,
      verificationStatus: 'approved',
      credits: 25,
      ...(dummyLogo ? { logo: dummyLogo } : {}),
      docs: dummyVerificationDocument ? [dummyVerificationDocument] : []
    });
    const companyId = company._id;
    await User.updateOne({ _id: employer._id }, { companyId });

    const extraCompanies = REAL_COMPANIES.slice(1).map((meta, idx) => ({
      _id: new mongoose.Types.ObjectId(`66000000000000000000${(0x2000 + idx).toString(16).padStart(4, '0')}`),
      ownerUserId: new mongoose.Types.ObjectId(`66000000000000000000${(0x3000 + idx).toString(16).padStart(4, '0')}`),
      name: meta.name,
      website: meta.website,
      about: meta.about,
      industry: meta.industry,
      size: meta.size,
      companyType: meta.companyType,
      city: meta.city,
      verificationStatus: 'approved',
      credits: 25,
      docs: []
    }));
    await bulkUpsert(models.Company, extraCompanies);
    const companyByKey = Object.fromEntries([
      [primaryCompanyMeta.key, company],
      ...REAL_COMPANIES.slice(1).map((meta, idx) => [meta.key, extraCompanies[idx]])
    ]);

    const profile = await upsertDocument(models.Profile, { userId: seeker._id }, {
      _id: profileIdSeed,
      userId: seeker._id,
      headline: 'Backend Node.js Developer',
      totalExp: 3,
      currentCtc: 800000,
      expectedCtc: 1200000,
      noticePeriod: 30,
      location: { city: 'bengaluru', state: 'Karnataka' },
      preferredCities: ['bengaluru', 'mumbai', 'pune'],
      relocate: true,
      skills: ['node.js', 'mongodb', 'javascript'],
      languages: ['English', 'Hindi'],
      designation: 'backend developer',
      employers: ['Infosys', 'Wipro'],
      education: [{ degree: 'B.Tech', institute: 'NIT Kurukshetra', year: 2022, tier: 'tier2' }],
      experience: [{ title: 'Backend Developer', company: 'Infosys', from: new Date('2022-01-01'), to: new Date('2025-01-01') }],
      workModes: ['remote', 'hybrid'],
      visibility: 'public',
      verified: true,
      resumes: dummyResume ? [dummyResume] : []
    });
    const profileId = profile._id;

    const jobs = buildSeedJobs(companyByKey, jobIds);
    await bulkUpsert(models.Job, jobs);
    await models.Job.deleteMany({ _id: { $nin: jobIds }, tags: 'seed' });

    await bulkUpsert(models.Application, [{
      _id: applicationId,
      jobId: jobIds[0],
      companyId,
      profileId,
      ...(dummyResume ? { resume: dummyResume } : {}),
      answers: [],
      status: 'shortlisted',
      history: [{ status: 'applied', at: new Date('2025-01-10') }, { status: 'shortlisted', at: new Date('2025-01-12') }],
      matchScore: 100,
      contacted: false,
      tags: ['seed'],
      notes: 'Synthetic application record.',
      skills: ['node.js', 'mongodb', 'javascript'],
      totalExp: 3,
      city: 'bengaluru',
      noticePeriod: 30,
      expectedCtc: 1100000,
      appliedAt: new Date('2025-01-10')
    }]);

    const taxonomyEntries = [
      ['city', 'bengaluru', ['bangalore', 'blr']],
      ['city', 'mumbai', ['bombay']],
      ['city', 'dehradun', []],
      ['skill', 'javascript', ['js', 'java script']],
      ['skill', 'node.js', ['node', 'nodejs']],
      ['skill', 'mongodb', ['mongo']],
      ['industry', 'technology', ['tech']],
      ['designation', 'backend developer', ['backend engineer']]
    ].map(([type, name, aliases], index) => ({
      _id: new mongoose.Types.ObjectId(ids.taxonomies[index]),
      type,
      name,
      aliases,
      active: true
    }));
    await bulkUpsert(models.Taxonomy, taxonomyEntries, ['type', 'name']);

    const filterSettings = [
      { resource: 'jobs', key: 'workMode', enabled: true, order: 1, label: 'Work mode' },
      { resource: 'jobs', key: 'skills', enabled: true, order: 2, label: 'Skills' },
      { resource: 'candidates', key: 'city', enabled: true, order: 1, label: 'City' }
    ].map((entry, index) => ({ _id: new mongoose.Types.ObjectId(ids.filterSettings[index]), ...entry }));
    await bulkUpsert(models.FilterSetting, filterSettings, ['resource', 'key']);

    const plans = [
      { _id: planIds[0], name: 'Starter', price: 999, credits: 25, active: true },
      { _id: planIds[1], name: 'Growth', price: 3999, credits: 150, active: true }
    ];
    await bulkUpsert(models.Plan, plans, ['name']);
    await bulkUpsert(models.Order, [{
      _id: new mongoose.Types.ObjectId(ids.order),
      companyId,
      planId: planIds[0],
      amount: 999,
      credits: 25,
      gatewayId: 'seed-gateway-order',
      status: 'created'
    }], ['gatewayId']);
    await bulkUpsert(models.CreditLedger, [
      { _id: new mongoose.Types.ObjectId(ids.creditLedgers[0]), companyId, change: 25, reason: 'Seed opening balance' }
    ]);

    await bulkUpsert(models.SavedFilter, [{
      _id: new mongoose.Types.ObjectId(ids.savedFilters[0]),
      userId: seeker._id,
      resource: 'jobs',
      name: 'Seed remote backend jobs',
      filters: { workMode: ['remote'], skills: ['node.js'] },
      alert: false
    }]);
    await bulkUpsert(models.ProfileView, [{
      _id: new mongoose.Types.ObjectId(ids.profileView),
      profileId,
      companyId,
      type: 'view'
    }]);
    await bulkUpsert(models.Notification, [
      { _id: new mongoose.Types.ObjectId(ids.notifications[0]), userId: seeker._id, title: 'Welcome to the seed portal', data: { source: 'seed' }, read: false },
      { _id: new mongoose.Types.ObjectId(ids.notifications[1]), userId: seeker._id, title: 'Application shortlisted', data: { applicationId }, read: false }
    ]);
    await bulkUpsert(models.Report, [{
      _id: new mongoose.Types.ObjectId(ids.report),
      type: 'job',
      entityId: jobIds[1],
      reason: 'Synthetic report record for admin testing.',
      reporterId: seeker._id,
      status: 'open'
    }]);
    await bulkUpsert(models.AuditLog, [{
      _id: new mongoose.Types.ObjectId(ids.auditLog),
      actorId: admin._id,
      action: 'seed.bulk',
      entityId: String(companyId),
      details: { source: 'development seed' },
      ip: '127.0.0.1'
    }]);
    await bulkUpsert(models.SearchLog, [
      { _id: new mongoose.Types.ObjectId(ids.searchLogs[0]), resource: 'jobs', role: 'seeker', keys: ['q', 'city'], q: 'backend', total: 2 },
      { _id: new mongoose.Types.ObjectId(ids.searchLogs[1]), resource: 'candidates', role: 'employer', keys: ['skills'], q: 'node.js', total: 1 }
    ]);
    await bulkUpsert(models.Setting, [
      { _id: new mongoose.Types.ObjectId(ids.settings[0]), key: 'seedMode', value: true },
      { _id: new mongoose.Types.ObjectId(ids.settings[1]), key: 'seed.supportEmail', value: 'support@example.test' }
    ], ['key']);

    console.log('Bulk seed completed:');
    console.log(`  Users: 3 (admin: ${admin.email}, seeker: ${seeker.email}, employer: ${employer.email})`);
    console.log(`  Profiles: 1, companies: ${REAL_COMPANIES.length}, jobs: ${jobs.length}, applications: 1`);
    console.log('  Taxonomy: 8, filter settings: 3, plans: 2, orders: 1, credit ledger: 1');
    console.log('  Saved searches: 1, profile views: 1, notifications: 2, reports: 1');
    console.log('  Audit logs: 1, search logs: 2, settings: 2');
    console.log(uploadAssets
      ? '  Dummy DOCX resume, verification document, and PNG logo uploaded directly to Cloudinary.'
      : '  Cloudinary asset upload skipped.');
    console.log('  Demo seeker/employer password is the value of SEED_DEMO_PASSWORD.');
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('Bulk seed failed:', error);
    process.exitCode = 1;
  });
}

module.exports = { createDummyLogo, createDummyResumeDocx };
