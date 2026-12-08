/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
export interface PrimeAccount {
  id: string;
  _transient: any;
  catalogsVisible: boolean;
  complianceLabelDefaultValueId: string;
  customDomain: string;
  dateCreated: string;
  disabledApps: Set<string>;
  elthorLocation: string;
  enableCardIcons: boolean;
  enableEnhancedLp: boolean;
  enableExternalSkills: boolean;
  enableLaunchMode?: boolean;
  enableOffline: boolean;
  enableSidebar: boolean;
  enableSocialAsHome: boolean;
  enableSocialLearning: boolean;
  enableModulePreview: boolean;
  exploreSkills: boolean;
  flexLPValidationsEnabled: boolean;
  gamificationEnabled: boolean;
  hideRetiredTrainings: boolean;
  instanceSwitchEnabled: boolean;
  learnerLayout: string;
  locale: string;
  loginInBrowser: boolean;
  loginUrl: string;
  logoStyling: string;
  logoUrl: string;
  moduleResetEnabled: boolean;
  multienrollmentEnabled: boolean;
  lastSyncedDateCreatedForMagento: string;
  name: string;
  pageSetting: string;
  recommendationAccountType: string;
  showComplianceLabel: boolean;
  showEffectiveness: boolean;
  showRating: boolean;
  socialPostApprovalType: string;
  subdomain: string;
  themeData: string;
  timeZoneCode: string;
  type: string;
  accountTerminologies: PrimeAccountTerminology[];
  contentLocales: PrimeLocalizationMetadata[];
  filterPanelSetting: PrimeAccountFilterPanelSetting;
  gamificationLevels: PrimeGamificationLevel[];
  learnerHelpLinks: PrimeHelpLink[];
  timeZones: PrimeTimeZone[];
  uiLocales: PrimeLocalizationMetadata[];
  enableECommerce: boolean;
  extensions: PrimeExtension[];
  expireSubmissionDuration?: number;
  prlCriteria: PRLCriteria;
  learnerCustomInjections: string;
  multiItemCartEnabled: boolean;
  viewType: string;
  newFeedbackFormEnabled: boolean;
  shouldPreReqConsiderPassStatus: boolean;
  templatesEnabled: boolean;
  templatesConfig?: string;
  searchEnrolledChildLo?: boolean;
  alternateCompletionEnabled?: boolean;
  enableExternalLearning?: boolean;
  hasExternalLearningSubmissions?: boolean;
  enableAiCoach?: boolean;
  gradebookVisibleLearner?: boolean;
  structuredLocationEnabled?: boolean;
  evcEnabled?: boolean;
  personalizedPathEnabled?: boolean;
  enableCreditDuration?: boolean;
}

export interface CssInjection {
  tileColors: string[];
  homePageBackgroundImage: string;
  homePageBackgroundColor: string;
  fonts: FontInjection;
  cursorImage: string;
  loaderImage: string;
}

export interface FontInjection {
  fontName: string;
  fontFace: string;
}

export interface PrimeAccountFilterPanelSetting {
  catalog: boolean;
  cities: boolean;
  duration: boolean;
  format: boolean;
  price: boolean;
  priceRange: boolean;
  skill: boolean;
  skillLevel: boolean;
  tag: boolean;
  type: boolean;
  groups: boolean;
  recommendationLevel: boolean;
  recommendationProduct: boolean;
  recommendationRole: boolean;
}

export interface PRLCriteria {
  enabled: boolean;
  products: PRLCriteriaAttributes;
  roles: PRLCriteriaAttributes;
}
export interface PRLCriteriaAttributes {
  enabled: boolean;
  levelsEnabled: boolean;
}

export interface PrimeAccountTerminology {
  id: string;
  _transient: any;
  entityType: string;
  locale: string;
  name: string;
  pluralName: string;
}

export interface PrimeAdminAnnouncement {
  id: string;
  _transient: any;
  actionUrl: string;
  announcementType: string;
  expiryDate: string;
  liveDate: string;
  type: string;
  contentMetaData: PrimeLocalizationContentdata[];
}

export interface PrimeAnnouncement {
  id: string;
  _transient: any;
  contentId: string;
  contentType: string;
  contentUrl: string;
  description: string;
  duration: number;
  expiryDate: string;
  isDeleted: boolean;
  loId: string;
  loName: string;
  sentDate: string;
  sticky: boolean;
  thumbnailUrl: string;
}

export interface PrimeExternalLearningSubmissionField {
  id: string;
  value: any;
  type: string;
}

export interface PrimeExternalLearningSubmission {
  id: string;
  _transient: any;
  createdAt: string;
  creationSource: string;
  fields: PrimeExternalLearningSubmissionField[];
  modifiedAt: string;
  reviewedAt: string;
  reviewerComment: string;
  reviewerUserId?: { id: string };
  status: string;
  submissionUrl: string;
  title: string;
}

export interface PrimeBadge {
  id: string;
  _transient: any;
  imageUrl: string;
  name: string;
  state: string;
  type: string;
}

export interface PrimeBoard {
  id: string;
  _transient: any;
  activityLevel: string;
  dateCreated: string;
  dateUpdated: string;
  description: string;
  isFavorite: boolean;
  name: string;
  postCount: number;
  postingAllowed: boolean;
  richTextdescription: string;
  state: string;
  url: string;
  userCount: number;
  viewsCount: number;
  visibility: string;
  createdBy: PrimeUser;
  skills: PrimeSkill[];
}

