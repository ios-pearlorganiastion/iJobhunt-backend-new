const multi = (path, more) => ({ type: 'multi', path, ...more });
const range = (path) => ({ type: 'range', path });
const text = (...fields) => ({ type: 'text', fields });
const eq = path => multi(path);
const dates = path => ({ type: 'dateRange', path });
const flag = (path, value = true) => ({ type: 'flag', path, value });
const newest = f => ({ newest: { [f]: -1 } });

module.exports = {
  jobs: { facets: ['city','workMode','jobType','industry','skills'], sorts: { newest: { postedAt: -1 }, salary: { salaryMax: -1 } }, filters: {
    q: text('title','skills','companyName','description'), city: multi('location.city', { tax: 'city' }), workMode: multi('workMode'), jobType: multi('jobType'),
    industry: multi('industry', { lower: true }), department: multi('department', { lower: true }), skills: { type: 'multiMode', path: 'skills', tax: 'skill' },
    excludeSkills: { type: 'exclude', path: 'skills', tax: 'skill' }, company: multi('companyId', { id: true }), excludeCompany: { type: 'exclude', path: 'companyId', id: true },
    companyType: multi('companyType'), companySize: multi('companySize'), shift: multi('shift'),
    exp: { type: 'containsValue', min: 'expMin', max: 'expMax' }, salary: { type: 'overlap', min: 'salaryMin', max: 'salaryMax' },
    postedWithin: { type: 'daysAgo', path: 'postedAt' }, verified: flag('companyVerified'), near: { type: 'geo', path: 'location.geo' }, designation: multi('designation', { lower: true }), education: multi('education'), easyApply: flag('easyApply'), tags: multi('tags') } },
  candidates: { facets: ['city','skills','notice'], sorts: { lastActive: { lastActiveAt: -1 }, experience: { totalExp: -1 }, expectedSalary: { expectedCtc: 1 } }, filters: {
    q: { type: 'boolean', fields: ['headline','skills','designation','experience.title'] }, skills: { type: 'multiMode', path: 'skills', tax: 'skill', mode: 'all' },
    excludeSkills: { type: 'exclude', path: 'skills', tax: 'skill' }, exp: range('totalExp'), city: multi('location.city', { tax: 'city' }),
    preferredCity: multi('preferredCities', { tax: 'city' }), relocate: flag('relocate'), currentCtc: range('currentCtc'), expectedCtc: range('expectedCtc'),
    notice: multi('noticePeriod', { number: true }), designation: multi('designation', { lower: true }), employer: multi('employers'), excludeEmployer: { type: 'exclude', path: 'employers' },
    degree: multi('education.degree'), activeWithin: { type: 'daysAgo', path: 'lastActiveAt' }, completeness: range('completeness'),
    workMode: multi('workModes'), language: multi('languages'), previousDesignation: multi('experience.title'), instituteTier: multi('education.tier'), passingYear: range('education.year'), resumeUpdatedWithin: { type: 'daysAgo', path: 'resumeUpdatedAt' }, verifiedContact: flag('verified'), near: { type: 'geo', path: 'location.geo' } } },
  applicants: { facets: ['status','city'], sorts: { newest: { appliedAt: -1 }, match: { matchScore: -1 }, experience: { totalExp: -1 } }, filters: {
    status: multi('status'), applied: dates('appliedAt'), match: range('matchScore'), exp: range('totalExp'), city: multi('city', { tax: 'city' }),
    notice: multi('noticePeriod', { number: true }), expectedCtc: range('expectedCtc'), skills: { type: 'multiMode', path: 'skills', tax: 'skill', mode: 'all' }, tags: multi('tags'), answers: multi('answers'), contacted: flag('contacted') } },
  applications: { sorts: newest('appliedAt'), filters: { status: eq('status'), job: multi('jobId', { id: true }), company: multi('companyId', { id: true }), candidate: multi('profileId', { id: true }), applied: dates('appliedAt'), disputed: flag('disputed') } },
  adminJobs: { sorts: newest('createdAt'), filters: { q: text('title','companyName'), status: eq('status'), company: multi('companyId', { id: true }), city: multi('location.city', { tax: 'city' }), industry: multi('industry', { lower: true }), posted: dates('postedAt'), flagged: flag('flagged'), applicants: range('applicantCount') } },
  users: { sorts: newest('createdAt'), filters: { q: text('name','email','mobile'), role: eq('role'), status: eq('status'), registered: dates('createdAt'), lastLogin: dates('lastLoginAt'), verified: flag('verified'), source: eq('source') } },
  companies: { sorts: newest('createdAt'), filters: { q: text('name'), verificationStatus: eq('verificationStatus'), industry: eq('industry'), size: eq('size'), city: eq('city'), flagged: flag('flagged'), registered: dates('createdAt') } },
  orders: { sorts: newest('createdAt'), filters: { status: eq('status'), company: multi('companyId', { id: true }), amount: range('amount'), plan: multi('planId', { id: true }), gatewayId: eq('gatewayId'), created: dates('createdAt') } },
  reports: { sorts: newest('createdAt'), filters: { type: eq('type'), status: eq('status'), created: dates('createdAt') } },
  audit: { sorts: newest('createdAt'), filters: { actor: multi('actorId', { id: true }), action: eq('action'), entity: eq('entityId'), ip: eq('ip'), created: dates('createdAt') } }
};
