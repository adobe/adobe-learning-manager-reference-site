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
/* eslint-disable no-script-url */
/* eslint-disable jsx-a11y/anchor-is-valid */
import { useIntl } from 'react-intl';
import { PrimeLearningObject, PrimeLearningObjectInstance } from '../../../models/PrimeModels';
import {
  CERTIFICATION,
  COMPLETED,
  COURSE,
  LEARNING_PROGRAM,
  PERSONALIZED_PATH,
  PREVIEW,
  STARTED,
  TRAINING_CARD_ICON_SIZE_OVERVIEW_PAGE,
} from '../../../utils/constants';
import { calculateSecondsToTime } from '../../../utils/dateTime';
import { getALMObject, getTrimmedText, isAccAltCompletionEnabled } from '../../../utils/global';
import {
  getEnrolledInstancesCount,
  hasSingleActiveInstance,
  useCanShowRating,
  useCardIcon,
} from '../../../utils/hooks';
import styles from './PrimeTrainingItemContainerHeader.module.css';
import Visibility from '@spectrum-icons/workflow/Visibility';
import { debounce, splitStringIntoArray } from '../../../utils/catalog';
import {
  formatMap,
  GetTranslation,
  GetTranslationReplaced,
} from '../../../utils/translationService';
import CheckmarkCircle from '@spectrum-icons/workflow/CheckmarkCircle';
import LockClosed from '@spectrum-icons/workflow/LockClosed';

import { ALTERNATE_COMPLETION_ICON } from '../../../utils/icons/AlternateCompletionIcon';
import { ALMStarRating } from '../../ALMRatings';
import {
  arePrerequisitesEnforcedAndCompleted,
  storeActionInNonLoggedMode,
} from '../../../utils/overview';
import { useAlert } from '../../../common/Alert/useAlert';
import {
  checkIsLockedForDisplay,
  displayPendingRequirements,
  isTrainingCompleted,
  shouldShowOnlyExternalAuthor,
} from '../../../utils/lo-utils';
import { pushToBreadcrumbPath } from '../../../utils/breadcrumbUtils';
import { useUserContext } from '../../../contextProviders/userContextProvider';

const DESCRIPTION_LENGTH = 180;