export interface PrimeCatalog {
  id: string;
  _transient: any;
  dateCreated: string;
  dateUpdated: string;
  description: string;
  imageUrl: string;
  isDefault: boolean;
  isInternallySearchable: boolean;
  isListable: boolean;
  name: string;
  state: string;
  type: string;
  pageId?: string;
}

export interface PrimeCatalogLables {
  id: string;
  _transient: any;
  description: string;
  mandatory: boolean;
  name: string;
  values: string[];
}

export interface PrimeComment {
  id: string;
  _transient: any;
  commentMarker: string;
  dateCreated: string;
  dateUpdated: string;
  downVote: number;
  isCorrectAnswer: boolean;
  isPinned: string;
  myVoteStatus: string;
  otherData: string;
  replyCount: number;
  richText: string;
  state: string;
  text: string;
  upVote: number;
  resource: object;
  createdBy: PrimeUser;
  parent: PrimePost;
  previewData: PrimeCommentMetaData;
}

export interface PrimeCommentMetaData {
  author: string;
  author_url: string;
  description: string;
  perks: string;
  html: string;
  provider_name: string;
  thumbnail_height: number;
  thumbnail_url: string;
  thumbnail_width: string;
  title: string;
  type: string;
  url: string;
}

export interface PrimeCommentCreationAttributes {
  // resource: object;
  state: 'ACTIVE';
  text: string;
}

export interface PrimeCounts {
  id: string;
  _transient: any;
  completed: string[];
  due: string[];
  entityType: string;
  overdue: string[];
  safe: string[];
  type: string;
}

export interface PrimeData {
  id: string;
  _transient: any;
  names: string[];
  type: string;
}

export interface PrimeDiscussionPost {
  id: string;
  _transient: any;
  comment: string;
  dateCreated: string;
  type: string;
  learner: PrimeUser;
}

export interface PrimeDnd {
  id: string;
  _transient: any;
  blockDirectEmail: boolean;
  blockDirectReportsEmail: boolean;
  blockEscalationEmailToMgr: boolean;
  blockSkipLevelReportsEmail: boolean;
}

export interface PrimeExternalProfile {
  id: string;
  _transient: any;
  accessKey: string;
  allowedDomains: string[];
  enabled: boolean;
  enrollmentCount: number;
  expiry: string;
  gamificationEnabled: boolean;
  imageUrl: string;
  loginRequired: number;
  managerEmail: string;
  name: string;
  paused: boolean;
  seatLimit: number;
  type: string;
  url: string;
  verifyEmail: boolean;
}

export interface PrimeFeedback {
  id: string;
  _transient: any;
  score: number;
  type: string;
  answers: PrimeFeedbackAnswer[];
}

export interface PrimeFeedbackAnswer {
  id: string;
  _transient: any;
  answer: string;
  questionId: string;
}

export interface PrimeFeedbackInfo {
  id: string;
  _transient: any;
  score: number;
  showAutomatically: boolean;
  type: string;
  questions: PrimeFeedbackQuestion[];
}

export interface PrimeFeedbackQuestion {
  id: string;
  _transient: any;
  answer: string;
  mandatory: boolean;
  questionId: string;
  questionType: string;
  localizedMetadata: PrimeLocalizationMetadata[];
  userResponseLocale: string;
  rangeStart?: number;
  rangeEnd?: number;
  order?: number;
}

export interface PrimeFilterPanelSetting {
  id: string;
  _transient: any;
  catalog: boolean;
  duration: boolean;
  format: boolean;
  skill: boolean;
  skillLevel: boolean;
  tag: boolean;
  type: boolean;
}

export interface PrimeGamificationLevel {
  id: string;
  _transient: any;
  color: string;
  name: string;
  points: number;
}

export interface PrimeHelpLink {
  id: string;
  _transient: any;
  isDefault: boolean;
  localizedHelpLink: PrimeLocalizedHelpLink[];
}

export interface PrimeJob {
  id: string;
  _transient: any;
  callbackUrl: string;
  dateCompleted: string;
  dateCreated: string;
  description: string;
  jobType: string;
  nextPayload: object;
  payload: object;
  status: PrimeStatus;
  type: string;
}

export interface PrimeStatus {
  code: string;
  data: PrimeUrl;
}

export interface PrimeUrl {
  s3Url: string;
}

export interface PrimeLearnerAttemptInfo {
  id: string;
  _transient: any;
  attemptsFinishedCount: number;
  currentAttemptNumber: number;
  lastAttemptEndTime: string;
  currentAttemptStartTime: string;
  currentAttemptEndTime: string;
}

