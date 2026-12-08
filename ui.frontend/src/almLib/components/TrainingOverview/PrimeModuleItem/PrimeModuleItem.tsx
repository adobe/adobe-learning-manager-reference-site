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
import { ProgressBar } from '@react-spectrum/progress';
import Asterisk from '@spectrum-icons/workflow/Asterisk';
import CheckmarkCircle from '@spectrum-icons/workflow/CheckmarkCircle';
import LockClosed from '@spectrum-icons/workflow/LockClosed';
import Visibility from '@spectrum-icons/workflow/Visibility';
import LinkOut from '@spectrum-icons/workflow/LinkOut';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Info from '@spectrum-icons/workflow/Info';
import { useIntl } from 'react-intl';
import store from '../../../../store/APIStore';
import { AlertType } from '../../../common/Alert/AlertDialog';
import { useAlert } from '../../../common/Alert/useAlert';
import {
  PrimeLearningObject,
  PrimeLearningObjectInstance,
  PrimeLearningObjectInstanceEnrollment,
  PrimeLearningObjectResource,
  PrimeLearningObjectResourceGrade,
  PrimeResource,
  PrimeRubricAssessment,
  PrimeEvaluationResult as PrimeEvaluationResultData,
  UpdateFileSubmissionUrlFn,
  GetRubricAssessmentFn,
  GetEvaluationResultFn,
} from '../../../models/PrimeModels';
import {
  ACTIVITY,
  APPROVED,
  CHECKLIST,
  CLASSROOM,
  COMPLETED,
  COMPLETION,
  CONNECTOR,
  CONTENT_TYPES,
  ELEARNING,
  ENGLISH_LOCALE,
  FAILED,
  MOBILE_SCREEN_WIDTH,
  MODULE_SCORING_TYPES,
  PASSED,
  PENDING,
  PENDING_APPROVAL,
  PENDING_SUBMISSION,
  PLAYER_CLOSE,
  PREVIEW,
  PREWORK,
  REJECTED,
  RETIRED,
  VIRTUAL_CLASSROOM,
} from '../../../utils/constants';
import {
  convertSecondsToHourAndMinsText,
  GetFormattedDate,
  GetFormattedDateDayFirst,
} from '../../../utils/dateTime';
import {
  buildRecordingLaunchUrl,
  isALMVC,
  resolveVcConnectorId,
} from '../../../utils/almvc-recording-utils';
import { getALMObject, navigateToLoggedInLO } from '../../../utils/global';
import { getEnrolledInstancesCount, getEnrollment, useResource } from '../../../utils/hooks';
import {
  checkIfLinkedInLearningCourse,
  getALMConfig,
  isStructuredLocationEnabled,
  launchContentUrlInNewWindow,
} from '../../../utils/global';
import { formatStructuredGeography } from '../../../utils/locationCompound';
import { PrimeEvent } from '../../../utils/widgets/common';
import { LaunchModuleInPopup, OpenPendingModulePopup } from '../../../utils/module-popup';
import { hasEnrollmentConfirmationDialog } from '../../../utils/module-enrollment';
import {
  MODULE_PASSED_ICON,
  MODULE_FAILED_ICON,
  MODULE_IN_PROGRESS,
  CREDIT_DURATION_SVG,
} from '../../../utils/inline_svg';
import { ACTIVITY_SVG } from '../../../utils/icons/ActivitySvg';
import { AUDIO_SVG } from '../../../utils/icons/AudioSvg';
import { CAPTIVATE_SVG } from '../../../utils/icons/CaptivateSvg';
import { CLASSROOM_SVG } from '../../../utils/icons/ClassroomSvg';
import { DOC_SVG } from '../../../utils/icons/DocSvg';
import { PDF_SVG } from '../../../utils/icons/PdfSvg';
import { PPT_SVG } from '../../../utils/icons/PptSvg';
import { PRESENTER_SVG } from '../../../utils/icons/PresenterSvg';
import { QUIZ_SVG } from '../../../utils/icons/QuizSvg';
import { SCORM_SVG } from '../../../utils/icons/ScormSvg';
import { HTML_SVG } from '../../../utils/icons/HtmlSvg';
import { SOCIAL_CANCEL_SVG } from '../../../utils/icons/SocialCancelSvg';
import { CALENDAR_SVG } from '../../../utils/icons/CalendarSvg';
import { CLOCK_SVG } from '../../../utils/icons/ClockSvg';
import { INSTRUCTOR_SVG } from '../../../utils/icons/InstructorSvg';
import { LINK_SVG } from '../../../utils/icons/LinkSvg';
import { VENUE_SVG } from '../../../utils/icons/VenueSvg';
import { MOVIE_CAMERA_SVG } from '../../../utils/icons/MovieCameraSvg';
import { SEATS_SVG } from '../../../utils/icons/SeatsSvg';
import { TRANSCRIPT_SVG } from '../../../utils/icons/TranscriptSvg';
import { VIDEO_SVG } from '../../../utils/icons/VideoSvg';
import { VIRTUAL_CLASSROOM_SVG } from '../../../utils/icons/VirtualClassroomSvg';
import { XLS_SVG } from '../../../utils/icons/XlsSvg';
import { ERROR_ICON_SVG } from '../../../utils/icons/ErrorIconSvg';
import { LTI_ICON } from '../../../utils/icons/LtiIcon';
import { NOTICE_ICON } from '../../../utils/icons/NoticeIcon';
import { VIRTUAL_COACH_MODULE_ICON } from '../../../utils/icons/VirtualCoachModuleIcon';
import {
  arePrerequisitesEnforcedAndCompleted,
  checkIsEnrolled,
  notifyParentToCleanModuleParams,
  storeActionInNonLoggedMode,
} from '../../../utils/overview';
import {
  getPreferredLocalizedMetadata,
  GetTranslation,
  formatMap,
  GetTranslationReplaced,
  GetTranslationsReplaced,
} from '../../../utils/translationService';
import { cancelUploadFile, getUploadInfo, uploadFile } from '../../../utils/uploadUtils';
import { safeHttpUrl } from '../../../utils/urlUtils';
import styles from './PrimeModuleItem.module.css';
import Refresh from '@spectrum-icons/workflow/Refresh';
import { ALMTooltip } from '../../Common/ALMTooltip';
import { ALMSessionAnalysisLink } from '../../Common/ALMSessionAnalysisLink';
import { CROSS_ICON } from '../../../utils/icons/CrossIcon';
import { PrimeEvaluationResultDialog } from '../PrimeEvaluationResultDialog';
import { ALMDialog } from '../../ALMDialog';
import {
  displayPendingRequirements,
  extractTrainingIdNum,
  isReattemptAllowed,
  isRevisitAllowed,
  shouldResetAttempt,
  shouldShowCreditDuration,
} from '../../../utils/lo-utils';
import { useConfirmationAlert } from '../../../common/Alert/useConfirmationAlert';
import { useUserContext } from '../../../contextProviders/userContextProvider';
import {
  getModuleGradebookWeight,
  isGradebookVisibleToLearner,
  isGradebookWeightApplicable,
} from '../../../utils/gradebookUtils';
import {
  formatTimeRangeWithTimezone,
  getUserTimezoneInfo,
  getFormattedTimezoneDisplay,
  formatDateWithTimezone,
  isSameDayInTimezone,
} from '../../../utils/timezoneUtils';
interface ActionMap {
  Classroom: string;
}
const moduleIconMap = {
  Classroom: { icon: <CLASSROOM_SVG />, title: 'alm.catalog.card.classroom' },
  [VIRTUAL_CLASSROOM]: {
    icon: <VIRTUAL_CLASSROOM_SVG />,
    title: 'alm.catalog.card.virtual.classroom',
  },
  Elearning: { icon: <SCORM_SVG />, title: 'alm.text.scorm12' },
  Activity: { icon: <ACTIVITY_SVG />, title: 'alm.catalog.card.activity' },
  VIDEO: { icon: <VIDEO_SVG />, title: 'alm.text.video' },
  PPT: { icon: <PPT_SVG />, title: 'alm.text.powerpoint' },
  DOC: { icon: <DOC_SVG />, title: 'alm.text.document' },
  PDF: { icon: <PDF_SVG />, title: 'alm.text.pdf' },
  XLS: { icon: <XLS_SVG />, title: 'alm.text.excel' },
  AUDIO: { icon: <AUDIO_SVG />, title: 'alm.text.audio' },
  CP: { icon: <CAPTIVATE_SVG />, title: 'alm.text.adobeCaptivate' },
  PR: { icon: <PRESENTER_SVG />, title: 'alm.text.adobePresenter' },
  QUIZ: { icon: <QUIZ_SVG />, title: 'alm.text.quiz' },
  LTI: { icon: <LTI_ICON />, title: 'alm.text.lti' },
  HTML: { icon: <HTML_SVG />, title: 'alm.text.HTML' },
  SCORM2004: { icon: <SCORM_SVG />, title: 'alm.text.scorm2004' },
  TINCAN: { icon: <SCORM_SVG />, title: 'alm.text.tincan' },
  AI_COACH: { icon: <VIRTUAL_COACH_MODULE_ICON />, title: 'alm.text.aiCoach' },
};

const moduleAriaLabelMap: { [key: string]: string } = {
  AI_COACH: 'alm.text.aiCoach',
};

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ACCESS_LIMIT_ID_PREFIX = 'access-limit';