const PrimeTrainingItemContainerHeader: React.FC<{
  name: string;
  description: string;
  overview: string;
  richTextOverview: string;
  training: PrimeLearningObject;
  trainingInstance: PrimeLearningObjectInstance;
  launchPlayerHandler: Function;
  isParentFlexLP?: boolean;
  flexLPTraining?: boolean;
  isRootLOEnrolled: boolean;
  isPartOfLP?: boolean;
  isPartOfCertification?: boolean;
  showMandatoryLabel?: boolean;
  isprerequisiteLO?: boolean;
  isPreviewEnabled?: boolean;
  isParentLOEnrolled?: boolean;
  parentLoName?: string;
  parentHasEnforcedPrerequisites: boolean;
  parentHasSubLoOrderEnforced: boolean;
  isPartOfFirstChildTraining?: boolean;
  isTrainingLocked: boolean;
  isOrderLocked?: boolean;
}> = props => {
  const {
    name,
    description,
    overview,
    training,
    trainingInstance,
    launchPlayerHandler,
    isParentFlexLP = false,
    flexLPTraining = false,
    isRootLOEnrolled = false,
    isPartOfLP = false,
    isPartOfCertification = false,
    showMandatoryLabel = false,
    isprerequisiteLO = false,
    isPreviewEnabled = false,
    isParentLOEnrolled = false,
    parentLoName,
    parentHasEnforcedPrerequisites,
    parentHasSubLoOrderEnforced,
    isPartOfFirstChildTraining = false,
    isTrainingLocked,
    isOrderLocked,
  } = props;
  const { formatMessage } = useIntl();
  const { user } = useUserContext();
  const [almAlert] = useAlert();
  const authorNames = training.authorNames?.length ? training.authorNames.join(', ') : '';

  const { listThumbnailBgStyle } = useCardIcon(training, TRAINING_CARD_ICON_SIZE_OVERVIEW_PAGE);
  const isDefaultTileIcon = listThumbnailBgStyle.background?.includes('default_card_icons');
  const trainingDescription = overview || description;
  let loType = training.loType;
  let loFormat = training.loFormat;
  // const isEnrolled = checkIsEnrolled(training.enrollment);
  const isPreviewable = isPreviewEnabled && training.hasPreview && !isParentLOEnrolled;
  const primaryEnrollment = training.enrollment;

  // checking if either parent has enforced prerequisites or the current training has enforced prerequisites
  const hasEnforcedPrerequisites =
    parentHasEnforcedPrerequisites ||
    (primaryEnrollment?.progressPercent === 0 &&
      !arePrerequisitesEnforcedAndCompleted(training, user?.account));

  const isPartOfParentLO = isPartOfLP || isPartOfCertification;

  const isLocked = checkIsLockedForDisplay(
    isTrainingLocked,
    training,
    trainingInstance,
    hasEnforcedPrerequisites,
    isPartOfLP,
    isPartOfCertification,
    isParentLOEnrolled,
    isprerequisiteLO,
    user?.account
  );

  const isLockedByParentOrder =
    (isOrderLocked ?? isTrainingLocked) && isPartOfParentLO && parentHasSubLoOrderEnforced;

  // If training is part of flex LP but locked due to subLO order enforced, then it should not be disabled
  // Navigation are prohibited for locked trainings
  const isTrainingDisabled = isLocked && !isParentFlexLP;

  const avgRating = training.rating?.averageRating;
  const ratingsCount = training.rating?.ratingsCount;
  const showRating = useCanShowRating(training) && avgRating !== 0;
  const enrolledWithNoInstance = primaryEnrollment && !primaryEnrollment.loInstance;

  const shouldConsiderPassStatus = user.account?.shouldPreReqConsiderPassStatus;

  const isGenuinelyLockedByOrder =
    isLockedByParentOrder &&
    !arePrerequisitesEnforcedAndCompleted(training, user?.account, shouldConsiderPassStatus);

  const handleDisabledLoClick = () => {
    if (training.loType !== COURSE) {
      return;
    }
    // showing alert box only for course ( same as old UI )
    displayPendingRequirements(
      hasEnforcedPrerequisites,
      parentHasEnforcedPrerequisites,
      parentHasSubLoOrderEnforced,
      isPartOfLP,
      isPartOfCertification,
      almAlert
    );
  };

  const onClickHandler = (event: any) => {
    if (isLocked && event.target.id !== 'complete-prerequisite') {
      handleDisabledLoClick();
      return;
    }

    //NOTE: Don't open player in case training name is clicked
    // For prerequisiteLOs never open the Launch Player.
    if (
      event.target?.id !== 'navigate-to-training' &&
      event.target?.id !== 'complete-prerequisite' &&
      !event.target?.classList?.contains(styles.card) &&
      !isprerequisiteLO
    ) {
      // Blocking player launch in case of flex lp
      if (loType !== COURSE || !isRootLOEnrolled || flexLPTraining) {
        return;
      }
      if (primaryEnrollment && launchPlayerHandler !== undefined) {
        launchPlayerHandler({ id: training.id, trainingInstanceId: trainingInstance.id });
      }
    } else {
      event.target?.classList.add(styles.disabled);
      const hasMultipleInstances = !hasSingleActiveInstance(training);
      let parentLoId = '';
      if (window.location.href.includes('trainingId/')) {
        parentLoId = splitStringIntoArray(window.location.href, 'trainingId/')[1];
        parentLoId = splitStringIntoArray(parentLoId, '/')[0];
      } else if (window.location.href.includes(`${LEARNING_PROGRAM}/`)) {
        parentLoId = splitStringIntoArray(window.location.href, `${LEARNING_PROGRAM}/`)[1];
        parentLoId = `${LEARNING_PROGRAM}:${splitStringIntoArray(parentLoId, '/')[0]}`;
      } else if (window.location.href.includes(`${CERTIFICATION}/`)) {
        parentLoId = splitStringIntoArray(window.location.href, `${CERTIFICATION}/`)[1];
        parentLoId = `${CERTIFICATION}:${splitStringIntoArray(parentLoId, '/')[0]}`;
      } else if (window.location.href.includes(`${COURSE}/`)) {
        parentLoId = splitStringIntoArray(window.location.href, `${COURSE}/`)[1];
        parentLoId = `${COURSE}:${splitStringIntoArray(parentLoId, '/')[0]}`;
      } else if (window.location.href.includes(`${PERSONALIZED_PATH}/`)) {
        parentLoId = splitStringIntoArray(window.location.href, `${PERSONALIZED_PATH}/`)[1];
        parentLoId = `${PERSONALIZED_PATH}:${splitStringIntoArray(parentLoId, '/')[0]}`;
      }
      const parentDetails = parentLoName ? parentLoId + '::' + parentLoName : '';
      pushToBreadcrumbPath(parentDetails, training.id);

      if (
        (!primaryEnrollment ||
          enrolledWithNoInstance ||
          (training.multienrollmentEnabled && getEnrolledInstancesCount(training) > 1)) &&
        hasMultipleInstances
      ) {
        getALMObject().navigateToInstancePage(training.id);
      } else {
        getALMObject().navigateToTrainingOverviewPage(training.id, trainingInstance.id);
      }
    }
  };

  const loClickHandler = debounce(onClickHandler);

  const previewHandler = async () => {
    storeActionInNonLoggedMode(PREVIEW);
    launchPlayerHandler({ id: training.id, trainingInstanceId: trainingInstance.id });
  };

  let statusText = '';
  let showCompletionMark = false;
  let showAlternateCompletionMark = false;

  // Priority 1: Check for standard completion first (highest priority)
  if (
    primaryEnrollment?.state &&
    isTrainingCompleted(primaryEnrollment) &&
    (!shouldConsiderPassStatus || primaryEnrollment.hasPassed)
  ) {
    showCompletionMark = true;
    statusText = formatMessage({
      id: 'alm.overview.label.completed',
      defaultMessage: 'Completed',
    });
  }
  // Priority 2: Check for alternate completion (second priority)
  else if (isAccAltCompletionEnabled(user?.account) && training.isAlternateComplete) {
    showAlternateCompletionMark = true;
    statusText = GetTranslation('text.completedViaAlternate');
  }
  // Priority 3: Check for in-progress status (lowest priority)
  else if (primaryEnrollment?.state === STARTED) {
    statusText = formatMessage({
      id: 'alm.overview.label.inProgress',
      defaultMessage: 'In Progress',
    });
  }

  const showStatus = () => {
    const statusIcon = showCompletionMark ? (
      <CheckmarkCircle aria-hidden="true" />
    ) : showAlternateCompletionMark ? (
      <ALTERNATE_COMPLETION_ICON />
    ) : null;

    return (
      <div className={styles.status} data-automationid={`${name}-status`}>
        {statusIcon && <p className={styles.trainingCompleted}>{statusIcon}</p>}
        {statusText}
      </div>
    );
  };

  const getSeparatorDot = () => {
    return <div className={styles.metadata__separator}></div>;
  };

  const getStarRating = () => {
    return (
      <div className={styles.starRating}>
        <ALMStarRating avgRating={avgRating} ratingsCount={ratingsCount} />
      </div>
    );
  };

  const showPrereqLabel = () => {
    return (
      isPartOfParentLO &&
      isParentLOEnrolled &&
      !isprerequisiteLO &&
      !isGenuinelyLockedByOrder &&
      primaryEnrollment?.state !== COMPLETED &&
      !arePrerequisitesEnforcedAndCompleted(training, user?.account)
    );
  };

  const displayedAuthorName = shouldShowOnlyExternalAuthor(training)
    ? GetTranslation('alm.text.externalAuthor')
    : authorNames;

  return (
    <div
      className={`${styles.headerContainer} ${
        isPartOfParentLO ? styles.isPartOfParentLO : ''
      } ${isTrainingDisabled && styles.locked} `}
      data-automationid={`${name}-header`}
      onClick={loClickHandler}
    >
      {/* <h2 className={styles.courseInfoHeader}>{name} </h2> */}
      <div className={styles.metadata} data-automationid={`${name}-metadata`}>
        <div className={styles.metadataContents}>
          <div className={styles.loType} data-automationid={`${name}-loType`}>
            {isPartOfLP
              ? GetTranslation(`cpw.loType.${loType}`, true)
              : loFormat
                ? GetTranslation(`${formatMap[loFormat]}`, true)
                : ''}
          </div>
          {isprerequisiteLO && !loType ? (
            ''
          ) : authorNames.length ? (
            <>
              {getSeparatorDot()}
              <div
                className={styles.authorNames}
                data-automationid={`${name}-author-names`}
                title={displayedAuthorName}
              >
                {displayedAuthorName}
              </div>
            </>
          ) : (
            ''
          )}
          {!isprerequisiteLO && training.duration ? (
            <>
              {getSeparatorDot()}
              <div data-automationid={`${name}-duration`}>
                {GetTranslationReplaced(
                  'text.durationLabel',
                  calculateSecondsToTime(training.duration)
                )}
              </div>
            </>
          ) : (
            ``
          )}
          {showMandatoryLabel && (
            <>
              {getSeparatorDot()}
              <span
                className={`${styles.mandatory} ${isTrainingDisabled && styles.disabledMandatory}`}
                data-automationid={`${name}-required`}
              >
                {formatMessage({
                  id: 'alm.overview.section.required',
                  defaultMessage: 'Required',
                })}
              </span>
            </>
          )}
          {isLocked && (
            <div className={styles.lockedIcon} data-automationid={`${name}-lockedIcon`}>
              {getSeparatorDot()}
              <LockClosed aria-hidden="true" />
            </div>
          )}
        </div>
        {showRating && getStarRating()}
        {isPreviewable ? (
          <span
            className={styles.previewable}
            tabIndex={0}
            data-automationid={`${name}-preview`}
            onClick={previewHandler}
          >
            {formatMessage({
              id: 'alm.module.session.preview',
              defaultMessage: 'Preview',
            })}
            <Visibility aria-hidden="true" />
          </span>
        ) : (
          ''
        )}
        {statusText && isParentLOEnrolled && (
          <>
            {showRating && getSeparatorDot()}
            {showStatus()}
          </>
        )}
      </div>
      <div className={styles.trainingDetailsContainer}>
        {/* Decorative thumbnail: kept out of the a11y tree (no id, tabIndex, or
            role) so the title button below is the single keyboard/screen-reader
            nav control. A mouse click bubbles to the container's loClickHandler,
            which routes styles.card clicks to navigation (same destination as the
            title) — this restores the click-the-image affordance without a
            duplicate tab stop or the old duplicate id="navigate-to-training". */}
        <div
          className={`${styles.card} ${isDefaultTileIcon && styles.defaultCardTiles}`}
          style={{ ...listThumbnailBgStyle }}
          data-automationid={`${name}-lo-card`}
        ></div>
        <div className={styles.trainingDetials}>
          {/* Change it to button and role="link" */}
          <button
            aria-label={name}
            className={`${styles.title} ${isTrainingDisabled && styles.disabled}`}
            onClick={loClickHandler}
            id={'navigate-to-training'}
            data-automationid={`go-to-${name}`}
          >
            {name}
          </button>
          <p
            className={styles.description}
            data-automationid={`${name}-description`}
            title={trainingDescription}
          >
            {getTrimmedText(trainingDescription, DESCRIPTION_LENGTH)}
          </p>
        </div>
      </div>
      {showPrereqLabel() && (
        <div
          className={styles.prerequisiteMessage}
          data-automationid="complete-prerequisite-message"
        >
          <LockClosed aria-hidden="true" />
          <button
            className={styles.completePrerequisite}
            aria-label={name}
            onClick={loClickHandler}
            data-automationid={`${name}-prerequisite`}
            id="complete-prerequisite"
          >
            {GetTranslation(`alm.overview.complete.prerequisite.message.${loType}`, true)}
          </button>
        </div>
      )}
    </div>
  );
};

export default PrimeTrainingItemContainerHeader;