export interface PrimeLearningObject {
  id: string;
  _transient: any;
  authorNames: string[];
  bannerUrl: string;
  dateCreated: string;
  datePublished: string;
  dateUpdated: string;
  duration: number;
  effectiveModifiedDate: string;
  effectivenessIndex: number;
  effectivenessData: string;
  enrollmentType: string;
  externalSkillNames: string[];
  completionDateSameAsApprovalDate: boolean;
  hasOptionalLoResources: boolean;
  imageUrl: string;
  instanceSwitchEnabled: boolean;
  isEnhancedLP: boolean;
  isExternal: boolean;
  isMqaEnabled: boolean;
  isPrerequisiteEnforced: boolean;
  isSubLoOrderEnforced: boolean;
  loFormat: string;
  loType: string;
  loSubType: string;
  analysisLaunchUrl?: string;
  analysisDownloadUrl?: string;
  moduleResetEnabled: boolean;
  multienrollmentEnabled: boolean;
  rootCertificationId: string;
  state: string;
  tags: string[];
  type: string;
  unenrollmentAllowed: boolean;
  authorDetails?: authorDetailsForLo[];
  whoShouldTake?: string[];
  uniqueId: string;
  catalogLabels: PrimeCatalogLables[];
  seoMetadata?: {
    metaTitle?: string | null;
    metaDescription?: string | null;
    socialTitle?: string;
    socialDescription?: string;
    jsonLd?: string;
  };
  localizedMetadata: PrimeLocalizationMetadata[];
  prequisiteConstraints: PrimePrerequisiteContraints[];
  rating: PrimeRating;
  sections: PrimeSections[];
  authors: PrimeUser[];
  enrollment: PrimeLearningObjectInstanceEnrollment;
  instances: PrimeLearningObjectInstance[];
  prerequisiteLOs: PrimeLearningObject[];
  skills: PrimeLearningObjectSkill[];
  subLOs: PrimeLearningObject[];
  supplementaryLOs: PrimeLearningObject[];
  supplementaryResources: PrimeResource[];
  skillNames?: string[];
  hasPreview: boolean;
  price: number;
  loResourceCompletionCount: number;
  isBookmarked: boolean;
  showAggregatedResources: boolean;
  extensionOverrides?: PrimeExtensionOverride[];
  products: Array<PrimeRecommendations>;
  roles: Array<PrimeRecommendations>;
  snippets: PrimeSearchSnippet[];
  gracePeriod: number;
  modulesMandatory: boolean;
  downloadable: boolean;
  isAlternateComplete: boolean;
  alternateCompletions: PrimeLearningObject[];
  gradebookEnabled?: boolean;
  gradebookVisibleLearner?: boolean;
  gradebookAllModules?: boolean;
  gradebookPassingScore?: number | null;
  createdByUserId?: number;
}

/** The caller's team for an instance, from `?include=team`. memberNames is a flat array of
 *  display names — no per-member id or email is exposed. Absent => unassigned. */
export interface PrimeTeam {
  id: string;
  name: string;
  memberNames: string[];
}

export type PrimeRubricGradingType = 'AUTO_RAW_SUM' | 'MANUAL' | 'NONE';

/** Flat locale-keyed text map, e.g. { en_US: "..." }, used by the rubric/evaluation endpoints. */
export type PrimeLocaleTextMap = Record<string, string>;

/** Rubric definition for a course_module, fetched via
 *  GET /learningObjects/{loId}/loResources/{loResourceId}/rubric?locale=. */
export interface PrimeRubricQuestion {
  questionId: number;
  questionText: PrimeLocaleTextMap;
  rubricType?: 'OBJECTIVE' | 'SUBJECTIVE';
}
export interface PrimeRubricDetails {
  title: PrimeLocaleTextMap;
  description?: PrimeLocaleTextMap;
  rubricQuestions: PrimeRubricQuestion[];
}
export interface PrimeRubricAssessment {
  rubricAssessmentId: number;
  gradingType?: PrimeRubricGradingType;
  rubricDetails: PrimeRubricDetails;
}

/** POST-review outcome for one submission, from GET
 *  /loResourceGrades/{loResourceGradeId}/evaluationResult?locale=. */
export interface PrimeEvaluationResultRubricGrade {
  questionId: number;
  questionText: PrimeLocaleTextMap;
  remark?: string;
  selectedOptionId?: number;
  selectedOptionTitle?: PrimeLocaleTextMap;
  reviewerText?: string;
}
export interface PrimeEvaluationResult {
  remarks?: string;
  submissionDate?: number;
  submittedBy?: string;
  reviewDate?: number;
  reviewedBy?: string;
  submissionState: string;
  rubricGrades?: PrimeEvaluationResultRubricGrade[];
}

/** Shared prop signatures for the team-submission/rubric-evaluation data callbacks —
 *  defined once and reused by every component that passes these down (PrimeModuleItem
 *  and the 5 containers above it), so a signature change can't silently diverge into
 *  one properly-typed component and several still declaring `Function`. A downstream
 *  consumer (newLearnerDashboardReactApp) type-checks this symlinked source with its
 *  own blocking compiler settings, so any such divergence fails its production build. */
export type UpdateFileSubmissionUrlFn = (
  fileUrl: string,
  loId: string,
  loInstanceId: string,
  loResourceId: string,
  onSubmissionState?: (submissionState: string) => void
) => Promise<string | undefined>;
export type GetRubricAssessmentFn = (
  loId: string,
  loResourceId: string,
  locale?: string
) => Promise<PrimeRubricAssessment | null | undefined>;
export type GetEvaluationResultFn = (
  loResourceGradeId: string,
  locale?: string
) => Promise<PrimeEvaluationResult | null | undefined>;

export interface PrimeLearningObjectInstance {
  id: string;
  _transient: any;
  completionDeadline: string;
  dateCreated: string;
  enabledL1FeedbackForEachCourse: boolean;
  enrollmentDeadline: string;
  enrollmentOpenDateForAll?: string;
  enrollmentOpenDateForGroups?: string;
  unenrollmentDeadline: string;
  gamificationEnabled: boolean;
  isDefault: boolean;
  isFlexible: boolean;
  isAET: boolean;
  /** The caller's team for this instance (requires `include=instances.team`).
   *  Absent/null => learner not yet assigned to a team. */
  team?: PrimeTeam | null;
  seatLimit: number;
  state: string;
  type: string;
  validity: string;
  localizedMetadata: PrimeLocalizationMetadata[];
  badge: PrimeBadge;
  l1FeedbackInfo: PrimeFeedbackInfo;
  learningObject: PrimeLearningObject;
  loResources: PrimeLearningObjectResource[];
  subLoInstances: PrimeLearningObjectInstance[];
  enrollment: PrimeLearningObjectInstanceEnrollment;
  locale: string;
}

