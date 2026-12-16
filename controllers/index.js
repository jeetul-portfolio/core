
const buildSampleController = require('./sample');
const buildGitController = require('./git');
const buildArticlesController = require('./articles');
const buildAuthController = require('./auth');
const buildUsersController = require('./users');
const buildRolesController = require('./roles');
const buildProfileController = require('./profile');
const buildSkillsController = require('./skills');
const buildCategoriesController = require('./categories');
const buildTagsController = require('./tags');
const buildUserPreferencesController = require('./user-preferences');
const buildResumesController = require('./resumes');
const buildExperiencesController = require('./experiences');
const buildProjectsController = require('./projects');
const buildOAuthController = require('./oauth');
const buildOAuthClientsController = require('./oauth-clients');
const buildAuditLogsController = require('./audit-logs');
const crypto = require('crypto');
const { formatResponse, formatError } = require('./response-formatter');

module.exports = function(dependencies) {
  const controllerDependencies = {
    ...dependencies,
    crypto,
    formatResponse,
    formatError,
  };

  return {
    sampleController: {
      getSampleData: buildSampleController(controllerDependencies),
    },
    gitController: buildGitController(controllerDependencies),
    articlesController: buildArticlesController(controllerDependencies),
    authController: buildAuthController(controllerDependencies),
    usersController: buildUsersController(controllerDependencies),
    rolesController: buildRolesController(controllerDependencies),
    profileController: buildProfileController(controllerDependencies),
    skillsController: buildSkillsController(controllerDependencies),
    categoriesController: buildCategoriesController(controllerDependencies),
    tagsController: buildTagsController(controllerDependencies),
    userPreferencesController: buildUserPreferencesController(controllerDependencies),
    resumesController: buildResumesController(controllerDependencies),
    experiencesController: buildExperiencesController(controllerDependencies),
    projectsController: buildProjectsController(controllerDependencies),
    oauthClientsController: buildOAuthClientsController(controllerDependencies),
    oauthController: buildOAuthController(controllerDependencies),
    auditLogsController: buildAuditLogsController(controllerDependencies),
  };
};
