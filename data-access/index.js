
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
const buildAuditLogsDataAccess = require('./audit-logs');
const mysql = require('mysql2/promise');
const { withQueryTiming } = require('../utils/request-timing');

module.exports = function buildDataAccess(dependencies) {
  const { config } = dependencies;

  // Create a MySQL connection pool using the config
  const pool = mysql.createPool({
    host: config.mysql.host,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    connectionLimit: config.mysql.maxConnections,
    port: config.mysql.port,
  });

  const dataAccessDependencies = {
    ...dependencies,
    mysqlPool: withQueryTiming(pool),
  };

  const gitProjects = buildGitProjectsDataAccess(dataAccessDependencies);
  const gitCommits = buildGitCommitsDataAccess(dataAccessDependencies);
  const articles = buildArticlesDataAccess(dataAccessDependencies);
  const auth = buildAuthDataAccess(dataAccessDependencies);
  const users = buildUsersDataAccess(dataAccessDependencies);
  const roles = buildRolesDataAccess(dataAccessDependencies);
  const userRoles = buildUserRolesDataAccess(dataAccessDependencies);
  const profiles = buildProfilesDataAccess(dataAccessDependencies);
  const skills = buildSkillsDataAccess(dataAccessDependencies);
  const skillReferences = buildSkillReferencesDataAccess(dataAccessDependencies);
  const categories = buildCategoriesDataAccess(dataAccessDependencies);
  const skillCategories = buildSkillCategoriesDataAccess(dataAccessDependencies);
  const tags = buildTagsDataAccess(dataAccessDependencies);
  const tagReferences = buildTagReferencesDataAccess(dataAccessDependencies);
  const userPreferences = buildUserPreferencesDataAccess(dataAccessDependencies);
  const resumes = buildResumesDataAccess(dataAccessDependencies);
  const experiences = buildExperiencesDataAccess(dataAccessDependencies);
  const projects = buildProjectsDataAccess(dataAccessDependencies);
  const oauthClients = buildOAuthClientsDataAccess(dataAccessDependencies);
  const oauthAuthorizationCodes = buildOAuthAuthorizationCodesDataAccess(dataAccessDependencies);
  const oauthRefreshTokens = buildOAuthRefreshTokensDataAccess(dataAccessDependencies);
  const auditLogs = buildAuditLogsDataAccess(dataAccessDependencies);

  return {
    getSampleData: getSampleData(dataAccessDependencies),
    getGreeting: getGreeting(dataAccessDependencies),
    gitProjects,
    gitCommits,
    articles,
    auth,
    users,
    roles,
    userRoles,
    profiles,
    skills,
    skillReferences,
    categories,
    skillCategories,
    tags,
    tagReferences,
    userPreferences,
    resumes,
    experiences,
    projects,
    oauthClients,
    oauthAuthorizationCodes,
    oauthRefreshTokens,
    auditLogs,
  };
};