export interface authorDetailsForLo {
  authorId: string;
  authorName: string;
  authorType: string;
}

export interface PrimeLearningObjectInstanceEnrollment {
  id: string;
  _transient: any;
  completionDeadline: string;
  dateCompleted: string;
  dateEnrolled: string;
  dateStarted: string;
  enrollmentSource: string;
  hasPassed: boolean;
  lastAccessDate: string;
  progressPercent: number;
  rating: number;
  score: number;
  state: string;
  type: string;
  url: string;
  learner: PrimeUser;
  learnerBadge: PrimeUserBadge;
  learningObject: PrimeLearningObject;
  loInstance: PrimeLearningObjectInstance;
  loResourceGrades: PrimeLearningObjectResourceGrade[];
  previousExpiryDate: string;
}

type ModuleScoring = 'HIGHEST' | 'LATEST';
export interface MultipleAttempt {
  attemptDuration: number;
  attemptEndCriteria: string;
  infiniteAttempts: boolean;
  maxAttemptCount: number;
  stopAttemptOnSuccessfulComplete: boolean;
  timeBetweenAttempts: number;
  moduleScoring?: ModuleScoring;
}

export interface LearnerAttemptInfo {
  currentAttemptStartTime: string;
  currentAttemptEndTime: string;
  attemptsFinishedCount: number;
  currentAttemptNumber: number;
  lastAttemptEndTime: string;
}

export interface PrimeLearningObjectResource {
  id: string;
  _transient: any;
  checklistEvaluationStatus: string;
  externalReporting: boolean;
  loResourceType: string;
  mandatory: boolean;
  multipleAttemptEnabled: boolean;
  resourceSubType: string;
  resourceType: string;
  analysisLaunchUrl?: string;
  analysisDownloadUrl?: string;
  submissionEnabled: boolean;
  submissionState: string;
  submissionUrl: string;
  /** Whether this module uses team submissions (course_module.team_based_activity). */
  teamBasedActivity?: boolean;
  /** Pre-submission rubric-plan visibility; gates the "(Evaluation plan)" link/dialog. */
  canLearnerSeeEvaluationPlan?: boolean;
  /** The rubric assessment block — no longer populated; use hasRubric instead. */
  rubric?: PrimeRubricAssessment | null;
  /** Whether a rubric is attached, independent of canLearnerSeeEvaluationPlan — always
   *  present unlike `rubric` above, so it's the reliable signal post-evaluation. */
  hasRubric?: boolean;
  type: string;
  version: number;
  learnerAttemptInfo: LearnerAttemptInfo;
  hasContentDrivenAttemptTracking: boolean;
  localizedMetadata: PrimeLocalizationMetadata[];
  multipleAttempt: MultipleAttempt;
  learningObject: PrimeLearningObject;
  loInstance: PrimeLearningObjectInstance;
  resources: PrimeResource[];
  previewEnabled: boolean;
  publicallyConsumable: boolean;
  sessionRecordingInfo: PrimeSessionRecordingInfo[];
  isChecklistMandatory: boolean;
  isExpiredSubmission?: boolean;
  vcHostingSystem: string;
  vcConnectorId?: string;
  launchMode?: 'EMBED' | 'POPUP';
  timeSlot: PrimeModuleAccessLimit;
  checklistComment?: string;
  showChecklistComment?: boolean;
  showReviewerNameToLearner?: boolean;
  checklistReviewedBy?: PrimeUser;
  submissionDate?: string;
  /** course_module.weight — Module weight for weighted / gradebook scoring (0–100 per LLD). */
  weight?: number | null;
  creditDuration?: number | null;
}

export interface PrimeModuleAccessLimit {
  startTime: string;
  endTime: string;
}

export interface PrimeSessionRecordingInfo {
  duration: string;
  endtime: string;
  name: string;
  passcode: string;
  startTime: string;
  url: string;
  transcriptUrl: string;
  isHidden?: boolean;
}

export interface PrimeLearningObjectResourceGrade {
  id: string;
  _transient: any;
  dateCompleted: string;
  completed: boolean;
  dateStarted: string;
  dateSuccess: string;
  duration: number;
  hasPassed: boolean;
  progressPercent: number;
  score: number;
  type: string;
  loResource: PrimeLearningObjectResource;
  highestScore: number; // For multiple attempts, this is the highest score achieved
  maxScore: number; // The maximum score possible for the resource
}

export interface PrimeLearningObjectSkill {
  id: string;
  _transient: any;
  credits: number;
  learningObjectId: string;
  type: string;
  learningObject: PrimeLearningObject;
  skillLevel: PrimeSkillLevel;
}

export interface PrimeLoInstanceSummary {
  id: string;
  _transient: any;
  asOf: string;
  completionCount: number;
  enrollmentCount: number;
  seatLimit: number;
  type: string;
  waitlistCount: number;
  inReservedGroup?: boolean;
}

export interface PrimeLocalizationContentdata {
  id: string;
  _transient: any;
  contentSources: string[];
  contentType: string;
  contentUrl: string;
  locale: string;
  thumbnailUrl: string;
  altText?: string;
}

