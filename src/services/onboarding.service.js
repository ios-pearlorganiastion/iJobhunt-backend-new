const reply = require('../utils/reply');

const guestOnboarding = {
  audience: 'guest',
  title: 'Explore opportunities before signing up',
  description: 'Browse live jobs and explore job details without an account.',
  guestFeatures: [
    {
      id: 'browse-jobs',
      title: 'Browse live jobs',
      description: 'Search currently available job listings.',
      method: 'GET',
      endpoint: '/api/v1/jobs'
    },
    {
      id: 'view-job-details',
      title: 'Explore job details',
      description: 'Open a live listing to read its full details.',
      method: 'GET',
      endpoint: '/api/v1/jobs/:id'
    },
    {
      id: 'filter-jobs',
      title: 'Find relevant jobs',
      description: 'Narrow job listings using supported search filters.',
      method: 'GET',
      endpoint: '/api/v1/jobs'
    },
    {
      id: 'explore-skills-and-locations',
      title: 'Explore skills and locations',
      description: 'Load available taxonomy values for search and filters.',
      method: 'GET',
      endpoint: '/api/v1/taxonomy/:type'
    }
  ],
  signupBenefits: [
    {
      id: 'job-recommendations',
      title: 'Get job recommendations',
      description: 'See job recommendations based on your skills and experience.'
    },
    {
      id: 'apply-and-track',
      title: 'Apply and track applications',
      description: 'Apply for jobs and review your applications.'
    },
    {
      id: 'profile-and-resume',
      title: 'Create your candidate profile',
      description: 'Manage your profile and upload a resume.'
    },
    {
      id: 'save-searches',
      title: 'Save job searches',
      description: 'Save filters to revisit job searches later.'
    }
  ],
  actions: [
    {
      id: 'register',
      title: 'Create an account',
      method: 'POST',
      endpoint: '/api/v1/auth/register'
    },
    {
      id: 'login',
      title: 'Log in',
      method: 'POST',
      endpoint: '/api/v1/auth/login'
    }
  ]
};

exports.guestFeatures = async () => reply(guestOnboarding);
