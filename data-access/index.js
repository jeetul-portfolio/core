const buildAuditLogsDataAccess = require('./audit-logs');
const { getSampleData } = require('./sample');
const { getGreeting } = require('./greeting');
const buildGitProjectsDataAccess = require('./git-projects');
const buildGitCommitsDataAccess = require('./git-commits');
const buildArticlesDataAccess = require('./articles');
const buildAuthDataAccess = require('./auth');
const buildUsersDataAccess = require('./users');
const buildRolesDataAccess = require('./roles');
const buildUserRolesDataAccess = require('./user-roles');
const buildProfilesDataAccess = require('./profiles');
const buildSkillsDataAccess = require('./skills');
const buildSkillReferencesDataAccess = require('./skill-references');
const buildCategoriesDataAccess = require('./categories');
const buildSkillCategoriesDataAccess = require('./skill-categories');
const buildTagsDataAccess = require('./tags');
const buildTagReferencesDataAccess = require('./tag-references');
const buildUserPreferencesDataAccess = require('./user-preferences');
const buildResumesDataAccess = require('./resumes');
const buildExperiencesDataAccess = require('./experiences');
const buildProjectsDataAccess = require('./projects');
const buildOAuthClientsDataAccess = require('./oauth-clients');
const buildOAuthAuthorizationCodesDataAccess = require('./oauth-authorization-codes');
const buildOAuthRefreshTokensDataAccess = require('./oauth-refresh-tokens');
const mysql = require('mysql2/promise');
const { withQueryTiming } = require('../utils/request-timing');

module.exports = function buildDataAccess(dependencies) {
  const { config } = dependencies;
  const pool = mysql.createPool({
    host: config.mysql.host,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    connectionLimit: config.mysql.maxConnections,
    port: config.mysql.port,
  });

  const dataAccessDependencies = { ...dependencies, mysqlPool: withQueryTiming(pool) };

  return {
    getSampleData: getSampleData(dataAccessDependencies),
    getGreeting: getGreeting(dataAccessDependencies),
    gitProjects: buildGitProjectsDataAccess(dataAccessDependencies),
    gitCommits: buildGitCommitsDataAccess(dataAccessDependencies),
    articles: buildArticlesDataAccess(dataAccessDependencies),
    auth: buildAuthDataAccess(dataAccessDependencies),
    users: buildUsersDataAccess(dataAccessDependencies),
    roles: buildRolesDataAccess(dataAccessDependencies),
    userRoles: buildUserRolesDataAccess(dataAccessDependencies),
    profiles: buildProfilesDataAccess(dataAccessDependencies),
    skills: buildSkillsDataAccess(dataAccessDependencies),
    skillReferences: buildSkillReferencesDataAccess(dataAccessDependencies),
    categories: buildCategoriesDataAccess(dataAccessDependencies),
    skillCategories: buildSkillCategoriesDataAccess(dataAccessDependencies),
    tags: buildTagsDataAccess(dataAccessDependencies),
    tagReferences: buildTagReferencesDataAccess(dataAccessDependencies),
    userPreferences: buildUserPreferencesDataAccess(dataAccessDependencies),
    resumes: buildResumesDataAccess(dataAccessDependencies),
    experiences: buildExperiencesDataAccess(dataAccessDependencies),
    projects: buildProjectsDataAccess(dataAccessDependencies),
    oauthClients: buildOAuthClientsDataAccess(dataAccessDependencies),
    oauthAuthorizationCodes: buildOAuthAuthorizationCodesDataAccess(dataAccessDependencies),
    oauthRefreshTokens: buildOAuthRefreshTokensDataAccess(dataAccessDependencies),
    auditLogs: buildAuditLogsDataAccess(dataAccessDependencies),
  };
};