export interface PrimeLocalizationMetadata {
  id: string;
  _transient: any;
  description: string;
  locale: string;
  name: string;
  overview: string;
  richTextOverview: string;
  type: string;
}

export interface PrimeLocalizedHelpLink {
  id: string;
  _transient: any;
  link: string;
  locale: string;
  name: string;
}

export interface PrimeMinimalAccount {
  id: string;
  _transient: any;
  enableOffline: boolean;
  enableSocialLearning: boolean;
  locale: string;
  loginInBrowser: boolean;
  loginUrl: string;
  logoStyling: string;
  logoUrl: string;
  name: string;
  showEffectiveness: boolean;
  subdomain: string;
  themeData: string;
  type: string;
  accountTerminologies: PrimeAccountTerminology[];
}

export interface PrimeMultipleAttempt {
  id: string;
  _transient: any;
  allowedRevisitAfterMaxAttempts: boolean;
  attemptDuration: number;
  attemptEndCriteria: string;
  infiniteAttempts: boolean;
  maxAttemptCount: number;
  stopAttemptOnSuccessfulComplete: boolean;
  timeBetweenAttempts: number;
  moduleScoring?: ModuleScoring;
}

export interface PrimeNote {
  id: string;
  _transient: any;
  marker: string;
  text: string;
  type: string;
  loResource: PrimeLearningObjectResource;
}

export interface PrimePoll {
  id: string;
  _transient: any;
  dateCreated: string;
  optionId: number;
}

export interface PrimePost {
  id: string;
  _transient: any;
  commentCount: number;
  dateCreated: string;
  dateUpdated: string;
  downVote: number;
  isAnswered: boolean;
  isCurated: boolean;
  isPinned: string;
  myVoteStatus: string;
  otherData: string;
  pollStats: string;
  postingType: string;
  richText: string;
  state: string;
  text: string;
  thumbnailUrl: string;
  upVote: number;
  viewsCount: number;
  myPoll: object;
  resource: object;
  createdBy: PrimeUser;
  parent: PrimeBoard;
  previewData: PrimePostMetaData;
  userPoll: {
    optionId: number;
  };
}

export interface PrimePostMetaData {
  author: string;
  author_url: string;
  description: string;
  perks: string;
  html: string;
  provider_name: string;
  thumbnail_height: number;
  thumbnail_url: string;
  thumbnail_width: string;
  title: string;
  type: string;
  url: string;
}

export interface PrimePostCreationAttributes {
  postingType: 'DEFAULT' | 'QUESTION' | 'POLL';
  resource: {
    contentType: 'VIDEO' | 'URL' | 'IMAGE' | 'TEXT' | 'FILE' | 'OTHER';
    data: string;
  };
  state: 'ACTIVE';
  text: string;
}

export interface PrimePrerequisiteContraints {
  id: string;
  _transient: any;
  mandatory: boolean;
  prerequisiteLOId: string;
}

export interface PrimeRating {
  id: string;
  _transient: any;
  averageRating: number;
  ratingsCount: number;
}

export interface PrimeRecommendation {
  id: string;
  _transient: any;
  externalSkills: object;
  internalSkills: object;
  reason: string[];
  type: string;
  learningObject: PrimeLearningObject;
}

export interface PrimeReply {
  id: string;
  _transient: any;
  dateCreated: string;
  dateUpdated: string;
  downVote: number;
  isPinned: string;
  myVoteStatus: string;
  otherData: string;
  richText: string;
  state: string;
  text: string;
  upVote: number;
  resource: object;
  createdBy: PrimeUser;
  parent: PrimeComment;
  previewData: PrimeReplyMetaData;
}

export interface PrimeReplyMetaData {
  author: string;
  author_url: string;
  description: string;
  perks: string;
  html: string;
  provider_name: string;
  thumbnail_height: number;
  thumbnail_url: string;
  thumbnail_width: string;
  title: string;
  type: string;
  url: string;
}

export interface PrimeReplyCreationAttributes {
  resource?: {
    contentType: 'VIDEO' | 'URL' | 'IMAGE' | 'TEXT' | 'FILE' | 'AUDIO' | 'OTHER';
    data: string;
  };
  state: 'ACTIVE';
  text: string;
}

export interface PrimeReportAbuse {
  id: string;
  _transient: any;
  reason: string;
}

export interface PrimeResource {
  id: string;
  _transient: any;
  authorDesiredDuration: number;
  captionSourceUrl: string;
  completionDeadline: string;
  contentStructureInfoUrl: string;
  contentType: string;
  contentZipSize: number;
  contentZipUrl: string;
  dateCreated: string;
  dateStart: string;
  desiredDuration: number;
  downloadUrl: string;
  extraData: string;
  hasQuiz: boolean;
  hasToc: boolean;
  instructorNames: string[];
  internalResourceId: string;
  isExternalUrl: boolean;
  isDefault: boolean;
  locale: string;
  location: string;
  name: string;
  onlyQuiz: boolean;
  reportingInfo: string;
  reportingType: string;
  seatLimit: number;
  type: string;
  room: PrimeRoom;
  roomLocation: string;
}

export interface PrimeRoom {
  id: string;
  _transient: any;
  roomInfo: string;
  roomName: string;
  seatLimit: number;
  url: string;
  city: string;
  // Present on the included room only when structured location is enabled on the
  // account. Used to render the "country > state > city" geography breadcrumb.
  countryName?: string;
  stateName?: string;
}