const PrimeModuleItem: React.FC<{
  training: PrimeLearningObject;
  trainingInstance: PrimeLearningObjectInstance;
  launchPlayerHandler: Function;
  loResource: PrimeLearningObjectResource;
  isContent?: boolean;
  isPreviewEnabled: boolean;
  canPlay?: boolean;
  updateFileSubmissionUrl: UpdateFileSubmissionUrlFn;
  getRubricAssessment?: GetRubricAssessmentFn;
  getEvaluationResult?: GetEvaluationResultFn;
  isNLModulePreviewable?: boolean;
  isPartOfLP?: boolean;
  isPartOfCertification?: boolean;
  isParentLOEnrolled: boolean;
  isRootLOEnrolled?: boolean;
  isRootLoPreviewEnabled: boolean;
  isParentFlexLP: boolean;
  parentHasEnforcedPrerequisites: boolean;
  parentHasSubLoOrderEnforced: boolean;
  lastPlayingLoResourceId: String;
  setTimeBetweenAttemptEnabled: Function;
  timeBetweenAttemptEnabled: boolean;
  updatePlayerLoState: Function;
  childLpId?: string;
  isRootLoCompleted: boolean;
  setEnrollViaModuleClick: Function;
}> = props => {
  const {
    training,
    trainingInstance,
    launchPlayerHandler,
    loResource,
    isPreviewEnabled,
    canPlay,
    isNLModulePreviewable,
    updateFileSubmissionUrl,
    getRubricAssessment,
    getEvaluationResult,
    isPartOfLP = false,
    isPartOfCertification = false,
    isParentLOEnrolled = false,
    isRootLOEnrolled = false,
    isRootLoPreviewEnabled = false,
    isParentFlexLP = false,
    parentHasEnforcedPrerequisites,
    parentHasSubLoOrderEnforced,
    lastPlayingLoResourceId,
    setTimeBetweenAttemptEnabled,
    timeBetweenAttemptEnabled,
    updatePlayerLoState,
    childLpId = '',
    isRootLoCompleted,
    setEnrollViaModuleClick,
  } = props;
  const { formatMessage, locale } = useIntl();
  const { user } = useUserContext() || {};
  const contentLocale = user?.contentLocale || ENGLISH_LOCALE;

  const [almAlert] = useAlert();
  const [almConfirmationAlert] = useConfirmationAlert();
  const { account } = user;
  const [showDialog, setShowDialog] = useState(false);

  const isPartOfParentLO = isPartOfLP || isPartOfCertification;

  const showPreWorkLabel = loResource.loResourceType === PREWORK && isPartOfParentLO;
  const isPrimeUserLoggedIn = getALMObject().isPrimeUserLoggedIn();
  const isEnforcedPrerequisiteIncomplete = !arePrerequisitesEnforcedAndCompleted(training, account);
  const hasPendingPrerequisites =
    isEnforcedPrerequisiteIncomplete || parentHasEnforcedPrerequisites;

  const isModuleLocked = !canPlay;

  useEffect(() => {
    if (!showDialog) {
      return;
    }
    displayPendingRequirements(
      hasPendingPrerequisites,
      parentHasEnforcedPrerequisites,
      parentHasSubLoOrderEnforced,
      isPartOfLP,
      isPartOfCertification,
      almAlert
    );
  }, [almAlert, showDialog]);

  const [isMobileScreen, setIsMobileScreen] = useState(false);

  useEffect(() => {
    setIsMobileScreen(window.innerWidth <= MOBILE_SCREEN_WIDTH);
    const handleResize = () => {
      setIsMobileScreen(window.innerWidth <= MOBILE_SCREEN_WIDTH);
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  let localizedMetadata = loResource.localizedMetadata;
  const { name, description, overview } = getPreferredLocalizedMetadata(
    localizedMetadata,
    contentLocale
  );
  const enrollment = getEnrollment(training, trainingInstance);
  const isEnrolled = checkIsEnrolled(enrollment);

  const resource = useResource(loResource, locale);

  const multipleAttempt = loResource?.multipleAttempt;
  const maxAttemptCount = multipleAttempt?.maxAttemptCount;
  const infiniteAttempts = multipleAttempt?.infiniteAttempts;
  const stopAttemptOnCompletion = multipleAttempt?.stopAttemptOnSuccessfulComplete;
  const attemptDuration = multipleAttempt?.attemptDuration || 0;
  const timeBetweenAttempts = multipleAttempt?.timeBetweenAttempts || 0;
  const learnerAttemptInfo = loResource?.learnerAttemptInfo;

  // Reattempt By default is true
  let isResetRequired = true;

  const isRootLoUnenrolled =
    (isPartOfParentLO && !isRootLOEnrolled) || (!isPartOfParentLO && !isEnrolled);

  const isModulePreviewAble = !isPrimeUserLoggedIn
    ? !!isNLModulePreviewable
    : isPreviewEnabled && isRootLoUnenrolled && loResource.previewEnabled;

  const isClassroomOrVC =
    loResource.resourceType === CLASSROOM || loResource.resourceType === VIRTUAL_CLASSROOM;

  const isVC = loResource.resourceType === VIRTUAL_CLASSROOM;

  const isElearning = loResource.resourceType === ELEARNING;

  const hasSessionDetails = resource.dateStart && resource.completionDeadline ? true : false;

  const hasContentDrivenAttemptTracking = loResource.hasContentDrivenAttemptTracking;

  // With jsonAPIAdapter normalizing relationship ids, this will be a proxied PrimeUser
  const reviewerName = loResource.checklistReviewedBy?.name ?? '';
  const shouldShowReviewerBlock = Boolean(
    loResource?.showChecklistComment || (loResource?.showReviewerNameToLearner && reviewerName)
  );
  const filteredResourceGrades = enrollment?.loResourceGrades?.filter(
    loResourceGrade => loResourceGrade.id.search(loResource.id) !== -1
  );

  const loResourceGrade =
    filteredResourceGrades?.length > 0
      ? filteredResourceGrades[0]
      : ({} as PrimeLearningObjectResourceGrade);

  const allowLaunch =
    loResource.multipleAttemptEnabled && loResourceGrade.dateStarted && loResource.multipleAttempt
      ? isReattemptAllowed(loResource, loResourceGrade) ||
        isRevisitAllowed(loResource, loResourceGrade)
      : true;

  const isModuleNotClickable: boolean = (!isEnrolled && isParentFlexLP) || !allowLaunch;

  function showReattemptButton() {
    if (isPrimeUserLoggedIn && !hasContentDrivenAttemptTracking) {
      return (
        <button
          onClick={reattemptHandler}
          className={
            moduleLockedBetweenAttempt() ? styles.reattemptButtonDisabled : styles.reattemptButton
          }
          tabIndex={0}
        >
          <span className={styles.refresh}>
            <Refresh />
          </span>
          <span className={styles.reattempt}>{GetTranslation('alm.mqa.reattempt', true)}</span>
        </button>
      );
    }
  }

  useEffect(() => {
    if (loResource.multipleAttemptEnabled) {
      setTimeBetweenAttemptEnabled(moduleLockedBetweenAttempt());
    }
  }, [loResource]);

  const getDurationText = () => {
    const duration = resource.authorDesiredDuration || resource.desiredDuration || 0;
    if (loResource.resourceType === ACTIVITY && duration === 0) {
      return ``;
    }
    return convertSecondsToHourAndMinsText(duration);
  };

  const durationText = getDurationText();

  const showCreditDuration = shouldShowCreditDuration(account, loResource);

  const moduleWeight = getModuleGradebookWeight(loResource);

  const showModuleWeightage = training.gradebookEnabled && isGradebookWeightApplicable(loResource);
  const hasModuleWeight = moduleWeight !== undefined && moduleWeight !== null && moduleWeight !== 0;

  const getWeightageLabel = () => {
    if (!hasModuleWeight) {
      return GetTranslation('alm.overview.weightage.none', true);
    }
    return GetTranslationsReplaced(
      'alm.overview.weightage.percent',
      { percent: moduleWeight },
      true
    );
  };

  const moduleIcon = moduleIconMap[resource.contentType as keyof ActionMap]?.icon ?? <SCORM_SVG />;
  const moduleIconTitle = GetTranslation(
    moduleIconMap[resource.contentType as keyof ActionMap]?.title ?? 'alm.text.scorm12',
    true
  );
  const moduleTypeAriaLabel = moduleAriaLabelMap[resource.contentType]
    ? GetTranslation(moduleAriaLabelMap[resource.contentType])
    : resource.contentType;

  const sessionRecordingInfo = React.useMemo(() => {
    const recordings = loResource.sessionRecordingInfo;
    if (!recordings) {
      return recordings;
    }
    // Honor isHidden — hidden recordings should not surface to learners
    return recordings.filter(rec => !rec.isHidden);
  }, [loResource.sessionRecordingInfo]);

  const showSessionTranscript = (): boolean => {
    if (sessionRecordingInfo?.length > 0) {
      for (let i = 0; i < sessionRecordingInfo.length; i++) {
        if (sessionRecordingInfo[i].transcriptUrl) {
          return true;
        }
      }
    }
    return false;
  };

  const sessionsTemplate = getSessionsTemplate(
    styles,
    resource,
    loResource,
    isClassroomOrVC,
    hasSessionDetails,
    getDurationText,
    isVC,
    isEnrolled,
    formatMessage,
    locale,
    showSessionTranscript,
    isPartOfParentLO,
    isParentLOEnrolled,
    isParentFlexLP,
    name,
    enrollment,
    isEnforcedPrerequisiteIncomplete,
    isModuleLocked,
    almConfirmationAlert,
    sessionRecordingInfo,
    user
  );

  let descriptionTextHTML = getDescriptionTemplate(
    styles,
    description,
    overview,
    isClassroomOrVC,
    isElearning,
    hasSessionDetails,
    formatMessage,
    name
  );

  const loResourceMandatory = (): boolean => {
    if (loResource && loResource.mandatory) {
      return true;
    }
    return false;
  };

  const updatePlayerState = () => {
    if (!isPartOfParentLO) {
      return;
    }

    // Update root training player state -> sending last playing child lp and course
    updatePlayerLoState({
      body: {
        lastPlayingChildLp: extractTrainingIdNum(childLpId),
        lastPlayingCourse: extractTrainingIdNum(training.id),
      },
    });
  };

  // The per-module launch mode is only honoured when the account has the launch-mode feature on.
  const launchMode: 'EMBED' | 'POPUP' =
    account?.enableLaunchMode && loResource.launchMode === 'POPUP' ? 'POPUP' : 'EMBED';
  const opensInNewWindowLabel = GetTranslation('alm.module.opens.in.new.window');

  const enrollOnModuleClick = (isAutoPlay = false, skipPlayerLaunch = false) => {
    // With a confirmation dialog the popup is opened on its confirm click instead.
    const dialogFollows =
      !isPartOfLP && !isPartOfCertification && hasEnrollmentConfirmationDialog(training);
    if (
      launchMode === 'POPUP' &&
      resource.internalResourceId &&
      !skipPlayerLaunch &&
      (user?.enrollOnClick || isAutoPlay) &&
      !dialogFollows
    ) {
      OpenPendingModulePopup();
    }
    const isMultienrolled = getEnrolledInstancesCount(training) > 1;
    setEnrollViaModuleClick({
      id: training.id,
      moduleId: loResource.id,
      instanceId: trainingInstance.id,
      isMultienrolled: isMultienrolled,
      isAutoPlay: isAutoPlay,
      skipPlayerLaunch: skipPlayerLaunch,
      launchMode: launchMode,
      internalResourceId: resource.internalResourceId,
      moduleType: loResource.resourceType,
    });
    updatePlayerState();
  };

  const itemClickHandler = (event: any, reattemptButtonClicked = false, isAutoPlay = false) => {
    if (isPartOfParentLO && !isParentLOEnrolled && !isModulePreviewAble) {
      return;
    }
    const isModuleCompleted = isModuleCompletedAndPassed();
    if (isEnrolled && (hasPendingPrerequisites || (!isModuleCompleted && !canPlay))) {
      setShowDialog(true);
      setTimeout(() => setShowDialog(false), 3000);
      return;
    }

    if (isModulePreviewAble && !isPrimeUserLoggedIn) {
      storeActionInNonLoggedMode(PREVIEW);
      launchPlayerHandler();
      return;
    }

    // Case when no attempt is left
    // if (multipleAttempt && attemptsLeft <= 0 && !infiniteAttempts) {
    //   return;
    // }
    //Commenting above code as we are not exactly sure of what needs to be done

    // Case when module is completed
    if (moduleStopOnSuccessfulComplete() && reattemptButtonClicked) {
      return;
    }
    if (
      (isEnrolled && (!isClassroomOrVC || isAutoPlay)) ||
      (isModulePreviewAble && isPrimeUserLoggedIn)
    ) {
      if (
        checkIfLinkedInLearningCourse(training) &&
        getALMConfig().handleLinkedInContentExternally
      ) {
        return launchContentUrlInNewWindow(training, loResource);
      }
      const isMultienrolled = getEnrolledInstancesCount(training) > 1;
      const isResetReattemptRequired = reattemptButtonClicked
        ? isResetRequired
        : shouldResetAttempt(training, loResource, enrollment);

      updatePlayerState();
      if (launchMode === 'POPUP') {
        if (resource.internalResourceId) {
          LaunchModuleInPopup({
            internalResourceId: resource.internalResourceId,
            courseId: training.id,
            instanceId: trainingInstance.id,
            moduleId: loResource.id,
            moduleType: loResource.resourceType,
            userId: user?.id,
            contentLocale,
            reportStart: isEnrolled,
            preview: !isEnrolled,
          });
        }
        if (isAutoPlay) {
          notifyParentToCleanModuleParams();
        }
        return;
      }

      launchPlayerHandler({
        id: training.id,
        moduleId: loResource.id,
        trainingInstanceId: trainingInstance.id,
        isMultienrolled: isMultienrolled,
        isResetRequired: isResetReattemptRequired,
        isAutoPlay: isAutoPlay,
      });
      if (isAutoPlay) {
        notifyParentToCleanModuleParams();
      }
    }
  };
  const keyDownHandler = (event: any) => {
    // Ignore keydowns that bubbled up from nested controls (dialogs/links) inside the header.
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === 'Enter') {
      resourceClickHandler(event);
    }
  };

  const capitalizeFirstChar = (value: string) => {
    return value.toLowerCase().charAt(0).toUpperCase() + value.toLowerCase().slice(1);
  };

  const isParentEnrollmentValid = (isPartOfParentLO && isParentLOEnrolled) || !isPartOfParentLO;

  const previewAnalysisLaunchUrl = loResource.analysisLaunchUrl;

  const formatLabel =
    resource.contentType === CONTENT_TYPES.AI_COACH
      ? GetTranslation('alm.catalog.card.virtualcoach', true)
      : loResource.resourceType && formatMap[loResource.resourceType]
        ? GetTranslation(
            `${
              loResource.resourceSubType !== CHECKLIST
                ? formatMap[loResource.resourceType]
                : formatMap[capitalizeFirstChar(loResource.resourceSubType)]
            }`,
            true
          )
        : '';

  // course_module field on loResource (real, exposed by backend).
  const isTeamActivity = loResource.teamBasedActivity ?? false;
  // Evaluation Plan link visibility — hasRubric is always present, fetched on demand via getRubricAssessment.
  const enableEvaluationPlan = loResource.hasRubric ?? false;
  const canLearnerSeeEvaluationPlan = loResource.canLearnerSeeEvaluationPlan ?? false;
  const canViewEvaluationPlan = isEnrolled && enableEvaluationPlan && canLearnerSeeEvaluationPlan;
  // Evaluation Result label visibility — same hasRubric flag as above.
  const canSeeEvaluatedRubrics = loResource.hasRubric ?? false;
  const reviewOutcomeLabel = canSeeEvaluatedRubrics
    ? GetTranslation('alm.overview.team.evaluationResult', true)
    : GetTranslation('alm.overview.team.comments', true);
  const displayFormatLabel = isTeamActivity
    ? GetTranslation('alm.module.teamActivity', true)
    : formatLabel;
  const handleEvaluationPlan = (event?: any) => {
    event?.stopPropagation();
    setShowEvaluationPlanDialog(true);
    setRubricAssessmentError(null);
    // Always fetches via the dedicated rubric API; skips only if already fetched/mid-flight.
    if (rubricAssessment || isLoadingRubricAssessment || !getRubricAssessment) {
      return;
    }
    setIsLoadingRubricAssessment(true);
    getRubricAssessment(training.id, loResource.id, contentLocale.replace('-', '_'))
      .then(result => {
        if (result) {
          setRubricAssessment(result);
        } else {
          setRubricAssessmentError(result === undefined ? 'notAvailable' : 'error');
        }
      })
      .finally(() => setIsLoadingRubricAssessment(false));
  };
  const closeEvaluationPlanDialog = () => setShowEvaluationPlanDialog(false);
  const getRubricLocaleText = (textMap: Record<string, string> | undefined): string => {
    if (!textMap) {
      return '';
    }
    const normalizedLocale = contentLocale.replace('-', '_');
    return (
      textMap[normalizedLocale] ??
      textMap[ENGLISH_LOCALE.replace('-', '_')] ??
      Object.values(textMap)[0] ??
      ''
    );
  };
  const handleEvaluationResult = (event?: any) => {
    event?.stopPropagation();
    setShowEvaluationResult(true);
    if (
      evaluationResult ||
      isLoadingEvaluationResult ||
      !getEvaluationResult ||
      !loResourceGrade?.id
    ) {
      return;
    }
    setIsLoadingEvaluationResult(true);
    getEvaluationResult(loResourceGrade.id, contentLocale.replace('-', '_'))
      .then((result: PrimeEvaluationResultData | null | undefined) => setEvaluationResult(result))
      .finally(() => setIsLoadingEvaluationResult(false));
  };
  const mapToEvaluationResultViewModel = (result: PrimeEvaluationResultData) => {
    // REJECTED is comments-only. Otherwise derive "was this rubric-graded" from
    // result.rubricGrades directly (already fetched) rather than canSeeEvaluatedRubrics —
    // the backend can omit loResource.rubric when canLearnerSeeEvaluationPlan is false
    // even if a rubric was genuinely used to grade the submission.
    const isRubricGraded =
      displaySubmissionState !== REJECTED && (result.rubricGrades?.length ?? 0) > 0;
    return {
      submittedBy: result.submittedBy ?? '',
      // Day-first per this dialog's Figma spec — distinct from GetFormattedDate's
      // month-first order used elsewhere. submissionDate/reviewDate are epoch seconds.
      submittedOn: result.submissionDate
        ? GetFormattedDateDayFirst(new Date(result.submissionDate * 1000).toISOString(), locale)
        : '',
      evaluatedOn: result.reviewDate
        ? GetFormattedDateDayFirst(new Date(result.reviewDate * 1000).toISOString(), locale)
        : '',
      parameters: (isRubricGraded ? (result.rubricGrades ?? []) : []).map(grade => ({
        question: getRubricLocaleText(grade.questionText),
        // OBJECTIVE grades answer via selectedOptionTitle; SUBJECTIVE ones via reviewerText.
        answer: grade.selectedOptionTitle
          ? getRubricLocaleText(grade.selectedOptionTitle)
          : (grade.reviewerText ?? ''),
        comments: grade.selectedOptionId != null ? grade.remark : undefined,
        remarks: grade.selectedOptionId == null ? grade.remark : undefined,
      })),
      additionalRemarks: result.remarks,
      // Approval pill only shows for rubric-based outcomes per Figma — comments-only
      // outcomes show approval inline on the module row instead. Must use the same
      // isRubricGraded signal as `parameters` above, not canSeeEvaluatedRubrics, or the
      // pill can disappear for a genuinely rubric-graded/approved outcome whenever
      // loResource.rubric is unreliable (see note above).
      reviewerApprovalEnabled: reviewerApprovalEnabled && isRubricGraded,
      // Unlike the rubric Q&A/pill above, the score is shown whenever one was actually
      // assigned, including REJECTED outcomes (e.g. manual scoring) — a rejected
      // submission can still carry a real score the learner should see.
      scoringEnabled: enableGradeScoring,
      // Use the latest score, not the historical highestScore (which can go stale).
      achievedScore: loResourceGrade?.score,
      maxScore: loResourceGrade?.maxScore,
      submissionUrl,
    };
  };

  const gradeHasPassed = (): boolean => {
    if (!enrollment) {
      return false;
    }

    if (loResourceGrade.hasPassed) {
      return true;
    }

    return false;
  };

  const isModuleCompletedAndPassed = () => {
    return loResourceGrade.completed && loResourceGrade.hasPassed;
  };
  const state = store.getState();
  const [isUploading, setIsUploading] = useState(false);
  const [submissionState, setSubmissionState] = useState(loResource.submissionState);
  const displaySubmissionState = submissionState || PENDING_SUBMISSION;
  // Hides submission UI for a team activity until the learner is assigned to a team.
  const isNotAssignedToTeam = !trainingInstance?.team;
  const hideTeamSubmission = isTeamActivity && isNotAssignedToTeam;
  const [submissionUrl, setSubmissionUrl] = useState(loResource.submissionUrl);
  const [fileUploadProgress, setFileUploadProgress] = useState(state.fileUpload.uploadProgress);
  const [showSubmissionDialog, setShowSubmissionDialog] = useState(false);
  const [showEvaluationResult, setShowEvaluationResult] = useState(false);
  const [showEvaluationPlanDialog, setShowEvaluationPlanDialog] = useState(false);
  // Populated only by getRubricAssessment, fetched on dialog open.
  const [rubricAssessment, setRubricAssessment] = useState<PrimeRubricAssessment | null>(null);
  const [isLoadingRubricAssessment, setIsLoadingRubricAssessment] = useState(false);
  // 'notAvailable' = 404 (no rubric), 'error' = any other fetch failure.
  const [rubricAssessmentError, setRubricAssessmentError] = useState<
    'notAvailable' | 'error' | null
  >(null);
  const [evaluationResult, setEvaluationResult] = useState<
    PrimeEvaluationResultData | null | undefined
    // undefined (distinct from the initial/error null) means getEvaluationResult resolved
    // a 404 — the submission genuinely hasn't been evaluated yet.
  >(null);
  const [isLoadingEvaluationResult, setIsLoadingEvaluationResult] = useState(false);
  // Focus trap + Escape-to-close + scroll lock for the 3 inline team dialogs below are
  // now handled by ALMDialog itself (each renders through <ALMDialog isOpen ...>).
  // submissionState already encodes reviewer approval: APPROVED/REJECTED are only
  // reachable when it was required (public-api's getFileSubmissionState).
  const reviewerApprovalEnabled =
    displaySubmissionState === APPROVED || displaySubmissionState === REJECTED;
  // maxScore > 0 signals scoring was enabled for the module (0 when scoring is off).
  const enableGradeScoring = (loResourceGrade?.maxScore ?? 0) > 0;

  const inputRef = useRef<null | HTMLInputElement>(null);
  const autoPlayTriggered = useRef(false);
  const [hasModulePopupOpened, setHasModulePopupOpened] = useState(false);

  // Set only when the popup really opened, and kept after it closes: progress is reported out of band.
  useEffect(() => {
    const onPopupOpened = (event: Event) => {
      const { moduleId, preview } = (event as CustomEvent).detail || {};
      if (moduleId === loResource.id && !preview) {
        setHasModulePopupOpened(true);
      }
    };
    document.addEventListener(PrimeEvent.MODULE_POPUP_OPENED, onPopupOpened);
    return () => document.removeEventListener(PrimeEvent.MODULE_POPUP_OPENED, onPopupOpened);
  }, [loResource.id]);
  const startFileUpload = (event?: any) => {
    event?.stopPropagation();
    (inputRef?.current as HTMLInputElement)?.click();
  };

  const openSubmissionDialog = (event?: any) => {
    event?.stopPropagation();
    setShowSubmissionDialog(true);
  };
  const closeSubmissionDialog = () => setShowSubmissionDialog(false);
  // Whether the learner/team can still change their submission — same upload-window
  // gating the normal (non-team) upload button already respects. showUpload/
  // enableUploadButton are declared further down this component, so this stays a function
  // (not a const boolean computed here) purely to avoid a use-before-declaration error —
  // it's still one shared definition reused by the button's className/disabled state and
  // the handler below, instead of three separately-typed-out copies of the same condition.
  const canChangeSubmission = () => showUpload(isClassroomOrVC) && enableUploadButton();
  const handleChangeSubmission = () => {
    setShowSubmissionDialog(false);
    if (!canChangeSubmission()) {
      return;
    }
    startFileUpload(); // opens the OS file browser to replace the submission
  };
  const handleDownloadSubmission = () => {
    setShowSubmissionDialog(false);
    // submissionUrl is learner/teammate-supplied and unsanitized — restrict window.open to http(s).
    const safeSubmissionUrl = safeHttpUrl(submissionUrl);
    if (safeSubmissionUrl) {
      window.open(safeSubmissionUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const updateFileUpdateProgress = () => {
    setFileUploadProgress(store.getState().fileUpload.uploadProgress);
  };

  useEffect(() => {
    setSubmissionState(loResource.submissionState);
    setSubmissionUrl(loResource.submissionUrl);
  }, [loResource.submissionState, loResource.submissionUrl]);

  const inputElementId = loResource.id + '-uploadFileSubmission';

  const fileSelected = async (event: any) => {
    event.stopPropagation();
    const inputElement = document.getElementById(inputElementId) as HTMLInputElement;
    setFileUploadProgress(0);
    setIsUploading(true);
    const progressCheck = setInterval(() => {
      updateFileUpdateProgress();
    }, 500);
    await getUploadInfo();
    const fileUrl = await uploadFile(
      inputElement!.files!.item(0)!.name,
      inputElement!.files!.item(0)!
    );
    // Backend may skip PENDING_APPROVAL (e.g. straight to COMPLETED) — capture the real state.
    let realSubmissionState: string | undefined;
    const blFileUrl =
      (await updateFileSubmissionUrl(
        fileUrl,
        training.id,
        trainingInstance.id,
        loResource.id,
        state => {
          realSubmissionState = state;
        }
      )) || '';
    if (blFileUrl.length > 0) {
      setSubmissionState(realSubmissionState ?? PENDING_APPROVAL);
      setSubmissionUrl(blFileUrl);
    }
    clearInterval(progressCheck);
    setIsUploading(false);
  };

  const cancelClickHandler = (event: any) => {
    event.stopPropagation();
    cancelUploadFile(store.getState().fileUpload.fileName);
    setIsUploading(false);
  };

  const showFileSubmission = () => {
    // submissionEnabled is confirmed reliable for team-based modules too, per public-api's
    // LOResourceTeamSubmissionFunctionalTest.
    return isEnrolled && canPlay && loResource.submissionEnabled;
  };

  // A completed + passed classroom/VC module with no in-app player is inert:
  // mark it disabled AND gate the handlers (see render) so aria-disabled matches
  // a genuinely non-interactive control (WCAG 4.1.2, CPRIME-104856). Narrow on
  // purpose (completed && hasPassed, not canPlay) so the guest/locked/prereq
  // handler branches never overlap and stay live. Exclude modules that still
  // expose a live file-submission control (Upload/Change stays operable), which
  // would otherwise be greyed out under a disabled affordance.
  const isModuleActionInert: boolean = Boolean(
    isClassroomOrVC &&
    !isRootLoUnenrolled &&
    !hasPendingPrerequisites &&
    loResourceGrade.completed &&
    loResourceGrade.hasPassed &&
    !showFileSubmission()
  );

  const checklistStatusCheck = (status: string) => {
    return (
      loResource.checklistEvaluationStatus &&
      loResource.checklistEvaluationStatus.toLowerCase() === status
    );
  };

  const showChecklistFailInfo = () => {
    return isRootLOEnrolled && loResource.isChecklistMandatory && checklistStatusCheck(FAILED);
  };

  const showChecklistStatus = () => {
    if (!loResource.checklistEvaluationStatus) {
      return;
    }

    if (loResource.checklistEvaluationStatus === PENDING) {
      return (
        <>
          {getSeparatorDot()}
          {formatMessage({
            id: 'alm.overview.checklistReviewPending',
            defaultMessage: 'Reviewer evaluation is pending',
          })}
        </>
      );
    }
    return (
      <>
        {getSeparatorDot()}
        <span
          className={checklistStatusCheck(PASSED) ? styles.passStatus : styles.failStatus}
          data-automationid={`${name}-checklist-status`}
        >
          {GetTranslation(
            checklistStatusCheck(PASSED)
              ? 'alm.overview.checklistReview.passed'
              : 'alm.overview.checklistReview.failed'
          )}
        </span>
      </>
    );
  };
  // Hidden file input for team resubmission (Change submission).
  const getTeamFileInput = () => (
    <input
      type="file"
      id={inputElementId}
      className={styles.uploadFileSubmission}
      onChange={(event: any) => fileSelected(event)}
      onClick={(event: any) => stopClickPropagation(event)}
      ref={inputRef}
      data-automationid={`${name}-upload-file-input`}
    />
  );

  const getEvaluationResultDialogEl = () => {
    if (!showEvaluationResult) {
      return null;
    }
    return (
      <PrimeEvaluationResultDialog
        result={evaluationResult ? mapToEvaluationResultViewModel(evaluationResult) : undefined}
        isLoading={isLoadingEvaluationResult}
        errorMessage={GetTranslation(
          evaluationResult === undefined
            ? 'alm.overview.team.notYetEvaluated'
            : 'alm.error.message',
          true
        )}
        onClose={() => setShowEvaluationResult(false)}
        onDownload={handleDownloadSubmission}
      />
    );
  };

  // "Submission details" dialog (View/Change Submission).
  const getSubmissionDetailsDialog = () =>
    showSubmissionDialog ? (
      <ALMDialog
        isOpen
        onClose={closeSubmissionDialog}
        unstyled
        overlayClassName={styles.submissionDialogOverlay}
        className={styles.submissionDialog}
        ariaLabel={GetTranslation('alm.overview.team.submissionDetails.title', true)}
        automationId={`${name}-submission-dialog`}
      >
        {/* Bottom-sheet drag handle — mobile only (hidden on desktop/tablet via CSS). */}
        <div className={styles.submissionDialogHandle} aria-hidden="true" />
        <button
          className={styles.submissionDialogClose}
          aria-label={GetTranslation('alm.overview.cancel', true)}
          data-automationid={`${name}-submission-dialog-close`}
          onClick={closeSubmissionDialog}
        >
          <CROSS_ICON />
        </button>
        <div className={styles.submissionDialogHeaderBody}>
          <div className={styles.submissionDialogHeader}>
            <span className={styles.submissionDialogTitle}>
              {GetTranslation('alm.overview.team.submissionDetails.title', true)}
            </span>
          </div>
          <div className={styles.submissionDialogBody}>
            {GetTranslation(
              isTeamActivity
                ? 'alm.overview.team.submissionDetails.body'
                : 'alm.overview.submissionDetails.body',
              true
            )}
          </div>
        </div>
        {/* Divider between the body copy and the actions — mobile only. */}
        <hr className={styles.submissionDialogDivider} />
        {/* Desktop/tablet order: Change submission (left) • Cancel, Download (right).
            Mobile order (via CSS `order`, see the max-width:449px block below):
            Download submission, Change Submission, Cancel — each full-width/centered. */}
        <div className={styles.submissionDialogFooter}>
          <button
            className={`${styles.submissionDialogChangeLink} ${
              !canChangeSubmission() ? styles.clickDisabled : ''
            }`}
            data-automationid={`${name}-change-submission`}
            onClick={handleChangeSubmission}
            disabled={!canChangeSubmission()}
          >
            {GetTranslation('alm.overview.team.changeSubmission', true)}
          </button>
          <div className={styles.submissionDialogActions}>
            <button
              className={`almButton secondary ${styles.submissionDialogCancelButton}`}
              data-automationid={`${name}-cancel-submission`}
              onClick={closeSubmissionDialog}
            >
              {GetTranslation('alm.overview.cancel', true)}
            </button>
            <button
              className={`almButton primary ${styles.submissionDialogDownloadButton}`}
              data-automationid={`${name}-download-submission`}
              onClick={handleDownloadSubmission}
            >
              {GetTranslation('alm.overview.team.downloadSubmission', true)}
            </button>
          </div>
        </div>
      </ALMDialog>
    ) : null;

  const getEvaluationPlanDialog = () =>
    showEvaluationPlanDialog ? (
      <ALMDialog
        isOpen
        onClose={closeEvaluationPlanDialog}
        unstyled
        overlayClassName={styles.evalPlanOverlay}
        className={styles.evalPlanDialog}
        ariaLabel={GetTranslation('alm.overview.team.evaluationPlanTitle', true)}
        automationId={`${name}-evaluation-plan-dialog`}
      >
        {/* Bottom-sheet drag handle — mobile only (hidden on desktop/tablet via CSS). */}
        <div className={styles.evalPlanHandle} aria-hidden="true" />
        <div className={styles.evalPlanHeader}>
          <span className={styles.evalPlanTitle}>
            {GetTranslation('alm.overview.team.evaluationPlanTitle', true)}
          </span>
          <button
            className={styles.evalPlanClose}
            aria-label={GetTranslation('alm.overview.cancel', true)}
            data-automationid={`${name}-evaluation-plan-close`}
            onClick={closeEvaluationPlanDialog}
          >
            <CROSS_ICON />
          </button>
        </div>
        <div className={styles.evalPlanBody}>
          <div className={styles.evalPlanCriteriaHeading}>
            {GetTranslation('alm.overview.team.assessmentCriteria', true)}
          </div>
          {/* aria-live="polite" so screen readers announce the Loading -> criteria
              list/error/empty-state swap even though focus is already inside the
              dialog and doesn't move when the fetch settles. */}
          <div aria-live="polite">
            {isLoadingRubricAssessment ? (
              <div>{GetTranslation('alm.loading.label', true)}</div>
            ) : rubricAssessmentError === 'error' ? (
              <div>{GetTranslation('alm.error.message', true)}</div>
            ) : (rubricAssessment?.rubricDetails?.rubricQuestions?.length ?? 0) === 0 ? (
              // Covers both an explicit "not available" (404) failure and a real
              // response that simply came back with no questions — either way, an
              // empty <ol> with no explanation looks broken to the learner.
              <div>{GetTranslation('alm.overview.team.noCriteriaAvailable', true)}</div>
            ) : (
              <ol className={styles.evalPlanCriteriaList}>
                {rubricAssessment?.rubricDetails?.rubricQuestions.map(question => (
                  <li key={question.questionId}>{getRubricLocaleText(question.questionText)}</li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </ALMDialog>
    ) : null;

  const getFileUploadSection = (hasSession: Boolean, state: String) => {
    let fileNotAccessibleHtml = <></>;
    if (loResource.isExpiredSubmission) {
      fileNotAccessibleHtml = (
        <>
          {getSeparatorDot()}
          <span data-automationid={`${name}-submission-notAccessible`}>
            {formatMessage({
              id: 'alm.overview.document.not.accessible.note',
              defaultMessage: 'Last submission not accessible',
            })}
          </span>
          {account.expireSubmissionDuration && account.expireSubmissionDuration > 0 ? (
            <span className={styles.fileNotAccessibleIcon}>
              <ALMTooltip
                message={formatMessage(
                  {
                    id: 'alm.overview.document.not.accessible.disclaimer',
                    defaultMessage: `Document is not accessible after ${account.expireSubmissionDuration} days from last submission date`,
                  },
                  {
                    days: account.expireSubmissionDuration,
                  }
                )}
              ></ALMTooltip>
            </span>
          ) : (
            ''
          )}
        </>
      );
    }
    // Shared by REJECTED/APPROVED/COMPLETED: all three show the "Evaluated" label
    // (optionally with a colored suffix) and an evaluation-result button + dialog.
    const renderEvaluatedRow = (
      automationSuffix: string,
      suffix: React.ReactNode,
      buttonLabel: string
    ) => (
      <>
        <span className={`${styles.fileSubmissionContainer} ${styles.teamNoSubmissionLabel}`}>
          <span data-automationid={`${name}-${automationSuffix}`}>
            <span className={styles.fileEvaluatedLabel}>
              {GetTranslation('alm.overview.team.evaluated', true)}
            </span>
            {suffix}
          </span>

          {fileNotAccessibleHtml}
        </span>
        {getSeparatorDot()}
        <button
          className={`${styles.uploadButton} ${styles.link} ${styles.teamUploadButton}`}
          data-automationid={`${name}-evaluation-result`}
          onClick={handleEvaluationResult}
        >
          {buttonLabel}
        </button>
        {getEvaluationResultDialogEl()}
      </>
    );
    switch (state) {
      case REJECTED:
        return (
          <>
            {renderEvaluatedRow(
              'submission-rejected',
              <>
                {' '}
                <span className={styles.fileRejected}>
                  {GetTranslation('alm.overview.team.submissionRejectedInline', true)}
                </span>
              </>,
              GetTranslation('alm.overview.team.comments', true)
            )}
            {getSeparatorDot()}
            <button
              className={`${styles.uploadButton} ${styles.link} ${styles.teamUploadButton}`}
              data-automationid={`${name}-view-change-submission`}
              onClick={openSubmissionDialog}
            >
              {GetTranslation('alm.overview.team.viewChangeSubmission', true)}
            </button>
            {getTeamFileInput()}
            {getSubmissionDetailsDialog()}
          </>
        );

      case PENDING_APPROVAL:
        return (
          <>
            <span className={`${styles.fileSubmissionContainer} ${styles.teamNoSubmissionLabel}`}>
              <span
                className={styles.fileAwaitingApproval}
                data-automationid={`${name}-submission-awaiting-approval`}
              >
                {GetTranslation('alm.overview.team.reviewPending', true)}
              </span>

              {fileNotAccessibleHtml}
            </span>
            {getSeparatorDot()}
            <button
              className={`${styles.uploadButton} ${styles.link} ${styles.teamUploadButton}`}
              data-automationid={`${name}-view-change-submission`}
              onClick={openSubmissionDialog}
            >
              {GetTranslation('alm.overview.team.viewChangeSubmission', true)}
            </button>
            {getTeamFileInput()}
            {getSubmissionDetailsDialog()}
          </>
        );
      case APPROVED:
        // APPROVED is only ever reached when reviewer approval was required, so the
        // colored suffix always shows alongside the plain "Evaluated" label.
        return renderEvaluatedRow(
          'submission-approved',
          <>
            {' '}
            <span className={styles.fileApproved}>
              {GetTranslation('alm.overview.team.submissionApprovedInline', true)}
            </span>
          </>,
          reviewOutcomeLabel
        );
      case COMPLETED:
        // No reviewer approval required — COMPLETED skips APPROVED/REJECTED entirely.
        return renderEvaluatedRow('submission-evaluated', null, reviewOutcomeLabel);
      case PENDING_SUBMISSION:
      default:
        return renderDefaultSubmissionSection(hasSession);
    }
  };

  const renderDefaultSubmissionSection = (hasSession: Boolean) => (
    <>
      <span
        className={`${styles.fileSubmissionContainer} ${styles.fileAwaitingApproval} ${styles.teamNoSubmissionLabel}`}
        data-automationid={`${name}-file-submission`}
      >
        {GetTranslation('alm.overview.team.noSubmissions', true)}
      </span>
      {getSeparatorDot()}
      {getUploadFileSection(hasSession)}
    </>
  );

  const showUpload = (hasSession: Boolean) => {
    if (hasSession) {
      return new Date(resource.dateStart) < new Date();
    }
    return true;
  };
  const enableUploadButton = () => {
    if (!loResource.timeSlot) {
      return true;
    }
    const currentTime = new Date();
    return (
      currentTime >= new Date(loResource.timeSlot?.startTime) &&
      currentTime <= new Date(loResource.timeSlot?.endTime)
    );
  };

  const getUploadFileSection = (hasSession: Boolean) => {
    const isUploadEnabled = enableUploadButton();
    return (
      showUpload(hasSession) && (
        <span>
          <button
            onClick={startFileUpload}
            className={`${styles.uploadButton} ${styles.link} ${styles.teamUploadButton} ${!isUploadEnabled ? styles.clickDisabled : ''}`}
            data-automationid={`${name}-upload-button`}
            disabled={!isUploadEnabled as boolean}
          >
            {GetTranslation('alm.module.upload', true)}
          </button>
          <input
            type="file"
            id={inputElementId}
            className={styles.uploadFileSubmission}
            onChange={(event: any) => fileSelected(event)}
            onClick={(event: any) => stopClickPropagation(event)}
            ref={inputRef}
            data-automationid={`${name}-upload-file-input`}
          />
        </span>
      )
    );
  };

  const stopClickPropagation = (event: any) => {
    event?.stopPropagation();
  };

  const isLastPlayedModule =
    enrollment &&
    (loResource.id === lastPlayingLoResourceId ||
      loResource?.id.split('_')[2] === lastPlayingLoResourceId?.split('_')[2]) &&
    ((!isPartOfParentLO && enrollment.state !== COMPLETED) ||
      (isPartOfParentLO && !isRootLoCompleted));

  function calculateAttemptsLeft() {
    if (infiniteAttempts) {
      return 0;
    }
    const attemptEndCriteria = multipleAttempt?.attemptEndCriteria;
    const maxAttempts = maxAttemptCount || 0;
    const attemptsFinished = learnerAttemptInfo?.attemptsFinishedCount || 0;
    const currentAttemptNum = learnerAttemptInfo?.currentAttemptNumber || 0;
    const attemptsUsed =
      attemptEndCriteria === COMPLETION ? attemptsFinished : currentAttemptNum || attemptsFinished;
    const remainingCount = maxAttempts - attemptsUsed;

    if (remainingCount >= 0) {
      return remainingCount;
    }
    if (attemptEndCriteria === PLAYER_CLOSE && currentAttemptNum) {
      return 1;
    }
    if (
      learnerAttemptInfo &&
      !learnerAttemptInfo.currentAttemptStartTime &&
      !learnerAttemptInfo.currentAttemptEndTime
    ) {
      isResetRequired = false;
      return 1;
    }
    return 0;
  }

  const attemptsLeft = calculateAttemptsLeft();

  const moduleStopOnSuccessfulComplete = () => {
    if (stopAttemptOnCompletion && loResourceGrade?.hasPassed) {
      return true;
    }
    return false;
  };

  const resourceClickHandler = async (event: any, isAutoPlay = false) => {
    const isCourse = !(isPartOfLP || isPartOfCertification);
    const isNotEnrolled = isCourse ? !isEnrolled : !isParentFlexLP && !isRootLOEnrolled;

    if (!isPrimeUserLoggedIn) {
      if (isModulePreviewAble) {
        const isInstanceRoute = /\/(?:instance|trainingInstanceId)\//.test(
          window.location.pathname
        );
        getALMObject().navigateToModulePage(
          training.id,
          loResource.id,
          isInstanceRoute ? trainingInstance.id : undefined,
          isPartOfLP || isPartOfCertification ? childLpId : undefined
        );
      } else {
        navigateToLoggedInLO();
      }
      return;
    }

    if (isNotEnrolled) {
      if (isRootLoPreviewEnabled && !isModulePreviewAble) {
        almAlert(
          true,
          GetTranslation('alm.overview.error.module.no.preview', true),
          AlertType.error
        );
        return;
      }

      // if training is not enrolled and module is locked, it means subLOs order is enforced
      // for deep links (isAutoPlay), bypass the lock check so enrollment still happens;
      // when locked, skipPlayerLaunch=true is passed so the player won't open after enrollment
      if (!isModuleLocked || isAutoPlay) {
        if (trainingInstance.state === RETIRED) {
          return;
        }
        if (!training.hasPreview) {
          enrollOnModuleClick(isAutoPlay, isModuleLocked && isAutoPlay);
          return;
        }
      }
    }
    const isLockedBetweenAttempts =
      loResource.multipleAttemptEnabled &&
      loResource.learnerAttemptInfo &&
      moduleLockedBetweenAttempt();

    const canLaunch =
      (allowLaunch && !isLockedBetweenAttempts) ||
      (loResourceGrade.completed &&
        (multipleAttempt?.attemptEndCriteria !== COMPLETION || !isLockedBetweenAttempts));
    if (canLaunch) {
      itemClickHandler(event, false, isAutoPlay);
    } else {
      almAlert(true, GetTranslation('alm.mqa.module.locked.message'), AlertType.error);
    }
  };

  // One-click enrolment: if moduleId is in the URL and matches this module, auto-trigger resourceClickHandler
  useEffect(() => {
    if (autoPlayTriggered.current) {
      return;
    }
    if (trainingInstance.state === RETIRED) {
      return;
    }
    const hash = window.location.hash || '';
    const moduleIdMatch = hash.match(/[?&]moduleId=([^&]*)/) || hash.match(/\/module\/([^/?&]*)/);
    if (!moduleIdMatch) {
      return;
    }
    const urlModuleId = moduleIdMatch[1].includes('_') ? moduleIdMatch[1] : `${moduleIdMatch[1]}_0`;
    if (!loResource.id.endsWith(urlModuleId)) {
      return;
    }
    autoPlayTriggered.current = true;
    resourceClickHandler(new Event('autoplay'), true);
  }, [loResource.id]);

  // After deep link enrollment for a locked module, show the same dialog as enrolled+locked click
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isEnrolled && isModuleLocked && autoPlayTriggered.current) {
      setShowDialog(true);
      timer = setTimeout(() => setShowDialog(false), 3000);
    }
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnrolled]); // intentionally fires only on enrollment change, not on every isModuleLocked change

  // Fallback cleanup on unmount: covers error cases (prereq/locked/ordered) where
  // notifyParentToCleanModuleParams was never called, so back navigation doesn't re-trigger autoplay.
  // [] ensures this only runs on unmount, not on re-renders.
  useEffect(() => {
    return () => {
      if (autoPlayTriggered.current) {
        notifyParentToCleanModuleParams();
      }
    };
  }, []);

  function moduleLockedBetweenAttempt() {
    // Starting an attempt also updates lastAttemptEndTime; it is not completion evidence.
    const isCompletionAttemptInProgress =
      multipleAttempt?.attemptEndCriteria === COMPLETION &&
      (learnerAttemptInfo?.currentAttemptNumber || 0) >
        (learnerAttemptInfo?.attemptsFinishedCount || 0) &&
      !learnerAttemptInfo?.currentAttemptEndTime;

    if (!timeBetweenAttempts || isCompletionAttemptInProgress) {
      return false;
    }
    const lastAttemptEndTime =
      new Date(
        loResource.learnerAttemptInfo?.currentAttemptEndTime ||
          loResource.learnerAttemptInfo?.lastAttemptEndTime ||
          0
      ).getTime() || 0;

    const attemptStartTime = lastAttemptEndTime + timeBetweenAttempts * 60 * 1000;

    const now = new Date().getTime();

    return now < attemptStartTime;
  }

  const reattemptHandler = (event: any) => {
    event.stopPropagation();
    if (moduleLockedBetweenAttempt()) {
      almAlert(true, GetTranslation('alm.mqa.module.locked.message'), AlertType.error);
    } else {
      itemClickHandler(event, true);
    }
  };

  const getSeparatorDot = () => {
    return <span className={styles.metadata_separator} />;
  };

  const getRefreshIcon = () => {
    return (
      <span className={styles.completedRefresh} data-automationid={`${name}-mqa-refresh-icon`}>
        <Refresh />
      </span>
    );
  };

  const getAttemptText = () => {
    return (
      <span className={styles.attemptsDuration} data-automationid={`${name}-mqa-attempt`}>
        {GetTranslation('alm.mqa.attempt', true)}
      </span>
    );
  };

  const getAttemptDuration = () => {
    if (attemptDuration === 0) {
      return;
    }
    return (
      <>
        {getSeparatorDot()}
        <span
          className={styles.attemptsDuration}
          data-automationid={`${name}-mqa-attempt-duration`}
        >
          {isMobileScreen ? `| ` : ``}
          {GetTranslationReplaced('alm.mqa.attemptDuration', attemptDuration.toString(), true)}
        </span>
      </>
    );
  };

  const getAttemptInfo = () => {
    return (
      <>
        {getSeparatorDot()}
        <span className={styles.attemptDescriptionContainer}>
          {getAttemptText()}
          <span
            className={styles.initialAttempts}
            data-automationid={`${name}-mqa-maxAttemptCount`}
          >
            {maxAttemptCount}
          </span>
          {getAttemptDuration()}
        </span>
      </>
    );
  };

  const displayNoLimitAttempt = () => {
    return (
      <>
        {getSeparatorDot()}
        <span className={styles.attemptDescriptionContainer}>
          {getAttemptText()}
          <span
            className={styles.initialAttempts}
            data-automationid={`${name}-mqa-infiniteAttempt`}
          >
            {GetTranslation('alm.mqa.infiniteAttempt')}
          </span>
          {getAttemptDuration()}
        </span>
      </>
    );
  };

  const attemptDescription = () => {
    if (
      !loResource.multipleAttemptEnabled ||
      !resource.hasQuiz ||
      hasContentDrivenAttemptTracking
    ) {
      return;
    }

    if (!loResourceGrade.dateStarted) {
      return infiniteAttempts ? displayNoLimitAttempt() : getAttemptInfo();
    }
    if (gradeHasPassed() && stopAttemptOnCompletion) {
      return (
        <>
          {getSeparatorDot()}
          <span className={styles.attemptDescriptionContainer}>
            {getRefreshIcon()}
            <span
              className={styles.initialAttempts}
              data-automationid={`${name}-mqa-moduleCompleted`}
            >
              {GetTranslation('alm.mqa.moduleCompletes', true)}
            </span>
            {getAttemptDuration()}
          </span>
        </>
      );
    }
    if (infiniteAttempts) {
      return loResource.learnerAttemptInfo ? (
        <>
          {getSeparatorDot()}
          <span className={styles.attemptDescriptionContainer}>
            {showReattemptButton()}
            {getAttemptDuration()}
          </span>
        </>
      ) : (
        displayNoLimitAttempt()
      );
    } else if (loResource.learnerAttemptInfo) {
      return (
        <>
          {getSeparatorDot()}
          <span className={styles.attemptDescriptionContainer}>
            {attemptsLeft <= 0 ? (
              <>
                {getRefreshIcon()}
                <span className={styles.noAttemptLeft}>
                  {GetTranslation('alm.mqa.noAttemptLeft', true)}
                </span>
                {getAttemptDuration()}
              </>
            ) : (
              <span className={styles.attemptDescriptionContainer}>
                <button
                  onClick={reattemptHandler}
                  className={
                    moduleLockedBetweenAttempt()
                      ? styles.reattemptButtonDisabled
                      : styles.reattemptButton
                  }
                  disabled={attemptsLeft === 0}
                  tabIndex={0}
                >
                  <span className={styles.refresh}>
                    <Refresh />
                  </span>
                  <span className={styles.reattempt}>
                    {GetTranslation('alm.mqa.reattempt', true)}
                  </span>
                </button>
                <span className={styles.attemptsLeft}>
                  {GetTranslationReplaced(
                    'alm.mqa.attemptsLeft',
                    attemptsLeft > 0 ? attemptsLeft.toString() : '1',
                    true
                  )}
                </span>
                {getAttemptDuration()}
              </span>
            )}
          </span>
        </>
      );
    }
    return getAttemptInfo();
  };

  const accessLimitStartTime = loResource.timeSlot?.startTime;
  const accessLimitEndTime = loResource.timeSlot?.endTime;

  const accessLimitInfo = useMemo(() => {
    const timeRange = formatTimeRangeWithTimezone(
      accessLimitStartTime,
      accessLimitEndTime,
      user,
      locale,
      user?.account
    );

    const replacements = {
      startDate: GetFormattedDate(accessLimitStartTime, locale),
      startTime: timeRange.timeRange.split(' - ')[0],
      endDate: GetFormattedDate(accessLimitEndTime, locale),
      endTime: timeRange.timeRange.split(' - ')[1],
      timezone: timeRange.timezoneDisplay,
    };

    return {
      plainText: GetTranslationsReplaced('alm.text.accessLimitInfo', replacements, true),
      formattedHtml: GetTranslationsReplaced(
        'alm.text.accessLimitInfoFormatted',
        replacements,
        true
      ),
    };
  }, [accessLimitStartTime, accessLimitEndTime, user, locale]);

  const getModuleAccessTimeSection = () => {
    return (
      <div
        id={`${ACCESS_LIMIT_ID_PREFIX}-${loResource.id}`}
        className={styles.accessLimitContainer}
        aria-label={accessLimitInfo.plainText}
      >
        <div className={styles.accessLimitInfoIcon} aria-hidden="true">
          <Info />
        </div>
        <div
          className={styles.accessLimitInfoText}
          aria-hidden="true"
          dangerouslySetInnerHTML={{
            __html: accessLimitInfo.formattedHtml,
          }}
        ></div>
      </div>
    );
  };

  const showLtiBanner =
    (hasModulePopupOpened && !loResourceGrade.hasPassed) ||
    (resource.contentType === CONTENT_TYPES.LTI &&
      !!loResourceGrade.dateStarted &&
      !loResourceGrade.hasPassed);
  return (
    <>
      <div
        className={`${styles.container} ${
          loResourceMandatory() ? styles.mandatoryModuleContainer : ``
        }`}
        data-automationid={`${name}-module-container`}
      >
        <div
          className={`${styles.headerContainer} ${isModuleNotClickable ? '' : styles.cursor} ${
            isModuleActionInert ? styles.moduleActionInert : ''
          }`}
          tabIndex={0}
          data-test={loResource.id}
          // Handlers stay attached; for an inert (completed+passed classroom/VC)
          // module resourceClickHandler is already a no-op, so aria-disabled is
          // used purely as the "unavailable" announcement (WCAG 4.1.2, 104856)
          // without leaving a focusable control that has no handler at all.
          onClick={resourceClickHandler}
          onKeyDown={keyDownHandler}
          role="button"
          aria-disabled={isModuleActionInert || undefined}
          data-automationid={`${name}-module-header`}
          aria-describedby={
            loResource.timeSlot ? `${ACCESS_LIMIT_ID_PREFIX}-${loResource.id}` : undefined
          }
        >
          <div className={isMobileScreen ? styles.moduleIconContainer : ''}>
            <div
              className={styles.icon}
              data-automationid={`${name}-module-icon`}
              title={moduleIconTitle}
            >
              {loResourceMandatory() ? (
                <span className={styles.mandatoryModule}>
                  <Asterisk />
                </span>
              ) : (
                ''
              )}
              {moduleIcon}
              {isModuleCompletedAndPassed() && isParentEnrollmentValid ? (
                <span
                  className={styles.modulePassed}
                  role="img"
                  aria-label={GetTranslation('alm.mqa.moduleCompletes', true)}
                >
                  <CheckmarkCircle aria-hidden="true" />
                </span>
              ) : isModuleLocked ? (
                <span className={styles.moduleLocked}>
                  <LockClosed aria-hidden="true" />
                </span>
              ) : (
                ''
              )}
            </div>
          </div>
          <div className={styles.headerWrapper}>
            <div className={styles.titleContainer}>
              <div className={styles.titleLeft}>
                <span
                  className={`${styles.title} ${
                    !isPrimeUserLoggedIn && isModulePreviewAble ? styles.link : ''
                  }`}
                  data-automationid={`${name}-module-title`}
                  title={name}
                >
                  <span aria-label={moduleTypeAriaLabel}></span>
                  <span className={styles.titleText}>
                    {name} {showPreWorkLabel ? GetTranslation('alm.module.prework', true) : ''}
                  </span>
                  {launchMode === 'POPUP' && (
                    <span
                      className={styles.popupIcon}
                      role="img"
                      aria-label={opensInNewWindowLabel}
                      title={opensInNewWindowLabel}
                      data-automationid={`${name}-opens-in-popup`}
                    >
                      <LinkOut aria-hidden="true" />
                    </span>
                  )}
                </span>

                {isModulePreviewAble && (
                  <span
                    className={`${styles.previewable} ${styles.link}`}
                    data-automationid={`${name}-preview`}
                  >
                    {formatMessage({
                      id: 'alm.module.session.preview',
                      defaultMessage: 'Preview',
                    })}
                    <Visibility aria-hidden="true" />
                  </span>
                )}
              </div>
              {showModuleWeightage && (
                <span
                  className={`${styles.weightageBadge} ${hasModuleWeight ? styles.weightageBadgeWeighted : styles.weightageBadgeNeutral}`}
                  data-automationid={`${name}-weightage`}
                >
                  {getWeightageLabel()}
                </span>
              )}
            </div>
            <div
              className={`${styles.resourceAndDuration} ${
                isTeamActivity ? styles.teamActivityMetaRow : ''
              }`}
            >
              <div className={styles.resourceAndDurationContent}>
                <span
                  className={`${styles.resourceType} ${
                    isTeamActivity ? styles.teamResourceType : ''
                  }`}
                  data-automationid={`${name}-resource-type`}
                >
                  <span className={styles.moduleFormat} title={displayFormatLabel}>
                    {displayFormatLabel}
                  </span>
                  {resource.contentType === CONTENT_TYPES.AI_COACH &&
                    (previewAnalysisLaunchUrl || loResource.analysisDownloadUrl) &&
                    enrollment && (
                      <>
                        {getSeparatorDot()}
                        <ALMSessionAnalysisLink
                          analysisLaunchUrl={previewAnalysisLaunchUrl}
                          analysisDownloadUrl={loResource.analysisDownloadUrl}
                          heading={name}
                          className={styles.sessionAnalysisLink}
                        />
                      </>
                    )}
                  {canViewEvaluationPlan && (
                    <>
                      <button
                        className={styles.evaluationPlanLink}
                        data-automationid={`${name}-evaluation-plan`}
                        onClick={handleEvaluationPlan}
                      >
                        {GetTranslation('alm.module.evaluationPlan', true)}
                      </button>
                      {getEvaluationPlanDialog()}
                    </>
                  )}
                  {isParentEnrollmentValid && (
                    <>
                      {!isUploading && showFileSubmission() && !hideTeamSubmission && (
                        <>
                          {getSeparatorDot()}
                          <div className={styles.fileSubmissionParent}>
                            {getFileUploadSection(isClassroomOrVC, displaySubmissionState)}
                          </div>
                        </>
                      )}
                      {attemptDescription()}
                    </>
                  )}
                  {canPlay && isRootLOEnrolled && (
                    <span
                      className={styles.checklistStatus}
                      data-automationid={`${name}-checklist-status`}
                    >
                      {showChecklistStatus()}
                    </span>
                  )}
                </span>
                {showChecklistFailInfo() && (
                  <span
                    className={styles.checklistFailInfo}
                    data-automationid={`${name}-checklist-fail-info`}
                  >
                    {GetTranslation('alm.overview.checklistFailInfo', true)}
                  </span>
                )}
                {loResource.multipleAttemptEnabled && multipleAttempt?.moduleScoring && (
                  <span className={styles.moduleScoring}>
                    {getSeparatorDot()}
                    {multipleAttempt.moduleScoring === MODULE_SCORING_TYPES.HIGHEST
                      ? GetTranslation('alm.overview.moduleScoring.highest', true)
                      : GetTranslation('alm.overview.moduleScoring.latest', true)}
                  </span>
                )}
              </div>
              <div className={styles.weightageAndDurationContainer}>
                {isLastPlayedModule ? (
                  <span className={styles.lastVisitedMssg}>
                    {formatMessage({ id: 'alm.module.lastVisited' })}
                  </span>
                ) : (
                  ''
                )}
                <div className={styles.weightageAndDuration}>
                  {isLastPlayedModule && durationText !== '' && getSeparatorDot()}
                  <span
                    className={styles.durationUnderWeight}
                    data-automationid={`${name}-duration`}
                  >
                    {durationText}
                  </span>
                  {showCreditDuration && !(isClassroomOrVC && hasSessionDetails) && (
                    <>
                      {getSeparatorDot()}
                      <span
                        className={styles.durationUnderWeight}
                        data-automationid={`${name}-creditDuration`}
                      >
                        {GetTranslationsReplaced(
                          'alm.overview.session.creditDuration.compactValue',
                          { value: loResource.creditDuration! },
                          true
                        )}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            {isUploading && (
              <div className={styles.progressArea}>
                <ProgressBar
                  label={formatMessage({
                    id: 'alm.uploading.label',
                    defaultMessage: 'Uploading...',
                  })}
                  value={fileUploadProgress}
                />
                <button
                  className={styles.primeStatusSvg}
                  title={formatMessage({
                    id: 'alm.removeUpload.label',
                    defaultMessage: 'Remove upload',
                  })}
                  onClick={cancelClickHandler}
                >
                  {<SOCIAL_CANCEL_SVG />}
                </button>
              </div>
            )}
            {showLtiBanner ? (
              <div className={styles.ltiBanner}>
                <div className={styles.header}>
                  {GetTranslation('lti.grades.banner.header')}
                  <NOTICE_ICON />
                </div>
                <p>{GetTranslation('lti.grades.banner.description')}</p>
              </div>
            ) : null}
          </div>
        </div>
        {loResource.timeSlot && getModuleAccessTimeSection()}
        <div
          className={`${descriptionTextHTML || sessionsTemplate || shouldShowReviewerBlock ? styles.wrapperContainer : ''}`}
          data-automationid={`${name}-details-container`}
        >
          {descriptionTextHTML}
          {sessionsTemplate}

          {loResource?.showChecklistComment ||
          (loResource?.showReviewerNameToLearner && reviewerName) ? (
            <div data-automationid={`${name}-reviewer-remarks`}>
              <div className={styles.reviewerRemarksByContainer}>
                {loResource?.showChecklistComment && (
                  <span className={styles.reviewerRemarksContainer}>
                    {GetTranslation('alm.module.reviewerRemarks')}
                  </span>
                )}
                {loResource?.showChecklistComment &&
                loResource?.showReviewerNameToLearner &&
                reviewerName
                  ? ' '
                  : null}
                {loResource?.showReviewerNameToLearner &&
                  reviewerName &&
                  (loResource?.showChecklistComment ? (
                    <span className={styles.reviewerRemarksBy}>
                      {GetTranslationsReplaced('alm.module.reviewerRemarks.by', {
                        name: reviewerName,
                        date: GetFormattedDate(loResource?.submissionDate as string, locale),
                      })}
                    </span>
                  ) : (
                    <span className={`${styles.reviewerRemarksBy} ${styles.reviewerOnlyBold}`}>
                      {GetTranslationsReplaced('alm.module.reviewerRemarks.by.only', {
                        name: reviewerName,
                        date: GetFormattedDate(loResource?.submissionDate as string, locale),
                      })}
                    </span>
                  ))}
              </div>
              {loResource?.showChecklistComment && loResource?.checklistComment && (
                <div className={styles.reviewerCommentContainer}>{loResource.checklistComment}</div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
};

const getDescriptionTemplate = (
  styles: {
    readonly [key: string]: string;
  },
  description: string,
  overview: string,
  isClassroomOrVC: boolean,
  isElearning: boolean,
  hasSessionDetails: boolean,
  formatMessage: Function,
  moduleName: string
) => {
  if (isElearning) {
    return '';
  }
  if (isClassroomOrVC && !hasSessionDetails) {
    return (
      <div className={`${styles.noSessionDetails} ${styles.moduleDescription}`}>
        {<ERROR_ICON_SVG />}
        {formatMessage({
          id: 'alm.module.session.detail',
          defaultMessage: 'No session details have been updated',
        })}
      </div>
    );
  }

  return description ? (
    <div
      className={styles.moduleDescription}
      title={description}
      data-automationid={`${moduleName}-description`}
    >
      {description}
    </div>
  ) : (
    overview && <div className={styles.moduleDescription}>{description || overview}</div>
  );
};

const getSessionsTemplate = (
  styles: {
    readonly [key: string]: string;
  },
  resource: PrimeResource,
  loResource: PrimeLearningObjectResource,
  isClassroomOrVC: boolean,
  hasSessionDetails: boolean,
  getDurationText: Function,
  isVC: boolean = false,
  isEnrolled: boolean,
  formatMessage: Function,
  locale: string,
  showSessionTranscript: Function,
  isPartOfParentLO: boolean,
  isParentLOEnrolled: boolean,
  isParentFlexLP: boolean,
  moduleName: string,
  enrollment: PrimeLearningObjectInstanceEnrollment,
  isEnforcedPrerequisiteIncomplete: boolean,
  isModuleLocked: boolean,
  almConfirmationAlert: Function,
  sessionRecordingInfo: PrimeLearningObjectResource['sessionRecordingInfo'],
  user?: any
) => {
  if (!isClassroomOrVC || (isClassroomOrVC && !hasSessionDetails)) {
    return '';
  }
  const instructorNames: string[] = resource.instructorNames || [];

  const getSessionMetaDataIcon = (iconSvg: JSX.Element, automationid: string) => {
    return (
      <div className={styles.spectrumIcon} data-automationid={automationid}>
        {iconSvg}
      </div>
    );
  };

  const showVcLink = (resource: PrimeResource) => {
    if ((isPartOfParentLO && !isParentLOEnrolled) || (!isPartOfParentLO && isModuleLocked)) {
      return false;
    }

    return enrollment ? true : false;
  };

  const canStartVcModule = () => {
    const start = new Date(resource.dateStart!);
    const now = new Date();
    const diff = (start as never) - (now as never);
    if (diff > FIFTEEN_MINUTES) {
      return false;
    }
    return true;
  };

  const handleVcUrlClick = () => {
    const isSessionPassed = new Date() > new Date(resource.completionDeadline);
    if (isConnectorTypeModule && isSessionPassed) {
      almConfirmationAlert(
        formatMessage({ id: 'text.information', defaultMessage: 'Information' }),
        GetTranslation('alm.vc.url.sessionCompleted', true),
        formatMessage({
          id: 'alm.community.ok.label',
          defaultMessage: 'Ok',
        })
      );
      return;
    }

    if (!resource.location) {
      return;
    }

    window.open(resource.location, '_blank', 'noreferrer');
  };

  const vcConnectorId = resolveVcConnectorId(loResource.vcConnectorId, resource.location);
  const isAlmVc = !!(vcConnectorId && isALMVC(vcConnectorId));

  const metadataClass = `${styles.metadata} ${styles.metadataLineSeparator}`;

  const timeInfo = getTimeInfo(resource, formatMessage, locale, user);
  const showSeatLimit = resource.seatLimit >= 0;
  // Line 3 of the location block: "country > state > city" when structured location is
  // on, else the legacy city string. Null when there is nothing to show (row hidden).
  const geographyLine = formatStructuredGeography(
    resource.room,
    isStructuredLocationEnabled(user?.account)
  );
  const showCreditDuration = shouldShowCreditDuration(user?.account, loResource);
  const isConnectorTypeModule = loResource.vcHostingSystem === CONNECTOR;
  const linkDisabled = isConnectorTypeModule && !canStartVcModule();
  return (
    <div className={styles.metaDataContainer}>
      <div className={metadataClass} data-automationid={`${moduleName}-date`}>
        {getSessionMetaDataIcon(<CALENDAR_SVG />, `${moduleName}-dateAndTime-icon`)}
        <div className={styles.details}>
          <span className={styles.detailsHeader} data-automationid={`${moduleName}-date-header`}>
            {GetTranslation('alm.overview.session.date.header')}
          </span>
          <span className={styles.sessionDate} data-automationid={`${moduleName}-dateAndTime`}>
            <span>{timeInfo.dateText}</span>
            <span>{timeInfo.timeText}</span>
            {timeInfo.timezoneText && (
              <span className={styles.timezoneText} title={timeInfo.timezoneText}>
                {timeInfo.timezoneText}
              </span>
            )}
          </span>
        </div>
      </div>
      <div className={metadataClass} data-automationid={`${moduleName}-duration`}>
        {getSessionMetaDataIcon(<CLOCK_SVG />, `${moduleName}-duration-icon`)}
        <div className={styles.details}>
          <span
            className={styles.detailsHeader}
            data-automationid={`${moduleName}-duration-header`}
          >
            {GetTranslation('alm.overview.total.duration')}
          </span>
          <span data-automationid={`${moduleName}-duration`}>{getDurationText()}</span>
        </div>
      </div>
      {showCreditDuration && (
        <div className={metadataClass} data-automationid={`${moduleName}-creditDuration`}>
          {getSessionMetaDataIcon(CREDIT_DURATION_SVG(), `${moduleName}-creditDuration-icon`)}
          <div className={styles.details}>
            <span
              className={styles.detailsHeader}
              data-automationid={`${moduleName}-creditDuration-header`}
            >
              {GetTranslation('alm.overview.session.creditDuration.header', true)}
            </span>
            <span data-automationid={`${moduleName}-creditDuration`}>
              {loResource.creditDuration}
            </span>
          </div>
        </div>
      )}
      {showSeatLimit && (
        <div className={metadataClass} data-automationid={`${moduleName}-seat-limit`}>
          {getSessionMetaDataIcon(<SEATS_SVG />, `${moduleName}-seatLimit-icon`)}
          <div className={styles.details}>
            <span
              className={styles.detailsHeader}
              data-automationid={`${moduleName}-seatLimit-header`}
            >
              {GetTranslation('alm.overview.session.seat.limit.header')}
            </span>
            <span data-automationid={`${moduleName}-seatLimit`}>{resource.seatLimit}</span>
          </div>
        </div>
      )}
      {!showSeatLimit && isClassroomOrVC && (
        <div className={metadataClass} data-automationid={`${moduleName}-seat-limit`}>
          {getSessionMetaDataIcon(<SEATS_SVG />, `${moduleName}-seatLimit-icon`)}
          <div className={styles.details}>
            <span
              className={styles.detailsHeader}
              data-automationid={`${moduleName}-seatLimit-header`}
            >
              {GetTranslation('alm.overview.session.seat.limit.header')}
            </span>
            <span data-automationid={`${moduleName}-seatLimit`}>
              {GetTranslation('alm.overview.no.seat.limit', true)}
            </span>
          </div>
        </div>
      )}
      <div className={metadataClass} data-automationid={`${moduleName}-instructor`}>
        {getSessionMetaDataIcon(<INSTRUCTOR_SVG />, `${moduleName}-instructor-icon`)}
        <div className={styles.details}>
          <span
            className={styles.detailsHeader}
            data-automationid={`${moduleName}-instructor-header`}
          >
            {GetTranslation('alm.overview.session.instructor.header')}
          </span>
          <span className={styles.instructorNames} data-automationid={`${moduleName}-instructor`}>
            {instructorNames.length
              ? instructorNames.map((name, index) => (
                  <span key={`${name}-${index}`} className={styles.instructorNameRow}>
                    <span className={styles.instructorName} title={name}>
                      {name}
                    </span>
                    {index < instructorNames.length - 1 && <span>,</span>}
                  </span>
                ))
              : formatMessage({ id: 'alm.notAvailable' }, { defaultMessage: 'Not Available' })}
          </span>
        </div>
      </div>
      {isVC && (isEnrolled || isParentFlexLP) && (
        <>
          {sessionRecordingInfo?.length > 0 && (
            <>
              <div className={metadataClass} data-automationid={`${moduleName}-recordings`}>
                {getSessionMetaDataIcon(<MOVIE_CAMERA_SVG />, `${moduleName}-recordings-icon`)}
                <div className={styles.details}>
                  <span
                    className={styles.detailsHeader}
                    data-automationid={`${moduleName}-recordings-header`}
                  >
                    {GetTranslation('alm.overview.vc.sessionRecordingInfo')}
                  </span>
                  {sessionRecordingInfo.map(sessionRecordingInfo => {
                    const resolvedUrl =
                      isAlmVc && sessionRecordingInfo.url
                        ? buildRecordingLaunchUrl(
                            sessionRecordingInfo.url,
                            vcConnectorId!,
                            getALMConfig().almBaseURL
                          )
                        : sessionRecordingInfo.url;
                    return (
                      <React.Fragment key={sessionRecordingInfo.name}>
                        <span>
                          <a
                            className={styles.link}
                            href={resolvedUrl}
                            target="_blank"
                            rel="noreferrer"
                            data-automationid={`${moduleName}-recording-link`}
                          >
                            {sessionRecordingInfo.name}
                          </a>
                        </span>

                        {sessionRecordingInfo.passcode && (
                          <span
                            className={styles.sessionPasscode}
                            data-automationid={`${moduleName}-recording-passcode`}
                          >
                            {formatMessage({
                              id: 'alm.overview.vc.sessionRecordingPasscode',
                              defaultMessage: 'Passcode',
                            })}
                            : {sessionRecordingInfo.passcode}
                          </span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
              {showSessionTranscript() && (
                <div className={metadataClass} data-automationid={`${moduleName}-transcript`}>
                  {getSessionMetaDataIcon(<TRANSCRIPT_SVG />, `${moduleName}-transcript-icon`)}
                  <div className={styles.details}>
                    <span
                      className={styles.detailsHeader}
                      data-automationid={`${moduleName}-transcript-header`}
                    >
                      {GetTranslation('alm.overview.session.transcript.header')}
                    </span>
                    {sessionRecordingInfo.map(
                      sessionRecordingInfo =>
                        sessionRecordingInfo.transcriptUrl && (
                          <span key={sessionRecordingInfo.name}>
                            {/* Transcript files are pre-signed download URLs served directly
                                from storage — they do not need the /ctr/app/launchrecording proxy */}
                            <a
                              className={styles.link}
                              href={sessionRecordingInfo.transcriptUrl}
                              download
                              target={
                                getALMConfig().handleLinkedInContentExternally ? '' : '_blank'
                              }
                              rel="noreferrer"
                              data-automationid={`${moduleName}-transcript-link`}
                            >
                              {GetTranslationReplaced(
                                `alm.overview.vc.sessionRecordingInfoTranscriptsName`,
                                `${sessionRecordingInfo.name}`
                              )}
                              {/* {sessionRecordingInfo.name}_transcript */}
                            </a>
                          </span>
                        )
                    )}
                  </div>
                </div>
              )}
            </>
          )}
          {showVcLink(resource) && (
            <div className={styles.metadata} data-automationid={`${moduleName}-vc-link-container`}>
              {getSessionMetaDataIcon(<LINK_SVG />, `${moduleName}-url-icon`)}
              <div className={styles.details}>
                <span
                  className={styles.detailsHeader}
                  data-automationid={`${moduleName}-url-header`}
                >
                  {GetTranslation('alm.overview.session.vc.link.header', true)}
                </span>
                {isEnforcedPrerequisiteIncomplete ? (
                  GetTranslation('alm.overview.vc.prereq.url.disabled', true)
                ) : (
                  <button
                    className={`${styles.vcUrlButton} ${linkDisabled ? styles.linkDisabled : styles.link}`}
                    onClick={handleVcUrlClick}
                    data-automationid={`${moduleName}-url`}
                  >
                    {linkDisabled
                      ? GetTranslation('alm.adobeConnect.url.disabled', true)
                      : GetTranslation('alm.overview.vc.url', true)}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {resource.room && (
        <div className={styles.metadata} data-automationid={`${moduleName}-room-details`}>
          {getSessionMetaDataIcon(<VENUE_SVG />, `${moduleName}-location-icon`)}
          <div className={styles.details}>
            <span
              className={styles.detailsHeader}
              data-automationid={`${moduleName}-location-header`}
            >
              {GetTranslation('alm.overview.session.location.header')}
            </span>
            <span className={styles.roomName} data-automationid={`${moduleName}-roomName`}>
              {resource.room.roomName}
            </span>
            <span
              className={styles.roomInfo}
              title={resource.room.roomInfo}
              data-automationid={`${moduleName}-roomInfo`}
            >
              {resource.room.roomInfo}
            </span>
            {geographyLine && (
              <span className={styles.city} data-automationid={`${moduleName}-city`}>
                {geographyLine}
              </span>
            )}
            {resource.room.url && (
              <span className={styles.roomUrl}>
                <a
                  className={styles.link}
                  href={resource.room.url}
                  target="_blank"
                  data-automationid={`${moduleName}-roomUrl`}
                >
                  {formatMessage({
                    id: 'alm.overview.locationDetails',
                    defaultMessage: 'Location Details',
                  })}
                </a>
              </span>
            )}
          </div>
        </div>
      )}
      {!resource.room && (
        <div className={styles.metadata} data-automationid={`${moduleName}-room-details`}>
          {getSessionMetaDataIcon(<VENUE_SVG />, `${moduleName}-location-icon`)}
          <div className={styles.details}>
            <span
              className={styles.detailsHeader}
              data-automationid={`${moduleName}-location-header`}
            >
              {GetTranslation('alm.overview.session.location.header')}
            </span>
            {isVC &&
              (resource.roomLocation
                ? resource.roomLocation
                : formatMessage({ id: 'alm.notAvailable' }, { defaultMessage: 'Not Available' }))}
            {!isVC &&
              (resource.location
                ? resource.location
                : formatMessage({ id: 'alm.notAvailable' }, { defaultMessage: 'Not Available' }))}
          </div>
        </div>
      )}
    </div>
  );
};

const getTimeInfo = (
  resource: PrimeResource,
  formatMessage: Function,
  locale: string,
  user?: any
): { dateText: string; timeText: string; timezoneText: string } => {
  const { dateStart, completionDeadline } = resource;

  // Use timezone-aware date comparison and formatting
  let dateText = '';

  // Check if start and end dates are on the same day in the user's timezone
  if (isSameDayInTimezone(dateStart, completionDeadline, user, locale, user?.account)) {
    dateText = formatDateWithTimezone(dateStart, user, locale, user?.account);
  } else {
    let startDate = formatDateWithTimezone(dateStart, user, locale, user?.account);
    let endDate = formatDateWithTimezone(completionDeadline, user, locale, user?.account);
    dateText = formatMessage({ id: 'alm.overview.vc.date' }, { 0: startDate, 1: endDate });
  }

  // Use the new timezone-aware time formatting
  const { timeRange, timezoneDisplay } = useMemo(() => {
    return formatTimeRangeWithTimezone(dateStart, completionDeadline, user, locale, user?.account);
  }, [dateStart, completionDeadline, user, locale]);

  return { dateText, timeText: timeRange, timezoneText: timezoneDisplay };
};

export default PrimeModuleItem;