export interface PrimeSearchResult {
  id: string;
  _transient: any;
  actionUrl: string;
  completionDeadline: string;
  description: string;
  imageUrl: string;
  modelSubType: string;
  modelType: string;
  name: string;
  progressPercent: number;
  skillType: string;
  state: string;
  type: string;
  snippets: PrimeSearchSnippet[];
  model:
    | PrimeLearningObject
    | PrimeCatalog
    | PrimeSkill
    | PrimeBadge
    | PrimeBoard
    | PrimePost
    | PrimeUser;
}

export interface PrimeSearchSnippet {
  id: string;
  _transient: any;
  snippet: string;
  snippetType: string;
}

export interface PrimeSections {
  id: string;
  _transient: any;
  loIds: string[];
  mandatory: boolean;
  mandatoryLOCount: number;
  sectionId: string;
  localizedMetadata: PrimeLocalizationMetadata[];
}

export interface PrimeSkill {
  id: string;
  _transient: any;
  description: string;
  name: string;
  state: string;
  type: string;
  levels: PrimeSkillLevel[];
}

export interface PrimeSkillInterestSearchResult {
  id: string;
  _transient: any;
  name: string;
  type: string;
}

export interface PrimeSkillLevel {
  id: string;
  _transient: any;
  level: string;
  maxCredits: number;
  name: string;
  type: string;
  badge: PrimeBadge;
  skill: PrimeSkill;
}

export interface PrimeSocialProfile {
  id: string;
  _transient: any;
  commentCount: number;
  followerCount: number;
  postCount: number;
  socialPoints: number;
  user: object;
  windowedStats: object;
}

export interface PrimeSocialResource {
  id: string;
  _transient: any;
  contentType: string;
  data: string;
  duration: number;
  sourceUrl: string;
  state: string;
}

export interface PrimeStory {
  id: string;
  _transient: any;
  dateCreated: string;
  state: string;
  title: string;
  createdBy: PrimeUser;
}

export interface PrimeTimeZone {
  id: string;
  _transient: any;
  name: string;
  timeZoneCode: string;
  utcOffset: number;
  utcOffsetCode: string;
  zoneId: string;
}

export interface PrimeUploadInfo {
  // id: string;
  // _transient: any;
  awsKey: string;
  bucket: string;
  key: string;
  region: string;
  awsUrl: string;
}

export interface PrimeUser {
  id: string;
  _transient: any;
  avatarUrl: string;
  binUserId: string;
  bio: string;
  contentLocale: string;
  email: string;
  enrollOnClick: boolean;
  fields: object;
  gamificationEnabled: boolean;
  lastLoginDate: string;
  metadata: object;
  name: string;
  pointsEarned: number;
  pointsRedeemed: number;
  profile: string;
  roles: string[];
  state: string;
  timeZoneCode: string;
  type: string;
  uiLocale: string;
  userType: string;
  userUniqueId: string;
  account: PrimeAccount;
  manager: PrimeUser;
  points: number;
  rank: number;
}

export interface PrimeUserBadge {
  id: string;
  _transient: any;
  assertionUrl: string;
  dateAchieved: string;
  expiryDate: string;
  modelType: string;
  type: string;
  badge: PrimeBadge;
  learner: PrimeUser;
  model: PrimeLearningObject | PrimeSkillLevel;
}

export interface PrimeUserCalendar {
  id: string;
  _transient: any;
  courseInstanceName: string;
  courseName: string;
  courseType: string;
  dateEnd: string;
  dateStart: string;
  enrolled: boolean;
  enrolledToCourseInstance: boolean;
  instructorNames: string[];
  location: string;
  month: number;
  quarter: number;
  sessionName: string;
  type: string;
  containerLO: PrimeLearningObject;
  course: PrimeLearningObject;
  instructors: PrimeUser[];
  room: PrimeRoom;
}

export interface PrimeUserGroup {
  id: string;
  _transient: any;
  dateCreated: string;
  description: string;
  name: string;
  readOnly: boolean;
  state: string;
  type: string;
  userCount: number;
}

export interface PrimeUserGroupSearchResult {
  id: string;
  _transient: any;
  name: string;
  type: string;
}

export interface PrimeUserNotification {
  id: string;
  _transient: any;
  actionTaken: boolean;
  channel: string;
  dateCreated: string;
  message: string;
  modelIds: string[];
  modelNames: string[];
  modelTypes: string[];
  read: boolean;
  role: string;
  type: string;
  announcement: object;
}

export interface PrimeUserSetting {
  id: string;
  _transient: any;
  type: string;
  dndSetting: object;
}

export interface PrimeUserSkill {
  id: string;
  _transient: any;
  dateAchieved: string;
  dateCreated: string;
  pointsEarned: number;
  type: string;
  learnerBadge: PrimeUserBadge;
  learningObject: PrimeLearningObject[];
  skill: PrimeSkill;
  skillLevel: PrimeSkillLevel;
  user: PrimeUser;
}

export interface PrimeUserSkillInterest {
  id: string;
  _transient: any;
  dateCreated: string;
  source: string;
  type: string;
  skill: PrimeSkill;
  user: PrimeUser;
  userSkills: PrimeUserSkill[];
}

export interface PrimeUserRecommendationPreference {
  id: string;
  type: string;
  products: PrimeUserRecommendationCriteria[];
  roles: PrimeUserRecommendationCriteria[];
}

export interface PrimeUserRecommendationCriteria {
  id: string;
  name: string;
  levels: string[];
}

export interface PrimeUserStat {
  id: string;
  _transient: any;
  postCount: number;
}

export interface PrimeResourceIdentifier {
  id: string;
  _transient: any;
}

export interface JsonApiResponse {
  account: PrimeAccount;
  accountList: PrimeAccount[];
  accountTerminology: PrimeAccountTerminology;
  accountTerminologyList: PrimeAccountTerminology[];
  adminAnnouncement: PrimeAdminAnnouncement;
  adminAnnouncementList: PrimeAdminAnnouncement[];
  announcement: PrimeAnnouncement;
  announcementList: PrimeAnnouncement[];
  badge: PrimeBadge;
  badgeList: PrimeBadge[];
  board: PrimeBoard;
  boardList: PrimeBoard[];
  catalog: PrimeCatalog;
  catalogList: PrimeCatalog[];
  catalogLables: PrimeCatalogLables;
  catalogLablesList: PrimeCatalogLables[];
  comment: PrimeComment;
  commentList: PrimeComment[];
  counts: PrimeCounts;
  countsList: PrimeCounts[];
  data: PrimeData;
  dataList: PrimeData[];
  discussionPost: PrimeDiscussionPost;
  discussionPostList: PrimeDiscussionPost[];
  dnd: PrimeDnd;
  dndList: PrimeDnd[];
  externalLearning: PrimeExternalLearningSubmission;
  externalLearningList: PrimeExternalLearningSubmission[];
  externalProfile: PrimeExternalProfile;
  externalProfileList: PrimeExternalProfile[];
  feedback: PrimeFeedback;
  feedbackList: PrimeFeedback[];
  feedbackAnswer: PrimeFeedbackAnswer;
  feedbackAnswerList: PrimeFeedbackAnswer[];
  feedbackInfo: PrimeFeedbackInfo;
  feedbackInfoList: PrimeFeedbackInfo[];
  feedbackQuestion: PrimeFeedbackQuestion;
  feedbackQuestionList: PrimeFeedbackQuestion[];
  filterPanelSetting: PrimeFilterPanelSetting;
  filterPanelSettingList: PrimeFilterPanelSetting[];
  gamificationLevel: PrimeGamificationLevel;
  gamificationLevelList: PrimeGamificationLevel[];
  helpLink: PrimeHelpLink;
  helpLinkList: PrimeHelpLink[];
  job: PrimeJob;
  jobList: PrimeJob[];
  learnerAttemptInfo: PrimeLearnerAttemptInfo;
  learnerAttemptInfoList: PrimeLearnerAttemptInfo[];
  learningObject: PrimeLearningObject;
  learningObjectList: PrimeLearningObject[];
  learningObjectInstance: PrimeLearningObjectInstance;
  learningObjectInstanceList: PrimeLearningObjectInstance[];
  learningObjectInstanceEnrollment: PrimeLearningObjectInstanceEnrollment;
  learningObjectInstanceEnrollmentList: PrimeLearningObjectInstanceEnrollment[];
  learningObjectResource: PrimeLearningObjectResource;
  learningObjectResourceList: PrimeLearningObjectResource[];
  learningObjectResourceGrade: PrimeLearningObjectResourceGrade;
  learningObjectResourceGradeList: PrimeLearningObjectResourceGrade[];
  learningObjectSkill: PrimeLearningObjectSkill;
  learningObjectSkillList: PrimeLearningObjectSkill[];
  loInstanceSummary: PrimeLoInstanceSummary;
  loInstanceSummaryList: PrimeLoInstanceSummary[];
  localizationContentdata: PrimeLocalizationContentdata;
  localizationContentdataList: PrimeLocalizationContentdata[];
  localizationMetadata: PrimeLocalizationMetadata;
  localizationMetadataList: PrimeLocalizationMetadata[];
  localizedHelpLink: PrimeLocalizedHelpLink;
  localizedHelpLinkList: PrimeLocalizedHelpLink[];
  minimalAccount: PrimeMinimalAccount;
  minimalAccountList: PrimeMinimalAccount[];
  multipleAttempt: PrimeMultipleAttempt;
  multipleAttemptList: PrimeMultipleAttempt[];
  meta: object;
  note: PrimeNote;
  noteList: PrimeNote[];
  poll: PrimePoll;
  pollList: PrimePoll[];
  post: PrimePost;
  postList: PrimePost[];
  prerequisiteContraints: PrimePrerequisiteContraints;
  prerequisiteContraintsList: PrimePrerequisiteContraints[];
  rating: PrimeRating;
  ratingList: PrimeRating[];
  recommendation: PrimeRecommendation;
  recommendationList: PrimeRecommendation[];
  recommendationProductList: PrimeUserRecommendationCriteria[];
  recommendationRoleList: PrimeUserRecommendationCriteria[];
  reply: PrimeReply;
  replyList: PrimeReply[];
  reportAbuse: PrimeReportAbuse;
  reportAbuseList: PrimeReportAbuse[];
  resource: PrimeResource;
  resourceList: PrimeResource[];
  room: PrimeRoom;
  roomList: PrimeRoom[];
  searchResult: PrimeSearchResult;
  searchResultList: PrimeSearchResult[];
  searchSnippet: PrimeSearchSnippet;
  searchSnippetList: PrimeSearchSnippet[];
  sections: PrimeSections;
  sectionsList: PrimeSections[];
  sessionConflictList: any;
  skill: PrimeSkill;
  skillList: PrimeSkill[];
  skillInterestSearchResult: PrimeSkillInterestSearchResult;
  skillInterestSearchResultList: PrimeSkillInterestSearchResult[];
  skillLevel: PrimeSkillLevel;
  skillLevelList: PrimeSkillLevel[];
  socialProfile: PrimeSocialProfile;
  socialProfileList: PrimeSocialProfile[];
  socialResource: PrimeSocialResource;
  socialResourceList: PrimeSocialResource[];
  story: PrimeStory;
  storyList: PrimeStory[];
  timeZone: PrimeTimeZone;
  timeZoneList: PrimeTimeZone[];
  uploadInfo: PrimeUploadInfo;
  uploadInfoList: PrimeUploadInfo[];
  user: PrimeUser;
  userList: PrimeUser[];
  userBadge: PrimeUserBadge;
  userBadgeList: PrimeUserBadge[];
  userCalendar: PrimeUserCalendar;
  userCalendarList: PrimeUserCalendar[];
  userGroup: PrimeUserGroup;
  userGroupList: PrimeUserGroup[];
  userGroupSearchResult: PrimeUserGroupSearchResult;
  userGroupSearchResultList: PrimeUserGroupSearchResult[];
  userNotification: PrimeUserNotification;
  userNotificationList: PrimeUserNotification[];
  userSetting: PrimeUserSetting;
  userSettingList: PrimeUserSetting[];
  userSkill: PrimeUserSkill;
  userSkillList: PrimeUserSkill[];
  userSkillInterest: PrimeUserSkillInterest;
  userRecommendationPreferences: PrimeUserRecommendationPreference;
  userSkillInterestList: PrimeUserSkillInterest[];
  userStat: PrimeUserStat;
  userStatList: PrimeUserStat[];
  resourceIdentifier: PrimeResourceIdentifier;
  resourceIdentifierList: PrimeResourceIdentifier[];
  links?: JsonApiResponseLinks;
  leaderBoardUserList: PrimeUser[];
  leaderBoardUser: PrimeUser;
  gamificationSettingsList: PrimeGamificationSettings[];
  loInterest: PrimeUserRegisterInterest;
  tagList: any;
  loEnrollmentMeta: loEnrollmentMeta;
  menuList: PrimeMenu[];
}

export interface JsonApiResponseLinks {
  self: string;
  next?: string;
  prev?: string;
}

export interface PrimeFileUpload {
  fileName: string;
  uploadProgress: number;
}

export interface MaxPrice {
  course: number;
  learningProgram: number;
  certification: number;
}

export interface PrimeExtension {
  defaultScope: string;
  id: string;
  invocationType: string;
  launchType: string;
  url: string;
  localizedMetadata: PrimeExtensionLocalizationMetadata[];
  width?: string;
  height?: string;
}

export interface PrimeExtensionOverride {
  id: string;
  enabled: string;
}

export interface PrimeExtensionLocalizationMetadata {
  description: string;
  locale: string;
  name: string;
  label: string;
}

export interface PrimeRecommendations {
  id: string;
  levels?: Array<string>;
  name: string;
}

export interface PRLCriteriaAttributes {
  enabled: boolean;
  levelsEnabled: boolean;
}
export interface PrimeUserRecommendationPreferences {
  id: string;
  type?: string;
  products?: Array<PrimeRecommendations>;
  roles?: Array<PrimeRecommendations>;
  skills?: Array<PrimeRecommendations>;
}

export interface PrimeRecommendationCriteriaStrip extends PrimeUserRecommendationPreferences {
  stripType: string;
}

export interface PrimeGamificationSettings {
  count: number;
  description: string;
  enabled: boolean;
  name: string;
  points: number;
  type: string;
}

export interface PrimeUserRegisterInterest {
  interested: boolean;
  learningObject: PrimeLearningObject;
  userId: string;
}

export interface PrimeJobAidTrainingMap {
  resource: PrimeResource;
  item: PrimeLearningObject;
}

export interface loEnrollmentMeta {
  enrollable: boolean;
  enrolled: boolean;
}

export interface PrimeMenu {
  subMenus: PrimeMenu[];
  id: string;
  _transient: any;
  description: string;
  iconName: string;
  isDefault: string;
  pageType: string;
  name: string;
  order: string[];
  pages: PrimePage[];
  localizedMetadata: PrimeLocalizationMetadata[];
  landingEntity: PrimePage;
}

export interface PrimePage {
  id: string;
  _transient?: any;
  config?: string;
  contentUrl?: string;
  pathName?: string;
  widgetCount?: number;
  defaultLocale?: string;
  pageType?: string;
  type?: string;
  isDefault?: boolean;
  isHidden?: boolean;
  isLandingEntity?: boolean;
  localizedMetadata?: PrimeLocalizationMetadata[];
}

export interface PrimeTemplateConfig {
  loCardConfig: {
    showEnrollAction: boolean;
    showSaveAction: boolean;
    showAddToMyLearningAction: boolean;
    showPublishedDueDateInfo: boolean;
    showDescriptionInfo: boolean;
    showAuthorNameInfo: boolean;
    showCourseEffectivenessInfo: boolean;
    showPrlInfo: boolean;
    showRatingInfo: boolean;
    showSkillsInfo: boolean;
    showFormatInfo: boolean;
    showDurationInfo: boolean;
    showCompletionStatusInfo: boolean;
  };
  menuStyling: {
    layout: string;
    showIcons: boolean;
  };
}
